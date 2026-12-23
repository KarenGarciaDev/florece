import json
import unittest
from datetime import datetime, timezone
from io import BytesIO
from threading import Thread
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from modules.data_collection.application.ports.analysis_repository import BusinessNotAllowed, PersistenceError
from modules.data_collection.application.use_cases.analyze_tiktok_profile import AnalyzeTikTokProfile
from modules.data_collection.domain.big_five import estimate_big_five
from modules.data_collection.infrastructure.adapters.supabase_repository import SupabaseAnalysisRepository
from modules.data_collection.infrastructure.adapters.tiktok_mapper import map_tiktok_result
from serve_tiktok import make_handler

NEGOCIO = "11111111-1111-4111-8111-111111111111"


def capture(texts, estado="ok"):
    raw = {"estado": estado, "perfil": {"Usuario": "luna", "Seguidores": 5}, "videos": [
        {"URL": f"https://www.tiktok.com/@luna/video/{i}", "Descripcion": t, "Vistas": 10,
         "Textos": ["rico"]} for i, t in enumerate(texts, 1)]}
    return map_tiktok_result(raw, 10, datetime(2026, 12, 19, tzinfo=timezone.utc))


class Live:
    def __init__(self, result=None, error=None):
        self.result, self.error = result, error

    def collect(self, username, limit):
        if self.error:
            raise self.error
        return self.result


class Memory:
    def __init__(self, fail=False):
        self.saved, self.fail = [], fail

    def verify_business(self, negocio_id, username):
        if username != "luna":
            raise BusinessNotAllowed("no")

    def save(self, record):
        if self.fail:
            raise PersistenceError("sin conexión")
        self.saved.append(record)


TEXTS = ["Gracias familia", "Nuevo sabor", "Ven hoy!"]


class TestAnalyze(unittest.TestCase):
    def test_live_is_analyzed_and_saved(self):
        repository = Memory()
        response = AnalyzeTikTokProfile(Live(capture(TEXTS))).execute(NEGOCIO, "@luna", 10, repository)
        self.assertEqual(response["modo"], "en_vivo")
        self.assertTrue(response["persistido"])
        self.assertEqual(response["big_five"]["puntajes"]["amabilidad"], 33)
        self.assertEqual(response["metricas_3v"]["comentarios"], 3)
        self.assertEqual(len(repository.saved[0]["videos"]), 3)
        json.dumps(repository.saved[0], default=lambda v: v.isoformat())

    def test_missing_playwright_uses_fallback(self):
        use_case = AnalyzeTikTokProfile(Live(error=ImportError()), lambda u, n: capture(TEXTS))
        response = use_case.execute(NEGOCIO, "luna")
        self.assertEqual(response["modo"], "respaldo_csv")
        self.assertIn("Playwright", response["mensaje"])
        self.assertIn("19/12/2026", response["mensaje"])

    def test_failure_without_fallback_invents_nothing(self):
        repository = Memory()
        response = AnalyzeTikTokProfile(Live(error=OSError())).execute(NEGOCIO, "luna", 10, repository)
        self.assertEqual((response["estado"], response["videos"], response["big_five"]), ("unavailable", [], None))
        self.assertIn("No hay una captura", response["mensaje"])
        self.assertEqual(repository.saved[0]["modo"], "ninguno")

    def test_database_failure_keeps_result(self):
        response = AnalyzeTikTokProfile(Live(capture(TEXTS))).execute(NEGOCIO, "luna", 10, Memory(fail=True))
        self.assertFalse(response["persistido"])
        self.assertIn("No se guardó", response["mensaje"])

    def test_owner_is_checked_before_scraping(self):
        with self.assertRaises(BusinessNotAllowed):
            AnalyzeTikTokProfile(Live(error=AssertionError())).execute(NEGOCIO, "otro", 10, Memory())

    def test_big_five_needs_three_texts(self):
        self.assertIsNone(estimate_big_five(["gracias", "", "nuevo"]))


class TestSupabase(unittest.TestCase):
    def test_uses_user_session_and_rpc(self):
        seen = []

        def opener(request, timeout):
            seen.append(request)
            return BytesIO(b'[{"tiktok_username": "Luna"}]')

        repository = SupabaseAnalysisRepository("https://x.supabase.co/", "anon", "jwt", opener)
        repository.verify_business(NEGOCIO, "luna")
        repository.save({"negocio_id": NEGOCIO})
        self.assertEqual(seen[0].get_header("Authorization"), "Bearer jwt")
        self.assertTrue(seen[1].full_url.endswith("/rest/v1/rpc/guardar_extraccion_tiktok"))


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        handler = make_handler(AnalyzeTikTokProfile(Live(capture(TEXTS))), "clave", lambda t: None)
        handler.log_message = lambda *args: None
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def post(self, body, key="clave"):
        request = Request(f"http://127.0.0.1:{self.server.server_port}/analisis",
                          data=json.dumps(body).encode(), headers={"Authorization": f"Bearer {key}"})
        try:
            with urlopen(request, timeout=5) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            return error.code, json.load(error)

    def test_health_and_cors(self):
        base = f"http://127.0.0.1:{self.server.server_port}"
        with urlopen(base + "/health", timeout=5) as response:
            self.assertEqual(response.status, 200)
        with urlopen(Request(base + "/analisis", method="OPTIONS"), timeout=5) as response:
            self.assertEqual(response.status, 204)
            self.assertIn("X-Supabase-Token", response.headers["Access-Control-Allow-Headers"])

    def test_contract(self):
        body = {"negocio_id": NEGOCIO, "tiktok_username": "luna"}
        code, data = self.post(body)
        self.assertEqual((code, data["modo"], data["persistido"]), (200, "en_vivo", False))
        self.assertEqual(self.post(body, "mala")[0], 401)
        self.assertEqual(self.post({**body, "negocio_id": "x"})[0], 400)
        self.assertEqual(self.post({**body, "tiktok_username": None})[0], 400)


if __name__ == "__main__":
    unittest.main()
