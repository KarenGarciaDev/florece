import unittest
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

from playwright.sync_api import Error
from modules.data_collection.infrastructure.adapters import tiktok_source as source
from modules.data_collection.infrastructure.adapters.tiktok_csv_provider import TikTokCsvProvider
from modules.data_collection.infrastructure.adapters.tiktok_mapper import map_tiktok_result


class TestSource(unittest.TestCase):
    def test_failed_video_does_not_discard_next(self):
        context = Mock()
        tabs = [Mock(), Mock()]
        for tab in tabs:
            tab.is_closed.return_value = False
        context.new_page.side_effect = tabs
        detail = {"itemInfo": {"itemStruct": {
            "id": "2", "author": {"uniqueId": "demo"},
            "stats": {"playCount": "123", "commentCount": 0}
        }}}
        with patch.object(source, "read_detail", side_effect=[
            Error("net::ERR_HTTP_RESPONSE_CODE_FAILURE"), detail
        ]), self.assertLogs(source.logger):
            rows = list(source.publications(context, ["/1", "/2"], "demo", False))
        self.assertEqual(rows[0]["Vistas"], 123)
        self.assertIsNone(rows[0]["Guardados"])
        for tab in tabs:
            tab.close.assert_called_once()

    def test_rate_limit_stops_navigation(self):
        page = Mock()
        page.goto.return_value.status = 429
        with self.assertLogs(source.logger) as logs, self.assertRaises(source.AccessUnavailable):
            source.navigate(page, "https://www.tiktok.com/@demo")
        self.assertIn("429", str(logs.output))
        page.remove_listener.assert_called_once()

    def test_no_manual_input_in_background(self):
        with patch.object(source, "verification_present", return_value=True):
            with self.assertRaises(source.VerificationRequired):
                source.check_verification(Mock())

    @patch.object(source, "window_state")
    def test_manual_wait(self, window):
        page = Mock()
        page.is_closed.return_value = False
        with patch.object(source, "verification_present", side_effect=[True, True, False]), self.assertLogs(source.logger):
            source.check_verification(page, True)
        self.assertEqual(page.wait_for_timeout.call_count, 2)

    def test_mapping_texts_and_hashtags(self):
        raw = {"estado": "parcial", "videos": [{
            "URL": "/123", "Descripcion": "#Café #Quito #Café",
            "Textos": ["Me gusta"]}]}
        item = map_tiktok_result(raw, 1, datetime.now(timezone.utc)).publications[0]
        self.assertEqual(item.hashtags, ("Café", "Quito"))
        self.assertEqual(item.comment_texts, ("Me gusta",))
        self.assertIsNone(item.metrics.interactions)

    def test_csv_identity_unknown_and_zero(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp) / "demo_20261219_120000"
            folder.mkdir()
            (folder / "Perfil.csv").write_text("Usuario;Publicaciones\ndemo;1\n", encoding="utf8")
            (folder / "Videos.csv").write_text(
                "URL;Vistas;Me_gusta\nhttps://www.tiktok.com/@demo/video/1;0;\n", encoding="utf8")
            provider = TikTokCsvProvider(folder)
            with self.assertRaises(ValueError):
                provider.collect("other", 1)
            result = provider.collect("demo", 1)
            self.assertEqual(result.status, "partial")
            self.assertEqual(result.publications[0].metrics.views, 0)
            self.assertIsNone(result.publications[0].metrics.likes)

    @patch.object(source, "window_state")
    def test_manual_events_and_auto_resume(self, window):
        page = Mock()
        page.is_closed.return_value = False
        events = []
        options = source.ManualVerification(events.append)
        with patch.object(source, "verification_present", side_effect=[True, False]), self.assertLogs(source.logger):
            self.assertTrue(source.check_verification(page, options))
        self.assertEqual(events, ["waiting_for_verification", "resuming"])
        self.assertEqual(window.call_args.args[1], "minimized")

    @patch.object(source, "window_state")
    def test_timeout_preserves_partial_status(self, window):
        page = Mock()
        page.is_closed.return_value = False
        events = []
        with patch.object(source, "verification_present", return_value=True), self.assertLogs(source.logger):
            with self.assertRaises(source.VerificationRequired):
                source.check_verification(page, source.ManualVerification(events.append, 0))
        self.assertEqual(events[-1], "verification_timeout")
        result = map_tiktok_result({"estado": "parcial", "verification_pending": True,
                                    "perfil": {"Usuario": "demo"}}, 2, datetime.now(timezone.utc))
        self.assertTrue(result.verification_pending)
        self.assertEqual(result.status, "partial")
        self.assertEqual(result.profile.username, "demo")

    def test_no_challenge_no_prompt(self):
        events = []
        with patch.object(source, "verification_present", return_value=False):
            self.assertFalse(source.check_verification(Mock(), source.ManualVerification(events.append)))
        self.assertEqual(events, [])

    @patch.object(source, "verification_present", return_value=False)
    @patch.object(source, "read_preview", return_value={})
    @patch("playwright.sync_api.sync_playwright")
    @patch.object(source, "read_detail")
    @patch.object(source, "collect_links")
    def test_403_preserves_profile_and_links_without_fake_metrics(self, links, detail, playwright, preview, verification):
        links.return_value = ["https://www.tiktok.com/@nba/video/123",
                              "https://www.tiktok.com/@nba/video/456"]
        detail.side_effect = [
            {"userInfo": {"user": {"uniqueId": "nba"}, "stats": {"videoCount": 2}}},
            source.AccessUnavailable("403")
        ]
        with self.assertLogs(source.logger) as logs:
            raw = source.extract_tiktok("nba", 2)
        result = map_tiktok_result(raw, 2, datetime.now(timezone.utc))
        self.assertEqual(result.status, "partial")
        self.assertEqual(result.profile.username, "nba")
        self.assertEqual(result.interruption_reason, "access_denied")
        self.assertEqual(result.discovered_urls, tuple(links.return_value))
        self.assertFalse(result.verification_pending)
        self.assertEqual(result.publications, ())
        self.assertEqual(detail.call_count, 2)
        self.assertIn("HTTP 403", logs.output[-1])
        self.assertNotIn("Traceback", logs.output[-1])

    def test_preview_identity_privacy_dedup_and_zero(self):
        item = dict(id="12", authorUniqueId="demo", desc="#Café", playCount="0")
        payload = {"userInfo": {"uniqueId": "demo"}, "videoList": [
            item, item, dict(item, id="13", privateItem=True),
            dict(item, id="14", authorUniqueId="other")
        ]}
        data = {"source": {"data": {"/embed/@demo": payload}}}
        rows = source.parse_preview(data, "demo")
        self.assertEqual(len(rows), 1)
        row = source.merge_records(next(iter(rows.values())), {"Vistas": None, "Me_gusta": 2})
        self.assertEqual(row["Vistas"], 0)
        self.assertEqual(row["Me_gusta"], 2)
        payload["userInfo"]["privateAccount"] = True
        self.assertEqual(source.parse_preview(data, "demo"), {})

    @patch.object(source, "verification_present", return_value=False)
    def test_all_scrolls_beyond_thirty(self, verification):
        page = Mock()
        links = [f"https://www.tiktok.com/@demo/video/{i}" for i in range(44)]
        page.locator.return_value.evaluate_all.side_effect = [links[:30], links]
        self.assertEqual(source.collect_links(page, "demo", 44), links)

    @patch.object(source, "verification_present", return_value=False)
    @patch.object(source, "read_detail")
    def test_transient_retry_only(self, read, verification):
        tab = Mock()
        tab.is_closed.return_value = False
        read.side_effect = [source.AccessUnavailable("503"), {"ok": True}]
        self.assertEqual(source.read_publication(tab, "/1", False), {"ok": True})
        read.side_effect = source.AccessUnavailable("403")
        with self.assertRaises(source.AccessUnavailable):
            source.read_publication(tab, "/1", False)
        self.assertEqual(read.call_count, 3)

    @patch.object(source, "verification_present", return_value=False)
    @patch("playwright.sync_api.sync_playwright")
    @patch.object(source, "read_preview")
    @patch.object(source, "read_detail")
    @patch.object(source, "collect_links")
    def test_restricted_detail_retains_real_preview(self, links, detail, preview, browser, verification):
        url = "https://www.tiktok.com/@demo/video/42"
        preview.return_value = {url: {"URL": url, "Vistas": 20, "Descripcion": "#Café"}}
        links.return_value = [url]
        detail.side_effect = [{"userInfo": {"user": {"uniqueId": "demo"},
                              "stats": {"videoCount": 44}}}, source.AccessUnavailable("403")]
        with self.assertLogs(source.logger):
            raw = source.extract_tiktok("demo", None)
        result = map_tiktok_result(raw, None, datetime.now(timezone.utc))
        self.assertEqual(result.status, "partial")
        self.assertEqual(result.publications[0].metrics.views, 20)
        self.assertIsNone(result.publications[0].metrics.likes)
        self.assertEqual(result.interruption_reason, "access_denied")
        self.assertEqual(links.call_args.args[2], 44)
