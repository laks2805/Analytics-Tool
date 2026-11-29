/* ============================================================================
 * O2C Recon — Frontend Controller  (app.js)
 * Fully client-side: reads everything from window.DATA (see data.js). No API.
 * Routing, rendering, dark/light toggle, filters, Sales Timeline charts & CSV.
 * ========================================================================== */
(function () {
  "use strict";
  const { aed, aedRaw, num } = window.DATA;

  // ---- Inline SVG icons (renders with no icon CDN) -------------------------
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>',
    "rotate-ccw": '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    "trending-up": '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ""}</svg>`;
  function paintIcons(root) {
    (root || document).querySelectorAll("[data-ico]").forEach((el) => {
      if (!el.dataset.painted) { el.innerHTML = svg(el.dataset.ico); el.dataset.painted = "1"; }
    });
  }

  // ---- Config & state ------------------------------------------------------
  const PAGES = [
    { key: "overview", name: "Overview", ico: "grid" },
    { key: "orders", name: "Orders", ico: "list" },
    { key: "return-insights", name: "Return insights", ico: "trending-up" },
    { key: "category-pnl", name: "Category P&L", ico: "pie" },
    { key: "sku-pnl", name: "SKU P&L", ico: "tag" },
  ];
  const PAGE_NAME = Object.fromEntries(PAGES.map((p) => [p.key, p.name]));
  const PANEL_FOR = {
    exec: "view-exec", profitability: "view-profitability", overview: "view-overview",
    orders: "view-orders",
    "return-insights": "view-return-insights", "category-pnl": "view-category-pnl",
    "sku-pnl": "view-sku-pnl",
  };
  const REASON_COLORS = {
    "Size & Fit": "#3b82f6", "Change of mind": "#ec4899", "Quality": "#f59e0b",
    "Wrong item sent": "#eab308", "Damaged in transit": "#06b6d4", "Reason not captured": "#8b5cf6",
  };
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const TREND_COLORS = { noon: "#3B82F6", amazon: "#8B85F5", namshi: "#D96B9B", sharafdg: "#D99B38", spinneys: "#2FA882" };

  const state = {
    channel: "noon", page: "overview",
    ordersPage: 1, ordersLimit: 50, ordersStatus: "ALL", ordersSearch: "", ordersCategory: "ALL",
    skuCategory: "ALL", skuSearch: "", skuSort: { key: "gross", dir: -1 }, skuPage: 1, skuLimit: 25, skuShowAll: false,
    returnSubtab: "reasons",
    tlTimeframe: "90", tlGranularity: "daily",
    metric: { receipts: "value", payment: "value", courier: "value", recon: "orders" },
    filters: { window: "fy", from: "", to: "", category: "ALL" }, // unified filter bar
    execTrend: { metric: "net", hidden: {}, solo: null },
    riTrend: { metric: "reason", hidden: {}, solo: null },
    profView: "all", profExpand: {},
    charts: {}, activeOrder: null,
  };
  const bundle = () => window.DATA.get(state.channel);
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const setHtml = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };
  const metaCell = (label, val) => `<div><div class="text-[9.5px] text-faint font-semibold uppercase">${label}</div><div class="font-medium" style="word-break:break-word">${val}</div></div>`;
  function makeChart(id, config) {
    if (state.charts[id]) { state.charts[id].destroy(); delete state.charts[id]; }
    const el = document.getElementById(id);
    if (!el || !window.Chart) return;
    state.charts[id] = new Chart(el.getContext("2d"), config);
  }
  // Shared, theme-aware chart styling (re-read on every render, so it re-themes on toggle)
  function chartTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const tooltip = {
      backgroundColor: dark ? "#161922" : "#0F172A",
      titleColor: "#F8FAFC",
      bodyColor: dark ? "#CBD5E1" : "#E2E8F0",
      footerColor: dark ? "#818CF8" : "#A5B4FC",
      borderColor: dark ? "#2E3545" : "#334155", borderWidth: 1, padding: 10, cornerRadius: 8,
      titleFont: { size: 11.5, weight: "600", family: "Inter" }, bodyFont: { size: 11, family: "Inter" },
      footerFont: { size: 10.5, weight: "600", family: "Inter" }, usePointStyle: true, boxPadding: 4,
    };
    return {
      axis: dark ? "#8B95A5" : "#64748B",
      grid: dark ? "#1F2430" : "rgba(226,232,240,0.8)",
      legend: { position: "top", align: "center", labels: { boxWidth: 6, boxHeight: 6, usePointStyle: true, pointStyle: "circle", color: dark ? "#94A3B8" : "#475569", font: { size: 11, family: "Inter" }, padding: 12 } },
      tooltip,
    };
  }

  // ---- Reusable editorial spline trend -------------------------------------
  function fmtWeek(mmdd) { const m = +mmdd.slice(0, 2), d = +mmdd.slice(3, 5); return `${MON[m - 1]} ${d}`; }
  function trendGradient(ctx, color) {
    const ch = ctx.chart, a = ch.chartArea; if (!a) return "transparent";
    const g = ch.ctx.createLinearGradient(0, a.top, 0, a.bottom);
    g.addColorStop(0, hexA(color, 0.10)); g.addColorStop(1, hexA(color, 0)); return g;
  }
  function endLabelsPlugin(fmt) {
    return { id: "endLabels", afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      chart.data.datasets.forEach((ds, i) => {
        const meta = chart.getDatasetMeta(i); if (!meta || meta.hidden || !meta.data.length) return;
        const p = meta.data[meta.data.length - 1];
        ctx.save(); ctx.font = "600 10px Inter"; ctx.fillStyle = ds.borderColor; ctx.textBaseline = "middle";
        ctx.fillText(fmt(ds.data[ds.data.length - 1]), p.x + 7, p.y); ctx.restore();
      });
    } };
  }
  function hatchPlugin(dashStart) {
    return { id: "hatch", beforeDatasetsDraw(chart) {
      if (dashStart == null || dashStart < 0) return;
      const { ctx, chartArea: a, scales } = chart; const x0 = Math.max(a.left, scales.x.getPixelForValue(dashStart));
      const css = getComputedStyle(document.documentElement);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, a.top, a.right - x0, a.bottom - a.top); ctx.clip();
      ctx.strokeStyle = css.getPropertyValue("--line-strong").trim() || "#94a3b8"; ctx.globalAlpha = 0.22; ctx.lineWidth = 1;
      const h = a.bottom - a.top;
      for (let x = x0 - h; x < a.right; x += 7) { ctx.beginPath(); ctx.moveTo(x, a.bottom); ctx.lineTo(x + h, a.top); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 1; ctx.font = "600 9.5px Inter";
      const txt = "• In settlement cycle", tw = ctx.measureText(txt).width;
      ctx.fillStyle = css.getPropertyValue("--warn").trim() || "#d97706";
      ctx.fillText(txt, Math.min(a.right - tw - 6, x0 + 6), a.top + 9); ctx.restore();
    } };
  }
  function soloKey(st, k) { if (st.solo === k) { st.solo = null; } else { st.solo = k; st.hidden = {}; } }
  function renderPills(legendId, series, st, rerender) {
    setHtml(legendId, series.map((s) => {
      const off = st.solo ? st.solo !== s.key : !!st.hidden[s.key];
      return `<span class="legpill ${off ? "off" : ""}" data-k="${s.key}"><span class="dot" style="background:${s.color}"></span>${s.name} <span class="val">${s.endLabel}</span></span>`;
    }).join(""));
    document.getElementById(legendId).querySelectorAll(".legpill").forEach((p) => {
      let timer = null;
      p.addEventListener("click", (e) => {
        if (e.altKey || e.shiftKey) { soloKey(st, p.dataset.k); rerender(); return; }
        clearTimeout(timer); timer = setTimeout(() => { st.solo = null; st.hidden[p.dataset.k] = !st.hidden[p.dataset.k]; rerender(); }, 210);
      });
      p.addEventListener("dblclick", () => { clearTimeout(timer); soloKey(st, p.dataset.k); rerender(); });
    });
  }
  // cfg: {canvasId, legendId, labels, series:[{key,name,color,data[],endLabel}], st, rerender, yPct, fmt}
  function drawTrend(cfg) {
    const t = chartTheme();
    const visible = cfg.series.filter((s) => (cfg.st.solo ? cfg.st.solo === s.key : !cfg.st.hidden[s.key]));
    const dashStart = Math.max(0, cfg.labels.length - 2);
    const datasets = visible.map((s) => ({
      label: s.name, data: s.data, borderColor: s.color, borderWidth: 2, tension: 0.38,
      pointRadius: (c) => (c.dataIndex === cfg.labels.length - 1 ? 3 : 0), pointHoverRadius: 5,
      pointBackgroundColor: s.color, pointBorderColor: s.color,
      fill: true, backgroundColor: (c) => trendGradient(c, s.color),
      segment: { borderDash: (c) => (c.p1DataIndex >= dashStart ? [4, 4] : undefined) },
    }));
    makeChart(cfg.canvasId, {
      type: "line",
      data: { labels: cfg.labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        layout: { padding: { right: 56, top: 14 } },
        plugins: { legend: { display: false }, tooltip: Object.assign({}, t.tooltip, { callbacks: { label: (x) => ` ${x.dataset.label}: ${cfg.fmt(x.parsed.y)}` } }) },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9.5 }, maxRotation: 0, autoSkipPadding: 14 } },
          y: { grid: { color: t.grid, drawTicks: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9.5 }, padding: 6, callback: cfg.fmt } },
        },
      },
      plugins: [endLabelsPlugin(cfg.fmt), hatchPlugin(dashStart)],
    });
    renderPills(cfg.legendId, cfg.series, cfg.st, cfg.rerender);
  }
  function windowIndices(weeks, win) {
    const n = weeks.length;
    if (win === "13w") return Array.from({ length: Math.min(13, n) }, (_, i) => n - Math.min(13, n) + i);
    if (win === "4w") return Array.from({ length: Math.min(4, n) }, (_, i) => n - Math.min(4, n) + i);
    if (/^\d{2}$/.test(win)) { const idx = []; weeks.forEach((w, i) => { if (w.label.slice(0, 2) === win) idx.push(i); }); return idx.length ? idx : weeks.map((_, i) => i); }
    return weeks.map((_, i) => i); // fy
  }

  // ---- Theme ---------------------------------------------------------------
  function applyThemeUI() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    // Action-based pill: shows the mode you'll switch TO (sun = go to light, warm accent in dark)
    setText("theme-label", dark ? "Light mode" : "Dark mode");
    const btn = document.getElementById("btn-theme");
    if (btn) {
      const ico = btn.querySelector(".ico");
      if (ico) { ico.dataset.ico = dark ? "sun" : "moon"; ico.innerHTML = svg(ico.dataset.ico); ico.style.color = dark ? "#FBBF24" : ""; }
    }
  }
  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("o2c-theme", next); } catch (e) {}
    applyThemeUI();
    render(); // re-render so Chart.js picks up themed colours
  }

  // ---- Sidebar: collapsible "All Channels" group + channel accordions ------
  const ALL_PAGES = [{ key: "exec", name: "Executive Overview", ico: "grid" }, { key: "profitability", name: "Profitability Summary", ico: "layers" }];
  const ALL_KEY = "__all__";
  const isAllPage = (p) => p === "exec" || p === "profitability";
  function buildSidebar() {
    const nav = document.getElementById("sidebar-nav");
    const allGroup = `
      <div class="channel-group" data-channel="${ALL_KEY}">
        <div class="sidebar-category ${isAllPage(state.page) ? "active-channel" : ""}">
          <span>All Channels</span><span class="ico cat-chevron" data-ico="chevron-down"></span></div>
        <div class="channel-links">
          ${ALL_PAGES.map((p) => `<a class="sidebar-nav-link ${isAllPage(state.page) && p.key === state.page ? "active" : ""}" data-channel="${ALL_KEY}" data-page="${p.key}">
            <span class="ico" data-ico="${p.ico}"></span><span>${p.name}</span></a>`).join("")}
        </div></div>`;
    const groups = window.DATA.channelList.map((ch) => `
      <div class="channel-group" data-channel="${ch.key}">
        <div class="sidebar-category ${ch.key === state.channel && !isAllPage(state.page) ? "active-channel" : ""}">
          <span>${ch.name}</span><span class="ico cat-chevron" data-ico="chevron-down"></span></div>
        <div class="channel-links">
          ${PAGES.map((p) => `<a class="sidebar-nav-link ${ch.key === state.channel && p.key === state.page && !isAllPage(state.page) ? "active" : ""}" data-channel="${ch.key}" data-page="${p.key}">
            <span class="ico" data-ico="${p.ico}"></span><span>${p.name}</span></a>`).join("")}
        </div></div>`).join("");
    nav.innerHTML = allGroup + groups;
    paintIcons(nav);
    nav.querySelectorAll(".channel-group").forEach((g) => {
      g.querySelector(".sidebar-category").addEventListener("click", () => {
        g.classList.toggle("collapsed");
        const chev = g.querySelector(".cat-chevron");
        chev.dataset.ico = g.classList.contains("collapsed") ? "chevron-right" : "chevron-down";
        chev.dataset.painted = ""; paintIcons(g);
      });
      g.querySelectorAll(".sidebar-nav-link").forEach((a) =>
        a.addEventListener("click", (e) => {
          e.preventDefault(); g.classList.remove("collapsed");
          if (a.dataset.channel === ALL_KEY) navigateTo(null, a.dataset.page);
          else navigateTo(a.dataset.channel, a.dataset.page);
        }));
    });
  }
  function syncSidebar() {
    const nav = document.getElementById("sidebar-nav");
    nav.querySelectorAll(".channel-group").forEach((g) => {
      const isAll = g.dataset.channel === ALL_KEY;
      const cur = isAll ? isAllPage(state.page) : (g.dataset.channel === state.channel && !isAllPage(state.page));
      g.querySelector(".sidebar-category").classList.toggle("active-channel", cur);
      g.querySelectorAll(".sidebar-nav-link").forEach((a) =>
        a.classList.toggle("active", isAll
          ? (isAllPage(state.page) && a.dataset.page === state.page)
          : (a.dataset.channel === state.channel && a.dataset.page === state.page && !isAllPage(state.page))));
    });
  }

  // ---- Router --------------------------------------------------------------
  function navigateTo(channel, page) {
    if (channel) state.channel = channel;
    state.page = page || state.page;
    if (state.page === "exec") { setText("breadcrumb-channel", "All Channels"); setText("breadcrumb-page", "Executive Overview"); }
    else if (state.page === "profitability") { setText("breadcrumb-channel", "All Channels"); setText("breadcrumb-page", "Profitability Summary"); }
    else { setText("breadcrumb-channel", bundle().name); setText("breadcrumb-page", PAGE_NAME[state.page] || "Overview"); }
    syncSidebar();
    if (typeof syncFilterBars === "function") syncFilterBars();
    document.getElementById("app-sidebar").classList.remove("open");
    document.querySelectorAll(".view-panel").forEach((p) => p.classList.add("hidden"));
    document.getElementById(PANEL_FOR[state.page] || "view-exec").classList.remove("hidden");
    render();
  }
  function render() {
    switch (state.page) {
      case "exec": renderExec(); break;
      case "profitability": renderProfitability(); break;
      case "overview": renderOverview(); break;
      case "orders":
        setText("orders-page-title", `${bundle().name} — Orders Ledger`);
        renderOrders(); break;
      case "return-insights": renderInsights(); break;
      case "category-pnl": renderCategoryPnl(); break;
      case "sku-pnl": renderSkuPnl(); break;
    }
  }

  // ---- Executive Overview (all channels) — recomputed from filtered facts ---
  function renderExec() {
    const rng = activeRange(); const cat = state.filters.category;
    const chans = window.DATA.channelList.map((c) => { const b = window.DATA.get(c.key); return { key: c.key, name: c.name, b, K: computeKPIs(b, rng.from, rng.to, cat) }; });
    const sum = (f) => chans.reduce((a, c) => a + f(c.K), 0);
    const gross = sum((k) => k.totalSales), net = sum((k) => k.netSales), settled = sum((k) => k.netReceived);
    const receivables = sum((k) => k.receivableTotal), margin = sum((k) => k.netMargin), orders = sum((k) => k.orders);
    const healthy = sum((k) => k.healthy);
    setText("exec-gross", aed(gross)); setText("exec-net", aed(net)); setText("exec-settled", aed(settled));
    setText("exec-collection", (settled / net * 100).toFixed(1) + "%");
    setText("exec-margin", (margin / net * 100).toFixed(1) + "%");
    setText("exec-recon", (healthy / orders * 100).toFixed(1) + "%");
    setText("exec-receivables", aed(receivables));

    const leak = (c) => (c.K.returns + c.K.logisticsCost) / (c.K.netSales || 1);
    const byMargin = [...chans].sort((a, b) => (b.K.netMargin / b.K.netSales) - (a.K.netMargin / a.K.netSales));
    const bySettle = [...chans].sort((a, b) => a.b.summary.settle_days - b.b.summary.settle_days);
    const byLeak = [...chans].sort((a, b) => leak(b) - leak(a));
    setText("exec-ins-margin", byMargin[0].name);
    setText("exec-ins-margin-sub", `${(byMargin[0].K.netMargin / byMargin[0].K.netSales * 100).toFixed(1)}% net contribution margin`);
    setText("exec-ins-settle", bySettle[0].name);
    setText("exec-ins-settle-sub", `~${bySettle[0].b.summary.settle_days} days average payout cycle`);
    setText("exec-ins-leak", byLeak[0].name);
    setText("exec-ins-leak-sub", `${(leak(byLeak[0]) * 100).toFixed(1)}% returns + logistics of net sales`);

    setHtml("exec-matrix-tbody", chans.map((c) => {
      const k = c.K;
      const retPct = (k.returns / (k.totalSales || 1) * 100).toFixed(1);
      const logPct = (k.logisticsCost / (k.netSales || 1) * 100).toFixed(1);
      const codbPct = ((k.netSales - k.netMargin) / (k.netSales || 1) * 100).toFixed(1);
      const marPct = (k.netMargin / (k.netSales || 1) * 100).toFixed(1);
      return `<tr style="cursor:pointer" data-ch="${c.key}"><td class="font-bold">${c.name}</td>
        <td class="num font-medium">${aed(k.totalSales)}</td><td class="num">${aed(k.netSales)}</td>
        <td class="num">${retPct}%</td><td class="num">${logPct}%</td>
        <td class="num ${+codbPct >= 22 ? "text-neg font-semibold" : ""}">${codbPct}%</td>
        <td class="num font-medium">${aed(k.netMargin)}</td>
        <td class="num font-bold text-pos">${marPct}%</td></tr>`;
    }).join(""));
    document.querySelectorAll("#exec-matrix-tbody tr[data-ch]").forEach((tr) =>
      tr.addEventListener("click", () => navigateTo(tr.dataset.ch, "overview")));

    renderExecTrend();
  }

  // Executive multi-line trend (weekly, per channel, per metric) — filtered range + category
  function renderExecTrend() {
    const metric = state.execTrend.metric;
    const rng = activeRange(); const cat = state.filters.category;
    const chans = window.DATA.channelList.map((c) => { const b = window.DATA.get(c.key); return { key: c.key, name: c.name, color: TREND_COLORS[c.key], b, wk: aggregate(dailyFromFacts(b, rng.from, rng.to, cat), "weekly") }; });
    const n = chans[0].wk.length;
    const idx = chans[0].wk.map((_, i) => i);
    const labels = idx.map((i) => fmtWeek(chans[0].wk[i].label));
    const pct = metric === "margin" || metric === "retrto";
    const fmt = pct ? (v) => `${(+v).toFixed(1)}%` : (v) => aed(v);
    // value from that specific week's real components (returns/RTO/CODB all vary per week)
    const valAt = (w) => {
      if (metric === "net") return w.net;
      if (metric === "gross") return w.gross;
      if (metric === "margin") return w.net ? (w.net - w.codb) / w.net * 100 : 0;
      return w.gross ? (w.returns + w.rto) / w.gross * 100 : 0; // retrto
    };
    const series = chans.map((ch) => {
      const data = idx.map((i) => { const v = valAt(ch.wk[i]); return pct ? Math.round(v * 10) / 10 : Math.round(v); });
      const s = idx.reduce((a, i) => { const w = ch.wk[i]; a.gross += w.gross; a.net += w.net; a.returns += w.returns; a.rto += w.rto; a.codb += w.codb; return a; }, { gross: 0, net: 0, returns: 0, rto: 0, codb: 0 });
      const end = metric === "net" ? aed(s.net) : metric === "gross" ? aed(s.gross)
        : metric === "margin" ? (s.net ? (s.net - s.codb) / s.net * 100 : 0).toFixed(1) + "%"
        : (s.gross ? (s.returns + s.rto) / s.gross * 100 : 0).toFixed(1) + "%";
      return { key: ch.key, name: ch.name, color: ch.color, data, endLabel: end };
    });
    drawTrend({ canvasId: "chart-exec-trend", legendId: "exec-trend-legend", labels, series, st: state.execTrend, rerender: renderExecTrend, fmt });
  }

  // ---- Breakdown bar lists (metric-aware) ----------------------------------
  function renderBreakdown(containerId, rows, metricKey, badgeFn) {
    const metric = state.metric[metricKey];
    const valOf = (r) => (metric === "value" ? r.value : r.count);
    const max = Math.max(1, ...rows.map(valOf));
    setHtml(containerId, rows.map((r) => {
      const figure = metric === "value" ? aed(r.value) : num(r.count);
      const w = Math.round(valOf(r) / max * 100);
      return `<div class="flex items-center justify-between gap-2 text-xs">
        <div class="w-40 truncate text-sub font-medium">${r.label}</div>
        <div class="flex-1 bar-bg"><div class="bar-fill ${r.overdue ? "bar-neg" : ""}" style="width:${w}%"></div></div>
        <div class="num font-semibold w-24">${figure} <span class="text-[10px] text-faint font-normal">${r.pct}%</span></div>
      </div>`;
    }).join(""));
  }

  // ---- Filtered compute layer (single source of truth: daily facts) --------
  const DATA_FROM = "2026-04-01", DATA_TO = "2026-11-28";
  function activeRange() {
    return { from: state.filters.from || DATA_FROM, to: state.filters.to || DATA_TO };
  }
  function sumFacts(b, from, to, category) {
    const cats = category && category !== "ALL" ? [category] : window.DATA.categories;
    const a = { g: 0, ret: 0, rto: 0, can: 0, net: 0, com: 0, log: 0, fix: 0, pay: 0, disc: 0, cogs: 0, ad: 0, ord: 0, days: 0 };
    b.facts.forEach((f) => {
      if (f.date < from || f.date > to) return; a.days++;
      cats.forEach((k) => { const c = f.c[k]; if (!c) return; a.g += c.g; a.ret += c.ret; a.rto += c.rto; a.can += c.can; a.net += c.net; a.com += c.com; a.log += c.log; a.fix += c.fix; a.pay += c.pay; a.disc += c.disc; a.cogs += c.cogs; a.ad += c.ad; a.ord += c.ord; });
    });
    return a;
  }
  // Full P&L (incl. settlement) from a summed-facts accumulator + channel ratios
  function pnlFrom(a, ratios) {
    const gmv = a.g + a.disc, totalSales = a.g, returns = a.ret + a.rto, grossRev = a.net;
    const netRev = grossRev / 1.05, vat = grossRev - netRev;
    const provision = a.cogs * 0.03, cogsBase = a.cogs - provision; // split for the report's Stock Diff line
    const grossMargin = netRev - a.cogs, commission = a.com + a.fix, pgFee = a.pay;
    const cm1 = grossMargin - a.log - commission - pgFee, cm2 = cm1 - a.ad;
    const refundsMade = returns * ratios.refundShare, netCashSettled = grossRev * ratios.collect;
    const forwardReceipts = netCashSettled + refundsMade, openReceivables = grossRev * (1 - ratios.collect);
    const orders = Math.round(a.ord);
    return { gmv, discounts: a.disc, totalSales, returns, cancellations: a.can, grossRev, vat, netRev,
      cogs: a.cogs, cogsBase, provision, grossMargin, logistics: a.log, commission, pgFee, commPg: commission + pgFee,
      cm1, adSpend: a.ad, cm2, orders, aov: orders ? totalSales / orders : 0,
      refundsMade, netCashSettled, forwardReceipts, openReceivables, reconRate: ratios.reconRate,
      retPct: a.g ? returns / a.g * 100 : 0, gmPct: netRev ? grossMargin / netRev * 100 : 0,
      logPct: netRev ? a.log / netRev * 100 : 0, comPct: netRev ? (commission + pgFee) / netRev * 100 : 0,
      cm1Pct: netRev ? cm1 / netRev * 100 : 0, adPct: netRev ? a.ad / netRev * 100 : 0, cm2Pct: netRev ? cm2 / netRev * 100 : 0,
      roas: a.ad ? netRev / a.ad : 0, collectionPct: grossRev ? netCashSettled / grossRev * 100 : 0 };
  }
  // Consolidated P&L across several channels (ratios differ, so sum per-channel results)
  function aggPnl(channelKeys, from, to, category) {
    const parts = channelKeys.map((k) => { const b = window.DATA.get(k); return pnlFrom(sumFacts(b, from, to, category), b.ratios); });
    const F = ["gmv", "discounts", "totalSales", "returns", "cancellations", "grossRev", "vat", "netRev", "cogs", "cogsBase", "provision", "grossMargin", "logistics", "commission", "pgFee", "commPg", "cm1", "adSpend", "cm2", "orders", "refundsMade", "netCashSettled", "forwardReceipts", "openReceivables"];
    const t = {}; F.forEach((f) => t[f] = parts.reduce((s, p) => s + p[f], 0));
    t.aov = t.orders ? t.totalSales / t.orders : 0;
    t.retPct = t.totalSales ? t.returns / t.totalSales * 100 : 0;
    t.gmPct = t.netRev ? t.grossMargin / t.netRev * 100 : 0;
    t.logPct = t.netRev ? t.logistics / t.netRev * 100 : 0;
    t.comPct = t.netRev ? t.commPg / t.netRev * 100 : 0;
    t.cm1Pct = t.netRev ? t.cm1 / t.netRev * 100 : 0;
    t.adPct = t.netRev ? t.adSpend / t.netRev * 100 : 0;
    t.cm2Pct = t.netRev ? t.cm2 / t.netRev * 100 : 0;
    t.roas = t.adSpend ? t.netRev / t.adSpend : 0;
    t.collectionPct = t.grossRev ? t.netCashSettled / t.grossRev * 100 : 0;
    t.reconRate = t.orders ? parts.reduce((s, p) => s + p.reconRate * p.orders, 0) / t.orders : 0;
    return t;
  }
  function computeKPIs(b, from, to, category) {
    const a = sumFacts(b, from, to, category);
    const totalSales = Math.round(a.g), cancellations = Math.round(a.can);
    const returns = Math.round(a.ret + a.rto), netSales = Math.round(a.g - a.can - a.ret - a.rto);
    const refundsMade = Math.round(returns * b.ratios.refundShare);
    const netReceived = Math.round(netSales * b.ratios.collect);
    const forwardReceipts = netReceived + refundsMade;
    const orders = Math.max(1, Math.round(a.ord));
    const healthy = Math.round(orders * b.ratios.reconRate / 100);
    const receivableTotal = Math.round(netSales * (1 - b.ratios.collect));
    const moneyNR = Math.round(receivableTotal * 0.64), refundedNB = Math.round(receivableTotal * 0.17), exchNB = receivableTotal - moneyNR - refundedNB;
    const retOrders = Math.round(orders * (returns / (totalSales || 1)));
    return {
      totalSales, cancellations, salesAfterCanc: totalSales - cancellations, returns, netSales,
      forwardReceipts, refundsMade, netReceived, orders, healthy, reconRate: b.ratios.reconRate,
      collection: netSales ? +(netReceived / netSales * 100).toFixed(1) : 0,
      aov: Math.round(totalSales / orders),
      receivableTotal, moneyNR, refundedNB, exchNB, receivableOrders: Math.round(orders * (1 - b.ratios.collect) * 1.6),
      returnsReceived: retOrders, openExchanges: Math.round(retOrders * 0.12),
      logisticsCost: Math.round(a.log), netMargin: Math.round(a.net - (a.com + a.log + a.fix + a.pay)),
      _fullNet: null,
    };
  }
  // ---- Order ledger access (the reconciling per-order source of truth) -------
  function ledgerRange(b, from, to) {
    const all = window.DATA.ordersFor(b.key);
    if (from <= DATA_FROM && to >= DATA_TO) return all;
    return all.filter((o) => o.date >= from && o.date <= to);
  }
  // Aggregate the ledger by SKU within a date range → full per-SKU P&L that
  // sums (across all SKUs) to Category P&L / Overview / Profitability exactly.
  function skuAgg(b, from, to) {
    const rows = {};
    ledgerRange(b, from, to).forEach((o) => {
      let r = rows[o.sku];
      if (!r) r = rows[o.sku] = { sku: o.sku, title: o.title, category: o.cat, catKey: o.catKey,
        gross: 0, returnValue: 0, netRev: 0, cogs: 0, log: 0, com: 0, pay: 0, ad: 0, units: 0, retUnits: 0, delUnits: 0 };
      r.gross += o.gross; r.units += 1;
      if (o.status === "Delivered") { r.delUnits += 1; r.netRev += o.a_netRev; r.cogs += o.a_cogs; r.log += o.a_log; r.com += o.a_com; r.pay += o.a_pay; r.ad += o.a_ad; }
      else { r.returnValue += o.returnValue; r.retUnits += 1; }
    });
    return Object.values(rows).map((r) => {
      const gm = r.netRev - r.cogs, cm1 = gm - r.log - r.com - r.pay, cm2 = cm1 - r.ad;
      return Object.assign(r, { grossMargin: gm, cm1, cm2,
        retPct: r.gross ? r.returnValue / r.gross * 100 : 0,
        gmPct: r.netRev ? gm / r.netRev * 100 : 0,
        logPct: r.netRev ? r.log / r.netRev * 100 : 0,
        cm1Pct: r.netRev ? cm1 / r.netRev * 100 : 0,
        cm2Pct: r.netRev ? cm2 / r.netRev * 100 : 0 });
    });
  }
  // Monthly × category fact rollup for the Category P&L (facts = same source as
  // Overview/Profitability, so every table ties out).
  function catMonthAgg(b, from, to) {
    const months = {}, order = [];
    b.facts.forEach((f) => {
      if (f.date < from || f.date > to) return;
      const m = f.date.slice(0, 7);
      if (!months[m]) { months[m] = {}; order.push(m); }
      window.DATA.categories.forEach((cn) => {
        const c = f.c[cn]; if (!c) return;
        let r = months[m][cn];
        if (!r) r = months[m][cn] = { g: 0, ret: 0, rto: 0, can: 0, net: 0, com: 0, log: 0, fix: 0, pay: 0 };
        r.g += c.g; r.ret += c.ret; r.rto += c.rto; r.can += c.can; r.net += c.net; r.com += c.com; r.log += c.log; r.fix += c.fix; r.pay += c.pay;
      });
    });
    order.sort();
    return { months, order };
  }
  function dailyFromFacts(b, from, to, category) {
    const cats = category && category !== "ALL" ? [category] : window.DATA.categories;
    return b.facts.filter((f) => f.date >= from && f.date <= to).map((f) => {
      let g = 0, net = 0, ret = 0, rto = 0, codb = 0, ord = 0;
      cats.forEach((k) => { const c = f.c[k]; if (!c) return; g += c.g; net += c.net; ret += c.ret; rto += c.rto; codb += c.com + c.log + c.fix + c.pay; ord += c.ord; });
      return { date: f.date, dow: f.dow, gross: Math.round(g), net: Math.round(net), returns: Math.round(ret), rto: Math.round(rto), codb: Math.round(codb), orders: Math.max(1, Math.round(ord)) };
    });
  }

  // ---- Overview ------------------------------------------------------------
  function renderOverview() {
    const b = bundle(); const rng = activeRange(); const cat = state.filters.category;
    const K = computeKPIs(b, rng.from, rng.to, cat);
    // Total Orders comes from the order ledger so the Overview ties to the Orders tab exactly.
    K.orders = Math.max(1, ledgerRange(b, rng.from, rng.to).filter((o) => cat === "ALL" || o.cat === cat).length);
    K.aov = Math.round(K.totalSales / K.orders);
    K.healthy = Math.round(K.orders * b.ratios.reconRate / 100);
    const scale = K.netSales / (b.summary.net || 1); // scale channel-level distributions to the filtered window
    setText("overview-channel-title", b.name);
    const catNote = cat && cat !== "ALL" ? ` · ${cat}` : "";
    const full = rng.from === DATA_FROM && rng.to === DATA_TO;
    setText("overview-orders-count", `${num(K.orders)} orders`);
    setText("header-dates-range", `${full ? "all dates" : "filtered"} (${rng.from} → ${rng.to})${catNote}`);

    const pair = (base, val) => { setText("val-" + base, aed(val)); setText("sub-" + base, aedRaw(val)); };
    pair("total-sales", K.totalSales); pair("cancellations", K.cancellations);
    pair("sales-after-canc", K.salesAfterCanc); pair("returns", K.returns); pair("net-sales", K.netSales);
    pair("forward-receipts", K.forwardReceipts); pair("refunds-made", K.refundsMade); pair("net-received", K.netReceived);
    pair("rec-money", K.moneyNR); pair("rec-refunded", K.refundedNB); pair("rec-exchange", K.exchNB);
    setText("val-receivable-total", aed(K.receivableTotal)); setText("sub-receivable-total", `${num(K.receivableOrders)} orders`);

    setText("kpi-rec-rate", `${K.reconRate}%`);
    setText("kpi-rec-sub", `${num(K.healthy)} of ${num(K.orders)} clean`);
    setText("kpi-collection-rate", `${K.collection}%`);
    setText("kpi-collection-sub", `${aed(K.netReceived)} of ${aed(K.netSales)}`);
    setText("kpi-aov", aed(K.aov));
    setText("kpi-aov-sub", `${aed(K.totalSales)} / ${num(K.orders)} orders`);
    setText("kpi-exchanges-count", num(K.openExchanges));
    setText("kpi-exchanges-sub", `${aed(K.exchNB)} awaiting original back`);
    setText("kpi-returns-count", num(K.returnsReceived));
    setText("kpi-returns-sub", `${aed(K.returns)} across all return causes`);
    setText("kpi-logistics", aed(K.logisticsCost));
    setText("kpi-logistics-sub", "Forward + reverse courier fees");

    // breakdown panels — scaled to the filtered window
    const sc = (v) => Math.round(v * scale);
    renderBreakdown("channel-receipts-list", b.channel_receipts.map((x) => ({ label: x.channel, value: sc(x.amount), count: sc(x.orders), pct: x.pct })), "receipts");
    renderBreakdown("payment-mode-list", b.payment_mode.map((x) => ({ label: x.channel, value: sc(x.amount), count: sc(x.orders), pct: x.pct })), "payment");
    renderBreakdown("courier-partner-list", b.courier_partner.map((x) => ({ label: x.channel, value: sc(x.amount), count: sc(x.orders), pct: x.pct })), "courier");
    renderBreakdown("recon-status-list", b.recon_status.map((x) => ({ label: x.status, value: sc(x.amount), count: sc(x.count), pct: x.pct })), "recon");

    // returns by cause — scaled
    setHtml("returns-cause-tbody", b.returns_by_cause.map((c) => {
      const t = c.type === "Total";
      const ordS = num(sc(parseInt(String(c.orders).replace(/,/g, "")) || 0));
      const uniS = num(sc(parseInt(String(c.units).replace(/,/g, "")) || 0));
      return `<tr class="${t ? "is-total" : ""}"><td>${c.type}</td><td class="num text-sub">${ordS}</td>
        <td class="num text-sub">${uniS}</td><td class="num font-medium">${aed(sc(c.value))}</td></tr>`;
    }).join(""));
    // ageing — scaled
    setHtml("ageing-tbody", b.ageing.map((a) => `
      <tr><td class="text-sub">${a.age}</td><td class="num text-sub">${num(sc(parseInt(String(a.orders).replace(/,/g, "")) || 0))}</td>
      <td class="num ${a.overdue ? "text-neg font-semibold" : "font-medium"}">${aed(sc(a.owed))}</td></tr>`).join(""));

    renderOverviewTimeline();
  }

  // ---- Sales Timeline (inside Overview) — driven by the active filter range -
  function tlWindow() {
    const r = activeRange();
    return dailyFromFacts(bundle(), r.from, r.to, state.filters.category);
  }
  // UAE retail-event calendar (mirrors the generator in data.js) → chart labels.
  function eventOnly(dateStr) {
    const k = +dateStr.slice(5, 7) * 100 + +dateStr.slice(8, 10);
    const inR = (a, b) => k >= a && k <= b;
    if (inR(1120, 1128)) return "White Friday";
    if (inR(1114, 1118)) return "Pre-sale lull";
    if (inR(1110, 1112)) return "11.11 Singles' Day";
    if (inR(1025, 1101)) return "Diwali / Festive";
    if (inR(1010, 1012)) return "10.10 Flash Sale";
    if (inR(918, 923)) return "Autumn Tech Drop";
    if (inR(820, 831)) return "Back-to-School";
    if (inR(714, 717)) return "Prime / Mid-Year Sale";
    if (inR(626, 702)) return "Summer Surprises";
    if (inR(522, 529)) return "Eid al-Adha";
    if (inR(427, 502)) return "Spring Flash";
    return null;
  }
  function spikeLabel(dateStr, dow) {
    const ev = eventOnly(dateStr); if (ev) return ev;
    const dom = +dateStr.slice(8, 10);
    if (dom >= 28 || dom <= 2) return "Month-End Payday";
    if (dow === 5 || dow === 6 || dow === 0) return "Weekend Velocity";
    return null;
  }
  function renderOverviewTimeline() {
    const daily = tlWindow();
    const pts = aggregate(daily, state.tlGranularity);
    const sumGross = daily.reduce((s, d) => s + d.gross, 0);
    const sumNet = daily.reduce((s, d) => s + d.net, 0);
    const peak = daily.reduce((a, d) => (d.gross > a.gross ? d : a), daily[0]);
    const peakDriver = spikeLabel(peak.date, peak.dow);
    setText("ov-tl-runrate", `${aed(Math.round(sumGross / daily.length))}/day`);
    setText("ov-tl-peak", `${aed(peak.gross)} · ${peak.date}`);
    setText("ov-tl-insight", `Net captures ${(sumNet / sumGross * 100).toFixed(1)}% of gross${peakDriver ? ` · peak driven by ${peakDriver}` : ""}.`);
    if (pts.length >= 2) {
      const a = pts[pts.length - 2].gross, c = pts[pts.length - 1].gross, g = a ? (c - a) / a * 100 : 0;
      setHtml("ov-tl-growth", `<span class="${g >= 0 ? "text-pos" : "text-neg"}">${g >= 0 ? "▲" : "▼"} ${Math.abs(g).toFixed(1)}%</span> <span class="text-faint font-normal">latest vs prior period</span>`);
    } else setHtml("ov-tl-growth", "");

    // event annotation points: mark named retail-event days/buckets; tooltip footer carries the richer label.
    const spikes = {}, footers = {}, legendSet = new Set();
    const gran = state.tlGranularity;
    if (gran === "daily") {
      pts.forEach((p, i) => { const ev = eventOnly(daily[i].date); if (ev) { spikes[i] = ev; legendSet.add(ev); }
        const f = spikeLabel(daily[i].date, daily[i].dow); if (f) footers[i] = f; });
    } else if (gran === "weekly") {
      pts.forEach((p, i) => { const ev = daily.slice(i * 7, i * 7 + 7).map((d) => eventOnly(d.date)).find(Boolean); if (ev) { spikes[i] = ev; footers[i] = ev; legendSet.add(ev); } });
    } else {
      const order = [...new Set(daily.map((d) => d.date.slice(0, 7)))];
      order.forEach((m, i) => { const ev = daily.filter((d) => d.date.slice(0, 7) === m).map((d) => eventOnly(d.date)).find(Boolean); if (ev) { spikes[i] = ev; footers[i] = ev; legendSet.add(ev); } });
    }
    const peakI = pts.reduce((bi, p, i) => (p.gross > pts[bi].gross ? i : bi), 0);
    if (!spikes[peakI]) { spikes[peakI] = peakDriver || "Peak period"; legendSet.add(spikes[peakI]); }
    if (!footers[peakI]) footers[peakI] = spikes[peakI];

    const t = chartTheme(); const accent = cssVar("--brand");
    makeChart("chart-overview-trend", {
      type: "line",
      data: { labels: pts.map((p) => p.label), datasets: [
        { label: "Gross Sales", data: pts.map((p) => p.gross), borderColor: cssVar("--blue"), backgroundColor: hexA(cssVar("--blue"), .10), fill: true, borderWidth: 2.25, tension: .35,
          pointRadius: pts.map((_, i) => (spikes[i] ? 3 : 0)), pointHoverRadius: 4, pointBackgroundColor: accent, pointBorderColor: accent },
        { label: "Net Sales", data: pts.map((p) => p.net), borderColor: cssVar("--brand"), backgroundColor: "transparent", borderWidth: 2.25, tension: .35, pointRadius: 0, pointHoverRadius: 4 },
      ]},
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        plugins: { legend: t.legend,
          tooltip: Object.assign({}, t.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${aed(c.parsed.y)}`, footer: (items) => { const i = items[0].dataIndex; return footers[i] ? `⚡ ${footers[i]}` : ""; } } }) },
        scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9 }, maxTicksLimit: 12 } },
          y: { grid: { color: t.grid, drawTicks: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9 }, padding: 6, callback: (v) => aed(v) } } } },
    });
    // spike legend chips
    setHtml("ov-tl-spikes", [...legendSet].filter(Boolean).map((l) => `<span class="chip" style="cursor:default"><span style="width:6px;height:6px;border-radius:50%;background:${accent};display:inline-block"></span>${l}</span>`).join(""));
  }
  function aggregate(daily, gran) {
    const zero = (label) => ({ label, gross: 0, net: 0, returns: 0, rto: 0, codb: 0, orders: 0 });
    const add = (o, d) => { o.gross += d.gross; o.net += d.net; o.returns += d.returns; o.rto += d.rto; o.codb += (d.codb || 0); o.orders += d.orders; };
    if (gran === "daily") return daily.map((d) => ({ label: d.date.slice(5), gross: d.gross, net: d.net, returns: d.returns, rto: d.rto, codb: d.codb || 0, orders: d.orders }));
    if (gran === "weekly") {
      const out = [];
      for (let i = 0; i < daily.length; i += 7) {
        const chunk = daily.slice(i, i + 7); const o = zero(chunk[0].date.slice(5)); chunk.forEach((d) => add(o, d)); out.push(o);
      }
      return out;
    }
    const map = {}, order = [];
    daily.forEach((d) => { const m = d.date.slice(0, 7); if (!map[m]) { map[m] = zero(`${MON[+m.slice(5) - 1]} ${m.slice(2, 4)}`); order.push(m); } add(map[m], d); });
    return order.map((m) => map[m]);
  }
  // light alpha helper for chart fills
  function hexA(hex, a) {
    hex = (hex || "").trim();
    if (hex.startsWith("rgb")) return hex.replace(/rgba?\(([^)]+)\)/, (m, p) => `rgba(${p.split(",").slice(0, 3).join(",")},${a})`);
    const h = hex.replace("#", ""); if (h.length !== 6) return `rgba(37,99,235,${a})`;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
  }

  // ---- Orders ledger -------------------------------------------------------
  const STATUS_META = {
    Delivered: { badge: "badge-recon", label: "Delivered" },
    Returned: { badge: "badge-return", label: "Returned" },
    RTO: { badge: "badge-exception", label: "RTO" },
    Cancelled: { badge: "badge-pending", label: "Cancelled" },
    Exchange: { badge: "badge-tolerance", label: "Exchange" },
  };
  const STATUS_PILLS = ["ALL", "Delivered", "Returned", "RTO", "Cancelled", "Exchange"];
  function filteredOrders() {
    const q = state.ordersSearch.trim().toLowerCase(); const r = activeRange();
    return ledgerRange(bundle(), r.from, r.to).filter((o) => {
      if (state.ordersStatus !== "ALL" && o.status !== state.ordersStatus) return false;
      if (state.ordersCategory !== "ALL" && o.cat !== state.ordersCategory) return false;
      if (q && !(`${o.ref} ${o.sku} ${o.title}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }
  function reconStrip(rows) {
    const t = { orders: rows.length, gross: 0, returns: 0, cancels: 0, refund: 0, logistics: 0, fees: 0, netCash: 0 };
    rows.forEach((o) => { t.gross += o.gross; t.returns += o.returnValue; t.cancels += o.cancelValue; t.refund += o.refund; t.logistics += o.logisticsCost; t.fees += o.fees; t.netCash += o.netCash; });
    const cell = (lbl, val, cls) => `<div class="recon-cell"><div class="recon-lbl">${lbl}</div><div class="recon-val ${cls || ""}">${val}</div></div>`;
    setHtml("orders-recon-strip",
      cell("Total Orders", num(t.orders)) +
      cell("Gross Sales", aed(t.gross)) +
      cell("Returns", aed(t.returns), "text-neg") +
      cell("Cancellations", aed(t.cancels), "text-warn") +
      cell("Customer Refunds", aed(t.refund), "text-neg") +
      cell("Logistics Cost", aed(t.logistics)) +
      cell("Net Cash Settled", aed(t.netCash), t.netCash >= 0 ? "text-pos" : "text-neg"));
  }
  function renderStatusPills() {
    const counts = {}; const all = ledgerRange(bundle(), DATA_FROM, DATA_TO);
    const r = activeRange(); const inWin = ledgerRange(bundle(), r.from, r.to)
      .filter((o) => (state.ordersCategory === "ALL" || o.cat === state.ordersCategory));
    inWin.forEach((o) => { counts[o.status] = (counts[o.status] || 0) + 1; });
    counts.ALL = inWin.length;
    setHtml("orders-status-pills", STATUS_PILLS.map((s) => {
      const active = state.ordersStatus === s;
      const lbl = s === "ALL" ? "All" : STATUS_META[s].label;
      return `<button class="status-pill ${active ? "active" : ""}" data-status="${s}">${lbl}<span class="pill-count">${num(counts[s] || 0)}</span></button>`;
    }).join(""));
    document.querySelectorAll("#orders-status-pills .status-pill").forEach((p) =>
      p.addEventListener("click", () => { state.ordersStatus = p.dataset.status; state.ordersPage = 1; renderOrders(); }));
  }
  function renderOrders() {
    const all = filteredOrders(); const total = all.length;
    reconStrip(all); renderStatusPills();
    const totalPages = Math.max(1, Math.ceil(total / state.ordersLimit));
    if (state.ordersPage > totalPages) state.ordersPage = totalPages;
    if (state.ordersPage < 1) state.ordersPage = 1;
    const start = (state.ordersPage - 1) * state.ordersLimit;
    const rows = all.slice(start, start + state.ordersLimit);
    setText("table-page-info", total ? `Showing ${start + 1}–${Math.min(start + state.ordersLimit, total)} of ${num(total)} orders` : "No orders match these filters");
    const prev = document.getElementById("btn-table-prev"), next = document.getElementById("btn-table-next");
    if (prev) prev.disabled = state.ordersPage <= 1;
    if (next) next.disabled = state.ordersPage >= totalPages;
    const jp = document.getElementById("orders-jump"); if (jp) { jp.max = totalPages; jp.placeholder = `1–${totalPages}`; }
    setText("orders-page-indicator", `Page ${state.ordersPage} / ${totalPages}`);
    const tbody = document.getElementById("orders-table-tbody");
    if (!rows.length) { tbody.innerHTML = `<tr><td colspan="10" class="text-center text-faint" style="padding:28px">No records found.</td></tr>`; return; }
    tbody.innerHTML = rows.map((o) => {
      const m = STATUS_META[o.status] || { badge: "badge-soft", label: o.status };
      const rc = o.returnValue || o.cancelValue;
      const ncCls = o.netCash > 0 ? "text-pos font-semibold" : o.netCash < 0 ? "text-neg font-semibold" : "text-faint";
      return `<tr style="cursor:pointer" data-ref="${o.ref}">
        <td class="font-bold mono">${o.ref}</td><td class="text-sub">${o.date}</td>
        <td><div class="font-medium">${o.cat}</div><div class="text-[10px] text-faint mono">${o.sku}</div></td>
        <td class="text-sub">${o.pay}</td>
        <td><span class="badge ${m.badge}">${m.label}</span></td>
        <td class="num font-medium">${aedRaw(o.gross)}</td>
        <td class="num ${rc ? "text-neg" : "text-faint"}">${rc ? aedRaw(rc) : "—"}</td>
        <td class="num ${o.refund ? "text-neg" : "text-faint"}">${o.refund ? aedRaw(o.refund) : "—"}</td>
        <td class="num text-sub">${aedRaw(o.fees)}</td>
        <td class="num ${ncCls}">${aedRaw(o.netCash)}</td></tr>`;
    }).join("");
    tbody.querySelectorAll("tr[data-ref]").forEach((tr) => tr.addEventListener("click", () => openOrder(tr.dataset.ref)));
  }

  // ---- Order detail — per-order charge waterfall ---------------------------
  function openOrder(ref) {
    const o = ledgerRange(bundle(), DATA_FROM, DATA_TO).find((x) => x.ref === ref); if (!o) return;
    state.activeOrder = o;
    const m = STATUS_META[o.status] || { badge: "badge-soft", label: o.status };
    setText("modal-order-ref", o.ref);
    setText("modal-order-subtext", `${bundle().name} • ${o.cat} • ${o.sku} — ${o.title}`);
    const sb = document.getElementById("modal-status-badge");
    sb.className = `badge ${m.badge}`; sb.textContent = m.label;

    const revPct = o.fwdLog ? Math.round(o.revLog / o.fwdLog * 100) : 0;
    // Order summary (meta) — includes inventory status + exchange's two linked IDs
    const journey = o.status === "Exchange"
      ? [metaCell("Mother Order ID <span class='text-[8.5px] text-neg'>(RETURNED)</span>", `<span class="mono">${o.ref}</span>`),
         metaCell("Replacement ID <span class='text-[8.5px] text-pos'>(SENT TO CUSTOMER)</span>", `<span class="mono">${o.exRef}</span>`),
         metaCell("Order date", o.date), metaCell("Payment mode", o.pay),
         metaCell("Inventory status", o.invStatus), metaCell("Status", m.label),
         metaCell("Category", o.cat), metaCell("SKU", `<span class="mono">${o.sku}</span>`)]
      : [metaCell("Order ID", `<span class="mono">${o.ref}</span>`), metaCell("Order date", o.date),
         metaCell("Payment mode", o.pay), metaCell("Status", m.label),
         metaCell("Inventory status", o.invStatus), metaCell("Category", o.cat),
         metaCell("SKU", `<span class="mono">${o.sku}</span>`), metaCell("Product", o.title)];
    setHtml("modal-journey", journey.join(""));

    // Charge waterfall — selling price reverses cleanly (no double deduction)
    const rev = o.status === "Returned" || o.status === "RTO" || o.status === "Exchange";
    const line = (lbl, val, kind) => {
      const sign = kind === "add" ? "+ " : kind === "sub" ? "− " : "";
      const cls = kind === "add" ? "text-pos" : kind === "sub" ? "text-neg" : "text-sub";
      return `<div class="flex items-center justify-between" style="padding:3px 0"><span class="${cls}">${sign}${lbl}</span><span class="num font-medium ${kind ? cls : ""}">${aedRaw(val)}</span></div>`;
    };
    const sub = (lbl, val) => `<div class="flex items-center justify-between" style="padding:3px 0;border-top:1px solid var(--line);margin-top:2px"><span class="font-bold">${lbl}</span><span class="num font-bold">${aedRaw(val)}</span></div>`;
    const note = (txt) => `<div class="text-[10.5px] text-faint" style="padding:2px 0;font-style:italic">${txt}</div>`;
    const div = `<div style="border-top:1px solid var(--line);margin:3px 0"></div>`;
    const collect = bundle().ratios.collect;
    let wf = line("Selling Price (Gross)", o.gross);
    if (o.discount) wf += line("Listing / Coupon Discount (incl.)", o.discount, "none");
    if (rev) { wf += line("Selling Price Reversed", o.gross, "sub"); wf += sub("Net Sales Revenue", 0); }
    wf += div;
    const pgLbl = `Payment Gateway Fee (${o.pay === "COD" ? "COD · none" : "prepaid"})`;
    if (o.status === "Delivered") {
      const receivable = Math.max(0, o.gross - Math.round(o.gross * collect));
      if (receivable) wf += line("In settlement cycle (receivable)", receivable, "sub");
      wf += line("Marketplace Commission", o.commission, "sub");
      wf += line("Forward Logistics", o.fwdLog, "sub");
      if (o.pg) wf += line(pgLbl, o.pg, "sub"); else wf += note("No gateway fee (COD order)");
    } else if (o.status === "Returned") {
      wf += note("Marketplace commission reversed to seller (AED 0)");
      wf += line("Forward Logistics", o.fwdLog, "sub");
      wf += line(`Reverse Logistics (${revPct}% of forward)`, o.revLog, "sub");
      if (o.pg) wf += line(pgLbl, o.pg, "sub");
    } else if (o.status === "RTO") {
      wf += note("No commission, logistics or gateway fee charged to the seller");
    } else if (o.status === "Exchange") {
      wf += note("No cash refund — equal-value item swapped");
      wf += line("Forward Logistics (replacement)", o.fwdLog, "sub");
      wf += line(`Reverse Logistics (mother, ${revPct}% of forward)`, o.revLog, "sub");
      if (o.pg) wf += line(pgLbl, o.pg, "sub");
    } else { // Cancelled
      wf += note(o.pay === "Prepaid" ? "Prepaid amount refunded — no logistics incurred" : "COD, nothing collected — no charges");
    }
    wf += `<div class="result-box flex items-center justify-between" style="margin-top:6px"><span class="text-[10px] font-bold uppercase tracking-wider" style="color:${o.netCash >= 0 ? "var(--pos)" : "var(--neg)"}">Net Cash Settled in Hand</span><span class="num font-bold text-sm" style="color:${o.netCash >= 0 ? "var(--pos)" : "var(--neg)"}">${aedRaw(o.netCash)}</span></div>`;
    setHtml("modal-waterfall", wf);

    // Settlement / fee breakdown
    setHtml("modal-orderinfo", [
      metaCell("Gross value", aedRaw(o.gross)), metaCell("Inventory status", o.invStatus),
      metaCell("Return / cancel value", aedRaw(o.returnValue || o.cancelValue)), metaCell("Customer refund", aedRaw(o.refund)),
      metaCell("Commission", aedRaw(o.commission)), metaCell("Payment gateway", aedRaw(o.pg)),
      metaCell("Forward logistics", aedRaw(o.fwdLog)), metaCell(`Reverse logistics${o.revLog ? ` (${revPct}% fwd)` : ""}`, aedRaw(o.revLog)),
    ].join(""));

    // Status explainer / reconciliation audit
    const EXPLAIN = {
      Delivered: `Order delivered and settled. Net cash = amount collected (collection rate) less marketplace commission, forward logistics${o.pg ? " and the payment-gateway fee (prepaid)" : " (no gateway fee — COD)"}.`,
      Returned: `Customer return — selling price and marketplace commission reversed cleanly (net sales revenue AED 0). Seller bears forward + reverse logistics (reverse is ${revPct}% of forward)${o.pg ? " plus the gateway fee (prepaid)" : " — no gateway fee on this COD order"}. Inventory returned to warehouse.`,
      RTO: "Returned to origin — order amount reversed, inventory returned to warehouse, and zero commission or logistics charged to the seller.",
      Cancelled: `Cancelled before dispatch — ${o.pay === "Prepaid" ? "prepaid amount refunded" : "no COD collected"}, no commission or logistics. Net cash settles at AED 0.`,
      Exchange: `Exchange — mother order ${o.ref} returned to warehouse; replacement ${o.exRef} dispatched to the customer. No cash refund; seller bears forward (replacement) + reverse (mother, ${revPct}% of forward) logistics only.`,
    };
    setHtml("modal-audit", [
      metaCell("Fees &amp; logistics", aedRaw(o.fees)), metaCell("Net cash settled", `<span class="${o.netCash >= 0 ? "text-pos" : "text-neg"} font-bold">${aedRaw(o.netCash)}</span>`),
      `<div class="col-span-2 text-[11px] text-faint" style="line-height:1.4">${EXPLAIN[o.status] || ""}</div>`,
    ].join(""));
    const ag = document.getElementById("modal-actual-gap");
    ag.textContent = aedRaw(o.netCash);
    ag.className = `font-bold text-sm ${o.netCash >= 0 ? "text-pos" : "text-neg"}`;
    setText("modal-actual-gap-label", "Net cash settled");

    // hide line-items table + family box (not used in the per-order view)
    const lt = document.getElementById("modal-lines-wrap"); if (lt) lt.classList.add("hidden");
    document.getElementById("modal-family-box").classList.add("hidden");
    setText("modal-footer-ref", `${o.ref} · ${m.label} · ${o.cat}`);
    document.getElementById("timeline-modal").classList.add("active");
  }
  const closeModal = () => document.getElementById("timeline-modal").classList.remove("active");


  // ---- SKU P&L (computed from the order ledger) ----------------------------
  const SKU_COLS = [
    { key: "sku", label: "SKU", sort: false }, { key: "title", label: "Product", sort: false }, { key: "category", label: "Category", sort: false },
    { key: "gross", label: "Gross Sales", num: true }, { key: "retPct", label: "Return %", num: true },
    { key: "netRev", label: "Net Revenue", num: true }, { key: "cogs", label: "COGS", num: true },
    { key: "gmPct", label: "GM %", num: true }, { key: "logPct", label: "Logistics %", num: true },
    { key: "cm1", label: "CM1", num: true }, { key: "cm2", label: "CM2", num: true },
  ];
  function renderSkuPnl() {
    const b = bundle(); const r = activeRange();
    setText("sku-pnl-title", `${b.name} — SKU Unit Economics & P&L`);
    let rows = skuAgg(b, r.from, r.to);
    if (state.skuCategory !== "ALL") rows = rows.filter((s) => s.category === state.skuCategory);
    const q = state.skuSearch.trim().toLowerCase();
    if (q) rows = rows.filter((s) => (s.sku + " " + s.title).toLowerCase().includes(q));
    const tot = {}; ["gross", "returnValue", "netRev", "cogs", "log", "com", "pay", "ad", "cm1", "cm2", "grossMargin"].forEach((k) => tot[k] = rows.reduce((a, s) => a + s[k], 0));
    const sk = state.skuSort;
    rows.sort((x, y) => { const d = (x[sk.key] - y[sk.key]) * sk.dir; return d || (y.gross - x.gross); });
    const totalRows = rows.length, showAll = state.skuShowAll;
    const pages = Math.max(1, Math.ceil(totalRows / state.skuLimit));
    if (state.skuPage > pages) state.skuPage = pages; if (state.skuPage < 1) state.skuPage = 1;
    const start = showAll ? 0 : (state.skuPage - 1) * state.skuLimit;
    const page = showAll ? rows : rows.slice(start, start + state.skuLimit);
    setText("sku-page-info", totalRows ? `Showing ${showAll ? 1 : start + 1}–${showAll ? totalRows : Math.min(start + state.skuLimit, totalRows)} of ${totalRows} SKUs` : "No SKUs match");
    setText("sku-page-indicator", `Page ${showAll ? 1 : state.skuPage} / ${showAll ? 1 : pages}`);
    const prev = document.getElementById("btn-sku-prev"), next = document.getElementById("btn-sku-next");
    if (prev) prev.disabled = showAll || state.skuPage <= 1; if (next) next.disabled = showAll || state.skuPage >= pages;
    const sa = document.getElementById("btn-sku-showall"); if (sa) sa.textContent = showAll ? "Paginate" : `Show all ${totalRows}`;
    document.querySelectorAll("#view-sku-pnl th[data-sort]").forEach((th) => { const on = th.dataset.sort === sk.key; th.classList.toggle("sort-on", on); th.setAttribute("data-dir", on ? (sk.dir < 0 ? "▼" : "▲") : ""); });
    const gmCls = (v) => v >= 35 ? "text-pos" : v >= 20 ? "text-warn" : "text-neg";
    const retCls = (v) => v >= 20 ? "text-neg" : v >= 10 ? "text-warn" : "text-sub";
    setHtml("sku-pnl-tbody", page.map((s) => `
      <tr><td class="mono font-semibold">${s.sku}</td><td class="font-medium">${s.title}</td><td class="text-sub">${s.category}</td>
      <td class="num font-medium">${aed(s.gross)}</td><td class="num ${retCls(s.retPct)}">${s.retPct.toFixed(1)}%</td>
      <td class="num font-semibold">${aed(s.netRev)}</td><td class="num text-sub">${aed(s.cogs)}</td>
      <td class="num ${gmCls(s.gmPct)} font-medium">${s.gmPct.toFixed(1)}%</td><td class="num text-sub">${s.logPct.toFixed(1)}%</td>
      <td class="num ${s.cm1 >= 0 ? "text-pos" : "text-neg"} font-medium">${aed(s.cm1)}</td>
      <td class="num ${s.cm2 >= 0 ? "text-pos" : "text-neg"} font-bold">${aed(s.cm2)}</td></tr>`).join(""));
    const gmP = tot.netRev ? tot.grossMargin / tot.netRev * 100 : 0, logP = tot.netRev ? tot.log / tot.netRev * 100 : 0, retP = tot.gross ? tot.returnValue / tot.gross * 100 : 0;
    setHtml("sku-pnl-tfoot", `<tr class="is-total"><td colspan="3" class="font-bold">All ${totalRows} SKUs — reconciles to Category P&amp;L / Overview</td>
      <td class="num font-bold">${aed(tot.gross)}</td><td class="num font-bold">${retP.toFixed(1)}%</td>
      <td class="num font-bold">${aed(tot.netRev)}</td><td class="num font-bold">${aed(tot.cogs)}</td>
      <td class="num font-bold">${gmP.toFixed(1)}%</td><td class="num font-bold">${logP.toFixed(1)}%</td>
      <td class="num font-bold">${aed(tot.cm1)}</td><td class="num font-bold">${aed(tot.cm2)}</td></tr>`);
  }

  // ---- Category P&L (computed from daily facts → ties to Overview & SKU) ----
  function pctTd(v, heat, bold) {
    let cls = "num" + (bold ? " font-bold" : ""); const n = v || 0;
    if (heat === "returns") cls += n >= 28 ? " pnl-danger" : n >= 15 ? " pnl-neutral" : n > 0 ? " pnl-safe" : "";
    else if (heat === "fee") cls += n >= 15 ? " pnl-danger" : n >= 9 ? " pnl-neutral" : " pnl-safe";
    return `<td class="${cls}">${n.toFixed(1)}%</td>`;
  }
  const CAT_PNL_DEFS = [
    { title: "Forward Sales", sub: "Gross order sales before returns & cancellations", val: (c) => c.g },
    { title: "Returns", sub: "Customer-return refund value", val: (c) => c.ret },
    { title: "RTO", sub: "Returned-to-origin value", val: (c) => c.rto },
    { title: "Cancelled", sub: "Cancelled before dispatch", val: (c) => c.can },
    { title: "Return %", sub: "(Returns + RTO) ÷ forward sales", pct: true, heat: "returns", num: (c) => c.ret + c.rto, den: (c) => c.g },
    { title: "Commission & fees", sub: "Marketplace commission + fixed fee", val: (c) => c.com + c.fix },
    { title: "Logistics", sub: "Forward courier / fulfilment", val: (c) => c.log },
    { title: "Payment gateway", sub: "PG / COD collection fee", val: (c) => c.pay },
    { title: "Commission %", sub: "Commission ÷ net sales", pct: true, heat: "fee", num: (c) => c.com + c.fix, den: (c) => c.net },
    { title: "Logistics %", sub: "Logistics ÷ net sales", pct: true, heat: "fee", num: (c) => c.log, den: (c) => c.net },
    { title: "Net Sales", sub: "Forward − returns − RTO − cancelled", result: true, val: (c) => c.net },
    { title: "CODB %", sub: "Commission + logistics + PG ÷ net sales", pct: true, heat: "fee", num: (c) => c.com + c.fix + c.log + c.pay, den: (c) => c.net },
  ];
  function renderCategoryPnl() {
    const b = bundle(); const r = activeRange(); const { months, order } = catMonthAgg(b, r.from, r.to);
    const cats = window.DATA.categories;
    setText("category-pnl-title", `${b.name} — Category P&L`);
    setText("category-pnl-subtitle", `Monthly P&L by category • ${r.from} → ${r.to} • reconciles to Overview & SKU P&L`);
    const Z = () => ({ g: 0, ret: 0, rto: 0, can: 0, net: 0, com: 0, log: 0, fix: 0, pay: 0 });
    const agg = (mset, cat) => { const a = Z(); mset.forEach((m) => { const row = months[m] && months[m][cat]; if (row) Object.keys(a).forEach((k) => a[k] += row[k]); }); return a; };
    const aggAll = (mset) => { const a = Z(); cats.forEach((cat) => { const c = agg(mset, cat); Object.keys(a).forEach((k) => a[k] += c[k]); }); return a; };
    const monthHead = order.map((m) => MON[+m.slice(5, 7) - 1]);
    setHtml("category-pnl-tables-container", CAT_PNL_DEFS.map((def) => {
      const cell = (c) => def.pct ? pctTd(def.den(c) ? def.num(c) / def.den(c) * 100 : 0, def.heat) : `<td class="num">${aed(def.val(c))}</td>`;
      const grandCell = (c) => def.pct ? pctTd(def.den(c) ? def.num(c) / def.den(c) * 100 : 0, def.heat, true) : `<td class="num font-bold ${def.result ? "text-brand" : ""}">${aed(def.val(c))}</td>`;
      const rowHtml = (cat, totCls) => { const g = agg(order, cat); return `<tr class="${totCls || ""}"><td class="font-medium">${cat}</td>${order.map((m) => cell(agg([m], cat))).join("")}${grandCell(g)}</tr>`; };
      const catRows = cats.map((cat) => rowHtml(cat)).join("");
      const totG = aggAll(order);
      const totRow = `<tr class="is-total"><td class="font-medium">All categories</td>${order.map((m) => cell(aggAll([m]))).join("")}${grandCell(totG)}</tr>`;
      return `<div class="card p-3.5 space-y-2"><div class="flex items-center gap-2 flex-wrap"><h3 class="font-bold text-xs">${def.title}</h3><span class="text-[11px] text-faint">${def.sub}</span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Category</th>${monthHead.map((h) => `<th class="num">${h}</th>`).join("")}<th class="num">${def.pct ? "Average" : "Grand Total"}</th></tr></thead>
        <tbody>${catRows}${totRow}</tbody></table></div></div>`;
    }).join(""));
  }

  // ---- Return insights -----------------------------------------------------
  function renderInsights() {
    const b = bundle(); const ins = b.insights; const k = ins.kpis;
    setText("return-insights-title", `${b.name} — Return insights`);
    setText("ri-kpi-returns-pct", k.customer_returns_pct);
    setHtml("ri-kpi-returns-sub", `${k.customer_returns_units} • ${k.customer_returns_val}<br>${k.customer_returns_sub}`);
    setText("ri-kpi-rto-pct", k.rto_pct); setHtml("ri-kpi-rto-sub", `${k.rto_units} • ${k.rto_val}<br>${k.rto_sub}`);
    setText("ri-kpi-units-sold", k.units_sold); setHtml("ri-kpi-units-sold-sub", `${k.units_sold_val} • Apr–Nov 2026`);
    setText("ri-kpi-refund-exch", k.refund_vs_exchange); setHtml("ri-kpi-refund-exch-sub", k.refund_vs_exchange_sub);
    setText("ri-kpi-size-fit", k.size_fit_share); setHtml("ri-kpi-size-fit-sub", k.size_fit_share_sub);
    setText("ri-kpi-reason-none", k.reason_not_captured); setHtml("ri-kpi-reason-none-sub", k.reason_not_captured_sub);

    const groups = ins.reasons_hierarchy;
    const totR = groups.reduce((s, g) => s + g.returns, 0);
    setText("reason-mix-title", `Reason mix: ${num(totR)} customer returns`);
    setHtml("reason-mix-bar", groups.map((g) => `<div style="width:${(g.returns / totR * 100).toFixed(1)}%;background:${REASON_COLORS[g.category] || "#64748b"}" title="${g.category}"></div>`).join(""));
    setHtml("reason-mix-legend", groups.map((g) => `<span class="flex items-center gap-1.5"><span style="width:8px;height:8px;border-radius:50%;background:${REASON_COLORS[g.category] || "#64748b"}"></span>${g.category} <strong>${(g.returns / totR * 100).toFixed(1)}%</strong></span>`).join(""));
    setHtml("reasons-hierarchy-tbody", groups.map((g) => {
      const parent = `<tr style="background:var(--surface-2)"><td class="font-bold"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${REASON_COLORS[g.category] || "#64748b"};margin-right:6px"></span>${g.category}</td>
        <td class="num font-bold">${num(g.returns)}</td><td class="num"><span class="badge badge-tolerance">${g.pct_all}%</span></td><td class="num text-faint">${g.pct_group}%</td>
        <td class="num text-sub">${num(g.refund)}</td><td class="num text-sub">${num(g.exchange)}</td><td class="num text-faint">${g.not_known}</td>
        <td class="num">${g.exchange_pct}%</td><td class="num text-sub">${g.swap_up || "-"} / ${g.swap_down || "-"}</td><td class="num font-bold">${aed(g.value)}</td></tr>`;
      const subs = (g.sub_reasons || []).map((s) => `<tr><td class="text-sub" style="padding-left:24px">${s.name}</td><td class="num">${num(s.returns)}</td>
        <td class="num text-faint">${s.pct_all}%</td><td class="num text-faint">${s.pct_group}%</td><td class="num">${num(s.refund)}</td><td class="num">${num(s.exchange)}</td>
        <td class="num text-faint">${s.not_known}</td><td class="num">${s.exchange_pct}%</td><td class="num text-faint">${s.swap_up || "-"} / ${s.swap_down || "-"}</td><td class="num text-sub">${aed(s.value)}</td></tr>`).join("");
      return parent + subs;
    }).join(""));
    renderTopSkus(); renderHeatmap(ins.category_heatmap); renderWeekly(ins.weekly_trend);
  }
  function renderTopSkus() {
    const b = bundle();
    const all = skuAgg(b, DATA_FROM, DATA_TO);
    const mk = (pool) => pool.slice(0, 5).map((s) => ({ sku: s.sku, product: s.title, returns: s.retUnits, return_pct: s.retPct.toFixed(1) + "%" }));
    const byRetVal = all.slice().sort((a, c) => c.returnValue - a.returnValue);
    const byRetPct = all.filter((s) => s.retUnits >= 3).sort((a, c) => c.retPct - a.retPct);
    const apparel = all.filter((s) => s.category === "Apparel").sort((a, c) => c.retPct - a.retPct);
    const byCm2 = all.slice().sort((a, c) => a.cm2 - c.cm2);
    const cards = [
      { title: "Highest return value", group: "All categories", color: REASON_COLORS["Change of mind"], list: mk(byRetVal) },
      { title: "Highest return rate", group: "≥3 returns", color: REASON_COLORS["Quality"], list: mk(byRetPct) },
      { title: "Apparel — fit sensitive", group: "Size & Fit", color: REASON_COLORS["Size & Fit"], list: mk(apparel) },
      { title: "Thinnest margin (CM2)", group: "Margin watch", color: REASON_COLORS["Damaged in transit"], list: mk(byCm2) },
    ];
    setHtml("top-skus-grid", cards.map((c) => {
      const rows = c.list.map((it, i) => {
        const p = parseFloat(it.return_pct); const badge = p >= 15 ? "badge-exception" : p >= 10 ? "badge-pending" : "badge-soft";
        return `<tr><td class="text-faint">${i + 1}</td><td class="mono font-semibold">${it.sku}</td>
          <td class="text-sub" style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${it.product}">${it.product}</td>
          <td class="num"><span class="badge ${badge}">${it.return_pct}</span></td><td class="num text-sub">${it.returns}</td></tr>`;
      }).join("");
      return `<div class="card p-3 space-y-2 text-xs"><div class="flex items-center justify-between" style="border-bottom:1px solid var(--line);padding-bottom:6px">
          <span class="flex items-center gap-1.5 font-bold"><span style="width:8px;height:8px;border-radius:50%;background:${c.color}"></span>${c.title}</span></div>
        <div class="text-[10px] text-faint">${c.group}</div>
        <table class="tbl"><thead><tr><th>#</th><th>SKU</th><th>Product</th><th class="num">Ret %</th><th class="num">Returns</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }).join(""));
  }
  function renderHeatmap(rows) {
    const cls = (v) => { if (v === "-" || v === 0) return "num text-faint"; const n = parseInt(v) || 0; return n > 300 ? "num heat-3" : n > 80 ? "num heat-2" : n > 15 ? "num heat-1" : "num"; };
    setHtml("category-heatmap-tbody", rows.map((r) => {
      const t = r.category === "All categories";
      return `<tr class="${t ? "is-total" : ""}"><td class="font-medium">${r.category}</td>
        <td class="${cls(r.size_fit)}">${r.size_fit}</td><td class="${cls(r.quality)}">${r.quality}</td><td class="${cls(r.damaged)}">${r.damaged}</td>
        <td class="${cls(r.wrong_item)}">${r.wrong_item}</td><td class="${cls(r.chg_mind)}">${r.chg_mind}</td><td class="${cls(r.other)}">${r.other}</td>
        <td class="${cls(r.no_reason)}">${r.no_reason}</td><td class="num font-semibold">${num(r.returns)}</td><td class="num text-sub">${r.rto}</td>
        <td class="num text-sub">${num(r.units_sold)}</td><td class="num heat-rate">${r.return_rate}</td></tr>`;
    }).join(""));
  }
  function renderWeekly(weekly) {
    setHtml("weekly-trend-tbody", weekly.map((w) => `
      <tr><td class="font-medium">${w.week}</td><td class="num font-semibold" style="background:var(--brand-soft)">${w.returns}</td>
      <td class="num">${w.refund}</td><td class="num">${w.exchange}</td><td class="num">${w.size_fit}</td><td class="num">${w.quality}</td>
      <td class="num">${w.damaged}</td><td class="num">${w.wrong_item}</td><td class="num">${w.chg_mind}</td><td class="num">${w.other}</td>
      <td class="num">${w.no_reason}</td><td class="num text-faint">${w.rto}</td><td class="num text-sub">${w.units_sold}</td><td class="num font-bold">${w.per_100}%</td></tr>`).join(""));
    if (state.returnSubtab !== "weekly-trend") return;
    renderRiTrend(weekly);
  }
  // Return insights editorial spline trend (reason lines or refund-vs-exchange)
  function renderRiTrend(weekly) {
    const labels = weekly.map((w) => fmtLabelWeek(w.week));
    let series;
    if (state.riTrend.metric === "split") {
      series = [
        { key: "refund", name: "Refund", color: "#3B82F6", data: weekly.map((w) => w.refund), endLabel: num(weekly.reduce((a, w) => a + w.refund, 0)) },
        { key: "exchange", name: "Exchange", color: "#D96B9B", data: weekly.map((w) => w.exchange), endLabel: num(weekly.reduce((a, w) => a + w.exchange, 0)) },
      ];
    } else {
      const defs = [
        { key: "no_reason", name: "No reason", color: "#8B85F5" }, { key: "size_fit", name: "Size & Fit", color: "#3B82F6" },
        { key: "chg_mind", name: "Change of mind", color: "#D96B9B" }, { key: "quality", name: "Quality", color: "#D99B38" },
        { key: "wrong_item", name: "Wrong item", color: "#2FA882" }, { key: "damaged", name: "Damaged", color: "#64748B" },
      ];
      series = defs.map((d) => ({ ...d, data: weekly.map((w) => w[d.key]), endLabel: num(weekly.reduce((a, w) => a + w[d.key], 0)) }));
    }
    drawTrend({ canvasId: "chart-weekly-trend", legendId: "ri-trend-legend", labels, series, st: state.riTrend, rerender: () => renderRiTrend(weekly), fmt: (v) => num(v) });
  }
  function fmtLabelWeek(wk) { const m = wk.match(/^([A-Za-z]{3}) (\d+)/); return m ? `${m[1]} ${m[2]}` : wk.split("–")[0]; }

  // ---- CSV export ----------------------------------------------------------
  function downloadCsv(filename, rows) {
    const esc = (v) => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  }
  // ---- Detailed Report Card CSV (respects active view / date / category) -----
  function reportScope() {
    const rng = activeRange(); const cat = state.filters.category;
    let channelKeys, channelLabel, viewLabel;
    if (state.page === "overview" || state.page === "orders") { channelKeys = [state.channel]; channelLabel = bundle().name; viewLabel = `${bundle().name} — Overview`; }
    else if (state.page === "profitability" && window.DATA.channelList.some((c) => c.key === state.profView)) {
      channelKeys = [state.profView]; const nm = window.DATA.channelList.find((c) => c.key === state.profView).name; channelLabel = nm; viewLabel = `Profitability — ${nm}`;
    } else { channelKeys = window.DATA.channelList.map((c) => c.key); channelLabel = "All channels"; viewLabel = state.page === "profitability" ? "Profitability — All Channels" : "All Channels — Executive Overview"; }
    return { rng, cat, channelKeys, channelLabel, viewLabel };
  }
  function buildReportCard() {
    const { rng, cat, channelKeys, channelLabel, viewLabel } = reportScope();
    const n2 = (v) => (Math.round((+v || 0) * 100) / 100).toFixed(2);
    const rows = []; const push = (...r) => rows.push(r); const blank = () => rows.push([]);

    // -- Metadata --
    push("Vesper — Detailed Profitability & O2C Report Card");
    push("Active View", viewLabel);
    push("Date Range", rng.from, "to", rng.to);
    push("Active Channel Filter", channelLabel);
    push("Active Category Filter", cat === "ALL" ? "All categories" : cat);
    push("Currency", "AED");
    push("Export Timestamp", new Date().toISOString());
    blank();

    // -- Section 1: Executive P&L & Unit Economics Waterfall --
    const T = aggPnl(channelKeys, rng.from, rng.to, cat);
    const ord = T.orders || 1; const nr = T.netRev || 1;
    push("SECTION 1 — EXECUTIVE P&L & UNIT ECONOMICS WATERFALL");
    push("Line Item", "Amount (AED)", "% of Net Revenue", "Per Order (AED)");
    const wf = [
      ["Total GMV", T.gmv], ["Listing & Coupon Discounts", -T.discounts], ["Total Sales (After Discount)", T.totalSales],
      ["Returns & RTO", -T.returns], ["Cancellations", -T.cancellations], ["Gross Revenue (Net Sales)", T.grossRev],
      ["UAE VAT (5%)", -T.vat], ["Net Revenue (Excl. VAT)", T.netRev], ["COGS", -T.cogsBase], ["Stock Diff Provision", -T.provision],
      ["Gross Margin", T.grossMargin], ["Logistics Cost", -T.logistics], ["Marketplace Commission & Charges", -T.commission],
      ["Payment Gateway & BNPL Fees", -T.pgFee], ["Contribution Margin 1 (CM1)", T.cm1], ["Ad Spend", -T.adSpend], ["Contribution Margin 2 (CM2)", T.cm2],
    ];
    wf.forEach(([label, v]) => push(label, n2(v), n2(v / nr * 100), n2(v / ord)));
    blank();
    push("Operational KPIs");
    push("Total Orders", T.orders);
    push("Average Order Value (AED)", n2(T.aov));
    push("Return / RTO %", n2(T.retPct));
    push("Blended ROAS", n2(T.roas));
    push("Forward Receipts (AED)", n2(T.forwardReceipts));
    push("Refunds Made (AED)", n2(T.refundsMade));
    push("Net Cash Settled (AED)", n2(T.netCashSettled));
    push("Open Receivables (AED)", n2(T.openReceivables));
    push("Collection vs Net Sales %", n2(T.collectionPct));
    push("Reconciliation Rate %", n2(T.reconRate));
    blank();

    // -- Section 2: Channel-by-Channel Full Matrix --
    push("SECTION 2 — CHANNEL-BY-CHANNEL FULL MATRIX");
    push("Channel", "Orders", "AOV (AED)", "GMV (AED)", "Discounts (AED)", "Gross Sales (AED)", "Returns & RTO (AED)", "Return/RTO %", "Cancellations (AED)", "Net Sales (AED)", "VAT 5% (AED)", "Net Revenue (AED)", "COGS (AED)", "Gross Margin (AED)", "GM %", "Logistics (AED)", "Logistics %", "Commission & PG Fees (AED)", "Commission %", "CM1 (AED)", "CM1 %", "Ad Spend (AED)", "Ad %", "ROAS", "CM2 (AED)", "CM2 %", "Net Cash Settled (AED)", "Open Receivables (AED)", "Reconciliation Rate %");
    const matRow = (name, p) => push(name, p.orders, n2(p.aov), n2(p.gmv), n2(p.discounts), n2(p.totalSales), n2(p.returns), n2(p.retPct), n2(p.cancellations), n2(p.grossRev), n2(p.vat), n2(p.netRev), n2(p.cogs), n2(p.grossMargin), n2(p.gmPct), n2(p.logistics), n2(p.logPct), n2(p.commPg), n2(p.comPct), n2(p.cm1), n2(p.cm1Pct), n2(p.adSpend), n2(p.adPct), n2(p.roas), n2(p.cm2), n2(p.cm2Pct), n2(p.netCashSettled), n2(p.openReceivables), n2(p.reconRate));
    window.DATA.channelList.forEach((c) => matRow(c.name, pnlFrom(sumFacts(window.DATA.get(c.key), rng.from, rng.to, cat), window.DATA.get(c.key).ratios)));
    matRow("Consolidated Total", aggPnl(window.DATA.channelList.map((c) => c.key), rng.from, rng.to, cat));
    blank();

    // -- Section 3: Monthly P&L Statement --
    push("SECTION 3 — MONTHLY P&L STATEMENT");
    const pnlM = monthlyPnl(channelKeys.map((k) => ({ key: k, name: k, b: window.DATA.get(k) })), rng.from, rng.to, cat);
    const mHead = ["Line Item (AED)", ...pnlM.months.map((m) => m.name), "TOTAL"];
    push(...mHead);
    const mLine = (label, f) => push(label, ...pnlM.months.map((m) => n2(f(m.d))), n2(f(pnlM.total)));
    mLine("Total GMV", (d) => d.gmv); mLine("Listing & Coupon Discounts", (d) => d.disc); mLine("Total Sales (After Discount)", (d) => d.totalSales);
    mLine("Returns & RTO", (d) => d.returns); mLine("Cancellations", (d) => d.cancellations); mLine("Gross Revenue (Net Sales)", (d) => d.grossRev);
    mLine("UAE VAT (5%)", (d) => d.vat); mLine("Net Revenue (Excl. VAT)", (d) => d.netRev); mLine("COGS", (d) => d.cogs);
    mLine("Gross Margin", (d) => d.grossMargin); mLine("Logistics", (d) => d.logistics); mLine("Commission & PG Fees", (d) => d.commission + d.paymentFees);
    mLine("CM1", (d) => d.cm1); mLine("Ad Spend", (d) => d.adSpend); mLine("CM2", (d) => d.cm2);
    mLine("Gross Margin %", (d) => d.gmPct); mLine("CM1 %", (d) => d.cm1Pct); mLine("CM2 %", (d) => d.cm2Pct);
    mLine("Ad %", (d) => d.netRev ? d.adSpend / d.netRev * 100 : 0);
    blank();

    // -- Section 4: Category-level Breakdown --
    push("SECTION 4 — CATEGORY-LEVEL BREAKDOWN");
    push("Category", "Orders", "GMV (AED)", "Discounts (AED)", "Returns & RTO (AED)", "Net Revenue (AED)", "COGS (AED)", "Gross Margin (AED)", "GM %", "Logistics (AED)", "Commission & PG Fees (AED)", "CM1 (AED)", "Ad Spend (AED)", "CM2 (AED)", "CM2 %");
    window.DATA.categories.forEach((k) => { const p = aggPnl(channelKeys, rng.from, rng.to, k);
      push(k, p.orders, n2(p.gmv), n2(p.discounts), n2(p.returns), n2(p.netRev), n2(p.cogs), n2(p.grossMargin), n2(p.gmPct), n2(p.logistics), n2(p.commPg), n2(p.cm1), n2(p.adSpend), n2(p.cm2), n2(p.cm2Pct)); });
    blank();

    // -- Section 5: Granular Daily Fact Ledger --
    push("SECTION 5 — GRANULAR DAILY FACT LEDGER");
    push("Date", "Channel", "Category", "Orders", "GMV", "Discounts", "Gross_Sales", "Cancellations", "Returns", "RTO", "Net_Sales", "VAT_5_Pct", "Net_Revenue", "COGS", "Gross_Margin", "Logistics_Cost", "Commission_Fee", "PG_Fee", "CM1", "Ad_Spend", "CM2", "Forward_Receipts", "Refunds_Made", "Net_Cash_Settled", "Open_Receivables");
    const cats = cat === "ALL" ? window.DATA.categories : [cat];
    channelKeys.forEach((k) => { const b2 = window.DATA.get(k); const name = window.DATA.channelList.find((c) => c.key === k).name; const R = b2.ratios;
      b2.facts.forEach((f) => { if (f.date < rng.from || f.date > rng.to) return;
        cats.forEach((ck) => { const c = f.c[ck]; if (!c) return;
          const grossRev = c.net, netRev = c.net / 1.05, vat = grossRev - netRev;
          const gm = netRev - c.cogs, commission = c.com + c.fix, cm1 = gm - c.log - commission - c.pay, cm2 = cm1 - c.ad;
          const refunds = (c.ret + c.rto) * R.refundShare, settled = grossRev * R.collect;
          push(f.date, name, ck, n2(c.ord), n2(c.g + c.disc), n2(c.disc), n2(c.g), n2(c.can), n2(c.ret), n2(c.rto), n2(c.net), n2(vat), n2(netRev), n2(c.cogs), n2(gm), n2(c.log), n2(commission), n2(c.pay), n2(cm1), n2(c.ad), n2(cm2), n2(settled + refunds), n2(refunds), n2(settled), n2(grossRev * (1 - R.collect)));
        });
      });
    });

    const ts = new Date().toISOString().slice(0, 10);
    downloadCsv(`Vesper_Detailed_Report_Card_${ts}.csv`, rows);
  }

  // ---- Formatted Excel export: stacked channel-wise P&L (xlsx-js-style) -----
  function monthKeysInRange(from, to) {
    const out = []; let y = +from.slice(0, 4), m = +from.slice(5, 7);
    const ey = +to.slice(0, 4), em = +to.slice(5, 7);
    while (y < ey || (y === ey && m <= em)) { out.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  function pnlGridX(channelKeys, from, to, monthsKeys, catList) {
    const FIELDS = ["g", "disc", "ret", "rto", "can", "net", "com", "log", "fix", "pay", "cogs", "ad"];
    const z = () => { const o = {}; FIELDS.forEach((f) => o[f] = 0); return o; };
    const raw = {}, catRaw = {}; monthsKeys.forEach((mk) => raw[mk] = z());
    catList.forEach((c) => { catRaw[c] = {}; monthsKeys.forEach((mk) => catRaw[c][mk] = z()); });
    channelKeys.forEach((k) => window.DATA.get(k).facts.forEach((f) => {
      if (f.date < from || f.date > to) return; const mk = f.date.slice(0, 7); if (!raw[mk]) return;
      catList.forEach((cn) => { const c = f.c[cn]; if (!c) return; FIELDS.forEach((fl) => { raw[mk][fl] += c[fl]; catRaw[cn][mk][fl] += c[fl]; }); });
    }));
    const tot = z(); monthsKeys.forEach((mk) => FIELDS.forEach((f) => tot[f] += raw[mk][f]));
    const catTot = {}; catList.forEach((c) => { catTot[c] = z(); monthsKeys.forEach((mk) => FIELDS.forEach((f) => catTot[c][f] += catRaw[c][mk][f])); });
    return { raw, catRaw, tot, catTot };
  }
  const PNLD = {
    gmv: (r) => r.g + r.disc, disc: (r) => r.disc, ts: (r) => r.g, ret: (r) => r.ret + r.rto, can: (r) => r.can,
    gr: (r) => r.net, vat: (r) => r.net - r.net / 1.05, nr: (r) => r.net / 1.05, cogs: (r) => r.cogs * 0.97, prov: (r) => r.cogs * 0.03,
    gm: (r) => r.net / 1.05 - r.cogs, log: (r) => r.log, pg: (r) => r.pay, comm: (r) => r.com + r.fix,
    cm1: (r) => (r.net / 1.05 - r.cogs) - r.log - r.pay - (r.com + r.fix), ad: (r) => r.ad,
    cm2: (r) => ((r.net / 1.05 - r.cogs) - r.log - r.pay - (r.com + r.fix)) - r.ad,
    gmPct: (r) => { const n = r.net / 1.05; return n ? (n - r.cogs) / n : 0; },
    cm1Pct: (r) => { const n = r.net / 1.05; return n ? ((n - r.cogs) - r.log - r.pay - (r.com + r.fix)) / n : 0; },
    cm2Pct: (r) => { const n = r.net / 1.05; return n ? (((n - r.cogs) - r.log - r.pay - (r.com + r.fix)) - r.ad) / n : 0; },
  };
  function buildExcelReport() {
    if (!window.XLSX) { alert("Excel library still loading — try again in a second."); return; }
    const rng = activeRange(); const cat = state.filters.category;
    const months = monthKeysInRange(rng.from, rng.to);
    const mLabels = months.map((m) => `${MON_NAME[m.slice(5)] || m.slice(5)} ${m.slice(0, 4)}`);
    const catList = cat === "ALL" ? window.DATA.categories : [cat];
    const nCols = 3 + months.length + 1; const lastCol = nCols - 1;
    const data = [], metas = [], merges = [];
    const blank = Array(nCols).fill("");
    const addRow = (cells, meta) => { data.push(cells); metas.push(meta || {}); };

    const blocks = [["CONSOLIDATED TOTAL", window.DATA.channelList.map((c) => c.key)]]
      .concat(window.DATA.channelList.map((c) => [c.name.toUpperCase(), [c.key]]));

    blocks.forEach(([title, keys], bi) => {
      if (bi > 0) { addRow(blank.slice(), {}); addRow(blank.slice(), {}); } // 2 blank rows between blocks
      const g = pnlGridX(keys, rng.from, rng.to, months, catList);
      const chanName = title === "CONSOLIDATED TOTAL" ? "Consolidated" : (window.DATA.channelList.find((c) => c.name.toUpperCase() === title) || {}).name || title;
      // banner (merged) + column header
      merges.push({ s: { r: data.length, c: 0 }, e: { r: data.length, c: lastCol } });
      addRow([title].concat(Array(nCols - 1).fill("")), { kind: "banner" });
      addRow(["Channel", "Type", "Particular"].concat(mLabels, ["Total"]), { kind: "colhead" });

      const rv = (x, isPct) => isPct ? Math.round(x * 10000) / 10000 : Math.round(x * 100) / 100;
      const line = (type, particular, fn, kind, isPct) => addRow(
        [chanName, type, particular].concat(months.map((mk) => rv(fn(g.raw[mk]), isPct)), [rv(fn(g.tot), isPct)]),
        { kind, isPct });
      const catRows = (type, fn, isPct) => catList.forEach((c) => addRow(
        [chanName, type, "    " + c].concat(months.map((mk) => rv(fn(g.catRaw[c][mk]), isPct)), [rv(fn(g.catTot[c]), isPct)]),
        { kind: "cat", isPct }));

      line("", "Total GMV Before Discounts & Cancellations", PNLD.gmv, "line");
      catRows("GMV", PNLD.gmv);
      line("", "Less: Listing & Coupon Discounts", PNLD.disc, "line");
      catRows("Discount", PNLD.disc);
      line("", "Total Sales (After Discount)", PNLD.ts, "subtotal");
      catRows("Sales", PNLD.ts);
      line("", "Less: Returns & RTO", PNLD.ret, "line");
      catRows("Return/RTO", PNLD.ret);
      line("", "Less: Cancellations", PNLD.can, "line");
      line("", "Gross Revenue", PNLD.gr, "subtotal");
      catRows("Gross Revenue", PNLD.gr);
      line("", "Less: UAE VAT (5%)", PNLD.vat, "line");
      catRows("VAT", PNLD.vat);
      line("", "Net Revenue", PNLD.nr, "highlight");
      catRows("Net Revenue", PNLD.nr);
      line("", "Less: Cost of Goods Sold (COGS)", PNLD.cogs, "line");
      catRows("COGS", PNLD.cogs);
      line("", "Other Direct Expenses - Stock Diff Provision", PNLD.prov, "line");
      line("", "Gross Margin", PNLD.gm, "highlight");
      line("", "Gross Margin %", PNLD.gmPct, "pct", true);
      catRows("GM %", PNLD.gmPct, true);
      line("", "Less: Logistics", PNLD.log, "line");
      line("", "Less: Payment Gateway & BNPL Charges", PNLD.pg, "line");
      line("", "Less: Marketplace Commission & Charges", PNLD.comm, "line");
      line("", "Contribution Margin 1 (CM1)", PNLD.cm1, "highlight");
      line("", "CM1 %", PNLD.cm1Pct, "pct", true);
      line("", "Less: Ad Spend (Marketing & Selling Expenses)", PNLD.ad, "line");
      line("", "Contribution Margin 2 (CM2)", PNLD.cm2, "result");
      line("", "CM2 %", PNLD.cm2Pct, "resultpct", true);
    });

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = [{ wch: 16 }, { wch: 16 }, { wch: 42 }].concat(months.map(() => ({ wch: 15 })), [{ wch: 15 }]);
    ws["!merges"] = merges;

    // styling
    const BORDER = { top: { style: "thin", color: { rgb: "CBD5E1" } }, bottom: { style: "thin", color: { rgb: "CBD5E1" } } };
    const base = { font: { name: "Calibri", sz: 10 }, alignment: { vertical: "center" } };
    const styleFor = (meta, c) => {
      const s = JSON.parse(JSON.stringify(base));
      const numCol = c >= 3;
      if (meta.kind === "banner") return { font: { name: "Calibri", sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "2563EB" } }, alignment: { vertical: "center" } };
      if (meta.kind === "colhead") { s.font.bold = true; s.font.color = { rgb: "0F172A" }; s.fill = { fgColor: { rgb: "E2E8F0" } }; s.border = BORDER; if (numCol) s.alignment = { horizontal: "right", vertical: "center" }; return s; }
      if (numCol) s.alignment = { horizontal: "right", vertical: "center" };
      if (meta.kind === "subtotal") { s.font.bold = true; s.fill = { fgColor: { rgb: "F1F5F9" } }; s.border = BORDER; }
      else if (meta.kind === "highlight") { s.font.bold = true; s.fill = { fgColor: { rgb: "EEF2FF" } }; s.border = BORDER; }
      else if (meta.kind === "result") { s.font.bold = true; s.font.color = { rgb: "3730A3" }; s.fill = { fgColor: { rgb: "C7D2FE" } }; s.border = { top: { style: "medium", color: { rgb: "6366F1" } }, bottom: { style: "medium", color: { rgb: "6366F1" } } }; }
      else if (meta.kind === "resultpct") { s.font.bold = true; s.fill = { fgColor: { rgb: "EEF2FF" } }; }
      else if (meta.kind === "cat") { s.font.color = { rgb: "64748B" }; }
      if (numCol && c < 3 + months.length + 1) s.numFmt = meta.isPct ? "0.0%" : "#,##0";
      return s;
    };
    for (let r = 0; r < data.length; r++) {
      for (let c = 0; c < nCols; c++) {
        const ref = XLSX.utils.encode_cell({ r, c }); if (!ws[ref]) continue;
        ws[ref].s = styleFor(metas[r], c);
      }
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Channelwise Profitability");
    XLSX.writeFile(wb, "Vesper_Channelwise_Profitability_2026.xlsx");
  }

  function exportView(type) {
    const b = bundle();
    if (type === "report") { buildExcelReport(); return; }
    if (type === "prof") {
      const rng = activeRange(); const cat = state.filters.category; const view = state.profView;
      if (view === "compare") {
        const rows = [["Channel", "Net Revenue", "Gross Margin", "GM %", "CM1", "CM1 %", "Ad %", "ROAS", "CM2", "CM2 %"]];
        window.DATA.channelList.forEach((c) => { const t = monthlyPnl([{ key: c.key, name: c.name, b: window.DATA.get(c.key) }], rng.from, rng.to, cat).total;
          rows.push([c.name, Math.round(t.netRev), Math.round(t.grossMargin), t.gmPct.toFixed(1), Math.round(t.cm1), t.cm1Pct.toFixed(1), (t.adSpend / t.netRev * 100).toFixed(1), (t.netRev / (t.adSpend || 1)).toFixed(1), Math.round(t.cm2), t.cm2Pct.toFixed(1)]); });
        downloadCsv(`vesper_profitability_comparison.csv`, rows);
      } else {
        const pnl = monthlyPnl(profChannels(view), rng.from, rng.to, cat);
        const rows = [["P&L line (AED)", ...pnl.months.map((m) => m.name), "TOTAL"]];
        PROF_ROWS.forEach((r) => { rows.push([r.label, ...pnl.months.map((m) => Math.round(r.f(m.d))), Math.round(r.f(pnl.total))]);
          if (r.pct) rows.push([r.label.replace(/\(.*\)/, "").trim() + " %", ...pnl.months.map((m) => r.pct(m.d).toFixed(1)), r.pct(pnl.total).toFixed(1)]); });
        downloadCsv(`vesper_profitability_${view}.csv`, rows);
      }
    } else if (type === "exec") {
      const rows = [["Channel", "Gross (AED)", "Net (AED)", "Return/RTO %", "Logistics %", "CODB %", "Net Margin (AED)", "Net Margin %"]];
      window.DATA.channelList.forEach((c) => { const s = window.DATA.get(c.key).summary;
        rows.push([c.name, s.gross, s.net, (s.returns / s.gross * 100).toFixed(1), (s.logistics / s.net * 100).toFixed(1), (s.codb_cost / s.net * 100).toFixed(1), s.net_margin, (s.net_margin / s.net * 100).toFixed(1)]); });
      downloadCsv("vesper_executive_overview.csv", rows);
    } else if (type === "category-pnl") {
      const rng = activeRange(); const { months, order } = catMonthAgg(b, rng.from, rng.to);
      const head = order.map((m) => MON[+m.slice(5, 7) - 1]);
      const rows = [["Category", ...head, "Net Sales Total"]];
      const net = (m, cat) => { const r = months[m] && months[m][cat]; return r ? Math.round(r.net) : 0; };
      window.DATA.categories.forEach((cat) => rows.push([cat, ...order.map((m) => net(m, cat)), order.reduce((a, m) => a + net(m, cat), 0)]));
      rows.push(["All categories", ...order.map((m) => window.DATA.categories.reduce((a, cat) => a + net(m, cat), 0)), order.reduce((a, m) => a + window.DATA.categories.reduce((s, cat) => s + net(m, cat), 0), 0)]);
      downloadCsv(`vesper_${state.channel}_category_net_sales.csv`, rows);
    } else if (type === "sku-pnl") {
      const rng = activeRange();
      const rows = [["SKU", "Product", "Category", "Gross Sales (AED)", "Return %", "Net Revenue (AED)", "COGS (AED)", "Gross Margin (AED)", "GM %", "Logistics (AED)", "Logistics %", "CM1 (AED)", "CM1 %", "Ad Spend (AED)", "CM2 (AED)", "CM2 %", "Units"]];
      skuAgg(b, rng.from, rng.to).sort((a, c) => c.gross - a.gross).forEach((s) => rows.push([s.sku, s.title, s.category, Math.round(s.gross), s.retPct.toFixed(1), Math.round(s.netRev), Math.round(s.cogs), Math.round(s.grossMargin), s.gmPct.toFixed(1), Math.round(s.log), s.logPct.toFixed(1), Math.round(s.cm1), s.cm1Pct.toFixed(1), Math.round(s.ad), Math.round(s.cm2), s.cm2Pct.toFixed(1), s.units]));
      downloadCsv(`vesper_${state.channel}_sku_pnl.csv`, rows);
    } else if (type === "timeline") {
      const rows = [["Date", "Gross (AED)", "Net (AED)", "Returns (AED)", "RTO (AED)", "Orders"]];
      tlWindow().forEach((d) => rows.push([d.date, d.gross, d.net, d.returns, d.rto, d.orders]));
      downloadCsv(`vesper_${state.channel}_timeline.csv`, rows);
    } else {
      const rows = [["Order ID", "Date", "Category", "SKU", "Product", "Payment Mode", "Status", "Gross Value (AED)", "Return/Cancel Value (AED)", "Customer Refund (AED)", "Fees & Logistics (AED)", "Net Cash Settled (AED)"]];
      filteredOrders().forEach((o) => rows.push([o.ref, o.date, o.cat, o.sku, o.title, o.pay, o.status, o.gross, o.returnValue || o.cancelValue, o.refund, o.fees, o.netCash]));
      downloadCsv(`vesper_${state.channel}_orders.csv`, rows);
    }
  }

  function fillDropdowns() {
    const opts = `<option value="ALL">All categories</option>` + window.DATA.categories.map((c) => `<option value="${c}">${c}</option>`).join("");
    document.querySelectorAll("#select-category-filter, #select-sku-category, .cat-select").forEach((el) => { el.innerHTML = opts; });
  }

  // ---- Unified filter bar (timeline pills + calendar + dropdowns) -----------
  const FB_MONTHS = [["11", "Nov"], ["10", "Oct"], ["09", "Sep"], ["08", "Aug"], ["07", "Jul"], ["06", "Jun"], ["05", "May"], ["04", "Apr"]];
  const MONTH_LAST = { "04": "30", "05": "31", "06": "30", "07": "31", "08": "31", "09": "30", "10": "31", "11": "28" };
  function shiftDays(ds, n) { const [y, m, d] = ds.split("-").map(Number); const t = Date.UTC(y, m - 1, d) + n * 864e5; const nd = new Date(t); return `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, "0")}-${String(nd.getUTCDate()).padStart(2, "0")}`; }
  function clampRange(from, to) { return { from: from < DATA_FROM ? DATA_FROM : from, to: to > DATA_TO ? DATA_TO : to }; }
  function windowRange(win) {
    if (win === "13w") return { from: shiftDays(DATA_TO, -90), to: DATA_TO };
    if (win === "4w") return { from: shiftDays(DATA_TO, -27), to: DATA_TO };
    if (/^\d{2}$/.test(win)) return { from: `2026-${win}-01`, to: `2026-${win}-${MONTH_LAST[win] || "28"}` };
    return { from: DATA_FROM, to: DATA_TO }; // fy
  }
  function syncFilterBars() {
    document.querySelectorAll(".filterbar").forEach((slot) => {
      slot.querySelectorAll(".pillbar .seg").forEach((s) => s.classList.toggle("active", s.dataset.w === state.filters.window));
      const f = slot.querySelector('[data-fb="from"]'), t = slot.querySelector('[data-fb="to"]');
      if (f) f.value = state.filters.from || DATA_FROM; if (t) t.value = state.filters.to || DATA_TO;
      const cs = slot.querySelector(".cat-select"); if (cs) cs.value = state.filters.category || "ALL";
    });
    // keep the overview 14/30/90/YTD buttons in sync too
    document.querySelectorAll("#tl-timeframe .period-pill").forEach((p) => p.classList.remove("active"));
  }
  function reRender() {
    if (state.page === "exec") renderExec();
    else if (state.page === "profitability") renderProfitability();
    else if (state.page === "overview") renderOverview();
    else if (state.page === "return-insights") renderInsights();
    else if (state.page === "orders" || state.page === "recon-table") renderOrders();
  }

  // ---- Profitability Summary (P&L waterfall → CM2) --------------------------
  const MON_NAME = { "04": "Apr", "05": "May", "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov" };
  function monthlyPnl(channels, from, to, category) {
    const cats = category && category !== "ALL" ? [category] : window.DATA.categories;
    const map = {}, order = [];
    channels.forEach((ch) => ch.b.facts.forEach((f) => {
      if (f.date < from || f.date > to) return;
      const m = f.date.slice(0, 7);
      if (!map[m]) { map[m] = { byCat: {} }; order.push(m); ["g", "disc", "ret", "rto", "can", "net", "com", "log", "fix", "pay", "cogs", "ad", "ord"].forEach((k) => map[m][k] = 0); }
      const row = map[m];
      cats.forEach((k) => { const c = f.c[k]; if (!c) return;
        row.g += c.g; row.disc += c.disc; row.ret += c.ret; row.rto += c.rto; row.can += c.can; row.net += c.net;
        row.com += c.com; row.log += c.log; row.fix += c.fix; row.pay += c.pay; row.cogs += c.cogs; row.ad += c.ad; row.ord += c.ord;
        const bc = row.byCat[k] || (row.byCat[k] = { gmv: 0, disc: 0, returns: 0, netRev: 0, cogs: 0 });
        bc.gmv += c.g + c.disc; bc.disc += c.disc; bc.returns += c.ret + c.rto; bc.netRev += c.net / 1.05; bc.cogs += c.cogs;
      });
    }));
    const derive = (r) => {
      const gmv = r.g + r.disc, totalSales = r.g, returns = r.ret + r.rto, grossRev = r.net;
      const netRev = grossRev / 1.05, vat = grossRev - netRev;
      const grossMargin = netRev - r.cogs, commission = r.com + r.fix;
      const cm1 = grossMargin - r.log - commission - r.pay, cm2 = cm1 - r.ad;
      return { gmv, disc: r.disc, totalSales, returns, cancellations: r.can, grossRev, vat, netRev,
        cogs: r.cogs, grossMargin, logistics: r.log, commission, paymentFees: r.pay, cm1, adSpend: r.ad, cm2, orders: Math.round(r.ord || 0),
        gmPct: netRev ? grossMargin / netRev * 100 : 0, cm1Pct: netRev ? cm1 / netRev * 100 : 0, cm2Pct: netRev ? cm2 / netRev * 100 : 0,
        byCat: r.byCat };
    };
    const months = order.map((m) => ({ key: m, name: MON_NAME[m.slice(5)] || m.slice(5), d: derive(map[m]), raw: map[m] }));
    const totRaw = {}; ["g", "disc", "ret", "rto", "can", "net", "com", "log", "fix", "pay", "cogs", "ad", "ord"].forEach((k) => totRaw[k] = order.reduce((a, m) => a + map[m][k], 0));
    totRaw.byCat = {};
    cats.forEach((k) => { totRaw.byCat[k] = { gmv: 0, disc: 0, returns: 0, netRev: 0, cogs: 0 };
      order.forEach((m) => { const bc = map[m].byCat[k]; if (bc) ["gmv", "disc", "returns", "netRev", "cogs"].forEach((f) => totRaw.byCat[k][f] += bc[f]); }); });
    return { months, total: derive(totRaw) };
  }
  // Waterfall row spec: f(d)=value; exp = per-category field key; pct optional
  const PROF_ROWS = [
    { k: "gmv", label: "Total GMV (before discounts & cancellations)", f: (d) => d.gmv, exp: "gmv" },
    { k: "disc", label: "Less: Listing & Coupon Discounts", f: (d) => -d.disc, neg: true, exp: "disc" },
    { k: "totalSales", label: "Total Sales (after discount)", f: (d) => d.totalSales, sub: true },
    { k: "returns", label: "Less: Returns & RTO", f: (d) => -d.returns, neg: true, exp: "returns" },
    { k: "can", label: "Less: Cancellations", f: (d) => -d.cancellations, neg: true },
    { k: "grossRev", label: "Gross Revenue", f: (d) => d.grossRev, sub: true },
    { k: "vat", label: "Less: UAE VAT (5%)", f: (d) => -d.vat, neg: true },
    { k: "netRev", label: "Net Revenue (excl. VAT)", f: (d) => d.netRev, bold: true, exp: "netRev" },
    { k: "cogs", label: "Less: Cost of Goods Sold (COGS)", f: (d) => -d.cogs, neg: true, exp: "cogs" },
    { k: "gm", label: "Gross Margin", f: (d) => d.grossMargin, bold: true, pct: (d) => d.gmPct },
    { k: "log", label: "Less: Logistics (fwd + reverse)", f: (d) => -d.logistics, neg: true },
    { k: "com", label: "Less: Marketplace Commission & Charges", f: (d) => -d.commission, neg: true },
    { k: "pay", label: "Less: Payment Gateway & BNPL Fees", f: (d) => -d.paymentFees, neg: true },
    { k: "cm1", label: "Contribution Margin 1 (CM1)", f: (d) => d.cm1, bold: true, pct: (d) => d.cm1Pct },
    { k: "ad", label: "Less: Ad Spend (Performance Marketing)", f: (d) => -d.adSpend, neg: true },
    { k: "cm2", label: "Contribution Margin 2 (CM2)", f: (d) => d.cm2, result: true, pct: (d) => d.cm2Pct },
  ];
  const CAT_EXP_FIELD = { gmv: "gmv", disc: "disc", returns: "returns", netRev: "netRev", cogs: "cogs" };
  function profChannels(view) {
    const list = window.DATA.channelList.map((c) => ({ key: c.key, name: c.name, b: window.DATA.get(c.key) }));
    if (view === "all" || view === "compare") return list;
    return list.filter((c) => c.key === view);
  }
  function renderProfitability() {
    const rng = activeRange(); const cat = state.filters.category; const view = state.profView;
    const full = rng.from === DATA_FROM && rng.to === DATA_TO;
    setText("prof-subtitle", `Channel-wise P&L waterfall to Contribution Margin 2 · ${full ? "1 Apr – 28 Nov 2026" : `${rng.from} → ${rng.to}`}${cat !== "ALL" ? " · " + cat : ""} · AED`);

    // KPI strip from consolidated-of-selected (all channels for the strip)
    const consolidated = monthlyPnl(profChannels("all"), rng.from, rng.to, cat).total;
    const T = consolidated;
    setText("prof-netrev", aed(T.netRev));
    setText("prof-gm", aed(T.grossMargin)); setText("prof-gm-sub", `${T.gmPct.toFixed(1)}% of net revenue`);
    setText("prof-logcom", aed(T.logistics + T.commission)); setText("prof-logcom-sub", `${((T.logistics + T.commission) / T.netRev * 100).toFixed(1)}% of net revenue`);
    setText("prof-ad", aed(T.adSpend)); setText("prof-ad-sub", `${(T.adSpend / T.netRev * 100).toFixed(1)}% · ROAS ${(T.netRev / (T.adSpend || 1)).toFixed(1)}x`);
    setText("prof-cm1", aed(T.cm1)); setText("prof-cm1-sub", `CM1 ${T.cm1Pct.toFixed(1)}%`);
    setText("prof-cm2", aed(T.cm2)); setText("prof-cm2-sub", `CM2 ${T.cm2Pct.toFixed(1)}%`);

    // View switcher pills
    const views = [["all", "All Channels (Consolidated)"], ["compare", "Channel Comparison"]].concat(window.DATA.channelList.map((c) => [c.key, c.name]));
    setHtml("prof-views", views.map((v) => `<button class="period-pill ${state.profView === v[0] ? "active" : ""}" data-pv="${v[0]}">${v[1]}</button>`).join(""));
    document.querySelectorAll("#prof-views .period-pill").forEach((b) => b.addEventListener("click", () => { state.profView = b.dataset.pv; renderProfitability(); }));

    // Margin bridge + per-order economics reflect the ACTIVE view selection
    const activeView = view === "compare" ? "all" : view;
    const activePnl = monthlyPnl(profChannels(activeView), rng.from, rng.to, cat).total;
    setText("prof-bridge-scope", (view === "all" || view === "compare") ? "All channels" : (window.DATA.channelList.find((c) => c.key === view) || {}).name || "");
    renderProfBridge(activePnl);

    // Table
    if (view === "compare") renderProfCompareTable(rng, cat);
    else renderProfWaterfall(monthlyPnl(profChannels(view), rng.from, rng.to, cat), cat);

    renderProfCharts(rng, cat);
  }

  // Net Revenue → CM2 cost-to-serve bridge + per-order unit economics
  function renderProfBridge(T) {
    const nr = T.netRev || 1;
    const commPg = T.commission + T.paymentFees;
    const rows = [
      { label: "Net Revenue", val: T.netRev, kind: "base" },
      { label: "− COGS", val: -T.cogs, kind: "cost" },
      { label: "= Gross Margin", val: T.grossMargin, kind: "sub" },
      { label: "− Logistics", val: -T.logistics, kind: "cost" },
      { label: "− Commission & PG Fees", val: -commPg, kind: "cost2" },
      { label: "= CM1", val: T.cm1, kind: "sub" },
      { label: "− Ad Spend", val: -T.adSpend, kind: "cost3" },
      { label: "= Contribution Margin 2", val: T.cm2, kind: "result" },
    ];
    const COLOR = { base: "var(--blue)", sub: "var(--blue)", cost: "var(--neg)", cost2: "var(--warn)", cost3: "#D99B38", result: "var(--pos)" };
    const barOf = (r) => {
      // width scales to |value| as a share of Net Revenue; subtotals shrink like a bridge
      const w = Math.max(1.5, Math.min(100, Math.abs(r.val) / nr * 100));
      const col = COLOR[r.kind];
      const bold = r.kind === "base" || r.kind === "sub" || r.kind === "result";
      const bg = r.kind === "result" ? "var(--brand-soft)" : "transparent";
      return `<div class="flex items-center gap-2 text-xs" style="padding:3px 0">
        <div style="width:168px;flex-shrink:0" class="${bold ? "font-bold" : "text-sub"} ${r.kind === "result" ? "text-brand" : ""}">${r.label}</div>
        <div class="flex-1" style="min-width:60px"><div style="height:16px;border-radius:4px;background:${col};opacity:${r.val < 0 ? ".55" : ".9"};width:${w}%"></div></div>
        <div class="num ${bold ? "font-bold" : ""} ${r.val < 0 ? "text-neg" : ""} ${r.kind === "result" ? "text-brand" : ""}" style="width:92px;flex-shrink:0">${aed(r.val)}</div>
        <div class="num text-sub" style="width:52px;flex-shrink:0">${(r.val / nr * 100).toFixed(1)}%</div>
      </div>`;
    };
    setHtml("prof-bridge", rows.map(barOf).join(""));

    const ord = T.orders || 1;
    const perCell = (label, v, hl, badge) => `<div class="${hl ? "" : ""}" style="${hl ? "background:var(--brand-soft);border:1px solid var(--brand-line);border-radius:8px;padding:8px" : "padding:8px 4px"}">
      <div class="kpi-lbl">${label}</div><div class="font-bold text-sm ${hl ? "text-brand" : ""}" style="margin-top:2px">${aed(v)}</div>${badge || ""}</div>`;
    const roas = T.adSpend ? (T.netRev / T.adSpend).toFixed(1) + "x" : "—";
    setHtml("prof-perorder", [
      perCell("Net Rev / Order", T.netRev / ord),
      perCell("COGS / Order", T.cogs / ord),
      perCell("Logistics + Comm. / Order", (T.logistics + T.commission + T.paymentFees) / ord),
      perCell("Ad Spend / Order", T.adSpend / ord, false, `<span class="badge badge-soft" style="margin-top:3px">ROAS ${roas}</span>`),
      perCell("CM2 Profit / Order", T.cm2 / ord, true),
    ].join(""));
  }

  function marginPill(p) { const cls = p >= 25 ? "badge-recon" : p >= 12 ? "badge-tolerance" : p >= 0 ? "badge-pending" : "badge-exception"; return `<span class="badge ${cls}">${p.toFixed(1)}%</span>`; }
  function renderProfWaterfall(pnl, category) {
    const months = pnl.months; const cats = category && category !== "ALL" ? [category] : window.DATA.categories;
    const head = `<tr><th>P&L line (AED)</th>${months.map((m) => `<th class="num">${m.name}</th>`).join("")}<th class="num">TOTAL</th></tr>`;
    const cell = (v, neg, bold) => `<td class="num ${bold ? "font-bold" : ""} ${neg && v !== 0 ? "text-neg" : ""}">${aed(v)}</td>`;
    let body = "";
    PROF_ROWS.forEach((r) => {
      const rowCls = r.result ? "is-total" : (r.bold || r.sub) ? "" : "";
      const style = r.result ? 'style="background:var(--brand-soft)"' : (r.bold ? 'style="background:var(--surface-2)"' : "");
      const exp = r.exp ? `<span class="ico" data-ico="${state.profExpand[r.k] ? "chevron-down" : "chevron-right"}" style="width:11px;height:11px;display:inline-block;vertical-align:-1px;cursor:pointer"></span> ` : "";
      body += `<tr class="${rowCls}" ${style} ${r.exp ? `data-exp="${r.k}" style="cursor:pointer;${r.result ? "background:var(--brand-soft)" : r.bold ? "background:var(--surface-2)" : ""}"` : ""}>
        <td class="${r.bold || r.result ? "font-bold" : r.sub ? "font-semibold" : ""} ${r.result ? "text-brand" : ""}">${exp}${r.label}</td>
        ${months.map((m) => cell(r.f(m.d), r.neg, r.bold || r.result)).join("")}
        <td class="num font-bold ${r.result ? "text-brand" : ""} ${r.neg ? "text-neg" : ""}">${aed(r.f(pnl.total))}</td></tr>`;
      // % row under margin subtotals
      if (r.pct) {
        body += `<tr class="text-sub"><td style="padding-left:14px" class="text-faint">${r.label.replace(/\(.*\)/, "").trim()} %</td>
          ${months.map((m) => `<td class="num">${marginPill(r.pct(m.d))}</td>`).join("")}
          <td class="num">${marginPill(r.pct(pnl.total))}</td></tr>`;
      }
      // expandable category sub-rows
      if (r.exp && state.profExpand[r.k]) {
        const field = CAT_EXP_FIELD[r.exp];
        cats.forEach((k) => {
          body += `<tr class="text-sub"><td style="padding-left:26px" class="text-faint">${k}</td>
            ${months.map((m) => { const bc = m.d.byCat[k]; return `<td class="num text-sub">${aed(bc ? bc[field] : 0)}</td>`; }).join("")}
            <td class="num text-sub">${aed(pnl.total.byCat[k] ? pnl.total.byCat[k][field] : 0)}</td></tr>`;
        });
      }
    });
    setHtml("prof-table", `<table class="tbl">${head}<tbody>${body}</tbody></table>`);
    const host = document.getElementById("prof-table"); paintIcons(host);
    host.querySelectorAll("tr[data-exp]").forEach((tr) => tr.addEventListener("click", () => { const k = tr.dataset.exp; state.profExpand[k] = !state.profExpand[k]; renderProfitability(); }));
  }
  function renderProfCompareTable(rng, cat) {
    const rows = window.DATA.channelList.map((c) => {
      const t = monthlyPnl([{ key: c.key, name: c.name, b: window.DATA.get(c.key) }], rng.from, rng.to, cat).total;
      return { name: c.name, t };
    });
    const totAll = monthlyPnl(profChannels("all"), rng.from, rng.to, cat).total;
    const head = `<tr><th>Channel</th><th class="num">Net Revenue</th><th class="num">Gross Margin</th><th class="num">GM %</th><th class="num">CM1</th><th class="num">CM1 %</th><th class="num">Ad %</th><th class="num">ROAS</th><th class="num">CM2</th><th class="num">CM2 %</th></tr>`;
    const body = rows.map((r) => `<tr><td class="font-bold">${r.name}</td>
      <td class="num">${aed(r.t.netRev)}</td><td class="num">${aed(r.t.grossMargin)}</td><td class="num">${marginPill(r.t.gmPct)}</td>
      <td class="num">${aed(r.t.cm1)}</td><td class="num">${marginPill(r.t.cm1Pct)}</td>
      <td class="num text-sub">${(r.t.adSpend / r.t.netRev * 100).toFixed(1)}%</td><td class="num text-sub">${(r.t.netRev / (r.t.adSpend || 1)).toFixed(1)}x</td>
      <td class="num font-bold">${aed(r.t.cm2)}</td><td class="num">${marginPill(r.t.cm2Pct)}</td></tr>`).join("")
      + `<tr class="is-total"><td class="font-bold">All Channels</td><td class="num font-bold">${aed(totAll.netRev)}</td><td class="num font-bold">${aed(totAll.grossMargin)}</td><td class="num">${marginPill(totAll.gmPct)}</td>
      <td class="num font-bold">${aed(totAll.cm1)}</td><td class="num">${marginPill(totAll.cm1Pct)}</td>
      <td class="num text-sub">${(totAll.adSpend / totAll.netRev * 100).toFixed(1)}%</td><td class="num text-sub">${(totAll.netRev / (totAll.adSpend || 1)).toFixed(1)}x</td>
      <td class="num font-bold text-brand">${aed(totAll.cm2)}</td><td class="num">${marginPill(totAll.cm2Pct)}</td></tr>`;
    setHtml("prof-table", `<table class="tbl">${head}<tbody>${body}</tbody></table>`);
  }
  function renderProfCharts(rng, cat) {
    const t = chartTheme();
    const perCh = window.DATA.channelList.map((c) => ({ name: c.name, color: TREND_COLORS[c.key], t: monthlyPnl([{ key: c.key, name: c.name, b: window.DATA.get(c.key) }], rng.from, rng.to, cat).total }));
    makeChart("chart-prof-compare", {
      type: "bar",
      data: { labels: perCh.map((c) => c.name), datasets: [
        { label: "Net Revenue", data: perCh.map((c) => Math.round(c.t.netRev)), backgroundColor: "#3B82F6", maxBarThickness: 22, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: false },
        { label: "CM1", data: perCh.map((c) => Math.round(c.t.cm1)), backgroundColor: "#8B85F5", maxBarThickness: 22, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: false },
        { label: "CM2", data: perCh.map((c) => Math.round(c.t.cm2)), backgroundColor: "#2FA882", maxBarThickness: 22, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: false },
      ]},
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        plugins: { legend: t.legend, tooltip: Object.assign({}, t.tooltip, { callbacks: {
          label: (x) => ` ${x.dataset.label}: ${aed(x.parsed.y)}`,
          footer: (items) => { const c = perCh[items[0].dataIndex]; return `CM1 ${c.t.cm1Pct.toFixed(1)}% · CM2 ${c.t.cm2Pct.toFixed(1)}% · Ad ${(c.t.adSpend / c.t.netRev * 100).toFixed(1)}%`; },
        }}) },
        scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9.5 } } },
          y: { grid: { color: t.grid, drawTicks: false }, border: { display: false }, ticks: { color: t.axis, font: { size: 9 }, callback: (v) => aed(v) } } } },
    });
  }
  function buildFilterBars() {
    document.querySelectorAll(".filterbar").forEach((slot) => {
      const scope = slot.dataset.scope;
      const catId = scope === "ri" ? "ri-category" : `fb-cat-${scope}`;
      const chanSel = scope === "ri"
        ? `<option>Fulfilment: all</option><option>FBN / Marketplace</option><option>Direct / Self-ship</option>`
        : `<option>All channels</option>` + window.DATA.channelList.map((c) => `<option>${c.name}</option>`).join("");
      slot.innerHTML = `
        <div class="pillbar">
          <button class="seg active" data-w="fy">FY to date</button>
          <button class="seg" data-w="13w">Last 13 weeks</button>
          <button class="seg" data-w="4w">Last 4 weeks</button>
          ${FB_MONTHS.map((m) => `<button class="seg" data-w="${m[0]}">${m[1]}</button>`).join("")}
        </div>
        <div class="fb-row2">
          <span class="fb-label">From</span>
          <div class="date-field"><input type="date" class="field" data-fb="from" value="2026-04-01" style="width:140px"><span class="ico cal-ic" data-ico="calendar"></span></div>
          <span class="fb-label">To</span>
          <div class="date-field"><input type="date" class="field" data-fb="to" value="2026-11-28" style="width:140px"><span class="ico cal-ic" data-ico="calendar"></span></div>
          <select class="field cat-select" id="${catId}"></select>
          <select class="field" data-fb="chan">${chanSel}</select>
          <button class="btn btn-primary" data-fb="apply" style="padding:5px 16px">Apply</button>
          <button class="btn btn-ghost" data-fb="reset" style="padding:5px 12px">Reset</button>
        </div>`;
      paintIcons(slot);
      slot.querySelectorAll(".pillbar .seg").forEach((bt) => bt.addEventListener("click", () => {
        state.filters.window = bt.dataset.w;
        const r = windowRange(bt.dataset.w); state.filters.from = r.from; state.filters.to = r.to;
        syncFilterBars(); reRender();
      }));
      slot.querySelector('[data-fb="apply"]').addEventListener("click", () => {
        const c = clampRange(slot.querySelector('[data-fb="from"]').value || DATA_FROM, slot.querySelector('[data-fb="to"]').value || DATA_TO);
        state.filters.from = c.from; state.filters.to = c.to; state.filters.window = null; // custom range
        syncFilterBars(); reRender();
      });
      slot.querySelector('[data-fb="reset"]').addEventListener("click", () => {
        state.filters = { window: "fy", from: DATA_FROM, to: DATA_TO, category: "ALL" };
        state.riCategory = "ALL";
        syncFilterBars(); reRender();
      });
      const cs = slot.querySelector(".cat-select");
      if (cs) cs.addEventListener("change", (e) => { state.filters.category = e.target.value; if (scope === "ri") state.riCategory = e.target.value; syncFilterBars(); reRender(); });
      const chan = slot.querySelector('[data-fb="chan"]');
      if (chan && scope !== "ri") chan.addEventListener("change", (e) => {
        const name = e.target.value;
        if (name === "All channels") { navigateTo(null, "exec"); return; }
        const c = window.DATA.channelList.find((x) => x.name === name);
        if (c) navigateTo(c.key, isAllPage(state.page) ? "overview" : state.page);
      });
    });
  }

  // ---- Boot ----------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    paintIcons(document); applyThemeUI(); buildSidebar(); buildFilterBars(); fillDropdowns();

    document.getElementById("btn-theme").addEventListener("click", toggleTheme);
    document.getElementById("btn-menu").addEventListener("click", () => document.getElementById("app-sidebar").classList.toggle("open"));
    document.querySelectorAll("[data-export]").forEach((b) => b.addEventListener("click", () => exportView(b.dataset.export)));

    // breakdown metric switchers
    document.querySelectorAll(".metric-switch").forEach((sel) => sel.addEventListener("change", (e) => {
      state.metric[sel.dataset.metric] = e.target.value; renderOverview();
    }));

    // trend metric switchers (exec + return insights)
    document.querySelectorAll(".segswitch[data-trend]").forEach((sw) => sw.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
      sw.querySelectorAll("button").forEach((x) => x.classList.remove("active")); btn.classList.add("active");
      if (sw.dataset.trend === "exec") { state.execTrend.metric = btn.dataset.m; renderExecTrend(); }
      else { state.riTrend.metric = btn.dataset.m; renderRiTrend(bundle().insights.weekly_trend); }
    })));

    // overview sales-timeline range buttons — drive the same FROM/TO + all KPIs
    document.querySelectorAll("#tl-timeframe .period-pill").forEach((btn) => btn.addEventListener("click", () => {
      const tf = btn.dataset.tf;
      const r = tf === "ytd" ? { from: DATA_FROM, to: DATA_TO } : { from: shiftDays(DATA_TO, -(parseInt(tf, 10) - 1)), to: DATA_TO };
      state.filters.window = tf === "ytd" ? "fy" : null; state.filters.from = r.from; state.filters.to = r.to;
      syncFilterBars();
      document.querySelectorAll("#tl-timeframe .period-pill").forEach((x) => x.classList.remove("active")); btn.classList.add("active");
      renderOverview();
    }));
    document.querySelectorAll("#tl-granularity .period-pill").forEach((btn) => btn.addEventListener("click", () => {
      document.querySelectorAll("#tl-granularity .period-pill").forEach((x) => x.classList.remove("active")); btn.classList.add("active");
      state.tlGranularity = btn.dataset.gr; renderOverviewTimeline();
    }));

    // orders filters
    let t = null;
    const onEl = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
    onEl("order-search", "input", (e) => { clearTimeout(t); t = setTimeout(() => { state.ordersSearch = e.target.value; state.ordersPage = 1; renderOrders(); }, 200); });
    onEl("select-category-filter", "change", (e) => { state.ordersCategory = e.target.value; state.ordersPage = 1; renderOrders(); });
    onEl("select-orders-limit", "change", (e) => { state.ordersLimit = parseInt(e.target.value, 10) || 50; state.ordersPage = 1; renderOrders(); });
    onEl("btn-table-prev", "click", () => { if (state.ordersPage > 1) { state.ordersPage--; renderOrders(); } });
    onEl("btn-table-next", "click", () => { state.ordersPage++; renderOrders(); });
    onEl("orders-jump", "change", (e) => { const p = parseInt(e.target.value, 10); if (p >= 1) { state.ordersPage = p; renderOrders(); } });
    // SKU P&L controls
    onEl("select-sku-category", "change", (e) => { state.skuCategory = e.target.value; state.skuPage = 1; renderSkuPnl(); });
    onEl("sku-search", "input", (e) => { clearTimeout(t); t = setTimeout(() => { state.skuSearch = e.target.value; state.skuPage = 1; renderSkuPnl(); }, 200); });
    onEl("btn-sku-prev", "click", () => { if (state.skuPage > 1) { state.skuPage--; renderSkuPnl(); } });
    onEl("btn-sku-next", "click", () => { state.skuPage++; renderSkuPnl(); });
    onEl("btn-sku-showall", "click", () => { state.skuShowAll = !state.skuShowAll; state.skuPage = 1; renderSkuPnl(); });
    document.querySelectorAll("#view-sku-pnl th[data-sort]").forEach((th) => th.addEventListener("click", () => {
      const k = th.dataset.sort;
      if (state.skuSort.key === k) state.skuSort.dir *= -1; else state.skuSort = { key: k, dir: -1 };
      state.skuPage = 1; renderSkuPnl();
    }));
    onEl("search-global", "keydown", (e) => { if (e.key === "Enter") { state.ordersSearch = e.target.value; const os = document.getElementById("order-search"); if (os) os.value = e.target.value; navigateTo(state.channel, "orders"); } });

    // return-insights subtabs & pills
    document.querySelectorAll(".sub-tab-btn").forEach((btn) => btn.addEventListener("click", () => {
      document.querySelectorAll(".sub-tab-btn").forEach((b) => b.classList.remove("active")); btn.classList.add("active");
      state.returnSubtab = btn.dataset.subtab;
      ["reasons", "weekly-trend", "top-skus", "category-heatmap"].forEach((s) => document.getElementById("subtab-" + s).classList.toggle("hidden", s !== state.returnSubtab));
      if (state.returnSubtab === "weekly-trend") renderWeekly(bundle().insights.weekly_trend);
    }));
    document.querySelectorAll("#view-return-insights .period-pill").forEach((p) => p.addEventListener("click", () => {
      document.querySelectorAll("#view-return-insights .period-pill").forEach((x) => x.classList.remove("active")); p.classList.add("active");
    }));

    // modal
    document.getElementById("btn-close-modal").addEventListener("click", closeModal);
    document.getElementById("timeline-modal").addEventListener("click", (e) => { if (e.target.id === "timeline-modal") closeModal(); });
    document.getElementById("btn-copy-modal-json").addEventListener("click", () => { if (state.activeOrder && navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(state.activeOrder, null, 2)); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

    navigateTo("noon", "exec"); // Executive Overview is the default landing view
  });
})();
