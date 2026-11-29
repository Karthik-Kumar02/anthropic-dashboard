import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IPO_PRICE = 83.0
FIRST_TRADING_DAY = "2026-11-19"
YAHOO_SYMBOL = "ANT"
STOOQ_SYMBOL = "ant.us"
TAGS = [
    "earnings", "guidance", "analyst", "lockup-insider", "index", "product",
    "partnership", "regulation-legal", "leadership", "competition", "macro",
]


def load_outlets(root: Path = ROOT) -> dict[str, int]:
    """Domain -> tier (1 shows first). Edit config/outlets.json to change."""
    return json.loads((root / "config" / "outlets.json").read_text())
