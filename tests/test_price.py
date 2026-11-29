import json
from pathlib import Path

from sweep.price import build_price_doc, parse_nasdaq, parse_yahoo

FIX = Path(__file__).parent / "fixtures"


def test_parse_yahoo_real_fixture():
    closes = parse_yahoo(json.loads((FIX / "yahoo.json").read_text()))
    assert closes[0] == {"date": "2026-11-19", "open": 111.5, "high": 115.1, "low": 92.72, "close": 97.17, "volume": 857312300}
    assert [c["date"] for c in closes] == sorted(c["date"] for c in closes)


def test_parse_yahoo_skips_nulls():
    obj = {"chart": {"result": [{"timestamp": [1795098600, 1795185000],
                                 "indicators": {"quote": [{"open": [None, 89.86], "high": [None, 92.56], "low": [None, 83.05],
                                                           "close": [None, 88.91], "volume": [None, 400460300]}]}}]}}
    assert parse_yahoo(obj) == [{"date": "2026-11-20", "open": 89.86, "high": 92.56, "low": 83.05, "close": 88.91, "volume": 400460300}]


def test_parse_nasdaq_real_fixture_sorted_and_cleaned():
    closes = parse_nasdaq(json.loads((FIX / "nasdaq.json").read_text()))
    assert closes[0] == {"date": "2026-11-19", "open": 111.5, "high": 115.1, "low": 92.72, "close": 97.17, "volume": 857312300}
    assert any(c["date"] == "2026-11-24" and c["close"] == 81.905 for c in closes)


def test_parse_handles_empty_payloads():
    assert parse_yahoo({"chart": {"result": None}}) == []
    assert parse_nasdaq({"data": None}) == []


def test_build_doc_empty_and_filters_pre_ipo():
    doc = build_price_doc([], "none")
    assert doc["last_close"] is None and doc["prev_close"] is None and doc["ipo_price"] == 83.0
    doc = build_price_doc([{"date": "2026-11-18", "close": 1.0}, {"date": "2026-11-19", "close": 97.17},
                           {"date": "2026-11-20", "close": 88.91}], "yahoo")
    assert [c["date"] for c in doc["closes"]] == ["2026-11-19", "2026-11-20"]
    assert doc["last_close"]["close"] == 88.91 and doc["prev_close"]["close"] == 97.17
    assert doc["since_ipo"] == {"high": 97.17, "low": 88.91}  # bars without high/low fall back to the close
