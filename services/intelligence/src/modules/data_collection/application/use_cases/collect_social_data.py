from ..ports.social_data_provider import SocialDataProvider
from ...domain.social_profile import CollectionResult


class CollectSocialData:

    def __init__(self, provider: SocialDataProvider):
        self.provider = provider

    def execute(
        self,
        username: str,
        max_posts: int | None = 10
    ) -> CollectionResult:

        username = username.strip().removeprefix("@")

        if not username:
            raise ValueError("El usuario es obligatorio")

        if max_posts is not None and (type(max_posts) is not int or not 1 <= max_posts <= 30):
            raise ValueError("El limite debe estar entre 1 y 30")

        return self.provider.collect(username, max_posts)