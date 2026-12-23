from dataclasses import dataclass
from datetime import datetime
from typing import Literal

from .publication import Publication


@dataclass(frozen=True)
class SocialProfile:
    platform: str
    username: str
    followers: int | None
    total_posts: int | None
    profile_likes: int | None
    following: int | None = None
    biography: str | None = None
    display_name: str | None = None
    avatar_url: str | None = None


@dataclass(frozen=True)
class CollectionResult:
    profile: SocialProfile | None
    publications: tuple[Publication, ...]
    status: Literal[
        "completed",
        "partial",
        "verification_required",
        "unavailable"
    ]
    collected_at: datetime
    requested_posts: int | None
    source: str
    verification_pending: bool = False
    discovered_urls: tuple[str, ...] = ()
    interruption_reason: str | None = None
