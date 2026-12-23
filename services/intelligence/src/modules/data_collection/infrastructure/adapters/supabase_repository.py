"""Supabase por su API REST, con la sesión del usuario: RLS sigue aplicando.

No usa la clave service_role ni dependencias externas.
"""
import json
import logging
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from ...application.ports.analysis_repository import BusinessNotAllowed, PersistenceError

logger = logging.getLogger(__name__)


class SupabaseAnalysisRepository:

    def __init__(self, url, anon_key, access_token, opener=urlopen):
        self.url = url.rstrip("/")
        self.anon_key = anon_key
        self.access_token = access_token
        self.opener = opener

    def _request(self, path, body=None):
        request = Request(
            f"{self.url}/rest/v1/{path}",
            data=None if body is None else json.dumps(body, default=lambda v: v.isoformat()).encode(),
            headers={
                "apikey": self.anon_key,
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json",
            },
        )
        try:
            with self.opener(request, timeout=30) as response:
                return json.loads(response.read() or "null")
        except HTTPError as error:
            logger.warning("Supabase HTTP %s: %s", error.code, error.read()[:500])
            if error.code == 401:
                raise PersistenceError("La sesión de Supabase expiró.") from error
            if error.code == 404:
                raise PersistenceError("Falta aplicar la migración SQL en Supabase.") from error
            raise PersistenceError(f"Supabase respondió {error.code}.") from error
        except (URLError, TimeoutError, ValueError) as error:
            raise PersistenceError("No hay conexión con Supabase.") from error

    def verify_business(self, negocio_id, username):
        rows = self._request(f"negocios?id=eq.{quote(negocio_id)}&select=tiktok_username")
        if not rows or (rows[0]["tiktok_username"] or "").casefold() != username.casefold():
            raise BusinessNotAllowed("El negocio no existe o no registró ese usuario de TikTok.")

    def recent(self, negocio_id, username, since):
        rows = self._request(
            f"tiktok_extracciones?negocio_id=eq.{quote(negocio_id)}&modo=eq.en_vivo"
            f"&capturado_el=gte.{quote(since.isoformat())}&order=capturado_el.desc&limit=5"
            "&select=*,tiktok_videos(*)")
        return next((row for row in rows or ()
                     if row["username"].casefold() == username.casefold() and row.get("tiktok_videos")), None)

    def save(self, record):
        self._request("rpc/guardar_extraccion_tiktok", {"p": record})
