from typing import Protocol

from ...domain.social_profile import CollectionResult


class SocialDataProvider(Protocol):

    def collect(
        self,
        username: str,
        max_posts: int | None
    ) -> CollectionResult:
        ...