"""Daily pull: python -m sweep.run [--dry-run] [--backfill]

Fetches news and prices, stores new articles in sources/<published date>.json as unscreened,
and queues their ids in data/pending.json for the Claude routine to screen.
"""
import argparse
import sys
from datetime import date, datetime, timezone
from pathlib import Path

from . import news, price
from .config import ROOT
from .store import dedupe, known_keys, read_json, write_json
from .timeline import refresh_status

BACKFILL_FROM = "2026-11-18"


def main(argv: list[str] | None = None, root: Path = ROOT, today: date | None = None, fetchers=None) -> int:
    ap = argparse.ArgumentParser(prog="sweep.run")
    ap.add_argument("--dry-run", action="store_true", help="fetch and report counts, write nothing")
    ap.add_argument("--backfill", action="store_true", help="one query per outlet, articles since 18 Nov 2026")
    args = ap.parse_args(argv)
    today = today or date.today()
    f = fetchers or {
        "news": lambda per_outlet=False: news.fetch(days=14 if per_outlet else 2, per_outlet=per_outlet),
        "price": price.fetch_closes,
    }
    data, sources = root / "data", root / "sources"

    news_status = "ok"
    try:
        found = f["news"](per_outlet=args.backfill)
    except Exception as e:  # network or feed format; price can still update
        print(f"news fetch failed: {e}")
        found, news_status = [], "failed"
    if args.backfill:
        found = [a for a in found if a["published"] >= BACKFILL_FROM]
    new = dedupe(found, known_keys(sources))
    closes, price_source = f["price"]()

    print(f"news: {news_status}, {len(found)} found, {len(new)} new; price: {price_source}, {len(closes)} closes")
    if args.dry_run:
        return 0

    by_day: dict[str, list[dict]] = {}
    for a in new:
        by_day.setdefault(a["published"][:10], []).append(a)
    for day, arts in by_day.items():
        path = sources / f"{day}.json"
        write_json(path, read_json(path, []) + arts)

    pending = read_json(data / "pending.json", {}).get("ids", [])
    pending += [a["id"] for a in new if a["id"] not in pending]
    if pending:
        write_json(data / "pending.json", {"date": today.isoformat(), "ids": pending})

    if closes:
        write_json(data / "price.json", price.build_price_doc(closes, price_source))
    write_json(data / "timeline.json", refresh_status(read_json(data / "timeline.json", []), today))

    meta = read_json(data / "meta.json", {})
    meta.update(
        last_sweep=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        news=news_status, new_articles=len(new),
        price="ok" if closes else "stale", price_source=price_source,
    )
    if pending:
        meta["screen"] = "pending"
    write_json(data / "meta.json", meta)
    return 1 if news_status == "failed" and not closes else 0


if __name__ == "__main__":
    sys.exit(main())
