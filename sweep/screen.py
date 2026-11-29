"""Shape and validation of the screening result the Claude routine writes to data/screen_result.json.

The routine is a model, so its JSON is checked here before anything reaches the page:
unknown ids, unknown tags and malformed items are dropped, never trusted.
"""
from .config import TAGS
from .store import normalise_title

MAX_BRIEF = 5
MAX_TIMELINE = 3
MAX_TEXT = 300

SCHEMA = {
    "articles": [{"id": "str", "keep": "bool", "tags": f"subset of {TAGS}", "why": "str, one line"}],
    "brief": [{"text": "str, max 25 words", "ids": ["article id, at least one"]}],
    "timeline": [{"date": "YYYY-MM-DD", "title": "str", "id": "article id"}],
}


_STOP = {"the", "a", "an", "of", "to", "in", "on", "for", "and", "its", "it", "is", "with", "as", "at", "by", "from"}


def _restates(why: str, title: str) -> bool:
    """A why line whose content words mostly come from the headline adds nothing."""
    words = set(normalise_title(why).split()) - _STOP
    return bool(words) and len(words & set(normalise_title(title).split())) / len(words) >= 0.6


def _ok_str(v) -> bool:
    return isinstance(v, str) and 0 < len(v) <= MAX_TEXT


def validate(result, articles: list[dict]) -> dict:
    out = {"articles": [], "brief": [], "timeline": []}
    if not isinstance(result, dict):
        return out
    known = {a["id"] for a in articles}
    titles = {a["id"]: a.get("title", "") for a in articles}
    for a in result.get("articles") or []:
        if isinstance(a, dict) and a.get("id") in known and isinstance(a.get("keep"), bool):
            tags = [t for t in a.get("tags") or [] if t in TAGS]
            why = a.get("why") if isinstance(a.get("why"), str) else ""
            if _restates(why, titles[a["id"]]):
                why = ""
            out["articles"].append({"id": a["id"], "keep": a["keep"], "tags": tags, "why": why[:MAX_TEXT]})
    for b in result.get("brief") or []:
        ids = b.get("ids") if isinstance(b, dict) else None
        if _ok_str(b.get("text") if isinstance(b, dict) else None) and isinstance(ids, list) and ids \
                and all(i in known for i in ids):
            out["brief"].append({"text": b["text"], "ids": ids})
    for t in result.get("timeline") or []:
        if isinstance(t, dict) and t.get("id") in known and _ok_str(t.get("title")) and isinstance(t.get("date"), str):
            out["timeline"].append({"date": t["date"], "title": t["title"], "id": t["id"]})
    out["brief"] = out["brief"][:MAX_BRIEF]
    out["timeline"] = out["timeline"][:MAX_TIMELINE]
    return out
