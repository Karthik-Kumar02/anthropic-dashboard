# Product

<!-- impeccable:product-schema 1 -->

> Interview substituted: Karthik asked Claude to proceed on the front end without design questions (29 Nov 2026). Facts below come from the approved design doc `docs/superpowers/specs/2026-11-29-anthropic-dashboard-design.md`. Lines marked (inferred) are Claude's assumptions.

## Platform

web

## Stack

Static HTML, CSS and vanilla JS with no build step, hosted on GitHub Pages and reading JSON files committed by a daily GitHub Actions job and a Claude Code routine. Decided in the approved design.

## Users

One reader: Karthik, who studies Anthropic's valuation (he keeps the S-1, Damodaran and Morningstar work in `Anthropic valuation sources/`). He opens the page every morning around 07:00 IST, often on his phone (inferred), to see how ANT has done since the 19 Nov 2026 IPO before the day starts.

## Product Purpose

A morning read on Anthropic after its IPO: the share price against the $83 IPO price, a short brief, the day's finance news from reputable outlets with Bloomberg and WSJ first, and a timeline of milestones such as index inclusion and lock-up expiries. Success is that a 2 to 3 minute morning glance tells him what moved and why, with a link to every source.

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

None beyond copy rules: UK English, no em dashes or en dashes.

## Evidence on Hand

Real data only: live closes from Yahoo Finance, headlines from Google News RSS, and the seeded timeline with sources. No invented figures, quotes or analyst views.

## Product Principles

1. The answer first: price move and brief before the feed.
2. Every claim links to its source.
3. Say what is stale or missing instead of hiding it.
4. Fast to scan on a phone at 7 am.

## Accessibility & Inclusion

WCAG 2.2 AA as a baseline (inferred). Respect reduced motion.
