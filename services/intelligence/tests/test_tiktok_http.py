import json
import unittest
from io import BytesIO
from unittest.mock import Mock
from urllib.error import URLError

from modules.data_collection.infrastructure.adapters.tiktok_http import extract_public_first, fetch_public


def html(identifier, data):
    return f'<html><script id="{identifier}" type="application/json">{json.dumps(data)}</script></html>'


def embed(user, videos=()):
    return html("__FRONTITY_CONNECT_STATE__",
                {"source": {"data": {"/embed/@luna": {"userInfo": user, "videoList": list(videos)}}}})


USER = {"uniqueId": "luna", "nickname": "Luna", "avatarThumbUrl": "https://cdn/a.jpg",
        "signature": "Pan", "followerCount": 5, "followingCount": 1, "heartCount": "9"}
VIDEOS = [{"id": str(i), "authorUniqueId": "luna", "desc": f"video {i}", "playCount": "10"} for i in range(1, 4)]


def web(pages):
    def opener(request, timeout):
        body = pages.get("embed" if "/embed/" in request.full_url else "perfil")
        if body is None:
            raise URLError("bloqueado")
        return BytesIO(body.encode())
    return opener


class TestPublicHttp(unittest.TestCase):
    def test_embed_gives_avatar_counters_and_videos(self):
        raw = fetch_public("luna", 2, web({"embed": embed(USER, VIDEOS)}))
        self.assertEqual((raw["perfil"]["Nombre"], raw["perfil"]["Avatar"], raw["perfil"]["Me_gusta"]),
                         ("Luna", "https://cdn/a.jpg", 9))
        self.assertEqual([v["Vistas"] for v in raw["videos"]], [10, 10])

    def test_profile_json_and_opengraph_are_the_alternative(self):
        page = html("__UNIVERSAL_DATA_FOR_REHYDRATION__", {"__DEFAULT_SCOPE__": {"webapp.user-detail": {
            "userInfo": {"user": {"uniqueId": "luna", "avatarLarger": "https://cdn/b.jpg"},
                         "stats": {"followerCount": 7}}}}})
        self.assertEqual(fetch_public("luna", 10, web({"perfil": page}))["perfil"]["Seguidores"], 7)
        og = ('<meta property="og:title" content="Luna (@luna) | TikTok">'
              '<meta property="og:image" content="https://cdn/c.jpg">')
        profile = fetch_public("luna", 10, web({"perfil": og}))["perfil"]
        self.assertEqual((profile["Nombre"], profile["Avatar"]), ("Luna", "https://cdn/c.jpg"))

    def test_challenge_private_and_foreign_pages_invent_nothing(self):
        self.assertIsNone(fetch_public("luna", 10, web({"perfil": "<p>Please wait...</p>"}))["perfil"])
        self.assertIsNone(fetch_public("otra", 10, web({"embed": embed(USER)}))["perfil"])
        private = fetch_public("luna", 10, web({"embed": embed({**USER, "privateAccount": True})}))
        self.assertTrue(private["privada"])

    def test_browser_is_only_the_second_attempt(self):
        light = fetch_public("luna", 10, web({"embed": embed(USER, VIDEOS)}))
        browser = Mock()
        self.assertEqual(extract_public_first("luna", 10, http=lambda *a: light, browser=browser), light)
        browser.assert_not_called()

        no_videos = fetch_public("luna", 10, web({"embed": embed(USER)}))
        failing = Mock(side_effect=ImportError())
        self.assertEqual(extract_public_first("luna", 10, http=lambda *a: no_videos, browser=failing), no_videos)


if __name__ == "__main__":
    unittest.main()
