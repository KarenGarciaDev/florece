import unittest

from modules.data_collection.application.use_cases.collect_social_data import CollectSocialData
from modules.data_collection.infrastructure.adapters.tiktok_provider import TikTokProvider


class TestTikTokProvider(unittest.TestCase):

    def test_provider_integration(self):

        def fake_extractor(username, max_posts):
            return {
                "estado": "ok",
                "perfil": {
                    "Usuario": username,
                    "Seguidores": 100,
                    "Publicaciones": 0,
                    "Me_gusta": 50
                },
                "videos": []
            }

        provider = TikTokProvider(fake_extractor)
        use_case = CollectSocialData(provider)

        result = use_case.execute("@minegocio", 10)

        self.assertEqual(result.profile.username, "minegocio")
        self.assertEqual(result.profile.followers, 100)
        self.assertEqual(result.status, "completed")


if __name__ == "__main__":
    unittest.main()