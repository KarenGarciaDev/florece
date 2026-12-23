import re

from ...domain.publication import Publication, PublicationMetrics
from ...domain.social_profile import SocialProfile, CollectionResult


def map_tiktok_result(raw, requested_posts, collected_at):

    profile_data = raw.get("perfil")

    profile = None

    if profile_data:
        profile = SocialProfile(
            platform="tiktok",
            username=profile_data["Usuario"],
            followers=profile_data.get("Seguidores"),
            total_posts=profile_data.get("Publicaciones"),
            profile_likes=profile_data.get("Me_gusta"),
            following=profile_data.get("Seguidos"),
            biography=profile_data.get("Biografía"),
            display_name=profile_data.get("Nombre"),
            avatar_url=profile_data.get("Avatar")
        )

    publications = []

    for video in raw.get("videos", []):

        metrics = PublicationMetrics(
            views=video.get("Vistas"),
            likes=video.get("Me_gusta"),
            comments=video.get("Comentarios"),
            saves=video.get("Guardados"),
            shares=video.get("Compartidos")
        )

        publication = Publication(
            publication_id=video["URL"].rstrip("/").split("/")[-1],
            platform="tiktok",
            description=video.get("Descripcion") or "",
            url=video["URL"],
            metrics=metrics,
            hashtags=tuple(dict.fromkeys(re.findall(
                r"(?<!\w)#(\w+)", video.get("Descripcion") or ""
            ))),
            comment_texts=tuple(video.get("Textos") or ())
        )

        publications.append(publication)

    statuses = {
        "ok": "completed",
        "parcial": "partial",
        "cancelado": "partial",
        "no_disponible": "unavailable",
        "verification_required": "verification_required"
    }

    return CollectionResult(
        profile=profile,
        publications=tuple(publications),
        status=statuses.get(raw.get("estado"), "unavailable"),
        collected_at=collected_at,
        requested_posts=requested_posts,
        verification_pending=bool(raw.get("verification_pending") or raw.get("estado") == "verification_required"),
        discovered_urls=tuple(raw.get("discovered_urls", ())),
        interruption_reason=raw.get("interruption_reason"),
        source=(profile_data or {}).get("Origen") or "TikTok"
    )