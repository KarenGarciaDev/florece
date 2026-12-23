"""Lectura ligera de las páginas públicas de TikTok, sin navegador.

Desde IPs de nube TikTok suele responder al perfil con un reto anti-bots, pero la
vista pública /embed/@usuario entrega avatar, nombre, biografía, contadores y los
últimos videos con descripción y vistas. El perfil se consulta solo como apoyo.
No se resuelven retos ni CAPTCHAs.
"""
import json
import logging
import re
from html.parser import HTMLParser
from time import sleep
from urllib.request import Request, urlopen

from .tiktok_preview import number, parse_preview
from .tiktok_source import extract_tiktok

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
}


class _Page(HTMLParser):
    """Recoge los <script id=...> y las etiquetas OpenGraph."""

    def __init__(self):
        super().__init__()
        self.scripts, self.meta, self._script = {}, {}, None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script":
            self._script = attrs.get("id")
        elif tag == "meta" and (attrs.get("property") or "").startswith("og:"):
            self.meta[attrs["property"]] = attrs.get("content") or ""

    def handle_endtag(self, tag):
        if tag == "script":
            self._script = None

    def handle_data(self, data):
        if self._script:
            self.scripts[self._script] = self.scripts.get(self._script, "") + data

    def json(self, identifier):
        try:
            value = json.loads(self.scripts.get(identifier) or "{}")
        except ValueError:
            return {}
        return value if isinstance(value, dict) else {}


def _page(url, opener):
    try:
        with opener(Request(url, headers=HEADERS), timeout=10) as response:
            page = _Page()
            page.feed(response.read().decode("utf-8", "replace"))
            return page
    except (OSError, ValueError) as error:
        logger.info("Página pública no disponible (%s): %s", url, error)
        return _Page()


def https_url(value):
    return value if isinstance(value, str) and value.startswith("https://") else None


def _profile(username, name, avatar, biography, stats):
    return {
        "Usuario": username,
        "Nombre": name or None,
        "Avatar": https_url(avatar),
        "Biografía": biography,
        "Seguidores": number(stats.get("followerCount")),
        "Seguidos": number(stats.get("followingCount")),
        "Publicaciones": number(stats.get("videoCount")),
        "Me_gusta": number(stats.get("heartCount", stats.get("heart"))),
        "Origen": "Perfil público de TikTok",
    }


def _same(user, username):
    return (user.get("uniqueId") or "").casefold() == username.casefold()


def fetch_public(username, max_posts, opener=urlopen, pause=sleep):
    """Mismo formato que extract_tiktok; perfil None si no se pudo leer."""
    result = {"estado": "no_disponible", "perfil": None, "videos": []}

    data = _page(f"https://www.tiktok.com/embed/@{username}", opener).json("__FRONTITY_CONNECT_STATE__")
    for route, payload in (data.get("source", {}).get("data", {}) or {}).items():
        user = payload.get("userInfo") or {}
        if route.rstrip("/").casefold() != f"/embed/@{username}".casefold() or not _same(user, username):
            continue
        if user.get("privateAccount"):
            return {**result, "privada": True}
        result["perfil"] = _profile(username, user.get("nickname"), user.get("avatarThumbUrl"),
                                    user.get("signature"), user)
    records = parse_preview(data, username) if result["perfil"] else {}

    profile = result["perfil"]
    # Segunda petición solo si falta lo esencial, y con una pausa antes.
    if not profile or not profile["Avatar"]:
        pause(1)
        page = _page(f"https://www.tiktok.com/@{username}", opener)
        info = (page.json("__UNIVERSAL_DATA_FOR_REHYDRATION__")
                .get("__DEFAULT_SCOPE__", {}).get("webapp.user-detail", {}).get("userInfo") or {})
        user = info.get("user") or {}
        extra = None
        if _same(user, username):
            if user.get("privateAccount"):
                return {**result, "perfil": None, "privada": True}
            extra = _profile(username, user.get("nickname"),
                             user.get("avatarLarger") or user.get("avatarThumb"), user.get("signature"),
                             {**(info.get("stats") or {}), **(info.get("statsV2") or {})})
        elif f"@{username}".casefold() in page.meta.get("og:title", "").casefold():
            extra = _profile(username, page.meta["og:title"].split("(")[0].strip(),
                             page.meta.get("og:image"), page.meta.get("og:description"), {})
        if extra:
            result["perfil"] = {**extra, **{k: v for k, v in (profile or {}).items() if v is not None}}

    if result["perfil"]:
        urls = list(records)[:max_posts]
        result.update(estado="parcial", videos=[records[u] for u in urls], discovered_urls=urls)
    return result


def extract_public_first(username, max_posts, interactive=False, http=fetch_public, browser=extract_tiktok):
    """Petición ligera primero; el navegador solo si faltan el perfil o los videos."""
    if not re.fullmatch(r"[a-zA-Z0-9_.]{1,24}", username) or username.endswith("."):
        raise ValueError("Usuario de TikTok invalido")
    light = http(username, max_posts)
    if light.get("privada") or (light["perfil"] and light["videos"]):
        return light
    try:
        full = browser(username, max_posts, interactive)
    except Exception:
        if not light["perfil"]:
            raise
        logger.warning("El navegador no pudo completar la lectura", exc_info=True)
        return light
    if not light["perfil"]:
        return full
    if not full.get("perfil"):
        return light
    merged = {**light["perfil"], **{k: v for k, v in full["perfil"].items() if v is not None}}
    return {**full, "perfil": merged}
