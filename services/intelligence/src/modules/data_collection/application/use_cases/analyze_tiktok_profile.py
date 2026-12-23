"""Extraer -> (respaldo) -> analizar -> persistir."""
import logging
from collections.abc import Callable
from dataclasses import asdict
from time import monotonic

from ..ports.analysis_repository import AnalysisRepository, PersistenceError
from ..ports.social_data_provider import SocialDataProvider
from .collect_social_data import CollectSocialData
from ...domain.big_five import estimate_big_five
from ...domain.social_profile import CollectionResult

logger = logging.getLogger(__name__)

# Únicos textos que llegan al usuario: el motivo técnico queda en `motivo` y en los logs.
FAILURE_MESSAGE = "No pudimos completar el análisis en este momento, lo intentaremos más tarde."
SUCCESS_MESSAGE = "Tu análisis está actualizado."
FEW_TEXTS_MESSAGE = "Necesitamos al menos 3 videos con descripción para estimar tu perfil."


class AnalyzeTikTokProfile:

    def __init__(
        self,
        live: SocialDataProvider | None,
        fallback: Callable[[str, int], CollectionResult | None] | None = None,
    ):
        self.live = live
        self.fallback = fallback

    def _collect_live(self, username, limit):
        """Devuelve (resultado utilizable o None, motivo del fallo)."""
        if self.live is None:
            return None, "collection_failed"
        try:
            result = CollectSocialData(self.live).execute(username, limit)
        except ValueError:
            raise
        except ImportError:
            return None, "missing_playwright"
        except Exception:
            logger.exception("Fallo de la extracción en vivo")
            return None, "collection_failed"
        # Con el perfil basta para mostrar avatar y contadores.
        if result.profile is not None:
            return result, result.interruption_reason
        if result.status == "verification_required" or result.verification_pending:
            return None, "verification_required"
        return None, result.interruption_reason or "unavailable"

    def execute(
        self,
        negocio_id: str,
        username: str,
        limit: int = 10,
        repository: AnalysisRepository | None = None,
    ) -> dict:
        username = username.strip().removeprefix("@")
        if not username:
            raise ValueError("El usuario es obligatorio")
        if type(limit) is not int or not 1 <= limit <= 30:
            raise ValueError("El limite debe estar entre 1 y 30")
        # Comprobar permisos antes de abrir TikTok.
        if repository:
            repository.verify_business(negocio_id, username)

        started = monotonic()
        result, reason = self._collect_live(username, limit)
        mode = "en_vivo" if result else "ninguno"
        if result is None and self.fallback:
            result = self.fallback(username, limit)
            if result:
                mode = "respaldo_csv"
        duration_ms = int((monotonic() - started) * 1000)

        publications = result.publications if result else ()
        texts = [p.description for p in publications]
        scores = estimate_big_five(texts)
        status = result.status if result else (
            "verification_required" if reason == "verification_required" else "unavailable"
        )

        message = self._message(result, scores)
        videos = [
            {
                "video_id": p.publication_id,
                "url": p.url,
                "descripcion": p.description,
                **{
                    "vistas": p.metrics.views,
                    "me_gusta": p.metrics.likes,
                    "comentarios": p.metrics.comments,
                    "guardados": p.metrics.saves,
                    "compartidos": p.metrics.shares,
                },
                "hashtags": list(p.hashtags),
                "textos_comentarios": list(p.comment_texts),
            }
            for p in publications
        ]
        profile = result.profile if result else None
        response = {
            "estado": status,
            "modo": mode,
            "mensaje": message,
            "persistido": False,
            "fuente": result.source if result else "TikTok",
            "capturado_el": result.collected_at.isoformat() if result else None,
            "perfil": {
                "usuario": username,
                "nombre": profile.display_name,
                "avatar_url": profile.avatar_url,
                "seguidores": profile.followers,
                "seguidos": profile.following,
                "me_gusta": profile.profile_likes,
                "publicaciones": profile.total_posts,
            } if profile else None,
            "videos": videos,
            "big_five": {"origen": "estimado", "puntajes": scores} if scores else None,
            # Volumen, velocidad y variedad de la captura; el valor es el perfil.
            "metricas_3v": {
                "videos": len(videos),
                "comentarios": sum(len(v["textos_comentarios"]) for v in videos),
                "duracion_ms": duration_ms,
                "tipos_de_dato": [
                    name for name, present in (
                        ("perfil", profile is not None),
                        ("descripciones", any(texts)),
                        ("comentarios", any(v["textos_comentarios"] for v in videos)),
                        ("metricas", bool(videos)),
                    ) if present
                ],
            },
        }

        if repository:
            record = {
                **response,
                "negocio_id": negocio_id,
                "username": username,
                "motivo": reason,
                "datos_crudos": asdict(result) if result else {},
            }
            try:
                repository.save(record)
                response["persistido"] = True
            except PersistenceError as error:
                logger.warning("No se guardó en la base de datos: %s", error)
        return response

    @staticmethod
    def _message(result, scores):
        if result is None:
            return FAILURE_MESSAGE
        return SUCCESS_MESSAGE if scores else f"{SUCCESS_MESSAGE} {FEW_TEXTS_MESSAGE}"
