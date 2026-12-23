from typing import Protocol


class PersistenceError(Exception):
    """Fallo al guardar o leer; el mensaje es apto para mostrar al usuario."""


class BusinessNotAllowed(PersistenceError):
    """El negocio no existe, no es del usuario o no registró ese TikTok."""


class AnalysisRepository(Protocol):

    def verify_business(self, negocio_id: str, username: str) -> None:
        ...

    def recent(self, negocio_id: str, username: str, since) -> dict | None:
        """Última extracción en vivo con videos capturada desde `since`, o None."""
        ...

    def save(self, record: dict) -> None:
        """Guarda extracción, videos y perfil en una sola operación."""
        ...
