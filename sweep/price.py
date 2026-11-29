"""Daily ANT closes. Yahoo's chart endpoint first (unofficial, free), Nasdaq's quote API as backup."""
import json
import time
import urllib.request
from datetime import date, datetime
from zoneinfo import ZoneInfo

from .config import FIRST_TRADING_DAY, IPO_PRICE, YAHOO_SYMBOL

UA = "Mozilla/5.0 (compatible; anthropic-dashboard)"
NY = ZoneInfo("America/New_York")


def parse_yahoo(obj: dict) -> list[dict]:
    res = (obj.get("chart") or {}).get("result") or []
    if not res:
        return []
    r = res[0]
    q = r["indicators"]["quote"][0]
    out = []
    for i, ts in enumerate(r.get("timestamp", [])):
        bar = {k: q.get(k, [None] * (i + 1))[i] for k in ("open", "high", "low", "close", "volume")}
        if bar["close"] is None:
            continue
        out.append({"date": datetime.fromtimestamp(ts, NY).strftime("%Y-%m-%d"),
                    **{k: round(bar[k], 3) for k in ("open", "high", "low", "close") if bar[k] is not None},
                    **({"volume": int(bar["volume"])} if bar["volume"] is not None else {})})
    return out


def parse_nasdaq(obj: dict) -> list[dict]:
    rows = (((obj.get("data") or {}).get("tradesTable") or {}).get("rows")) or []
    num = lambda s: float(s.replace("$", "").replace(",", ""))
    out = [{"date": datetime.strptime(r["date"], "%m/%d/%Y").strftime("%Y-%m-%d"),
            "open": num(r["open"]), "high": num(r["high"]), "low": num(r["low"]),
            "close": num(r["close"]), "volume": int(num(r["volume"]))} for r in rows]
    return sorted(out, key=lambda c: c["date"])


def _get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def fetch_closes(since: str = FIRST_TRADING_DAY) -> tuple[list[dict], str]:
    """Never raises. Returns ([], "none") when both sources fail."""
    start = int(datetime.strptime(since, "%Y-%m-%d").replace(tzinfo=NY).timestamp())
    sources = [
        ("yahoo", lambda: parse_yahoo(_get_json(
            f"https://query1.finance.yahoo.com/v8/finance/chart/{YAHOO_SYMBOL}"
            f"?period1={start}&period2={int(time.time())}&interval=1d"))),
        ("nasdaq", lambda: parse_nasdaq(_get_json(
            f"https://api.nasdaq.com/api/quote/{YAHOO_SYMBOL}/historical?assetclass=stocks"
            f"&fromdate={since}&todate={date.today().isoformat()}&limit=9999"))),
    ]
    for name, get in sources:
        try:
            closes = get()
            if closes:
                return closes, name
        except Exception:  # network, HTTP, schema changes: try the next source
            continue
    return [], "none"


def build_price_doc(closes: list[dict], source: str) -> dict:
    closes = [c for c in closes if c["date"] >= FIRST_TRADING_DAY]
    return {
        "ipo_price": IPO_PRICE,
        "first_trading_day": FIRST_TRADING_DAY,
        "source": source,
        "closes": closes,
        "last_close": closes[-1] if closes else None,
        "prev_close": closes[-2] if len(closes) > 1 else None,
        "since_ipo": {"high": max(c.get("high", c["close"]) for c in closes),
                      "low": min(c.get("low", c["close"]) for c in closes)} if closes else None,
    }
