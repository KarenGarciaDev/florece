import unittest
from datetime import datetime, timezone

from modules.data_collection.application.use_cases.collect_social_data import (
    CollectSocialData
)
from modules.data_collection.domain.social_profile import (
    SocialProfile,
    CollectionResult
)


class FakeProvider:

    def collect(self, username, max_posts):
        return CollectionResult(
            profile=SocialProfile(
                platform="tiktok",
                username=username,
                followers=100,
                total_posts=0,
                profile_likes=50
            ),
            publications=(),
            status="completed",
            collected_at=datetime.now(timezone.utc),
            requested_posts=max_posts,
            source="Datos simulados de prueba"
        )


class TestCollectSocialData(unittest.TestCase):

    def test_collect_profile(self):
        use_case = CollectSocialData(FakeProvider())
        result = use_case.execute("@minegocio")

        self.assertEqual(
            result.profile.username,
            "minegocio"
        )

    def test_invalid_username(self):
        use_case = CollectSocialData(FakeProvider())

        with self.assertRaises(ValueError):
            use_case.execute("")

    def test_invalid_limit(self):
        use_case = CollectSocialData(FakeProvider())

        with self.assertRaises(ValueError):
            use_case.execute("minegocio", 100)


if __name__ == "__main__":
    unittest.main()