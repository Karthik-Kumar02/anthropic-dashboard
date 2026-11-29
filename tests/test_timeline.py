from datetime import date

from sweep.timeline import merge, refresh_status

BASE = [
    {"date": "2026-11-19", "title": "Trading starts on Nasdaq as ANT", "status": "past", "estimated": False, "link": "", "origin": "seed"},
    {"date": "2026-12-21", "title": "Due to join the Nasdaq-100", "status": "upcoming", "estimated": False, "link": "", "origin": "seed"},
]
ARTS = {"a1": {"link": "https://news.google.com/a1"}}


def test_refresh_status_flips_when_date_passes():
    out = refresh_status([dict(e) for e in BASE], date(2026, 12, 22))
    assert [e["status"] for e in out] == ["past", "past"]
    out = refresh_status([dict(e) for e in BASE], date(2026, 12, 21))
    assert out[1]["status"] == "upcoming"  # milestone day itself is still "upcoming" at 06:30 IST


def test_merge_skips_near_duplicate_same_date():
    p = [{"date": "2026-12-21", "title": "Anthropic joins Nasdaq-100 index", "id": "a1"}]
    assert len(merge(BASE, p, ARTS, date(2026, 11, 29))) == 2


def test_merge_adds_new_auto_entry_sorted_with_link():
    p = [{"date": "2026-12-03", "title": "First quarterly results as a public company", "id": "a1"}]
    out = merge(BASE, p, ARTS, date(2026, 11, 29))
    assert [e["date"] for e in out] == ["2026-11-19", "2026-12-03", "2026-12-21"]
    new = out[1]
    assert new["origin"] == "auto" and new["link"] == "https://news.google.com/a1"
    assert new["status"] == "upcoming" and new["estimated"] is False


def test_merge_ignores_bad_dates():
    p = [{"date": "next week", "title": "Something", "id": "a1"}]
    assert len(merge(BASE, p, ARTS, date(2026, 11, 29))) == 2
