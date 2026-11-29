"use strict";
(() => {
  const TZ = "Asia/Kolkata";
  const IPO = 83;
  const PAGE = 50;
  const DAYS_BACK = 15;
  const TAG_LABEL = {
    earnings: "Earnings", guidance: "Guidance", analyst: "Analysts", "lockup-insider": "Lock-up and insiders",
    index: "Index", product: "Product", partnership: "Partnerships", "regulation-legal": "Regulation and legal",
    leadership: "Leadership", competition: "Competition", macro: "Markets",
  };
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svgEl = (tag, attrs = {}) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fmtDay = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
  const fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  const fmtKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const usd = (v) => "$" + v.toFixed(2);
  const dateOnly = (iso) => new Date(iso + "T12:00:00Z"); // a calendar date, safe in any zone
  const dayLabel = (iso) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(dateOnly(iso));

  async function getJSON(path, fallback) {
    try {
      const r = await fetch(path, { cache: "no-cache" });
      return r.ok ? await r.json() : fallback;
    } catch { return fallback; }
  }

  function move(now, base) {
    const d = now - base, pct = (d / base) * 100;
    const sign = d >= 0 ? "+" : "−";
    return { text: `${sign}${usd(Math.abs(d))} (${sign}${Math.abs(pct).toFixed(2)}%)`, cls: d >= 0 ? "up" : "down" };
  }

  /* ---------- Guilloché: woven sine bands around the face, a rosette behind the price ---------- */
  function drawFrame() {
    const svg = $(".guilloche-frame"), box = svg.getBoundingClientRect();
    const w = box.width, h = box.height, inset = w < 560 ? 8 : 14, band = w < 560 ? 10 : 16, period = 26, strands = 5;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.replaceChildren();
    const edge = (len, fixed, vertical, flip) => {
      for (let k = 0; k < strands; k++) {
        let d = "";
        for (let s = inset; s <= len - inset; s += 2) {
          const off = (band / 2) * Math.sin((2 * Math.PI * s) / period + (k * 2 * Math.PI) / strands) * (flip ? -1 : 1);
          const a = s, b = fixed + off;
          d += (s === inset ? "M" : "L") + (vertical ? `${b.toFixed(1)} ${a.toFixed(1)}` : `${a.toFixed(1)} ${b.toFixed(1)}`);
        }
        svg.append(svgEl("path", { d }));
      }
    };
    const mid = inset + band / 2;
    edge(w, mid, false, false); edge(w, h - mid, false, true);
    edge(h, mid, true, false); edge(h, w - mid, true, true);
    const r = inset + band + 6;
    svg.append(svgEl("rect", { class: "inner-rule", x: r, y: r, width: Math.max(0, w - 2 * r), height: Math.max(0, h - 2 * r) }));
  }

  function drawRosette(close) {
    const svg = $(".rosette"), size = 400, c = size / 2;
    const petals = 7 + (Math.round(close || 0) % 6); // the pattern changes with the close
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.replaceChildren();
    for (let ring = 0; ring < 7; ring++) {
      const R = 150 - ring * 14, rr = R / petals, dd = rr * (2.2 - ring * 0.12), rot = ring * (Math.PI / petals / 3);
      let d = "";
      for (let i = 0; i <= 720; i++) {
        const t = (i / 720) * 2 * Math.PI;
        const x = (R - rr) * Math.cos(t) + dd * Math.cos(((R - rr) / rr) * t);
        const y = (R - rr) * Math.sin(t) - dd * Math.sin(((R - rr) / rr) * t);
        const X = c + x * Math.cos(rot) - y * Math.sin(rot), Y = c + x * Math.sin(rot) + y * Math.cos(rot);
        d += (i ? "L" : "M") + X.toFixed(1) + " " + Y.toFixed(1);
      }
      svg.append(svgEl("path", { d }));
    }
  }

  function engrave() {
    if (reduced) return;
    const paths = document.querySelectorAll(".guilloche-frame path, .rosette path");
    paths.forEach((p) => p.style.setProperty("--len", Math.ceil(p.getTotalLength())));
    document.body.classList.add("is-engraving");
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("is-engraving")));
  }

  /* ---------- Certificate face ---------- */
  function renderFace(price, meta) {
    const last = price && price.last_close, prev = price && price.prev_close;
    if (last) {
      $("[data-close]").textContent = usd(last.close);
      $("[data-close-label]").textContent = `Last close, ${dayLabel(last.date)}`;
      const ipo = move(last.close, price.ipo_price || IPO);
      const ddI = $("[data-move-ipo]"); ddI.textContent = ipo.text; ddI.className = ipo.cls;
      if (prev) { const p = move(last.close, prev.close); const dd = $("[data-move-prev]"); dd.textContent = p.text; dd.className = p.cls; }
    } else {
      $("[data-close]").textContent = "Unavailable";
      $("[data-close-label]").textContent = "No price data yet";
    }
    if (meta.last_sweep) {
      $("[data-serial]").textContent = "No. ANT " + fmtKey.format(new Date(meta.last_sweep)).replaceAll("-", "");
    }
    const status = $("[data-status]");
    status.replaceChildren();
    const parts = [];
    if (meta.last_sweep) {
      const t = new Date(meta.last_sweep);
      parts.push(`Updated ${fmtTime.format(t)} IST on ${fmtDay.format(t)}.`);
    } else parts.push("Not updated yet.");
    if (price && price.source && price.source !== "none") parts.push(`Prices from ${price.source === "yahoo" ? "Yahoo Finance" : "Nasdaq"}.`);
    status.append(parts.join(" "));
    const warn = (text) => { status.append(" "); status.append(el("span", "warn", text)); };
    if (meta.price === "stale") warn(`Price not refreshed this morning; showing the close from ${last ? dayLabel(last.date) : "earlier"}.`);
    if (meta.news === "failed") warn("News could not be fetched this morning.");
  }

  // Gridline step from 1, 2, 2.5 or 5 x 10^n so every label is an exact value.
  function niceStep(raw) {
    const p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
    return p * (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10);
  }

  /* ---------- Engraved price chart ---------- */
  function renderChart(price) {
    const host = $("[data-chart]");
    const closes = (price && price.closes) || [];
    const tbody = $("[data-chart-table] tbody");
    tbody.replaceChildren(...closes.map((c) => { const tr = el("tr"); tr.append(el("td", null, dayLabel(c.date)), el("td", null, usd(c.close))); return tr; }));
    if (closes.length < 2) { host.replaceChildren(el("p", "chart-empty", "The chart appears after two trading days of prices.")); return; }

    const draw = () => {
      const w = host.clientWidth, h = host.clientHeight, padL = 8, padR = 52, padT = 14, padB = 26;
      const vals = closes.map((c) => c.close).concat(IPO);
      const rawLo = Math.min(...vals), rawHi = Math.max(...vals);
      const step = niceStep((rawHi - rawLo || 1) / 4);
      const lo = Math.floor(rawLo / step) * step - (rawLo % step === 0 ? step : 0);
      const hi = Math.ceil(rawHi / step) * step + (rawHi % step === 0 ? step : 0);
      const X = (i) => padL + (i / (closes.length - 1)) * (w - padL - padR);
      const Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);
      const svg = svgEl("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": `Line chart of ${closes.length} daily closes from ${dayLabel(closes[0].date)} to ${dayLabel(closes.at(-1).date)}, with the $83 issue price marked.` });
      const defs = svgEl("defs"), pat = svgEl("pattern", { id: "hatch", width: 5, height: 5, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-35)" });
      pat.append(svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 5, stroke: "#12402f", "stroke-width": 0.7, "stroke-opacity": 0.32 }));
      defs.append(pat); svg.append(defs);
      for (let v = lo; v <= hi + step / 2; v += step) {
        const y = Y(v);
        svg.append(svgEl("line", { class: "grid", x1: padL, x2: w - padR, y1: y, y2: y }));
        const t = svgEl("text", { x: w - padR + 8, y: y + 4 }); t.textContent = "$" + (step < 1 ? v.toFixed(2) : v.toFixed(0)); svg.append(t);
      }
      const pts = closes.map((c, i) => `${X(i).toFixed(1)},${Y(c.close).toFixed(1)}`);
      svg.append(svgEl("path", { class: "area", d: `M${X(0)},${Y(lo)} L${pts.join(" L")} L${X(closes.length - 1)},${Y(lo)} Z` }));
      const yI = Y(IPO);
      svg.append(svgEl("line", { class: "ipo", x1: padL, x2: w - padR, y1: yI, y2: yI }));
      const il = svgEl("text", { class: "ipo-label", x: padL + 2, y: yI - 6 }); il.textContent = "Issue price $83"; svg.append(il);
      svg.append(svgEl("path", { class: "line", d: "M" + pts.join(" L") }));
      closes.forEach((c, i) => svg.append(svgEl("circle", { class: "dot", cx: X(i), cy: Y(c.close), r: 3 })));
      const first = svgEl("text", { x: padL, y: h - 6 }); first.textContent = dayLabel(closes[0].date); svg.append(first);
      const lastT = svgEl("text", { x: w - padR, y: h - 6, "text-anchor": "end" }); lastT.textContent = dayLabel(closes.at(-1).date); svg.append(lastT);
      const cursor = svgEl("line", { class: "cursor", y1: padT, y2: h - padB }), cdot = svgEl("circle", { class: "cursor-dot", r: 4.5 });
      svg.append(cursor, cdot);
      const readout = el("div", "readout");
      host.replaceChildren(svg, readout);

      let idx = closes.length - 1;
      const show = (i) => {
        idx = Math.max(0, Math.min(closes.length - 1, i));
        const c = closes[idx], x = X(idx), y = Y(c.close), m = move(c.close, IPO);
        cursor.setAttribute("x1", x); cursor.setAttribute("x2", x); cdot.setAttribute("cx", x); cdot.setAttribute("cy", y);
        readout.textContent = "";
        readout.append(el("strong", null, `${dayLabel(c.date)}  ${usd(c.close)}`), el("br"), `${m.text} on issue`);
        const rw = readout.offsetWidth;
        readout.style.transform = `translate(${Math.min(Math.max(0, x - rw / 2), w - rw)}px, ${Math.max(0, y - 58)}px)`;
        host.classList.add("is-reading");
      };
      host.onpointermove = (e) => { const r = host.getBoundingClientRect(); show(Math.round(((e.clientX - r.left - padL) / (w - padL - padR)) * (closes.length - 1))); };
      host.onpointerleave = () => host.classList.remove("is-reading");
      host.tabIndex = 0;
      host.setAttribute("aria-label", "Price chart. Use the left and right arrow keys to read each close.");
      host.onkeydown = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); show(idx + (e.key === "ArrowRight" ? 1 : -1)); } };
      host.onfocus = () => show(idx);
      host.onblur = () => host.classList.remove("is-reading");
    };
    draw();
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }).observe(host);
  }

  /* ---------- Brief ---------- */
  function renderBrief(brief, meta) {
    const list = $("[data-brief]"), empty = $("[data-brief-empty]");
    const lines = (brief && brief.lines) || [];
    list.replaceChildren(...lines.map((l) => {
      const li = el("li"), span = el("span", null, l.text + " ");
      (l.links || []).forEach((href, i) => {
        const a = el("a", null, `[${i + 1}]`); a.href = href; a.target = "_blank"; a.rel = "noopener";
        a.setAttribute("aria-label", `Source ${i + 1} for this line`); span.append(a);
      });
      li.append(span); return li;
    }));
    const stale = brief && brief.date && meta.last_sweep && brief.date < fmtKey.format(new Date(meta.last_sweep));
    if (!lines.length || meta.screen === "pending" || meta.screen === "failed") {
      empty.hidden = false;
      empty.textContent = !lines.length
        ? "No brief yet. The morning screening has not run, so the news below is unscreened."
        : `Today's screening has not finished. This brief is from ${dayLabel(brief.date)}.`;
    } else if (stale) {
      empty.hidden = false; empty.textContent = `This brief is from ${dayLabel(brief.date)}.`;
    }
  }

  /* ---------- Milestones ---------- */
  function renderMilestones(timeline) {
    const today = fmtKey.format(new Date());
    const items = [...(timeline || [])].sort((a, b) => a.date.localeCompare(b.date));
    const next = items.find((m) => m.date >= today);
    const nextEl = $("[data-next]");
    if (next) {
      const days = Math.round((dateOnly(next.date) - dateOnly(today)) / 864e5);
      nextEl.replaceChildren("Next: ", el("strong", null, next.title), `, ${dayLabel(next.date)}, ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}${next.estimated ? " (estimated)" : ""}.`);
      const nc = $("[data-next-coupon]");
      nc.hidden = false;
      nc.replaceChildren(el("span", "nc-date", new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(dateOnly(next.date))),
        el("span", "nc-title", next.title + (next.estimated ? " (est.)" : "")),
        el("span", "nc-when", days === 0 ? "Today" : `In ${days} day${days === 1 ? "" : "s"}`));
    } else nextEl.textContent = "No upcoming milestones recorded.";

    $("[data-coupons]").replaceChildren(...items.map((m) => {
      const li = el("li", "coupon" + (m === next ? " is-next" : m.date < today ? " is-past" : ""));
      const d = dateOnly(m.date);
      li.append(el("span", "coupon-date", new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(d)));
      li.append(el("span", "coupon-year", String(d.getUTCFullYear())));
      const title = el("p", "coupon-title");
      if (m.link) { const a = el("a", null, m.title); a.href = m.link; a.target = "_blank"; a.rel = "noopener"; title.append(a); } else title.textContent = m.title;
      li.append(title);
      const marks = el("div", "coupon-marks");
      if (m.estimated) marks.append(el("span", "mark", "est."));
      if (m.origin === "auto") marks.append(el("span", "mark", "From the news"));
      if (m === next) { const days = Math.round((d - dateOnly(today)) / 864e5); marks.append(el("span", "countdown", days === 0 ? "Today" : `In ${days} day${days === 1 ? "" : "s"}`)); }
      if (m.date < today) marks.append(el("span", "stamp", "Passed"));
      if (marks.childElementCount) li.append(marks);
      return li;
    }));
  }

  /* ---------- News ledger ---------- */
  async function loadArticles() {
    const keys = [];
    for (let i = 0; i < DAYS_BACK; i++) keys.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    const files = await Promise.all(keys.map((k) => getJSON(`sources/${k}.json`, [])));
    const seen = new Set();
    return files.flat().filter((a) => a && a.id && !seen.has(a.id) && seen.add(a.id));
  }

  function renderLedger(articles) {
    const lastVisit = localStorage.getItem("ant:lastVisit");
    const isNew = (a) => lastVisit && a.published > lastVisit;
    const save = () => localStorage.setItem("ant:lastVisit", new Date().toISOString().slice(0, 19) + "Z");
    addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });
    if (!lastVisit) save();

    const tagsPresent = Object.keys(TAG_LABEL).filter((t) => articles.some((a) => (a.tags || []).includes(t)));
    const NAMES = /anthropic|claude|amodei|\bANT\b/i;
    const about = (a) => a.screened || NAMES.test(a.title + " " + (a.snippet || ""));
    const filters = [
      { id: "about", label: "About Anthropic", test: about },
      { id: "all", label: "All", test: () => true },
      { id: "t1", label: "Bloomberg and WSJ", test: (a) => a.tier === 1 },
      { id: "new", label: "New since last visit", test: isNew },
      { id: "unscreened", label: "Unscreened", test: (a) => !a.screened },
      ...tagsPresent.map((t) => ({ id: t, label: TAG_LABEL[t], test: (a) => (a.tags || []).includes(t) })),
    ].map((f) => ({ ...f, n: articles.filter(f.test).length }))
      .filter((f) => f.id === "all" || (f.n && f.n !== articles.length)); // a chip equal to All filters nothing
    const anyScreened = articles.some((a) => a.screened);

    // Until the routine screens them, unscreened stories show only when the headline names Anthropic.
    let active = filters[0].id, shown = PAGE;
    const bar = $("[data-filters]");
    bar.replaceChildren(...filters.map((f) => {
      const b = el("button", "chip", f.label); b.type = "button"; b.setAttribute("aria-pressed", String(f.id === active));
      b.append(el("span", "n", String(f.n)));
      b.onclick = () => { active = f.id; shown = PAGE; bar.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b))); draw(); };
      return b;
    }));
    const newCount = articles.filter(isNew).length;
    $("[data-count]").textContent = `${articles.length} stories in the last ${DAYS_BACK} days` + (newCount ? `, ${newCount} new since your last visit` : "");

    const dayKey = (a) => fmtKey.format(new Date(a.published));
    const sorted = [...articles].sort((a, b) => dayKey(b).localeCompare(dayKey(a)) || a.tier - b.tier || b.published.localeCompare(a.published));

    function draw() {
      const f = filters.find((x) => x.id === active);
      const list = sorted.filter(f.test), page = list.slice(0, shown);
      const host = $("[data-days]"); host.replaceChildren();
      let day = null, group = null, prevTier = null;
      const counts = {};
      list.forEach((a) => { const k = dayKey(a); counts[k] = (counts[k] || 0) + 1; });
      for (const a of page) {
        const k = dayKey(a);
        if (k !== day) {
          day = k;
          const sec = el("section", "day");
          const h = el("h3", "day-head", dayLabel(k)); h.append(el("span", null, `${counts[k]} ${counts[k] === 1 ? "story" : "stories"}`));
          const cols = el("div", "cols"); cols.setAttribute("aria-hidden", "true");
          cols.append(el("span", null, "Time IST"), el("span", null, "Outlet"), el("span", null, "Headline"));
          group = el("ol"); sec.append(h, cols, group); host.append(sec); prevTier = null;
        }
        const brk = prevTier === 1 && a.tier !== 1; // Bloomberg and WSJ lead each day; mark where they end
        prevTier = a.tier;
        const li = el("li", "row" + (isNew(a) ? " is-new" : "") + (brk ? " tier-break" : ""));
        li.append(el("span", "row-time", fmtTime.format(new Date(a.published))));
        li.append(el("span", "row-outlet" + (a.tier === 1 ? " t1" : ""), a.outlet));
        const t = el("p", "row-title"), link = el("a", null, a.title); link.href = a.link; link.target = "_blank"; link.rel = "noopener";
        t.append(link); li.append(t);
        if (a.why) li.append(el("p", "row-why", a.why));
        const tags = el("div", "row-tags");
        if (isNew(a)) tags.append(el("span", "mark new", "New"));
        (a.tags || []).forEach((tag) => tags.append(el("span", "mark", TAG_LABEL[tag] || tag)));
        if (!a.screened && anyScreened) tags.append(el("span", "mark", "Unscreened"));
        if (tags.childElementCount) li.append(tags);
        group.append(li);
      }
      const more = $("[data-more]");
      more.hidden = list.length <= shown;
      more.textContent = `Show ${Math.min(PAGE, list.length - shown)} more stories`;
      $("[data-ledger-empty]").hidden = list.length > 0;
    }
    $("[data-more]").onclick = () => { shown += PAGE; draw(); };
    draw();
  }

  async function main() {
    const [meta, price, brief, timeline] = await Promise.all([
      getJSON("data/meta.json", {}), getJSON("data/price.json", null),
      getJSON("data/brief.json", null), getJSON("data/timeline.json", []),
    ]);
    drawFrame();
    drawRosette(price && price.last_close && price.last_close.close);
    engrave();
    renderFace(price, meta);
    renderChart(price);
    renderBrief(brief, meta);
    renderMilestones(timeline);
    renderLedger(await loadArticles());
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(drawFrame, 100); }).observe($(".cert"));
  }
  main();
})();
