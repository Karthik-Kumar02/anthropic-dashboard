from pathlib import Path
from urllib.parse import unquote

from sweep.config import load_outlets
from sweep.news import build_query_url, parse_feed

FIX = (Path(__file__).parent / "fixtures" / "gnews.xml").read_text()
OUTLETS = load_outlets()

JUNK = """<rss><channel>
<item><title>Anthropic to the moon - Random Blog</title><link>https://news.google.com/a</link>
<pubDate>Fri, 27 Nov 2026 18:28:35 GMT</pubDate><source url="https://randomblog.io">Random Blog</source></item>
<item><title>Anthropic lock-up explained - WSJ</title><link>https://news.google.com/b</link>
<pubDate>Fri, 27 Nov 2026 18:28:35 GMT</pubDate><description>&lt;a href="x"&gt;Anthropic lock-up explained&lt;/a&gt;</description>
<source url="https://www.wsj.com">WSJ</source></item>
</channel></rss>"""


def test_parses_real_feed_and_only_keeps_allowlisted_outlets():
    items = parse_feed(FIX, OUTLETS)
    assert len(items) > 10
    assert all(a["domain"] in OUTLETS for a in items)


def test_drops_unlisted_outlet_and_maps_www_to_tier_1():
    items = parse_feed(JUNK, OUTLETS)
    assert [a["domain"] for a in items] == ["wsj.com"]
    a = items[0]
    assert a["tier"] == 1 and a["outlet"] == "WSJ"
    assert a["published"] == "2026-11-27T18:28:35Z"
    assert a["screened"] is False and a["tags"] == [] and a["why"] == ""
    assert a["snippet"] == ""  # description that only repeats the headline is dropped
    assert a["title"] == "Anthropic lock-up explained"  # outlet suffix removed for display
    assert len(a["id"]) == 12


def test_query_url_rolling_and_backfill():
    u = unquote(build_query_url(["wsj.com", "ft.com"], days=2))
    assert "site:wsj.com OR site:ft.com" in u and "when:2d" in u
    b = unquote(build_query_url(["wsj.com"], days=None, after="2026-11-18"))
    assert "after:2026-11-18" in b and "when:" not in b
    w = unquote(build_query_url(["wsj.com"], days=None, after="2026-11-18", before="2026-11-20"))
    assert "after:2026-11-18 before:2026-11-20" in w
