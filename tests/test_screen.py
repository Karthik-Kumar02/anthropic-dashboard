import json
from datetime import date

from sweep.apply import apply
from sweep.screen import validate
from sweep.store import read_json, write_json


def test_validate_drops_unknown_ids_bad_tags_and_malformed_items():
    arts = [{"id": "a1"}]
    res = {"articles": [{"id": "a1", "keep": True, "tags": ["index", "made-up"], "why": "x"},
                        {"id": "zz", "keep": True, "tags": [], "why": "y"},
                        "garbage"],
           "brief": [{"text": "ok", "ids": ["a1"]}, {"text": "bad", "ids": ["zz"]},
                     {"text": "no ids", "ids": []}, {"text": "x" * 400, "ids": ["a1"]}],
           "timeline": [{"date": "2026-12-21", "title": "Nasdaq-100", "id": "zz"}]}
    out = validate(res, arts)
    assert out["articles"] == [{"id": "a1", "keep": True, "tags": ["index"], "why": "x"}]
    assert [b["text"] for b in out["brief"]] == ["ok"]
    assert out["timeline"] == []


def test_validate_blanks_why_that_restates_the_headline():
    arts = [{"id": "a1", "title": "Anthropic Stock Snapped Its Losing Streak. The Case to Buy."},
            {"id": "a2", "title": "Low-profile VCs set for $100bn windfall from Anthropic IPO"}]
    res = {"articles": [
        {"id": "a1", "keep": True, "tags": ["analyst"], "why": "ANT snapped its losing streak, the case to buy."},
        {"id": "a2", "keep": True, "tags": ["lockup-insider"], "why": "VC stakes become sellable at lock-up expiry, adding share supply."}]}
    out = {a["id"]: a["why"] for a in validate(res, arts)["articles"]}
    assert out["a1"] == ""
    assert out["a2"].startswith("VC stakes")


def test_validate_survives_non_dict():
    assert validate(["nope"], [{"id": "a1"}]) == {"articles": [], "brief": [], "timeline": []}


def _setup(tmp_path):
    a1 = {"id": "a1", "title": "Anthropic joins index", "link": "https://g/a1", "screened": False, "tags": [], "why": ""}
    a2 = {"id": "a2", "title": "Passing mention", "link": "https://g/a2", "screened": False, "tags": [], "why": ""}
    write_json(tmp_path / "sources" / "2026-11-29.json", [a1, a2])
    write_json(tmp_path / "data" / "pending.json", {"date": "2026-11-29", "ids": ["a1", "a2"]})
    write_json(tmp_path / "data" / "timeline.json", [])
    write_json(tmp_path / "data" / "meta.json", {"screen": "pending"})


def test_apply_updates_sources_brief_timeline_and_clears_pending(tmp_path):
    _setup(tmp_path)
    write_json(tmp_path / "data" / "screen_result.json", {
        "articles": [{"id": "a1", "keep": True, "tags": ["index"], "why": "Index buying"},
                     {"id": "a2", "keep": False, "tags": [], "why": ""}],
        "brief": [{"text": "ANT joins the Nasdaq-100 on 21 Dec.", "ids": ["a1"]}],
        "timeline": [{"date": "2026-12-21", "title": "Joins Nasdaq-100", "id": "a1"}]})
    assert apply(tmp_path, date(2026, 11, 29)) == 0
    src = read_json(tmp_path / "sources" / "2026-11-29.json", None)
    assert [a["id"] for a in src] == ["a1"]
    assert src[0]["screened"] is True and src[0]["tags"] == ["index"] and src[0]["why"] == "Index buying"
    brief = read_json(tmp_path / "data" / "brief.json", None)
    assert brief == {"date": "2026-11-29", "lines": [{"text": "ANT joins the Nasdaq-100 on 21 Dec.", "links": ["https://g/a1"]}]}
    assert read_json(tmp_path / "data" / "timeline.json", None)[0]["origin"] == "auto"
    assert read_json(tmp_path / "data" / "meta.json", None)["screen"] == "ok"
    assert not (tmp_path / "data" / "pending.json").exists()
    assert not (tmp_path / "data" / "screen_result.json").exists()


def test_apply_with_bad_json_keeps_pending(tmp_path):
    _setup(tmp_path)
    (tmp_path / "data" / "screen_result.json").write_text("{not json")
    assert apply(tmp_path, date(2026, 11, 29)) == 1
    assert (tmp_path / "data" / "pending.json").exists()


def test_apply_with_nothing_pending_is_a_no_op(tmp_path):
    assert apply(tmp_path, date(2026, 11, 29)) == 0
