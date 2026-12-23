"""Conversión de los datos públicos incrustados sin dependencias del navegador."""

def number(value):

    if type(value) is int and value >= 0:
        return value

    if isinstance(value, str) and value.isdecimal():
        return int(value)

    return None


def parse_preview(data, username):
    routes = data.get("source", {}).get("data", {})
    records = {}
    for route, payload in routes.items():
        if route.rstrip("/").casefold() != f"/embed/@{username}".casefold():
            continue
        user = payload.get("userInfo") or {}
        if user.get("privateAccount") or user.get("uniqueId", "").casefold() != username.casefold():
            continue
        for item in payload.get("videoList") or ():
            identifier = str(item.get("id", ""))
            if not identifier.isdecimal() or item.get("privateItem"):
                continue
            if (item.get("authorUniqueId") or "").casefold() != username.casefold():
                continue
            url = f"https://www.tiktok.com/@{username}/video/{identifier}"
            records[url] = {"URL": url, "Descripcion": item.get("desc") or "",
                            "Vistas": number(item.get("playCount"))}
    return records


def merge_records(preview, detail):
    merged = dict(preview)
    for key, value in detail.items():
        if value is not None and value != "":
            merged[key] = value
    return merged
