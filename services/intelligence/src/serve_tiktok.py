"""Puente HTTP entre la app FLORECE y el análisis de TikTok.

POST /analisis  {"negocio_id": uuid, "tiktok_username": str, "limit": 1-30}
  Authorization: Bearer <SCRAPER_TOKEN>   (obligatorio con --lan)
  X-Supabase-Token: <sesión del usuario>  (para guardar en Supabase)

Solo escucha en este equipo, salvo con --lan. Lee el .env de la raíz.
"""
import argparse
from collections import deque
from functools import partial
from hmac import compare_digest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import logging
import os
from pathlib import Path
import re
from threading import Lock
from time import monotonic
from uuid import UUID

from modules.data_collection.application.ports.analysis_repository import BusinessNotAllowed, PersistenceError
from modules.data_collection.application.use_cases.analyze_tiktok_profile import FAILURE_MESSAGE, AnalyzeTikTokProfile
from modules.data_collection.infrastructure.adapters.csv_fallback import CsvFallback
from modules.data_collection.infrastructure.adapters.supabase_repository import SupabaseAnalysisRepository
from modules.data_collection.infrastructure.adapters.tiktok_provider import TikTokProvider
from modules.data_collection.infrastructure.adapters.tiktok_http import extract_public_first

SERVICE = Path(__file__).resolve().parents[1]
logger = logging.getLogger(__name__)


def load_env(path):
    """Lee KEY=VALOR; las variables del sistema tienen prioridad."""
    values = {}
    if path.is_file():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            key, sep, value = line.partition("=")
            if sep and not key.lstrip().startswith("#"):
                values[key.strip()] = value.strip().strip("\"'")
    return {**values, **os.environ}


class RateLimiter:
    """Máximo de consultas en una ventana móvil de un minuto."""

    def __init__(self, per_minute, clock=monotonic):
        self.per_minute, self.clock = per_minute, clock
        self.calls, self.lock = deque(), Lock()

    def allow(self):
        with self.lock:
            now = self.clock()
            while self.calls and now - self.calls[0] >= 60:
                self.calls.popleft()
            if len(self.calls) >= self.per_minute:
                return False
            self.calls.append(now)
            return True


def make_handler(use_case, token, repository_for, require_session=False, origin="*", per_minute=6):
    busy = Lock()
    limiter = RateLimiter(per_minute)

    class Handler(BaseHTTPRequestHandler):
        def reply(self, code, body):
            data = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(code)
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def fail(self, code, message):
            self.reply(code, {"mensaje": message})

        def do_OPTIONS(self):
            # Permiso CORS para la versión web.
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Supabase-Token")
            self.end_headers()

        def do_GET(self):
            if self.path == "/health":
                return self.reply(200, {"ok": True})
            self.fail(404, "Ruta no encontrada.")

        def do_POST(self):
            received = self.headers.get("Authorization", "")
            if token and not compare_digest(received.encode(), f"Bearer {token}".encode()):
                return self.fail(401, "La clave del scraper no coincide.")
            if self.path != "/analisis":
                return self.fail(404, "Ruta no encontrada.")
            try:
                length = int(self.headers.get("Content-Length", 0))
                if not 0 < length <= 4096:
                    raise ValueError
                body = json.loads(self.rfile.read(length))
                negocio_id = str(UUID(body["negocio_id"]))
                username = body["tiktok_username"].strip().removeprefix("@")
                limit = body.get("limit", 10)
                if not re.fullmatch(r"[A-Za-z0-9_.]{1,24}", username) or username.endswith("."):
                    raise ValueError
                if type(limit) is not int or not 1 <= limit <= 30:
                    raise ValueError
            except (ValueError, KeyError, TypeError, AttributeError):
                return self.fail(400, "Solicitud inválida: revisa negocio, usuario y límite.")
            session = self.headers.get("X-Supabase-Token")
            if require_session and not session:
                return self.fail(401, "Inicia sesión en la app para analizar.")
            if not limiter.allow():
                return self.fail(429, FAILURE_MESSAGE)
            if not busy.acquire(blocking=False):
                return self.fail(429, "Ya hay una consulta en curso.")
            try:
                repository = repository_for(session)
                result = use_case.execute(negocio_id, username, limit, repository)
                self.reply(200, result)
            except BusinessNotAllowed as error:
                self.fail(403, str(error))
            except PersistenceError as error:
                self.fail(502, str(error))
            except Exception:
                logger.exception("Error inesperado")
                self.fail(500, FAILURE_MESSAGE)
            finally:
                busy.release()

    return Handler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 8765)))
    parser.add_argument("--lan", action="store_true", help="Aceptar conexiones de la red local")
    parser.add_argument("--manual", action="store_true", help="Chrome visible para resolver verificaciones")
    parser.add_argument("--solo-respaldo", action="store_true", help="No consultar TikTok; usar capturas CSV")
    parser.add_argument("--respaldo", metavar="CARPETA",
                        default=SERVICE / "experiments" / "tiktok-scraper" / "Resultados")
    args = parser.parse_args()
    env = load_env(SERVICE.parents[1] / ".env")
    token = env.get("SCRAPER_TOKEN") or env.get("EXPO_PUBLIC_SCRAPER_TOKEN")
    if args.lan and not token:
        parser.error("Con --lan define EXPO_PUBLIC_SCRAPER_TOKEN en .env o SCRAPER_TOKEN")
    url = env.get("EXPO_PUBLIC_SUPABASE_URL")
    anon_key = env.get("EXPO_PUBLIC_SUPABASE_ANON_KEY")

    def repository_for(access_token):
        if url and anon_key and access_token:
            return SupabaseAnalysisRepository(url, anon_key, access_token)
        return None

    logging.basicConfig(level=logging.INFO)
    live = None if args.solo_respaldo else TikTokProvider(partial(extract_public_first, interactive=args.manual))
    use_case = AnalyzeTikTokProfile(live, CsvFallback(args.respaldo))
    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = make_handler(use_case, token, repository_for,
                           require_session=bool(url and anon_key),
                           origin=env.get("ALLOWED_ORIGIN", "*"))
    server = ThreadingHTTPServer((host, args.port), handler)
    logger.info("Scraper en %s:%s · Supabase %s", host, args.port,
                "configurado" if url and anon_key else "no configurado")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
