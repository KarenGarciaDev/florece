from datetime import datetime, timezone

from .tiktok_mapper import map_tiktok_result
from .tiktok_source import extract_tiktok


class TikTokProvider:

    def __init__(self, extractor=extract_tiktok):
        self.extractor = extractor

    def collect(self, username, max_posts):

        raw_data = self.extractor(
            username,
            max_posts
        )

        return map_tiktok_result(
            raw_data,
            requested_posts=max_posts,
            collected_at=datetime.now(timezone.utc)
        )