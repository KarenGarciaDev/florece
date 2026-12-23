from dataclasses import dataclass
from typing import Callable
from time import monotonic, sleep
import json
import re
import logging
from urllib.parse import urlsplit

from .tiktok_preview import number, parse_preview, merge_records


logger = logging.getLogger(__name__)

# Extracción responsable: volumen acotado, pausas y esperas cortas.
MAX_COMMENTS = 10
PAUSE_SECONDS = 1.5
NAVIGATION_TIMEOUT_MS = 15000


class VerificationRequired(Exception):
    pass


class AccessUnavailable(Exception):
    pass


def verification_present(page):

    if page.locator(
        '#captcha_container:visible, '
        '[id*="captcha-verify"]:visible, '
        'iframe[src*="captcha"]:visible, '
        '.captcha_verify_container:visible'
    ).count():
        return True

    body = page.locator("body").inner_text(timeout=3000)

    return bool(re.search(
        r"verify you are human|drag the slider|"
        r"verifica que eres humano|arrastra el deslizador",
        body,
        re.I
    ))


def window_state(page, state):
    from playwright.sync_api import Error

    try:
        session = page.context.new_cdp_session(page)
        try:
            window_id = session.send("Browser.getWindowForTarget")["windowId"]
            session.send("Browser.setWindowBounds", {
                "windowId": window_id, "bounds": {"windowState": state}
            })
        finally:
            session.detach()
    except Error:
        logger.info("El navegador no admite cambiar la ventana")


@dataclass(frozen=True)
class ManualVerification:
    notify: Callable[[str], None]
    timeout: int = 120


def check_verification(page, interactive=False):
    from playwright.sync_api import Error

    if not verification_present(page):
        return False
    if not interactive:
        raise VerificationRequired()

    options = interactive if isinstance(interactive, ManualVerification) else ManualVerification(logger.info)
    logger.warning("Completa el CAPTCHA en Chrome en %s segundos", options.timeout)
    deadline = monotonic() + options.timeout
    options.notify("waiting_for_verification")
    try:
        window_state(page, "normal")
        page.bring_to_front()
        while monotonic() < deadline:
            page.wait_for_timeout(1000)
            if page.is_closed():
                break
            if not verification_present(page):
                window_state(page, "minimized")
                options.notify("resuming")
                return True
    except Error as exc:
        options.notify("verification_interrupted")
        raise VerificationRequired() from exc
    options.notify("verification_interrupted" if page.is_closed() else "verification_timeout")
    raise VerificationRequired()


def navigate(page, url):
    from playwright.sync_api import Error

    codes = []

    def observe(response):
        if response.request.is_navigation_request() and response.frame == page.main_frame:
            codes.append(response.status)
            logger.info("Documento %s HTTP %s", url, response.status)

    page.on("response", observe)
    try:
        response = page.goto(url, wait_until="domcontentloaded", timeout=NAVIGATION_TIMEOUT_MS)
    except Error as exc:
        logger.warning("Navegación %s HTTP %s: %s", url, codes or "sin respuesta",
                       str(exc).splitlines()[0].split(" at https:")[0])
        if codes and codes[-1] in (401, 403, 429, 502, 503, 504):
            raise AccessUnavailable(str(codes[-1])) from exc
        raise
    finally:
        page.remove_listener("response", observe)
    if response is None or response.status >= 400:
        status = response.status if response else "sin respuesta"
        logger.warning("Documento %s HTTP %s", url, status)
        raise AccessUnavailable(str(status))


def read_detail(page, url, detail, interactive=False):
    from playwright.sync_api import Error

    navigate(page, url)
    if detail != "user":
        check_verification(page, interactive)

    try:

        raw = page.locator(
            "#__UNIVERSAL_DATA_FOR_REHYDRATION__"
        ).text_content(timeout=10000)

    except Error:

        if verification_present(page):

            check_verification(page, interactive)

            raw = page.locator(
                "#__UNIVERSAL_DATA_FOR_REHYDRATION__"
            ).text_content(timeout=10000)

        else:
            raise

    if detail != "user" and check_verification(page, interactive):
        raw = page.locator("#__UNIVERSAL_DATA_FOR_REHYDRATION__").text_content(timeout=10000)

    current = urlsplit(page.url)
    expected = urlsplit(url)

    if (
        current.hostname != expected.hostname
        or current.path.rstrip("/").lower()
        != expected.path.rstrip("/").lower()
    ):
        raise AccessUnavailable("Pagina solicitada no disponible")

    try:
        data = json.loads(raw or "{}")
    except json.JSONDecodeError:
        logger.warning("JSON incompleto en %s", url)
        page.wait_for_timeout(1000)
        check_verification(page, interactive)
        if page.url.split("?")[0].rstrip("/") != url:
            raise AccessUnavailable("Redirección inesperada")
        raw = page.locator("#__UNIVERSAL_DATA_FOR_REHYDRATION__").text_content(timeout=3000)
        data = json.loads(raw or "{}")

    return data.get("__DEFAULT_SCOPE__", {}).get(
        f"webapp.{detail}-detail", {}
    )


def collect_links(page, username, limit, interactive=False):

    from playwright.sync_api import Error

    if limit == 0:
        return []

    check_verification(page, interactive)
    selector = 'a[href*="/video/"]'

    try:

        page.locator(selector).first.wait_for(
            state="attached",
            timeout=10000
        )

    except Error:

        if verification_present(page):

            check_verification(page, interactive)

            page.locator(selector).first.wait_for(
                state="attached",
                timeout=10000
            )

        else:
            return []

    pattern = (
        r"/@"
        + re.escape(username)
        + r"/video/[0-9]+/?"
    )

    found = {}

    # Desplazamiento limitado por el perfil accesible.

    idle = 0
    while idle < 4:
        before = len(found)

        check_verification(page, interactive)

        links = page.locator(selector).evaluate_all(
            "elements => elements.map(a => a.href)"
        )

        for url in links:

            parsed = urlsplit(url)

            if (
                parsed.scheme == "https"
                and parsed.hostname == "www.tiktok.com"
                and re.fullmatch(pattern, parsed.path, re.I)
            ):

                clean_url = (
                    "https://www.tiktok.com"
                    + f"/@{username}/video/{parsed.path.rstrip('/').split('/')[-1]}"
                )

                found[clean_url] = True

                if limit is not None and len(found) >= limit:
                    return list(found)

        idle = idle + 1 if len(found) == before else 0
        if idle < 4:

            page.evaluate("window.scrollBy(0, 900)")
            page.wait_for_timeout(1000)

    return list(found)


def visible_comments(page, count, interactive=False):
    from playwright.sync_api import Error

    if count == 0:
        return []
    texts = []
    try:
        comments = page.locator('[data-e2e="comment-level-1"]:visible')
        button = page.locator('[data-e2e="comment-icon"]:visible').first
        if not comments.count():
            check_verification(page, interactive)
            button.click(timeout=3000)
        for _ in range(5):
            page.wait_for_timeout(1000)
            check_verification(page, interactive)
            current = [t.strip() for t in comments.all_inner_texts() if t.strip()]
            if current and len(current) <= len(texts):
                break
            texts = current[:MAX_COMMENTS]
            if len(texts) >= min(count or MAX_COMMENTS, MAX_COMMENTS):
                break
            if texts:
                comments.last.scroll_into_view_if_needed(timeout=1500)
    except Error:
        if not page.is_closed():
            check_verification(page, interactive)
        logger.info("Comentarios no accesibles")
    return texts


def read_publication(tab, url, interactive):
    """Reintentar solo lecturas truncadas y fallos transitorios identificados."""
    from playwright.sync_api import TimeoutError as NavigationTimeout

    try:
        return read_detail(tab, url, "video", interactive)
    except AccessUnavailable as exc:
        if str(exc) not in ("502", "503", "504"):
            raise
    except (NavigationTimeout, json.JSONDecodeError):
        pass
    if tab.is_closed():
        raise AccessUnavailable("Pestaña cerrada")
    check_verification(tab, interactive)
    logger.info("Segundo intento por fallo transitorio: %s", url)
    tab.wait_for_timeout(1500)
    return read_detail(tab, url, "video", interactive)


def publications(context, links, username, interactive):
    from playwright.sync_api import Error

    for position, url in enumerate(links):
        if position:
            sleep(PAUSE_SECONDS)
        tab = context.new_page()
        try:
            detail = read_publication(tab, url, interactive)
            item = (detail.get("itemInfo") or {}).get("itemStruct") or {}
            author = item.get("author") or {}
            if (str(item.get("id")) != url.split("/")[-1]
                    or not isinstance(author, dict)
                    or (author.get("uniqueId") or "").lower() != username.lower()):
                logger.warning("Video o autor sin confirmar: %s", url)
                continue
            stats = {**(item.get("stats") or {}), **(item.get("statsV2") or {})}
            count = number(stats.get("commentCount"))
            record = {
                "URL": url,
                "Descripcion": item.get("desc") or "",
                "Vistas": number(stats.get("playCount")),
                "Me_gusta": number(stats.get("diggCount")),
                "Comentarios": count,
                "Guardados": number(stats.get("collectCount")),
                "Compartidos": number(stats.get("shareCount")),
                "Textos": []
            }
            try:
                record["Textos"] = visible_comments(tab, count, interactive)
            except (VerificationRequired, Error):
                yield record
                raise
            yield record
        except AccessUnavailable as exc:
            if str(exc) in ("401", "403", "429"):
                raise
            logger.warning("Publicación no disponible: %s", url)
        except (Error, ValueError) as exc:
            logger.warning("Error en publicación %s (%s)", url, type(exc).__name__)
        finally:
            if not tab.is_closed():
                tab.close()


def read_preview(context, username, interactive):
    from playwright.sync_api import Error

    tab = context.new_page()
    try:
        navigate(tab, f"https://www.tiktok.com/embed/@{username}")
        check_verification(tab, interactive)
        raw = tab.locator("#__FRONTITY_CONNECT_STATE__").text_content(timeout=5000)
        return parse_preview(json.loads(raw or "{}"), username)
    except AccessUnavailable as exc:
        if str(exc) in ("401", "403", "429"):
            raise
    except (Error, ValueError):
        logger.info("Vista pública no disponible")
    finally:
        if not tab.is_closed():
            tab.close()
    return {}


def extract_tiktok(username, max_posts, interactive=False):

    from playwright.sync_api import sync_playwright, Error

    if not re.fullmatch(r"[a-zA-Z0-9_.]{1,24}", username):
        raise ValueError("Usuario de TikTok invalido")

    if username.endswith("."):
        raise ValueError("Usuario de TikTok invalido")

    if max_posts is not None and (type(max_posts) is not int or not 1 <= max_posts <= 30):
        raise ValueError("Limite de publicaciones invalido")

    result = {
        "estado": "no_disponible",
        "perfil": None,
        "videos": []
    }

    try:

        with sync_playwright() as playwright:

            browser = playwright.chromium.launch(
                channel="chrome",
                headless=not interactive,
                args=["--start-minimized"] if interactive else []
            )

            try:

                context = browser.new_context()
                page = context.new_page()

                if interactive:
                    window_state(page, "minimized")
                detail = read_detail(
                    page,
                    f"https://www.tiktok.com/@{username}",
                    "user",
                    interactive
                )

                info = detail.get("userInfo", {})
                user = info.get("user", {})

                stats = {
                    **(info.get("stats") or {}),
                    **(info.get("statsV2") or {})
                }

                if user.get("uniqueId", "").lower() != username.lower():
                    return result

                if user.get("privateAccount"):
                    return result

                result["perfil"] = {
                    "Usuario": username,
                    "Nombre": user.get("nickname"),
                    "Avatar": user.get("avatarLarger") or user.get("avatarThumb"),
                    "Biografía": user.get("signature"),
                    "Seguidores": number(
                        stats.get("followerCount")
                    ),
                    "Seguidos": number(
                        stats.get("followingCount")
                    ),
                    "Publicaciones": number(
                        stats.get("videoCount")
                    ),
                    "Me_gusta": number(
                        stats.get("heartCount", stats.get("heart"))
                    ),
                    "Origen": "Perfil publico de TikTok"
                }

                total_posts = result["perfil"]["Publicaciones"]

                target = total_posts if max_posts is None else max_posts
                if total_posts is not None:
                    target = min(target, total_posts)

                preview = {}
                if target != 0:
                    check_verification(page, interactive)
                    preview = read_preview(context, username, interactive)
                records = {}
                if preview:
                    result["perfil"]["Origen"] = "Perfil y vista pública de TikTok"
                    records = dict(list(preview.items())[:target])
                    result["videos"] = list(records.values())
                    result["discovered_urls"] = list(records)

                links = collect_links(page, username, target, interactive)
                links = list(dict.fromkeys([*links, *preview]))[:target]
                result["discovered_urls"] = links
                records = {url: preview[url] for url in links if url in preview}
                result["videos"] = list(records.values())
                if target != 0 and not links:

                    logger.warning(
                        "No se encontraron enlaces accesibles "
                        "de publicaciones."
                    )

                if interactive and links:
                    window_state(page, 'minimized')

                positions = {url: i for i, url in enumerate(links, 1)}
                try:
                    for record in publications(context, links, username, interactive):
                        url = record["URL"]
                        records[url] = merge_records(records.get(url, {}), record)
                        logger.info("Publicación %d de %d", positions[url], len(links))
                finally:
                    result["videos"] = [records[url] for url in links if url in records]

                complete = all(

                    video.get(key) is not None

                    for video in result["videos"]

                    for key in (
                        "Vistas",
                        "Me_gusta",
                        "Comentarios",
                        "Guardados",
                        "Compartidos"
                    )
                )

                result["estado"] = (
                    "ok"
                    if len(result["videos"]) == target and complete
                    and all(v["Textos"] or not v["Comentarios"] for v in result["videos"])
                    else "parcial"
                )

            finally:

                if browser.is_connected():
                    browser.close()

    except VerificationRequired:

        result["estado"] = "parcial" if result["perfil"] else "verification_required"
        result["verification_pending"] = True
        logger.warning("Verificación pendiente")

    except (Error, ValueError, AccessUnavailable) as error:
        reasons = {
            "401": ("authentication_required", "TikTok requiere autenticación"),
            "403": ("access_denied", "TikTok denegó el acceso"),
            "429": ("rate_limited", "TikTok limitó las solicitudes"),
        }
        code = str(error) if isinstance(error, AccessUnavailable) else None
        if code in reasons:
            reason, message = reasons[code]
            result["interruption_reason"] = reason
            logger.warning("%s (HTTP %s). %d enlaces encontrados, %d publicaciones leídas.",
                           message, code, len(result.get("discovered_urls", [])),
                           len(result["videos"]))
        else:
            result["interruption_reason"] = "collection_failed"
            logger.warning("Extracción interrumpida (%s)", type(error).__name__)
            logger.debug("Detalle de la interrupción", exc_info=True)

        result["estado"] = (
            "parcial"
            if result["perfil"]
            else "no_disponible"
        )

    return result
