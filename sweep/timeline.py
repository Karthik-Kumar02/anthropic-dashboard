from datetime import date

from .store import normalise_title


def refresh_status(entries: list[dict], today: date) -> list[dict]:
    for e in entries:
        e["status"] = "past" if e["date"] < today.isoformat() else "upcoming"
    return entries


_STOP = {"anthropic", "the", "to", "a", "of", "as", "and", "in", "on", "for"}


def _similar(a: str, b: str) -> bool:
    """Same-date entries sharing 2+ meaningful words are treated as the same milestone."""
    shared = set(normalise_title(a).split()) & set(normalise_title(b).split())
    return len(shared - _STOP) >= 2


def merge(entries: list[dict], proposals: list[dict], articles_by_id: dict[str, dict], today: date) -> list[dict]:
    out = [dict(e) for e in entries]
    for p in proposals:
        try:
            date.fromisoformat(p["date"])
        except (KeyError, TypeError, ValueError):
            continue
        if any(e["date"] == p["date"] and _similar(e["title"], p["title"]) for e in out):
            continue
        out.append({
            "date": p["date"], "title": p["title"], "status": "upcoming", "estimated": False,
            "link": articles_by_id.get(p.get("id"), {}).get("link", ""), "origin": "auto",
        })
    return refresh_status(sorted(out, key=lambda e: e["date"]), today)
