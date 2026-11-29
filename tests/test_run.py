from datetime import date

from sweep.run import main
from sweep.store import read_json, write_json

TODAY = date(2026, 11, 29)
CLOSES = [{"date": "2026-11-19", "close": 97.17}, {"date": "2026-11-20", "close": 88.91}]


def art(i, title, published="2026-11-28T15:00:00Z"):
    return {"id": i, "title": title, "link": f"https://g/{i}", "outlet": "WSJ", "domain": "wsj.com", "tier": 1,
            "published": published, "snippet": "", "tags": [], "why": "", "screened": False}


def fx(news=None, closes=CLOSES, news_error=False):
    def fetch_news(per_outlet=False):
        if news_error:
            raise OSError("down")
        return list(news or [])
    return {"news": fetch_news, "price": lambda: (list(closes), "yahoo" if closes else "none")}


def seed(root):
    write_json(root / "data" / "timeline.json", [])


def test_happy_path_writes_sources_pending_price_meta(tmp_path):
    seed(tmp_path)
    assert main([], tmp_path, TODAY, fx([art("a1", "Anthropic rallies")])) == 0
    assert [a["id"] for a in read_json(tmp_path / "sources" / "2026-11-28.json", [])] == ["a1"]
    assert read_json(tmp_path / "data" / "pending.json", None) == {"date": "2026-11-29", "ids": ["a1"]}
    assert read_json(tmp_path / "data" / "price.json", None)["last_close"]["close"] == 88.91
    meta = read_json(tmp_path / "data" / "meta.json", None)
    assert meta["news"] == "ok" and meta["new_articles"] == 1 and meta["screen"] == "pending" and meta["price"] == "ok"


def test_second_sweep_dedupes_and_keeps_unscreened_pending(tmp_path):
    seed(tmp_path)
    main([], tmp_path, TODAY, fx([art("a1", "Anthropic rallies")]))
    main([], tmp_path, TODAY, fx([art("a1", "Anthropic rallies - WSJ"), art("a2", "Lock-up looms")]))
    assert read_json(tmp_path / "data" / "pending.json", None)["ids"] == ["a1", "a2"]
    assert len(read_json(tmp_path / "sources" / "2026-11-28.json", [])) == 2


def test_empty_news_writes_no_sources_and_no_pending(tmp_path):
    seed(tmp_path)
    main([], tmp_path, TODAY, fx([]))
    assert not list((tmp_path / "sources").glob("*.json")) if (tmp_path / "sources").exists() else True
    assert not (tmp_path / "data" / "pending.json").exists()
    assert read_json(tmp_path / "data" / "meta.json", None)["new_articles"] == 0


def test_price_failure_keeps_old_price_and_marks_stale(tmp_path):
    seed(tmp_path)
    write_json(tmp_path / "data" / "price.json", {"last_close": {"date": "2026-11-20", "close": 88.91}})
    main([], tmp_path, TODAY, fx([], closes=[]))
    assert read_json(tmp_path / "data" / "price.json", None)["last_close"]["close"] == 88.91
    assert read_json(tmp_path / "data" / "meta.json", None)["price"] == "stale"


def test_news_failure_still_updates_price(tmp_path):
    seed(tmp_path)
    assert main([], tmp_path, TODAY, fx(news_error=True)) == 0
    assert read_json(tmp_path / "data" / "meta.json", None)["news"] == "failed"
    assert (tmp_path / "data" / "price.json").exists()


def test_both_failing_returns_1(tmp_path):
    seed(tmp_path)
    assert main([], tmp_path, TODAY, fx(news_error=True, closes=[])) == 1


def test_backfill_drops_pre_ipo_articles(tmp_path):
    seed(tmp_path)
    main(["--backfill"], tmp_path, TODAY, fx([art("a1", "Old", "2026-11-15T08:00:00Z"), art("a2", "New", "2026-11-19T08:00:00Z")]))
    assert read_json(tmp_path / "data" / "pending.json", None)["ids"] == ["a2"]


def test_dry_run_writes_nothing(tmp_path):
    seed(tmp_path)
    main(["--dry-run"], tmp_path, TODAY, fx([art("a1", "Anthropic rallies")]))
    assert not (tmp_path / "data" / "meta.json").exists() and not (tmp_path / "sources").exists()
