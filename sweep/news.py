"""Pull Anthropic headlines from Google News RSS, limited to the outlet allowlist.

Links stay as Google News URLs: they redirect to the outlet only via JavaScript,
so they cannot be resolved server-side. They still open the article in a browser.
"""
import html
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import timezone
from email.utils import parsedate_to_datetime
from urllib.parse import quote, urlparse

from .config import load_outlets
from .store import _SUFFIX, article_id, normalise_title

UA = "Mozilla/5.0 (compatible; anthropic-dashboard)"


def build_query_url(domains: list[str], days: int | None = 2, after: str | None = None,
                    before: str | None = None) -> str:
    sites = " OR ".join(f"site:{d}" for d in domains)
    window = f"after:{after}" + (f" before:{before}" if before else "") if after else f"when:{days}d"
    q = quote(f"Anthropic ({sites}) {window}")
    return f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"


def _match_domain(host: str, outlets: dict[str, int]) -> str | None:
    host = host.lower()
    for d in outlets:
        if host == d or host.endswith("." + d):
            return d
    return None


def parse_feed(xml_text: str, outlets: dict[str, int]) -> list[dict]:
    out = []
    for item in ET.fromstring(xml_text).iter("item"):
        src = item.find("source")
        if src is None:
            continue
        domain = _match_domain(urlparse(src.get("url", "")).netloc, outlets)
        if not domain:
            continue
        raw_title = item.findtext("title", "").strip()
        title = _SUFFIX.sub("", raw_title)
        snippet = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", item.findtext("description", "")))).strip()
        if normalise_title(snippet).startswith(normalise_title(title)):
            snippet = ""  # Google often repeats the headline as the description
        published = parsedate_to_datetime(item.findtext("pubDate")).astimezone(timezone.utc)
        out.append({
            "id": article_id(raw_title),
            "title": title,
            "link": item.findtext("link", "").strip(),
            "outlet": (src.text or domain).strip(),
            "domain": domain,
            "tier": outlets[domain],
            "published": published.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "snippet": snippet[:300],
            "tags": [],
            "why": "",
            "screened": False,
        })
    return out


def fetch(days: int | None = 2, after: str | None = None, before: str | None = None) -> list[dict]:
    """Google caps a feed at 100 items, so backfill callers pass short after/before windows."""
    outlets = load_outlets()
    req = urllib.request.Request(build_query_url(list(outlets), days, after, before), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        return parse_feed(r.read().decode("utf-8"), outlets)
