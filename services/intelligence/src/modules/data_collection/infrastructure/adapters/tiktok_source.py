import json
import re


class VerificationRequired(Exception):
    pass


class AccessUnavailable(Exception):
    pass


def read_detail(page, url, detail):

    response = page.goto(
        url,
        wait_until="domcontentloaded",
        timeout=30000
    )

    if response and response.status >= 400:
        raise AccessUnavailable()

    if page.locator(
        '#captcha_container:visible, '
        'iframe[src*="captcha"]:visible, '
        '.captcha_verify_container:visible'
    ).count():
        raise VerificationRequired()

    body = page.locator("body").inner_text(timeout=3000)

    if re.search(
        r"verify you are human|drag the slider|verifica que eres humano",
        body,
        re.I
    ):
        raise VerificationRequired()

    raw = page.locator(
        "#__UNIVERSAL_DATA_FOR_REHYDRATION__"
    ).text_content(timeout=5000)

    data = json.loads(raw or "{}")

    return data.get("__DEFAULT_SCOPE__", {}).get(
        f"webapp.{detail}-detail", {}
    )


def number(value):
    if isinstance(value, (int, str)) and str(value).isdigit():
        return int(value)

    return None


def extract_tiktok(username, max_posts):

    from playwright.sync_api import sync_playwright, Error

    if not re.fullmatch(r"[a-zA-Z0-9_.]{1,24}", username):
        raise ValueError("Usuario de TikTok invalido")

    result = {
        "estado": "no_disponible",
        "perfil": None,
        "videos": []
    }

    try:
        with sync_playwright() as playwright:

            browser = playwright.chromium.launch(
                channel="chrome",
                headless=True
            )

            try:
                page = browser.new_page()

                detail = read_detail(
                    page,
                    f"https://www.tiktok.com/@{username}",
                    "user"
                )

                info = detail.get("userInfo", {})
                user = info.get("user", {})
                stats = info.get("stats", {})

                if user.get("uniqueId", "").lower() != username.lower():
                    return result

                if user.get("privateAccount"):
                    return result

                result["perfil"] = {
                    "Usuario": username,
                    "Seguidores": number(stats.get("followerCount")),
                    "Publicaciones": number(stats.get("videoCount")),
                    "Me_gusta": number(stats.get("heartCount")),
                    "Origen": "Perfil publico de TikTok"
                }

                links = page.locator(
                    'a[href*="/video/"]'
                ).evaluate_all(
                    "elements => elements.map(a => a.href.split('?')[0])"
                )

                pattern = (
                    r"https://www.tiktok.com/@"
                    + re.escape(username)
                    + r"/video/[0-9]+"
                )

                links = list(dict.fromkeys(
                    url for url in links
                    if re.fullmatch(pattern, url, re.I)
                ))

                total_posts = result["perfil"]["Publicaciones"]

                target = (
                    min(max_posts, total_posts)
                    if total_posts is not None
                    else max_posts
                )

                for url in links[:target]:

                    detail = read_detail(page, url, "video")

                    item = detail.get(
                        "itemInfo", {}
                    ).get("itemStruct", {})

                    if str(item.get("id")) != url.split("/")[-1]:
                        continue

                    stats = {
                        **(item.get("stats") or {}),
                        **(item.get("statsV2") or {})
                    }

                    result["videos"].append({
                        "URL": url,
                        "Descripcion": item.get("desc", ""),
                        "Vistas": number(stats.get("playCount")),
                        "Me_gusta": number(stats.get("diggCount")),
                        "Comentarios": number(stats.get("commentCount")),
                        "Guardados": number(stats.get("collectCount")),
                        "Compartidos": number(stats.get("shareCount"))
                    })

                complete = all(
                    video[key] is not None
                    for video in result["videos"]
                    for key in (
                        "Vistas", "Me_gusta", "Comentarios",
                        "Guardados", "Compartidos"
                    )
                )

                result["estado"] = (
                    "ok"
                    if len(result["videos"]) == target and complete
                    else "parcial"
                )

            finally:
                browser.close()

    except VerificationRequired:
        result["estado"] = "verification_required"

    except (Error, ValueError, AccessUnavailable):
        result["estado"] = (
            "parcial" if result["perfil"] else "no_disponible"
        )

    return result