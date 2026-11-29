"use strict";
(() => {
  const TZ = "Asia/Kolkata";
  const IPO = 83;
  const PAGE = matchMedia("(max-width: 820px)").matches ? 8 : 12;
  const DAYS_BACK = 15;
  const NAMES = /anthropic|claude|amodei|\bANT\b/i;
  const TAG_LABEL = {
    earnings: "Earnings", guidance: "Guidance", analyst: "Analysts", "lockup-insider": "Lock-up and insiders",
    index: "Index", product: "Product", partnership: "Partnerships", "regulation-legal": "Regulation and legal",
    leadership: "Leadership", competition: "Competition", macro: "Markets",
  };

  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svg = (tag, attrs = {}) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const link = (href, text, cls) => { const a = el("a", cls, text); a.href = href; a.target = "_blank"; a.rel = "noopener"; return a; };

  const inIST = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts });
  const fTime = inIST({ hour: "2-digit", minute: "2-digit", hour12: false });
  const fDayShort = inIST({ day: "numeric", month: "short" });
  const fKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const cal = (iso) => new Date(iso + "T12:00:00Z"); // a calendar date, the same in every zone
  const calFmt = (iso, opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(cal(iso));
  const num = (v, d = 2) => v.toFixed(d);
  const signed = (v, d = 2) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
  const dir = (v) => (v >= 0 ? "up" : "down");
  const vol = (v) => (v >= 1e9 ? num(v / 1e9, 2) + "bn" : num(v / 1e6, 1) + "m");

  async function getJSON(path, fallback) {
    try { const r = await fetch(path, { cache: "no-cache" }); return r.ok ? await r.json() : fallback; }
    catch { return fallback; }
  }

  /* ---------- Masthead ---------- */
  function renderMast(meta, price) {
    $("[data-edition]").textContent = "Morning sheet · " + inIST({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
    const s = $("[data-status]");
    const parts = [];
    if (meta.last_sweep) parts.push(`Updated ${fTime.format(new Date(meta.last_sweep))} IST`);
    if (price && price.source && price.source !== "none") parts.push(price.source === "yahoo" ? "Prices: Yahoo Finance" : "Prices: Nasdaq");
    s.textContent = parts.join(" · ");
    const warn = (t) => { s.append(" · "); s.append(el("span", "warn", t)); };
    if (meta.price === "stale") warn("Price not refreshed");
    if (meta.news === "failed") warn("News fetch failed");
  }

  /* ---------- Quote row ---------- */
  function renderQuote(price) {
    const bars = (price && price.closes) || [], last = price && price.last_close, prev = price && price.prev_close;
    if (!last) { $("[data-close]").textContent = "n/a"; $("[data-close-label]").textContent = "No price data yet"; return; }
    $("[data-close-label]").textContent = "Last close, " + calFmt(last.date, { weekday: "short", day: "numeric", month: "short" });
    $("[data-close]").textContent = num(last.close);
    const cells = [];
    if (prev) {
      const d = last.close - prev.close;
      cells.push(["Chg", signed(d), dir(d)], ["% Chg", signed((d / prev.close) * 100) + "%", dir(d)]);
    }
    if (last.open != null) cells.push(["Open", num(last.open)], ["High", num(last.high)], ["Low", num(last.low)]);
    if (last.volume != null) cells.push(["Volume", vol(last.volume)]);
    const vi = ((last.close - IPO) / IPO) * 100;
    cells.push(["vs IPO $83", signed(vi) + "%", dir(vi)]);
    const r = price.since_ipo || { low: Math.min(...bars.map((b) => b.close)), high: Math.max(...bars.map((b) => b.close)) };
    cells.push(["Since IPO", `${num(r.low)} to ${num(r.high)}`]);
    $("[data-cells]").replaceChildren(...cells.map(([k, v, c]) => {
      const d = el("div"); d.append(el("dt", null, k), el("dd", c || null, v)); return d;
    }));
  }

  /* ---------- Candle chart, linked to the daily prices table ---------- */
  const niceStep = (raw) => { const p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return p * (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10); };

  function renderChart(price) {
    const host = $("[data-chart]");
    const bars = ((price && price.closes) || []).map((b) => ({ ...b, open: b.open ?? b.close, high: b.high ?? b.close, low: b.low ?? b.close }));
    if (bars.length < 2) { host.replaceChildren(el("p", "plot-empty", "The chart appears after two trading days.")); return; }
    let readingIdx = bars.length - 1;

    const draw = () => {
      const w = host.clientWidth, h = host.clientHeight, pl = 4, pr = 44, pt = 6, pb = 20;
      const hasVol = bars.some((b) => b.volume), vb = hasVol ? Math.round(h * 0.2) : 0;
      const lo0 = Math.min(IPO, ...bars.map((b) => b.low)), hi0 = Math.max(IPO, ...bars.map((b) => b.high));
      const step = niceStep((hi0 - lo0) / 5), lo = Math.floor(lo0 / step) * step, hi = Math.ceil(hi0 / step) * step;
      const ph = h - pt - pb - vb - 8, Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * ph;
      const slot = (w - pl - pr) / bars.length, X = (i) => pl + slot * i + slot / 2, bw = Math.max(3, Math.min(22, slot * 0.5));
      const vmax = Math.max(...bars.map((b) => b.volume || 0)) || 1;
      const s = svg("svg", { viewBox: `0 0 ${w} ${h}`, role: "img",
        "aria-label": `Daily candles for ANT from ${calFmt(bars[0].date, { day: "numeric", month: "short" })} to ${calFmt(bars.at(-1).date, { day: "numeric", month: "short" })}. Use the arrow keys to read each day.` });
      for (let v = lo; v <= hi + step / 2; v += step) {
        s.append(svg("line", { class: "grid", x1: pl, x2: w - pr, y1: Y(v), y2: Y(v) }));
        const t = svg("text", { x: w - pr + 6, y: Y(v) + 4 }); t.textContent = num(v, step < 1 ? 2 : 0); s.append(t);
      }
      s.append(svg("line", { class: "ipo", x1: pl, x2: w - pr, y1: Y(IPO), y2: Y(IPO) }));
      const il = svg("text", { class: "ipo-label", x: pl + 2, y: Y(IPO) - 5 }); il.textContent = "IPO 83.00"; s.append(il);
      const cursor = svg("line", { class: "x", y1: pt, y2: h - pb }); s.append(cursor);
      const groups = bars.map((b, i) => {
        const up = b.close >= b.open, x = X(i), g = svg("g", { class: "bar", style: `--i:${i}` });
        g.append(svg("line", { class: up ? "c-up" : "c-down", x1: x, x2: x, y1: Y(b.high), y2: Y(b.low) }));
        const top = Y(Math.max(b.open, b.close));
        g.append(svg("rect", { class: up ? "c-up" : "c-down", x: x - bw / 2, y: top, width: bw, height: Math.max(1.5, Y(Math.min(b.open, b.close)) - top) }));
        if (hasVol && b.volume) {
          const vh = (b.volume / vmax) * vb; g.append(svg("rect", { class: "vol", x: x - bw / 2, y: h - pb - vh, width: bw, height: vh }));
          if (b.volume === vmax) { const vt = svg("text", { class: "vol-label", x, y: h - pb - vh - 4, "text-anchor": "middle" }); vt.textContent = "Vol " + vol(b.volume); g.append(vt); }
        }
        s.append(g);
        if (bars.length <= 12 || i % Math.ceil(bars.length / 8) === 0 || i === bars.length - 1) {
          const t = svg("text", { x, y: h - 5, "text-anchor": "middle" }); t.textContent = calFmt(b.date, { day: "numeric", month: "short" }); s.append(t);
        }
        return g;
      });
      const readout = el("div", "readout");
      host.replaceChildren(s, readout);

      const show = (i, fromTable) => {
        readingIdx = Math.max(0, Math.min(bars.length - 1, i));
        const b = bars[readingIdx], x = X(readingIdx);
        groups.forEach((g, j) => g.classList.toggle("on", j === readingIdx));
        cursor.setAttribute("x1", x); cursor.setAttribute("x2", x);
        readout.replaceChildren(el("strong", null, calFmt(b.date, { weekday: "short", day: "numeric", month: "short" })), el("br"),
          `O ${num(b.open)}  H ${num(b.high)}  L ${num(b.low)}  C ${num(b.close)}`, el("br"),
          (b.volume ? `Vol ${vol(b.volume)}  ·  ` : "") + `${signed(((b.close - IPO) / IPO) * 100)}% vs IPO`);
        const rw = readout.offsetWidth;
        readout.style.transform = `translate(${Math.min(Math.max(0, x - rw / 2), w - rw)}px, ${Math.max(0, Y(b.high) - readout.offsetHeight - 10)}px)`;
        host.classList.add("is-reading");
        document.querySelectorAll("[data-prices] tr").forEach((tr) => tr.classList.toggle("on", tr.dataset.date === b.date));
        if (!fromTable) host.dataset.reading = b.date;
      };
      const hide = () => { host.classList.remove("is-reading"); groups.forEach((g) => g.classList.remove("on")); document.querySelectorAll("[data-prices] tr.on").forEach((tr) => tr.classList.remove("on")); };
      host.onpointermove = (e) => show(Math.floor((e.clientX - host.getBoundingClientRect().left - pl) / slot));
      host.onpointerleave = hide;
      host.tabIndex = 0;
      host.onfocus = () => show(readingIdx);
      host.onblur = hide;
      host.onkeydown = (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); show(readingIdx + (e.key === "ArrowRight" ? 1 : -1)); }
      };
      host.showDate = (d) => { const i = bars.findIndex((b) => b.date === d); if (i >= 0) show(i, true); };
      host.hideReading = hide;
    };
    draw();
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }).observe(host);
  }

  function renderPrices(price) {
    const bars = ((price && price.closes) || []).slice();
    const rows = bars.map((b, i) => {
      const base = i ? bars[i - 1].close : IPO, d = b.close - base;
      const tr = el("tr"); tr.dataset.date = b.date;
      tr.append(el("td", null, calFmt(b.date, { day: "numeric", month: "short" })), el("td", "r", num(b.close)),
        el("td", "r " + dir(d), signed(d)), el("td", "r " + dir(d), signed((d / base) * 100, 1) + "%"),
        el("td", "r", b.volume ? vol(b.volume) : ""));
      if (!i) tr.title = "First day: change against the $83 IPO price";
      return tr;
    }).reverse();
    const body = $("[data-prices]"); body.replaceChildren(...rows);
    const plot = $("[data-chart]");
    body.onpointerover = (e) => { const tr = e.target.closest("tr"); if (tr && plot.showDate) plot.showDate(tr.dataset.date); };
    body.onpointerleave = () => plot.hideReading && plot.hideReading();
  }

  /* ---------- The ranked five ---------- */
  function renderMatters(brief, meta, articles, isNew) {
    const list = $("[data-matters]"), note = $("[data-matters-note]");
    const lines = (brief && brief.lines) || [];
    const fresh = lines.length && meta.screen !== "pending" && meta.screen !== "failed";
    if (fresh) {
      $("[data-matters-title]").textContent = "What matters this morning";
      const byLink = new Map(articles.map((a) => [a.link, a]));
      const when = (a) => `${fDayShort.format(new Date(a.published))} ${fTime.format(new Date(a.published))}`;
      list.replaceChildren(...lines.slice(0, 5).map((l) => {
        const links = l.links || [], main = byLink.get(links[0]);
        const li = el("li", main && isNew(main) ? "lit" : null), t = el("p", "t");
        if (links[0]) t.append(link(links[0], l.text)); else t.textContent = l.text;
        li.append(t);
        const s = el("p", "s");
        if (main) s.append(`${main.outlet} · ${when(main)}`);
        links.slice(1).forEach((href, i) => {
          const a = byLink.get(href);
          s.append(s.childNodes.length ? " · also: " : "Also: ");
          s.append(link(href, a ? a.outlet : `source ${i + 2}`, "also"));
        });
        if (s.childNodes.length) li.append(s);
        return li;
      }));
      if (brief.date) { note.hidden = false; note.textContent = `Ranked by this morning's screening, ${calFmt(brief.date, { day: "numeric", month: "short" })}. Every line links to its source.`; }
      return;
    }
    $("[data-matters-title]").textContent = "Latest on Anthropic";
    const cutoff = new Date(Date.now() - 48 * 3600e3).toISOString();
    const pool = articles.filter((a) => NAMES.test(a.title + " " + (a.snippet || "")));
    const recent = pool.filter((a) => a.published >= cutoff);
    const pick = (recent.length >= 5 ? recent : pool).slice().sort((a, b) => a.tier - b.tier || b.published.localeCompare(a.published)).slice(0, 5);
    list.replaceChildren(...pick.map((a) => {
      const li = el("li", isNew(a) ? "lit" : null), t = el("p", "t");
      t.append(link(a.link, a.title)); li.append(t);
      li.append(el("p", "s", `${a.outlet} · ${fDayShort.format(new Date(a.published))} ${fTime.format(new Date(a.published))}`));
      return li;
    }));
    note.hidden = false;
    note.textContent = meta.screen === "failed"
      ? "This morning's screening failed, so these are the latest headlines naming Anthropic, Bloomberg and WSJ first."
      : "Not yet screened: the latest headlines naming Anthropic, Bloomberg and WSJ first. The 06:45 IST screening replaces this with a ranked brief.";
  }

  /* ---------- Coverage ---------- */
  function renderCoverage(articles, isNew) {
    const about = (a) => a.screened || NAMES.test(a.title + " " + (a.snippet || ""));
    const tags = Object.keys(TAG_LABEL).filter((t) => articles.some((a) => (a.tags || []).includes(t)));
    const filters = [
      { id: "about", label: "Anthropic", test: about },
      { id: "t1", label: "Bloomberg, WSJ", test: (a) => a.tier === 1 && about(a) },
      { id: "new", label: "New", test: isNew },
      ...tags.map((t) => ({ id: t, label: TAG_LABEL[t], test: (a) => (a.tags || []).includes(t) })),
      { id: "all", label: "All", test: () => true },
    ].map((f) => ({ ...f, n: articles.filter(f.test).length }))
      .filter((f) => f.id === "all" || (f.n && f.n !== articles.length));
    const anyScreened = articles.some((a) => a.screened);
    const sorted = articles.slice().sort((a, b) => b.published.localeCompare(a.published));
    let active = filters[0].id, shown = PAGE;

    const bar = $("[data-filters]");
    bar.replaceChildren(...filters.map((f) => {
      const b = el("button", "chip", f.label); b.type = "button"; b.setAttribute("aria-pressed", String(f.id === active));
      b.append(el("span", "n", String(f.n)));
      b.onclick = () => { active = f.id; shown = PAGE; bar.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b))); draw(); };
      return b;
    }));
    const newCount = articles.filter(isNew).length;
    $("[data-count]").textContent = `${articles.length} stories, ${DAYS_BACK} days` + (newCount ? ` · ${newCount} new since your last visit` : "");

    function draw() {
      const f = filters.find((x) => x.id === active), list = sorted.filter(f.test);
      $("[data-coverage]").replaceChildren(...list.slice(0, shown).map((a) => {
        const d = new Date(a.published), tr = el("tr", isNew(a) ? "lit" : null);
        tr.append(el("td", null, `${fDayShort.format(d)} ${fTime.format(d)}`), el("td", a.tier === 1 ? "t1" : null, a.outlet));
        const td = el("td"); td.append(link(a.link, a.title));
        if (a.why) td.append(el("span", "why", a.why));
        const marks = [];
        if (isNew(a)) marks.push(el("span", "tag new", "New"));
        (a.tags || []).forEach((t) => marks.push(el("span", "tag", TAG_LABEL[t] || t)));
        if (anyScreened && !a.screened) marks.push(el("span", "tag", "Unscreened"));
        if (marks.length) { const m = el("span", "why"); m.append(...marks); td.append(m); }
        tr.append(td); return tr;
      }));
      $("[data-cov-empty]").hidden = list.length > 0;
      const more = $("[data-more]");
      more.hidden = list.length <= shown;
      more.textContent = `Show ${Math.min(PAGE, list.length - shown)} more of ${list.length - shown}`;
    }
    $("[data-more]").onclick = () => { shown += PAGE; draw(); };
    draw();
  }

  /* ---------- Milestones ---------- */
  function renderMilestones(timeline) {
    const today = fKey.format(new Date());
    const items = (timeline || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const next = items.find((m) => m.date >= today);
    const upcoming = items.filter((m) => m.date >= today), past = items.filter((m) => m.date < today).reverse();
    $("[data-milestones]").replaceChildren(...upcoming.concat(past).map((m) => {
      const isPast = m.date < today, days = Math.round((cal(m.date) - cal(today)) / 864e5);
      const tr = el("tr", m === next ? "next" : isPast ? "past" : null);
      const sameYear = m.date.slice(0, 4) === today.slice(0, 4);
      tr.append(el("td", null, calFmt(m.date, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "2-digit" })));
      const td = el("td");
      if (m.link) td.append(link(m.link, m.title)); else td.append(m.title);
      if (m.estimated) td.append(el("span", "est", " (est.)"));
      if (m.origin === "auto") td.append(el("span", "est", " · from the news"));
      tr.append(td, el("td", "r", isPast ? "Passed" : days === 0 ? "Today" : `${days}d`));
      return tr;
    }));
  }

  /* ---------- Data ---------- */
  async function loadArticles() {
    const keys = Array.from({ length: DAYS_BACK }, (_, i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    const files = await Promise.all(keys.map((k) => getJSON(`sources/${k}.json`, [])));
    const seen = new Set();
    return files.flat().filter((a) => a && a.id && !seen.has(a.id) && seen.add(a.id));
  }

  function lastVisitTracker() {
    const last = localStorage.getItem("ant:lastVisit");
    const save = () => localStorage.setItem("ant:lastVisit", new Date().toISOString().slice(0, 19) + "Z");
    addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });
    if (!last) save();
    return (a) => Boolean(last && a.published > last); // stays lit for this whole visit
  }

  async function main() {
    const isNew = lastVisitTracker();
    const [meta, price, brief, timeline, articles] = await Promise.all([
      getJSON("data/meta.json", {}), getJSON("data/price.json", null), getJSON("data/brief.json", null),
      getJSON("data/timeline.json", []), loadArticles(),
    ]);
    renderMast(meta, price);
    renderQuote(price);
    renderPrices(price);
    renderChart(price);
    renderMatters(brief, meta, articles, isNew);
    renderCoverage(articles, isNew);
    renderMilestones(timeline);
  }
  main();
})();
