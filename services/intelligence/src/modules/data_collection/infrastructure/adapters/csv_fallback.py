"""Respaldo controlado: la captura CSV más reciente del mismo usuario."""
import logging
from pathlib import Path

from .tiktok_csv_provider import TikTokCsvProvider

logger = logging.getLogger(__name__)


class CsvFallback:

    def __init__(self, root):
        self.root = Path(root)

    def __call__(self, username, max_posts):
        if not self.root.is_dir():
            return None
        prefix = username.casefold() + "_"
        folders = sorted(
            (f for f in self.root.iterdir()
             if f.is_dir() and f.name.casefold().startswith(prefix) and len(f.name) == len(prefix) + 15),
            key=lambda f: f.name[-15:], reverse=True,
        )
        for folder in folders:
            try:
                return TikTokCsvProvider(folder).collect(username, max_posts)
            except (ValueError, OSError, KeyError):
                logger.warning("Captura de respaldo ilegible: %s", folder.name)
        return None
