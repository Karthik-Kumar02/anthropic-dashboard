"""Apply the routine's screening result: python -m sweep.apply

Reads data/pending.json and data/screen_result.json, validates, updates sources/,
data/brief.json, data/timeline.json and data/meta.json, then removes both input files.
"""
import json
import sys
from datetime import date
from pathlib import Path

from .config import ROOT
from .screen import validate
from .store import read_json, write_json
from .timeline import merge


def apply(root: Path = ROOT, today: date | None = None) -> int:
    today = today or date.today()
    data = root / "data"
    pending = read_json(data / "pending.json", None)
    if not pending or not pending.get("ids"):
        print("Nothing pending.")
        return 0
    try:
        raw = json.loads((data / "screen_result.json").read_text())
    except (FileNotFoundError, json.JSONDecodeError) as e:
        print(f"screen_result.json missing or invalid: {e}")
        return 1

    ids = set(pending["ids"])
    files = {f: read_json(f, []) for f in sorted((root / "sources").glob("*.json"))}
    by_id = {a["id"]: a for arts in files.values() for a in arts if a["id"] in ids}
    result = validate(raw, list(by_id.values()))
    verdicts = {a["id"]: a for a in result["articles"]}

    for f, arts in files.items():
        if not any(a["id"] in ids for a in arts):
            continue
        kept = []
        for a in arts:
            v = verdicts.get(a["id"])
            if v and not v["keep"]:
                continue  # screened out as not relevant
            if v:
                a.update(tags=v["tags"], why=v["why"], screened=True)
            kept.append(a)
        write_json(f, kept)

    if result["brief"]:
        write_json(data / "brief.json", {"date": today.isoformat(), "lines": [
            {"text": b["text"], "links": [by_id[i]["link"] for i in b["ids"]]} for b in result["brief"]]})
    write_json(data / "timeline.json",
               merge(read_json(data / "timeline.json", []), result["timeline"], by_id, today))
    meta = read_json(data / "meta.json", {})
    meta.update(screen="ok", screened_at=today.isoformat(), screened_articles=len(verdicts))
    write_json(data / "meta.json", meta)
    (data / "pending.json").unlink()
    (data / "screen_result.json").unlink()
    print(f"Applied: {len(verdicts)} articles screened, {len(result['brief'])} brief lines.")
    return 0


if __name__ == "__main__":
    sys.exit(apply())
