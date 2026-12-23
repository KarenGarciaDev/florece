import json
import unittest
from datetime import datetime, timezone
from io import BytesIO
from threading import Thread
from unittest.mock import Mock
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from modules.data_collection.application.ports.analysis_repository import BusinessNotAllowed, PersistenceError
from modules.data_collection.application.use_cases.analyze_tiktok_profile import FAILURE_MESSAGE, AnalyzeTikTokProfile
from modules.data_collection.domain.big_five import estimate_big_five
from modules.data_collection.infrastructure.adapters.supabase_repository import SupabaseAnalysisRepository
from modules.data_collection.infrastructure.adapters.tiktok_mapper import map_tiktok_result
from serve_tiktok import RateLimiter, make_handler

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
    def __init__(self, fail=False, row=None):
        self.saved, self.fail, self.row = [], fail, row

    def verify_business(self, negocio_id, username):
        if username != "luna":
            raise BusinessNotAllowed("no")

    def recent(self, negocio_id, username, since):
        return self.row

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
        self.assertEqual(response["mensaje"], "Tu análisis está actualizado.")

    def test_failure_without_fallback_invents_nothing(self):
        repository = Memory()
        response = AnalyzeTikTokProfile(Live(error=OSError())).execute(NEGOCIO, "luna", 10, repository)
        self.assertEqual((response["estado"], response["videos"], response["big_five"]), ("unavailable", [], None))
        self.assertEqual(response["mensaje"], FAILURE_MESSAGE)
        self.assertEqual(repository.saved[0]["modo"], "ninguno")

    def test_database_failure_keeps_result(self):
        response = AnalyzeTikTokProfile(Live(capture(TEXTS))).execute(NEGOCIO, "luna", 10, Memory(fail=True))
        self.assertFalse(response["persistido"])
        self.assertNotIn("sin conexión", response["mensaje"])

    def test_owner_is_checked_before_scraping(self):
        with self.assertRaises(BusinessNotAllowed):
            AnalyzeTikTokProfile(Live(error=AssertionError())).execute(NEGOCIO, "otro", 10, Memory())

    def test_big_five_needs_three_texts(self):
        self.assertIsNone(estimate_big_five(["gracias", "", "nuevo"]))


class TestResponsible(unittest.TestCase):
    def test_same_account_is_not_queried_again_within_six_hours(self):
        live = Mock()
        live.collect.return_value = capture(TEXTS)
        clock = [datetime(2026, 12, 19, 5, tzinfo=timezone.utc)]
        use_case = AnalyzeTikTokProfile(live, now=lambda: clock[0])
        use_case.execute(NEGOCIO, "luna", 30)
        repository = Memory()
        self.assertEqual(len(use_case.execute(NEGOCIO, "luna", 10, repository)["videos"]), 3)
        self.assertEqual(live.collect.call_count, 1)
        self.assertEqual(live.collect.call_args.args[1], 12)  # tope de videos
        self.assertEqual(len(repository.saved), 1)
        clock[0] = datetime(2026, 12, 19, 7, tzinfo=timezone.utc)
        use_case.execute(NEGOCIO, "luna")
        self.assertEqual(live.collect.call_count, 2)

    def test_recent_database_row_avoids_tiktok(self):
        row = {"username": "luna", "estado": "partial", "modo": "en_vivo", "fuente": "TikTok",
               "capturado_el": "2026-12-19T00:00:00+00:00", "seguidores": 5,
               "tiktok_videos": [{"video_id": "1", "url": "u", "descripcion": "Gracias", "vistas": 3}]}
        repository = Memory(row=row)
        response = AnalyzeTikTokProfile(Live(error=AssertionError())).execute(NEGOCIO, "luna", 10, repository)
        self.assertEqual((response["persistido"], response["videos"][0]["vistas"]), (True, 3))
        self.assertEqual(repository.saved, [])

    def test_rate_limit_is_a_sliding_minute(self):
        clock = [0]
        limiter = RateLimiter(2, clock=lambda: clock[0])
        self.assertEqual([limiter.allow() for _ in range(3)], [True, True, False])
        clock[0] = 60
        self.assertTrue(limiter.allow())


class TestSupabase(unittest.TestCase):
    def test_recent_filters_by_time_and_user(self):
        seen = []

        def opener(request, timeout):
            seen.append(request.full_url)
            return BytesIO(json.dumps([{"username": "Luna", "tiktok_videos": [{}]}]).encode())

        repository = SupabaseAnalysisRepository("https://x.supabase.co", "anon", "jwt", opener)
        since = datetime(2026, 12, 19, tzinfo=timezone.utc)
        self.assertEqual(repository.recent(NEGOCIO, "luna", since)["username"], "Luna")
        self.assertIsNone(repository.recent(NEGOCIO, "otra", since))
        self.assertIn("capturado_el=gte.2026-12-19T00%3A00%3A00%2B00%3A00", seen[0])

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
