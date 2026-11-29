import hashlib
import json
import re
from pathlib import Path

_SUFFIX = re.compile(r"\s+[-|]\s+[^-|]{2,40}$")  # trailing " - Bloomberg" / " | Reuters"


def normalise_title(title: str) -> str:
    t = _SUFFIX.sub("", title.strip())
    t = re.sub(r"[^\w\s]", " ", t.lower())
    return re.sub(r"\s+", " ", t).strip()


def article_id(title: str) -> str:
    return hashlib.sha1(normalise_title(title).encode()).hexdigest()[:12]


def read_json(path: Path, default):
    try:
        return json.loads(Path(path).read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def write_json(path: Path, obj) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def known_keys(sources_dir: Path) -> set[str]:
    keys = set()
    for f in Path(sources_dir).glob("*.json"):
        for a in read_json(f, []):
            keys.add(normalise_title(a["title"]))
            keys.add(a["link"])
    return keys


def dedupe(articles: list[dict], known: set[str]) -> list[dict]:
    seen = set(known)
    out = []
    for a in articles:
        t = normalise_title(a["title"])
        if t in seen or a["link"] in seen:
            continue
        seen.update((t, a["link"]))
        out.append(a)
    return out
