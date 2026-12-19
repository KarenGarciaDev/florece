import unittest
from datetime import datetime, timezone

from modules.data_collection.infrastructure.adapters.tiktok_mapper import (
    map_tiktok_result
)


class TestTikTokMapper(unittest.TestCase):

    def test_map_publication(self):

        raw = {
            "estado": "ok",
            "perfil": {
                "Usuario": "minegocio",
                "Seguidores": 100,
                "Publicaciones": 1,
                "Me_gusta": 44
            },
            "videos": [
                {
                    "URL": "https://www.tiktok.com/@minegocio/video/123",
                    "Descripcion": "Promocion de productos",
                    "Vistas": 1435,
                    "Me_gusta": 44,
                    "Comentarios": 0,
                    "Guardados": 0,
                    "Compartidos": 2
                }
            ]
        }

        result = map_tiktok_result(
            raw,
            requested_posts=1,
            collected_at=datetime.now(timezone.utc)
        )

        self.assertEqual(result.profile.username, "minegocio")
        self.assertEqual(result.publications[0].metrics.interactions, 46)
        self.assertEqual(result.status, "completed")

    def test_unavailable_profile(self):

        result = map_tiktok_result(
            {"estado": "no_disponible"},
            requested_posts=10,
            collected_at=datetime.now(timezone.utc)
        )

        self.assertIsNone(result.profile)
        self.assertEqual(result.status, "unavailable")


if __name__ == "__main__":
    unittest.main()