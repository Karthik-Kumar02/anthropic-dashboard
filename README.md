# ANT morning sheet

A morning read on Anthropic (Nasdaq: ANT) after its 19 November 2026 IPO: last close against the $83 issue price, a short sourced brief, finance news with Bloomberg and WSJ first, and a milestone timeline.

Live page: https://karthik-kumar02.github.io/anthropic-dashboard/

## How it updates

| Time (IST) | What | Where |
|---|---|---|
| 06:30 | Pull headlines (Google News RSS, allowlisted outlets) and daily closes (Yahoo Finance, Nasdaq backup). New stories are stored unscreened and queued in `data/pending.json`. | GitHub Actions, `.github/workflows/sweep.yml` |
| 06:45 | Screen the queue: keep or drop, tags, a "why it matters" line, the brief, new milestones. Instructions: `routine/PROMPT.md`. Validated by `python -m sweep.apply`. | Claude Code cloud routine on your Claude plan |

GitHub Pages redeploys after each commit. Nothing here uses an API key, and it costs no extra money: Actions and Pages are free, and the routine uses your Claude plan's usage.

## Data

- `sources/YYYY-MM-DD.json`: every stored story, filed by its publication date (UTC).
- `data/price.json`, `data/brief.json`, `data/timeline.json`, `data/meta.json`: what the page reads.
- `config/outlets.json`: the outlet allowlist. Tier 1 sorts first. Edit it to add or remove outlets.

## Run it by hand

```bash
python3 -m sweep.run --dry-run     # fetch and print counts, write nothing
python3 -m sweep.run               # the daily pull
python3 -m sweep.run --backfill    # one query per outlet, stories since 18 Nov 2026
python3 -m http.server 8000        # then open http://localhost:8000
```

On GitHub: Actions, then "Morning pull", then "Run workflow".

## Tests

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest -q
```

Headlines link to the publishers, where paywalls apply. Not investment advice.

When you change `assets/app.js` or `assets/style.css`, raise the `?v=` number on both in `index.html` so browsers fetch the new files at once. GitHub Pages lets browsers cache files for 10 minutes.
