from dataclasses import dataclass


@dataclass(frozen=True)
class PublicationMetrics:
    views: int | None
    likes: int | None
    comments: int | None
    saves: int | None
    shares: int | None

    def __post_init__(self):
        for value in (
            self.views,
            self.likes,
            self.comments,
            self.saves,
            self.shares
        ):
            if value is not None:
                if type(value) is not int or value < 0:
                    raise ValueError("Metrica invalida")

    @property
    def interactions(self):
        values = (
            self.likes,
            self.comments,
            self.saves,
            self.shares
        )

        if None in values:
            return None

        return sum(values)

    @property
    def engagement_rate(self):
        if not self.views or self.interactions is None:
            return None

        return round(
            self.interactions / self.views * 100,
            2
        )


@dataclass(frozen=True)
class Publication:
    publication_id: str
    platform: str
    description: str
    url: str
    metrics: PublicationMetrics
    hashtags: tuple[str, ...] = ()
    comment_texts: tuple[str, ...] = ()
