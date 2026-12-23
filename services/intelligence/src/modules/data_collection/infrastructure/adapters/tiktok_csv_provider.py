"""Importación explícita de capturas del prototipo. No realiza consultas de red."""
import csv
import re
from datetime import datetime
from pathlib import Path

from .tiktok_mapper import map_tiktok_result
from .tiktok_preview import number


def records(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream, delimiter=";")


class TikTokCsvProvider:
    def __init__(self, folder):
        self.folder = Path(folder)

    def collect(self, username, max_posts):
        if max_posts is not None and (type(max_posts) is not int or not 1 <= max_posts <= 30):
            raise ValueError("Limite de publicaciones invalido")
        profile, = records(self.folder / "Perfil.csv")
        if profile["Usuario"].casefold() != username.casefold():
            raise ValueError("El CSV pertenece a otro perfil")
        captured = datetime.strptime(self.folder.name[-15:], "%Y%m%d_%H%M%S").astimezone()
        for key in ("Seguidores", "Seguidos", "Publicaciones", "Me_gusta"):
            profile[key] = number(profile.get(key))
        profile["Origen"] = "CSV histórico de TikTok"
        total = profile["Publicaciones"]
        target = total if max_posts is None else (max_posts if total is None else min(total, max_posts))
        videos = {}
        metrics = ("Vistas", "Me_gusta", "Comentarios", "Guardados", "Compartidos")
        path = self.folder / "Videos.csv"
        pattern = re.compile(r"https://www\.tiktok\.com/@" + re.escape(username) + r"/video/[0-9]+", re.I)
        if path.exists() and target != 0:
            for row in records(path):
                url = row["URL"]
                if not pattern.fullmatch(url) or url in videos:
                    continue
                for key in metrics:
                    row[key] = number(row.get(key))
                if all(row[k] is None for k in metrics):
                    continue
                row["Textos"] = []
                videos[url] = row
                if len(videos) == target:
                    break
        comments = self.folder / "Comentarios.csv"
        if comments.exists():
            for row in records(comments):
                if row["URL"] in videos and row["Texto"].strip():
                    videos[row["URL"]]["Textos"].append(row["Texto"])
        complete = len(videos) == target and all(
            all(v[k] is not None for k in metrics)
            and (not v["Comentarios"] or v["Textos"]) for v in videos.values()
        )
        raw = {"perfil": profile, "videos": list(videos.values()),
               "estado": "ok" if complete else "parcial"}
        return map_tiktok_result(raw, max_posts, captured)
