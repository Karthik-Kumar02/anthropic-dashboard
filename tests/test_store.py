import json

from sweep.config import load_outlets
from sweep.store import dedupe, known_keys, normalise_title, article_id


def test_normalise_strips_outlet_suffix_and_punctuation():
    assert normalise_title("Anthropic Shares Jump 5%! - Bloomberg") == "anthropic shares jump 5"


def test_normalise_keeps_internal_hyphen_words():
    assert normalise_title("Lock-up looms for Anthropic") == "lock up looms for anthropic"


def test_dedupe_drops_known_and_in_batch_duplicates():
    a = {"title": "Anthropic rallies", "link": "https://x/1"}
    b = {"title": "ANTHROPIC rallies - Reuters", "link": "https://y/2"}
    c = {"title": "Lock-up looms", "link": "https://x/3"}
    out = dedupe([a, b, c], known={"https://x/3"})
    assert [x["title"] for x in out] == ["Anthropic rallies"]


def test_known_keys_reads_titles_and_links(tmp_path):
    (tmp_path / "2026-11-28.json").write_text(json.dumps([{"title": "Old story - WSJ", "link": "https://w/1"}]))
    keys = known_keys(tmp_path)
    assert "old story" in keys and "https://w/1" in keys


def test_article_id_is_stable_across_outlet_suffix():
    assert article_id("Anthropic rallies - Reuters") == article_id("anthropic rallies")
    assert len(article_id("x")) == 12


def test_load_outlets_tiers():
    t = load_outlets()
    assert t["wsj.com"] == 1 and t["bloomberg.com"] == 1 and t["reuters.com"] == 2
