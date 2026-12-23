"""Entrada local para probar el caso de uso FLOR-30."""
import argparse
from dataclasses import asdict
from functools import partial
import json
import logging

from modules.data_collection.application.use_cases.collect_social_data import CollectSocialData
from modules.data_collection.infrastructure.adapters.tiktok_csv_provider import TikTokCsvProvider
from modules.data_collection.infrastructure.adapters.tiktok_provider import TikTokProvider
from modules.data_collection.infrastructure.adapters.tiktok_source import extract_tiktok


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("username", nargs="?", help="Omitir para consultar varios perfiles")
    limits = parser.add_mutually_exclusive_group()
    limits.add_argument("--limit", type=int, choices=range(1, 31))
    limits.add_argument("--all", action="store_true", help="Todas las publicaciones públicas accesibles")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--manual", action="store_true")
    mode.add_argument("--csv", metavar="CARPETA")
    args = parser.parse_args()
    if not args.all and args.limit is None and args.username is not None:
        args.limit = 10
    logging.basicConfig(level=logging.INFO)
    if args.csv:
        provider = TikTokCsvProvider(args.csv)
    else:
        provider = TikTokProvider(partial(extract_tiktok, interactive=args.manual or args.username is None))
    use_case = CollectSocialData(provider)
    if args.username is None:
        while True:
            try:
                username = input("Usuario de TikTok (vacío para salir): ").strip()
                if not username:
                    return
                result = use_case.execute(username, args.limit)
                print(json.dumps(asdict(result), default=str, indent=2))
            except (EOFError, KeyboardInterrupt):
                return
            except (ValueError, OSError) as error:
                print(f"No se pudo consultar el perfil. {error}")
    result = use_case.execute(args.username, args.limit)
    print(json.dumps(asdict(result), default=str, indent=2))


if __name__ == "__main__":
    main()
