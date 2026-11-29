---
name: ANT Morning Sheet
description: Anthropic after its IPO, read as the paper's market-data page.
colors:
  paper: "#f3f4f1"
  ink: "#111311"
  mute: "#555a56"
  rule: "#cdd1cc"
  wash: "#e8eae5"
  lit: "#fff0b3"
  up: "#08743f"
  down: "#c0102b"
  paper-night: "#0e100f"
  ink-night: "#eceeea"
  mute-night: "#9ca29d"
  rule-night: "#2a2f2c"
  wash-night: "#181b19"
  lit-night: "#39320f"
  up-night: "#45d68f"
  down-night: "#ff6b7a"
typography:
  display:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(52px, 6vw, 72px)"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "-0.01em"
    fontFeature: "tnum, lnum"
    fontVariation: "'wdth' 68"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 650
    lineHeight: 1.4
    fontFeature: "tnum, lnum"
    fontVariation: "'wdth' 78"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 650
    lineHeight: 1.25
    fontVariation: "'wdth' 95"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum, lnum"
    fontVariation: "'wdth' 92"
  agate:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum, lnum"
    fontVariation: "'wdth' 80"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 800
    letterSpacing: "0.1em"
    fontVariation: "'wdth' 75"
  caption:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 80"
rounded:
  none: "0px"
spacing:
  gutter: "clamp(16px, 2.4vw, 32px)"
  xs: "8px"
  sm: "12px"
  column: "20px"
  stack: "26px"
components:
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "36px"
  chip-hover:
    backgroundColor: "{colors.wash}"
  chip-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-more:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "40px"
  button-more-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  readout:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "6px 9px"
  quote-cell:
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    padding: "12px 12px 10px"
  agate-row:
    textColor: "{colors.ink}"
    typography: "{typography.agate}"
    padding: "5px 8px 5px 0"
  agate-row-new:
    backgroundColor: "{colors.lit}"
---

# Design System: ANT Morning Sheet

## Overview

**Creative North Star: "The Market-Data Page"**

The page is set like the stock tables of a newspaper: figures in agate, stories as ranked lines, tables instead of cards. Grey newsprint by day, an ink-black edition by night, and the two editions are equals; neither is a theme laid over the other. Every surface is printed, never built: hairline column rules divide the sheet, a double rule closes the masthead and the foot, and nothing floats, glows or rounds.

Density is the point. One reader takes a 60-second glance at 07:00, so the close, the move and the range sit in one row, the five things that matter sit beside the chart, and the agate tables begin above the fold at desktop widths. One family, Archivo, carries everything by changing width and weight rather than face: compressed and heavy for figures, near-normal for headlines a person actually reads.

The system refuses the dark fintech panel dashboard (rounded cards, glows, gradients) and the editorial serif broadsheet or share-certificate costume. It should sit comfortably beside a Bloomberg Terminal, the FT app and TradingView.

**Key Characteristics:**
- Two inks plus a direction pair; colour means up or down and nothing else.
- One variable family, widths 68% to 95%, tabular lining numerals everywhere.
- Hairline rules for structure, double rules for the edition frame, no shadows, no radii.
- Light and dark editions follow the reader's system setting, token for token.
- One authored motion: the candles rise once on load.

## Colors

Near-neutral newsprint and ink with a faint green cast, a green and red pair spent only on direction, and one highlighter tint for news the reader has not yet seen.

### Primary
- **Ink** (light `ink`, dark `ink-night`): all text, the masthead and foot double rules, the strong rule under every section head and table row group, the dashed $83 IPO line, focus outlines, the pressed chip and the chart readout panel. It is the strong rule token as well (the CSS aliases `--rule-strong` to ink).

### Secondary
- **Market Green** (light `up`, dark `up-night`): a figure or candle that closed up. Text only, plus candle stroke.
- **Market Red** (light `down`, dark `down-night`): a figure or candle that closed down, and the stale-data warning in the masthead status.

### Neutral
- **Newsprint** (light `paper`, dark `paper-night`): the page ground, also the fill of hollow up candles and the halo behind chart labels.
- **Agate Grey** (light `mute`, dark `mute-night`): labels, column heads, outlet and time lines, notes, chart axis text and volume bars.
- **Hairline** (light `rule`, dark `rule-night`): column seams, row rules, chart gridlines, the chip group border and scrollbar.
- **Wash** (light `wash`, dark `wash-night`): the only hover and linked-highlight tint (chip hover, the daily-price row matching the candle under the cursor).
- **Highlighter** (light `lit`, dark `lit-night`): background of a story or coverage row published since the reader's last visit. It stays lit for the whole visit.

### Named Rules
**The Two Inks Rule.** Ink and paper do all the work. Green and red are spent only on up and down; the highlighter only on "new since last visit"; wash only on hover or linked reading. No brand accent, no category colours.

**The Never Colour Alone Rule.** Direction is always carried twice: a sign on every figure (+9.09, minus 5.73), and hollow versus solid on every candle. Red and green confirm; they never inform on their own.

**The Equal Edition Rule.** Every token has a night value and the dark edition is designed, not inverted: night up and down are lifted (`up-night`, `down-night`) to hold contrast on near-black, and the highlighter becomes a dark olive rather than a glowing yellow.

## Typography

**Display Font:** Archivo, self-hosted variable (weight 100 to 900, width 62% to 125%), with system-ui fallback
**Body Font:** Archivo at 92% width
**Label/Mono Font:** Archivo; tabular lining numerals stand in for a mono face

**Character:** A grotesque that compresses like a stock-table face. Width is the hierarchy tool: the narrower the setting, the more it is a figure; the wider, the more it is prose.

### Hierarchy
- **Display** (850, clamp 52px to 72px, line-height 0.9, width 68%): the last close only. One per page.
- **Headline** (650, 20px, width 78%; 18px under 560px): the quote-row figures (change, open, high, low, volume, vs IPO, range).
- **Title** (650, 16.5px, line-height 1.25, width 95%, `text-wrap: pretty`): the ranked five headlines, the one place set for reading.
- **Body** (400, 15px, line-height 1.4, width 92%): page default; foot copy capped at 110ch.
- **Agate** (400, 13.5px, width 80%): coverage, milestones and daily-price tables. Emphasis inside agate is weight 750 (tier-one outlets, the next milestone).
- **Label** (800, 12.5px, uppercase, 0.1em tracking, width 75%): section heads and the masthead strip (12.5px, 0.06em). Ranked numerals reuse the display cut at 24px.
- **Caption** (11px uppercase, 0.08em, width 80%, mute; table heads at 10.5px weight 650): the names of figures, set directly above the figure they name.

### Named Rules
**The Width Is Rank Rule.** Hierarchy moves along the width axis before size: figures at 68% to 80%, headlines at 95%. Never introduce a second family or a serif display.

**The Tabular Rule.** `tnum` and `lnum` are on for the whole document so columns of figures align without per-cell overrides.

## Layout

A single sheet, max 1360px, centred, with a fluid gutter (clamp 16px to 32px). Below the masthead the sheet runs an 8:4 split twice: chart against the ranked five, then coverage against milestones and daily prices, each split seamed by a hairline. The quote row is one full-width band: the last close, then eight equal cells divided by hairlines.

Spacing is tight and repeated rather than scaled: 12px cell and section padding, 20px either side of a column seam, 8px between table cells, 26px between stacked side tables. Rows breathe at 5px (agate) to 10px (ranked list).

Responsive: at 1180px the quote cells fold to four per row; at 820px every split collapses to one column, seams become strong top rules, and the last close sits inline with its label; at 560px the quote cells go two-up, the coverage table becomes a two-line grid per story, and chips and the more button go full width at 44px touch height.

## Elevation & Depth

None. The system is flat and printed: there is no `box-shadow` anywhere. Depth is replaced by rules (hairline for seams, ink for section heads, 3px double for the edition frame) and by inversion (the readout panel and pressed chip are ink on paper, the paper colour on ink). Chart labels are lifted off gridlines with a paper-coloured text stroke, which is a knockout, not a shadow.

### Named Rules
**The Printed Sheet Rule.** If it needs separating, rule it or invert it. No shadows, no blur, no layered panels.

## Shapes

Square everywhere (`rounded.none`): chips, buttons, the readout, highlight rows. The chip group is one bordered strip with hairline dividers, not separate pills. The recurring silhouettes are the rule types themselves: 1px hairline, 1px ink, and the 3px double rule that opens and closes the sheet. The only dash is the 4/3 IPO reference line.

## Components

### Buttons
Outlined, uppercase, inverting.
- **Shape:** square (0px), 1px ink border.
- **Primary ("Show more"):** transparent with ink text, 700 12.5px uppercase, 0.06em tracking, width 85%, 40px tall (44px on phones, full width).
- **Hover / Focus:** fills with ink and turns paper-coloured over 150ms; focus is the global 2px ink outline at 2px offset.

### Chips
- **Style:** a single strip bordered in hairline; each chip transparent, 600 12.5px at 85% width, 36px tall, count in a lighter 500 weight at 65% opacity.
- **State:** hover takes the wash, active the hairline grey, pressed (`aria-pressed`) inverts to ink. Filter chips only; one active at a time.

### Agate tables
The house container. Full width, collapsed borders, hairline under every row, uppercase caption heads, numeric columns right-aligned. A row published since the last visit takes the highlighter; the next milestone is set at 750; passed milestones go mute; a daily-price row takes the wash while its candle is being read.

### Quote row
The last close at display size with its caption above, then eight caption-over-figure cells divided by hairlines. Change figures carry green or red plus a sign.

### Ranked five
An ordered list with a counter set in the 24px display cut, a 16.5px title, bracketed source links `[1]` in mute, and a mute outlet and time line. Rank is the only importance signal; new items take the highlighter.

### Candle chart
Daily candles on one fixed price scale: up candles hollow (paper fill, green stroke), down candles solid red, volume as mute bars at 38% opacity, gridlines in hairline, the IPO line dashed in ink with an ink label. Hover or touch dims other candles to 35%, draws an ink crosshair at 50%, highlights the matching daily-price row, and shows an inverted ink readout. Candles rise once on load (scaleY from 0, 500ms, `--ease`, 45ms stagger); reduced motion removes all animation and transitions.

### Navigation
No navigation. The masthead is an uppercase strip at 75% width: the ticker at 24px weight 850, company and exchange in mute, edition date and data status on the right, closed by the double rule. A skip link to coverage appears inverted on focus.

## Do's and Don'ts

### Do:
- **Do** separate with rules: 1px hairline for seams, 1px ink under section heads, 3px double for masthead and foot.
- **Do** spend green and red only on direction, and always pair them with a sign or a hollow/solid form.
- **Do** set every figure in Archivo at 68% to 80% width with tabular lining numerals.
- **Do** give every colour token a night value and check it on near-black.
- **Do** put a caption directly above the figure it names, in 11px uppercase mute.
- **Do** use the highlighter only for "new since your last visit".
- **Do** keep touch targets at 44px on phones (chips, more button).

### Don't:
- **Don't** add shadows, blur, gradients or rounded corners; invert or rule instead.
- **Don't** introduce a brand accent, category colours or a second typeface.
- **Don't** use cards or panels where a table or a ranked line will do.
- **Don't** add motion beyond the single candle rise and short state fades (120ms to 200ms).
- **Don't** set a figure wider than 80%; widths above that are reserved for reading text.
