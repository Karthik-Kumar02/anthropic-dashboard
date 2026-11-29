# Product

<!-- impeccable:product-schema 1 -->

> Sources: the approved design doc `docs/superpowers/specs/2026-11-29-anthropic-dashboard-design.md` and Karthik's answers on 29 Nov 2026. Lines marked (inferred) are Claude's assumptions.

## Platform

web

## Stack

Static HTML, CSS and vanilla JS with no build step, hosted on GitHub Pages and reading JSON files committed by a daily GitHub Actions job and a Claude Code routine. Decided in the approved design.

## Users

One reader: Karthik, who studies Anthropic's valuation (he keeps the S-1, Damodaran and Morningstar work in `Anthropic valuation sources/`). He opens the page every morning around 07:00 IST, often on his phone (inferred), to see how ANT has done since the 19 Nov 2026 IPO before the day starts.

## Product Purpose

A morning read on Anthropic after its IPO: the share price against the $83 IPO price, a short brief, the day's finance news from reputable outlets with Bloomberg and WSJ first, and a timeline of milestones such as index inclusion and lock-up expiries. Success is a 60-second glance (confirmed): the price move and the three to five stories that matter, then he closes it. Every claim links to its source.

## Positioning

Personal, sourced and narrow: one company, reputable finance outlets only, every brief line and timeline entry tied to an article link, and nothing stated that the headlines do not support.

## Operating Context

- Refreshed daily: news and prices at 06:30 IST, screening at 06:45 IST.
- Prices are daily closes. At 07:00 IST the latest close is the previous US session.
- Articles link out to paywalled outlets that Karthik reads with his own subscriptions.
- Some articles may be unscreened if the routine did not run; the page says so.

## Capabilities and Constraints

- Data files: `data/price.json`, `data/brief.json`, `data/timeline.json`, `data/meta.json`, `sources/YYYY-MM-DD.json`.
- Price wording says "Last close <d Mon>", never "today".
- No investment advice or buy/sell signals.
- No login; the repository and page are public.

## Brand Commitments

- Copy: UK English, no em dashes or en dashes.
- Sits comfortably next to what Karthik already reads (confirmed): Bloomberg Terminal, the FT and WSJ apps, TradingView and Koyfin.
- Rejected on 29 Nov 2026 (confirmed): a themed costume look (the engraved share-certificate build with serif display type and guilloché frames), airy layouts with low information per screen, the template "big number, chart, list" dashboard, and thin data (no volume or daily range, unfiltered headlines).

## Evidence on Hand

Real data only: live closes from Yahoo Finance, headlines from Google News RSS, and the seeded timeline with sources. No invented figures, quotes or analyst views.

## Product Principles

1. The answer first: price move and brief before the feed.
2. Every claim links to its source.
3. Say what is stale or missing instead of hiding it.
4. Fast to scan on a phone at 7 am.
5. Dense and data-first: more information per screen, no decoration that carries no data.

## Accessibility & Inclusion

WCAG 2.2 AA as a baseline (inferred). Follows the reader's system light or dark setting (confirmed requirement). Respect reduced motion. Up and down never rely on colour alone.
