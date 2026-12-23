"""Estimación ORIENTATIVA del perfil Big Five; no es un test psicométrico.

Las señales viven en shared/big-five.json, compartidas con la app TypeScript.
"""
import json
import re
import unicodedata
from pathlib import Path

_RULES = json.loads((Path(__file__).resolve().parents[6] / "shared" / "big-five.json").read_text(encoding="utf-8"))
MIN_TEXTS = _RULES["textosMinimos"]
SIGNALS = {trait: re.compile(pattern) for trait, pattern in _RULES["senales"].items()}


def _normalize(text):
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in decomposed if not "\u0300" <= c <= "\u036f")


def estimate_big_five(texts):
    """Devuelve {rasgo: 0-100} o None si no hay textos suficientes."""
    clean = [_normalize(t) for t in texts if t and t.strip()]
    if len(clean) < MIN_TEXTS:
        return None
    # int(x + 0.5) redondea igual que Math.round en la app.
    return {
        trait: int(100 * sum(bool(rx.search(t)) for t in clean) / len(clean) + 0.5)
        for trait, rx in SIGNALS.items()
    }
