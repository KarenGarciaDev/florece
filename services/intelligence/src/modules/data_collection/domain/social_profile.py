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
    requested_posts: int
    source: str