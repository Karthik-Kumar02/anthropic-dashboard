# Anthropic post-IPO morning dashboard: design

Date: 29 November 2026
Owner: Karthik
Status: approved 29 Nov 2026 (screener changed to a Claude Code routine the same day)

## Intent

Karthik wants one web page to read each morning that shows how Anthropic (Nasdaq: ANT, listed 19 November 2026, IPO price $83) is doing after its IPO. The page combines finance news, the share price and a timeline of company milestones. It refreshes itself every morning without Karthik doing anything. It sits next to his existing valuation research in `Anthropic valuation sources/` (S-1, Damodaran, Morningstar).

## Goals

1. A morning page with four parts: share price tracker, a short morning brief, a news feed, and a milestone timeline.
2. News from reputable finance outlets. Bloomberg and WSJ are shown first.
3. An automatic sweep at 06:30 IST (01:00 UTC) every day, so the page is fresh by 07:00 IST.
4. A Claude step (Haiku 5.5 if routines allow it), run as a Claude Code cloud routine on Karthik's existing plan, that screens the pulled news, tags it, writes the brief and proposes timeline entries.
5. Every article the sweep keeps is stored in a `sources/` subfolder, one JSON file per day, saved in git.
6. Hosted free on GitHub Pages.
7. Designed with the impeccable and taste-skill (design-taste-frontend) skills.

## Non-goals

- Full article text. Bloomberg, WSJ, FT and Barron's are paywalled. The page stores headline, outlet, date, link and Google's snippet only. Karthik reads full articles with his own subscriptions.
- Intraday prices. Daily closes are enough for a morning read.
- Investment advice or buy/sell signals.
- Alerts, email or push notifications.
- A login or private access control.

## Anti-goals (failure even if it technically works)

- The brief or timeline states something the headlines do not support. Haiku may only use the headlines and snippets it is given, and every brief line and timeline entry links to its source article.
- Low-quality outlets (content farms, crypto blogs, press-release mirrors) appear in the feed.
- A failed step (Haiku down, price API down) leaves the page blank or broken. The page must always show the last good data and say what is stale.
- A template-looking "AI dashboard". The design skills exist to prevent this.

## Constraints

- No extra money. GitHub Actions and Pages are free. The screener runs as a Claude Code routine on Karthik's existing Claude plan and uses some of its usage limits. No Anthropic API key or API billing.
- GitHub account: Karthik-Kumar02, GitHub CLI already logged in.
- GitHub Pages on a free account needs a public repository. The repository holds only public headlines and code. It holds no secrets.
- The routine needs the Claude GitHub app installed on the repository. Karthik approves that install himself.
- GitHub's scheduler can start a run several minutes late. The page shows the time of the last successful sweep.
- Project folder: `/Users/karthik/Documents/IMTG/Hardeep Singh Mundi/anthropic-dashboard/`. The existing `Anthropic valuation sources/` folder is not touched.
- Language: UK English on the page. No em dashes in any text.

## Approaches considered

| Approach | What it is | Trade-off |
|---|---|---|
| A. One GitHub Actions job (chosen) | A Python script pulls feeds and price, Haiku 5.5 screens via the Anthropic API, results are committed, Pages redeploys | One schedule, cheapest, fully under our control. Haiku does not browse the web itself. Needs an API key secret. |
| B. Haiku Managed Agent on a schedule | Anthropic-hosted agent searches the web itself | More autonomous, but beta, billed for session runtime, and Haiku 5.5 web search support is unconfirmed. |
| C. Claude Code cloud routine | Runs on Karthik's Claude plan, no API key | Unconfirmed that a routine can use Haiku. Two schedules to keep in step. |

Karthik first chose A, then on 29 Nov changed to GitHub Actions for the pull plus a Claude Code cloud routine for the screen (C), because the API is billed separately from his Claude plan.

## Design

### Daily pull (GitHub Actions, cron `0 1 * * *` = 06:30 IST, plus manual "Run workflow" button)

1. **Pull news.** Query Google News RSS for "Anthropic" restricted to the outlet allowlist, last 2 days. Google News RSS is free and needs no key.
2. **Outlet allowlist** (editable config file): bloomberg.com, wsj.com, reuters.com, ft.com, cnbc.com, barrons.com, marketwatch.com, fortune.com, economist.com, axios.com, theinformation.com, nytimes.com (DealBook / business). Bloomberg and WSJ are tier 1 and sort first.
3. **Deduplicate** against everything already stored, by normalised headline and by link.
4. **Pull price.** Daily closes for ANT since 19 November 2026 from Yahoo Finance's unofficial chart endpoint, with Stooq as the fallback.
5. **Queue for screening.** New articles are saved to `sources/` marked unscreened and listed in `data/pending.json`. Commit and push.
6. **Screen (Claude Code routine, 06:45 IST = cron `15 1 * * *`).** The routine checks out the repo, reads `data/pending.json`, and writes `data/screen_result.json`. Input: the new candidate headlines and snippets, the latest price move, the current timeline. Output, per article: keep or drop, tags (from a fixed list: earnings, guidance, analyst, lock-up and insider sales, index inclusion, product, partnership, regulation and legal, leadership, competition, macro), and a one-line "why it matters". Plus a morning brief of up to 5 lines, each citing article ids, and up to 3 proposed timeline entries, each citing an article id.
7. **Validate and apply.** The routine runs `python -m sweep.apply`, which drops any brief line or timeline entry that cites an id that does not exist, applies tags and keep/drop to the stored articles, writes the brief and timeline, and clears `pending.json`.
8. **Commit** only if something changed. Pages redeploys on each commit.

### Failure handling

- Routine fails or does not run: keep the articles unscreened (marked "unscreened"), skip the brief, page shows "brief unavailable today".
- Price fetch fails on both sources: keep the previous price file, page marks the price as stale with its date.
- News fetch fails: no new articles, page shows the last sweep time.
- The workflow fails loudly (red run in GitHub) only if nothing at all could be written.

### Data layout (plain JSON in git; this is the free data store)

```
anthropic-dashboard/
  sources/2026-11-29.json   articles kept that day (outlet, title, link, published, snippet, tags, why, screened)
  data/price.json           [{date, close}] since 19 Nov 2026 + ipo_price 83
  data/brief.json           latest brief, its date, cited article ids
  data/timeline.json        milestones (date, title, status past/upcoming, estimated flag, source link, origin seed/auto)
  data/meta.json            last sweep time, per-step status
  config/outlets.json       allowlist and tiers
```

### Timeline seed (checked against sources)

| Date | Event | Source |
|---|---|---|
| 26 Oct 2026 | S-1 filed | S-1 in Karthik's folder |
| 17 Nov 2026 | S-1/A Amendment 3, range $70 to $78 | S-1/A in Karthik's folder |
| 18 Nov 2026 | IPO priced at $83, above the range | press reports (TechCrunch, ITV) |
| 19 Nov 2026 | Trading starts on Nasdaq as ANT, opens $111.50 | press reports |
| 21 Dec 2026 | Due to join the Nasdaq-100 | press reports, upcoming |
| about 17 May 2027 | 180-day lock-up ends for most holders | estimated: S-1/A says 180 days after the prospectus date |
| about 18 Nov 2027 | 365-day lock-up ends for co-founders and holders above 0.5% | estimated: S-1/A says up to 365 days |

Lock-up dates show as "estimated" on the page. Haiku-added entries show an "auto" marker and link to their article.

### Initial backfill

The first run pulls news back to 18 November 2026 so the page is not empty on day one.

### The page

One static page (HTML, CSS, vanilla JS, no build step) that reads the JSON files. Order, top to bottom:

```
ANT  $xx.xx   +x.x% today   +x% vs $83 IPO        Updated 06:34 IST
[ daily close chart since 19 Nov, $83 IPO line ]
Morning brief (up to 5 lines, each linked)
News   [filter: All / Bloomberg+WSJ / tag]   newest first, tier 1 first per day
Timeline   past and upcoming milestones, next milestone highlighted
```

Visual design is decided at build time with impeccable and design-taste-frontend. The page works on a phone, because Karthik reads it in the morning.

### Tests

- Unit tests (pytest) for feed parsing, deduplication, outlet filtering, Haiku output validation and timeline merging, using saved fixture feeds.
- A dry-run mode that runs the whole sweep without calling Haiku or committing.
- End-to-end check: one manual workflow run, then open the live page.

## Decisions from the builder check

Calls made by Claude (Karthik can override any of them):

- **Price wording.** At 07:00 IST the latest price is the previous US session's close. The header says "Last close 27 Nov" and shows that close against the close before it. It never says "today".
- **Links.** The sweep tries to resolve each Google News redirect to the outlet's URL. If that fails, it keeps the Google link, which still opens the article in a browser. Deduplication uses the normalised headline first and the link second.
- **Ticker.** Yahoo symbol `ANT`, Stooq symbol `ant.us`. The builder checks both at build time. If neither returns data, the price block says "price unavailable" and the rest of the page still renders.
- **Model.** The routine is set to `claude-haiku-5-5` if routines accept it; otherwise the plan's default model. Checked at build time.
- **Relevance rule for Haiku.** Keep an article if Anthropic is its main subject, or if it directly affects ANT shares (index changes, analyst ratings, lock-up news, a sector move that names Anthropic). Drop passing mentions.
- **Pages.** Repository `Karthik-Kumar02/anthropic-dashboard`, public. Pages deploys from the `main` branch root, so every data commit redeploys the site. URL: `https://karthik-kumar02.github.io/anthropic-dashboard/`.
- **Backfill.** A partial backfill is acceptable if Google News does not reach back to 18 November.

## Left to the builder

- Exact Google News query string and how to resolve Google redirect links.
- The chart (hand-drawn SVG preferred over a chart library).
- The Haiku prompt wording and schema details within the rules above.
- File naming inside `src/`.
