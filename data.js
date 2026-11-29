/* ============================================================================
 * O2C Recon — Synthetic UAE Data Engine  (data.js)
 * ----------------------------------------------------------------------------
 * 100% FICTIONAL, portfolio-only data. No real company data is used.
 * Everything is generated here on the client so the app is fully static and
 * can be hosted on GitHub Pages (no backend / no API).
 *
 * Design goals:
 *   - Internally consistent math: every "Total" / "All categories" row is the
 *     literal sum of its parts, so summaries always reconcile cleanly.
 *   - Currency is AED everywhere (AED 14.85M / AED 420.5K / AED 315).
 *   - Strictly 5 channels and 5 product categories (see CHANNELS / CATS).
 *   - Deterministic: a seeded RNG keeps order rows / charts stable across loads.
 * ========================================================================== */

(function () {
  "use strict";

  // ---- Seeded RNG (mulberry32) so generated rows are stable across reloads ---
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---- Currency formatting -------------------------------------------------
  function aed(value) {
    const n = Number(value) || 0;
    const sign = n < 0 ? "-" : "";
    const a = Math.abs(n);
    if (a >= 1e6) return `${sign}AED ${(a / 1e6).toFixed(2)}M`;
    if (a >= 1e3) return `${sign}AED ${(a / 1e3).toFixed(1)}K`;
    return `${sign}AED ${Math.round(a).toLocaleString("en-US")}`;
  }
  function aedRaw(value) {
    const n = Math.round(Number(value) || 0);
    const sign = n < 0 ? "-" : "";
    return `${sign}AED ${Math.abs(n).toLocaleString("en-US")}`;
  }
  function num(value) { return (Math.round(Number(value) || 0)).toLocaleString("en-US"); }
  function pct(part, whole) { return whole ? (part / whole * 100) : 0; }

  // ---- Reference config ----------------------------------------------------
  // Active window only: Apr → Nov 2026 (through 28 Nov 2026). No Dec–Mar.
  const MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  // Gentle underlying monthly drift (Apr→Nov); the retail-event calendar below does the real spiking.
  const SEASON = [0.98, 1.02, 0.97, 0.93, 1.00, 1.04, 1.06, 1.10];
  const SEASON_SUM = SEASON.reduce((a, b) => a + b, 0);

  // ---- UAE retail-event calendar (drives the Sales Timeline shape) ----------
  // Each event is a ramped multi-day surge (peak sustained mid-window); `feat`
  // scales the lift per channel (featured channels spike harder). Totals are
  // unchanged — events only REDISTRIBUTE each channel's fixed annual volume, so
  // the AED 50M cap and every reconciliation hold automatically.
  const ORD = (m, d) => Math.round(Date.UTC(2026, m - 1, d) / 864e5);
  const EVENTS = [
    { name: "Spring Flash & Payday",   s: ORD(4, 27), e: ORD(5, 2),  lift: 0.42 },
    { name: "Eid al-Adha",             s: ORD(5, 22), e: ORD(5, 29), lift: 0.90, feat: { namshi: 1.15, noon: 1.08, sharafdg: 1.08, amazon: 0.72, spinneys: 0.80 } },
    { name: "Dubai Summer Surprises",  s: ORD(6, 26), e: ORD(7, 2),  lift: 0.55 },
    { name: "Prime / Mid-Year Mega",   s: ORD(7, 14), e: ORD(7, 17), lift: 1.08, feat: { amazon: 1.18, noon: 1.08, sharafdg: 1.05, namshi: 0.68, spinneys: 0.66 } },
    { name: "Back-to-School",          s: ORD(8, 20), e: ORD(8, 31), lift: 0.62 },
    { name: "Autumn Tech Drop",        s: ORD(9, 18), e: ORD(9, 23), lift: 0.78, feat: { sharafdg: 1.20, amazon: 1.10, namshi: 1.05, noon: 1.00, spinneys: 0.72 } },
    { name: "10.10 Flash Sale",        s: ORD(10, 10), e: ORD(10, 12), lift: 0.46 },
    { name: "Diwali / Festive & Payday", s: ORD(10, 25), e: ORD(11, 1), lift: 0.66, feat: { namshi: 1.10, noon: 1.05, sharafdg: 1.00, amazon: 1.00, spinneys: 1.00 } },
    { name: "11.11 Singles' Day",      s: ORD(11, 10), e: ORD(11, 12), lift: 1.12, feat: { noon: 1.12, amazon: 1.10, namshi: 1.10, sharafdg: 1.05, spinneys: 0.80 } },
    { name: "White / Yellow Friday",   s: ORD(11, 20), e: ORD(11, 28), lift: 1.35, feat: { noon: 1.08, amazon: 1.08, sharafdg: 1.05, namshi: 1.00, spinneys: 0.85 } },
  ];
  const DIPS = [{ s: ORD(11, 14), e: ORD(11, 18), drop: 0.22 }]; // post-11.11 "wait-and-see" before White Friday
  const CH_SPIKE = { noon: 1.00, amazon: 1.00, namshi: 1.05, sharafdg: 1.00, spinneys: 0.42 }; // Spinneys = steadier grocery
  function eventLift(dayOrd, chKey) {
    let best = 1;
    for (const e of EVENTS) {
      if (dayOrd < e.s || dayOrd > e.e) continue;
      const span = e.e - e.s || 1, frac = (dayOrd - e.s) / span, edge = 0.28;
      const mag = frac < edge ? frac / edge : frac > 1 - edge ? (1 - frac) / edge : 1;
      const chf = e.feat ? (e.feat[chKey] != null ? e.feat[chKey] : 0.78) : 1;
      const m = 1 + e.lift * Math.max(0.15, mag) * chf;
      if (m > best) best = m;
    }
    return best;
  }
  function eventDip(dayOrd) { for (const dp of DIPS) if (dayOrd >= dp.s && dayOrd <= dp.e) return dp.drop; return 0; }
  function activeEvent(dayOrd) { let best = null, bl = 0; for (const e of EVENTS) { if (dayOrd < e.s || dayOrd > e.e) continue; if (e.lift > bl) { bl = e.lift; best = e.name; } } return best; }
  // Per-month rate modifiers so every % varies organically month to month.
  const RET_SEASON = [0.95, 1.00, 0.95, 0.90, 0.95, 1.00, 1.05, 1.12]; // returns tick up into peak months
  const LOG_SEASON = [0.98, 1.00, 0.97, 0.95, 0.98, 1.00, 1.08, 1.22]; // courier surcharges toward peaks
  const PAY_RATE = 0.020; // base payment / tech fee as a share of net (legacy monthly model)
  const PG_RATE = 0.019;  // payment-gateway fee as a share of GROSS on non-COD (prepaid/BNPL) orders only — always < 2%

  // The 5 product categories (strictly these, nothing else).
  const CATS = [
    { key: "electronics", name: "Electronics",        ret: 0.085, comm: 0.075, log: 0.050, fix: 0.030, rto: 0.012, cancel: 0.011, aov: 740, cogs: 0.74 },
    { key: "groceries",   name: "Groceries",          ret: 0.030, comm: 0.060, log: 0.075, fix: 0.020, rto: 0.008, cancel: 0.006, aov: 115, cogs: 0.83 },
    { key: "apparel",     name: "Apparel",            ret: 0.280, comm: 0.140, log: 0.080, fix: 0.030, rto: 0.020, cancel: 0.012, aov: 285, cogs: 0.46 },
    { key: "home",        name: "Home Essentials",    ret: 0.120, comm: 0.110, log: 0.090, fix: 0.030, rto: 0.016, cancel: 0.010, aov: 365, cogs: 0.58 },
    { key: "health",      name: "Health and Wellness",ret: 0.060, comm: 0.100, log: 0.050, fix: 0.025, rto: 0.010, cancel: 0.008, aov: 215, cogs: 0.52 },
  ];

  // The 5 UAE sales channels (strictly these).
  //   idPrefix  -> order-reference style (e.g. UAE-SHP-84920)
  //   receipts  -> UAE gateways / wallets / BNPL / COD rails (share weights)
  //   payMix    -> [prepaid, bnpl, cod] split of orders & cash
  //   couriers  -> UAE 3PL partners (share weights)
  const CHANNELS = [
    {
      key: "noon", name: "noon", idPrefix: "NOON", forward: 12.2e6, reconRate: 84.2, collect: 0.936,
      mix: { electronics: .40, groceries: .12, apparel: .20, home: .18, health: .10 },
      receipts: [
        ["noon Payout", .50], ["Tabby (BNPL)", .13], ["Tamara (BNPL)", .07],
        ["Checkout.com", .10], ["Quiqup (COD)", .20],
      ],
      payMix: [.50, .20, .30],
      couriers: [["noon Express", .60], ["Fetchr", .22], ["Aramex", .18]],
    },
    {
      key: "amazon", name: "Amazon.ae", idPrefix: "AMZ-AE", forward: 10.4e6, reconRate: 86.1, collect: 0.944,
      mix: { electronics: .44, groceries: .08, apparel: .16, home: .20, health: .12 },
      receipts: [
        ["Amazon.ae Settlement", .60], ["Checkout.com", .09], ["Tabby (BNPL)", .07],
        ["Tamara (BNPL)", .05], ["Aramex (COD)", .19],
      ],
      payMix: [.58, .14, .28],
      couriers: [["Amazon Shipping", .64], ["Aramex", .22], ["Quiqup", .14]],
    },
    {
      key: "namshi", name: "Namshi", idPrefix: "NMS", forward: 5.0e6, reconRate: 80.6, collect: 0.915,
      mix: { electronics: .08, groceries: .08, apparel: .55, home: .14, health: .15 },
      receipts: [
        ["Checkout.com", .40], ["Tabby (BNPL)", .18], ["Tamara (BNPL)", .12],
        ["Aramex (COD)", .18], ["Quiqup (COD)", .12],
      ],
      payMix: [.52, .28, .20],
      couriers: [["Aramex", .48], ["Quiqup", .30], ["Fetchr", .22]],
    },
    {
      key: "sharafdg", name: "Sharaf DG", idPrefix: "SDG", forward: 8.0e6, reconRate: 85.0, collect: 0.930,
      mix: { electronics: .62, groceries: .06, apparel: .06, home: .18, health: .08 },
      receipts: [
        ["Checkout.com", .42], ["Tabby (BNPL)", .16], ["Tamara (BNPL)", .10],
        ["Aramex (COD)", .22], ["Quiqup (COD)", .10],
      ],
      payMix: [.60, .18, .22],
      couriers: [["Aramex", .50], ["Quiqup", .28], ["Fetchr", .22]],
    },
    {
      key: "spinneys", name: "Spinneys UAE", idPrefix: "SPN", forward: 7.0e6, reconRate: 82.3, collect: 0.908,
      mix: { electronics: .08, groceries: .58, apparel: .06, home: .14, health: .14 },
      receipts: [
        ["Checkout.com", .38], ["Tabby (BNPL)", .08], ["noon Payout", .06],
        ["Aramex (COD)", .24], ["Quiqup (COD)", .24],
      ],
      payMix: [.55, .08, .37],
      couriers: [["Quiqup", .50], ["Aramex", .30], ["Fetchr", .20]],
    },
  ];
  const PAY_MODES = ["Prepaid (Card / Apple Pay)", "BNPL (Tabby / Tamara)", "COD"];

  // The 5 clear reconciliation buckets.
  const RECON_BUCKETS = [
    "Reconciled",
    "Reconciled (Tolerance)",
    "Pending Settlement",
    "Return / Exchange Open",
    "Exception / Discrepancy",
  ];

  // Representative SKUs per category (fictional product names).
  // ---- 85-SKU master catalog (17 per category) ------------------------------
  const SKU_NAMES = {
    electronics: ["65W GaN Fast Charger", "Wireless Earbuds Pro", '55" 4K Smart TV', "Portable Bluetooth Speaker", "Power Bank 20000mAh", "Smart Watch Series X", "Noise-Cancelling Headphones", "4K Action Camera", "Mesh Wi-Fi Router", "USB-C Hub 7-in-1", "RGB Gaming Mouse", "Mechanical Keyboard", "1TB Portable SSD", "Streaming Stick 4K", "Full-HD Dash Cam", "Smart LED Bulb 4-pack", 'Tablet 10" 128GB'],
    groceries: ["Bottled Water 24x500ml", "Fresh Milk 2L", "Danish Butter 400g", "Basmati Rice 5kg", "Extra Virgin Olive Oil 1L", "Arabica Coffee Beans 1kg", "Green Tea 100 Bags", "Natural Honey 500g", "Cornflakes 750g", "Penne Pasta 500g", "Canned Tuna 6-pack", "Khalas Dates 1kg", "Sunflower Oil 1.8L", "Mixed Nuts 500g", "Dark Chocolate 200g", "Orange Juice 1.5L", "Whole Wheat Flour 2kg"],
    apparel: ["Oversized Cotton T-Shirt", "Linen Resort Shirt", "Classic Black Abaya", "Slim-Fit Chinos", "Flyknit Running Shoes", "Leather Sneakers", "Denim Jacket", "Pique Polo Shirt", "Summer Maxi Dress", "Hooded Sweatshirt", "Formal Blazer", "Sports Leggings", "Canvas Espadrilles", "Silk Hijab Scarf", "Cargo Shorts", "Ankle Boots", "Kids Graphic Tee"],
    home: ["Memory Foam Pillow", "16-Piece Dinner Set", "Egyptian Cotton Towels", "Non-Stick Cookware 5pc", "Robot Vacuum", "Air Fryer 5.5L", "Scented Candle Trio", "Queen Bedsheet Set", "Ceramic Vase", "Storage Boxes 4-pack", "LED Floor Lamp", "Blackout Curtains", "Bath Mat Set", "Electric Kettle 1.7L", "6-Piece Knife Block", "Minimalist Wall Clock", "Laundry Hamper"],
    health: ["Daily Multivitamin 100s", "Whey Protein 2kg", "Vitamin C 1000mg", "Omega-3 Fish Oil", "Collagen Peptides", "Resistance Band Set", "Yoga Mat 6mm", "Digital Body Scale", "Electric Toothbrush", "Probiotic 60 Caps", "Magnesium Glycinate", "Hand Sanitiser 500ml", "Pulse Oximeter", "Foam Roller", "BCAA Powder", "Vitamin D3 2000IU", "Protein Bars 12-pack"],
  };
  const SKU_PREFIX = { electronics: "ELC", groceries: "GRC", apparel: "APP", home: "HOM", health: "HLW" };
  const SKU_RETBASE = { electronics: 1.0, groceries: 0.55, apparel: 1.5, home: 1.1, health: 0.85 };
  const SKUS = (function () {
    const rng = makeRng(hashSeed("vesper-sku-catalog")), out = {};
    CATS.forEach((c) => {
      const names = SKU_NAMES[c.key];
      out[c.key] = names.map((title, i) => ({
        sku: `${SKU_PREFIX[c.key]}-${pad(i + 1, 3)}`, title, cat: c.name, cat_key: c.key,
        w: 1 / Math.pow(i + 1, 1.25),                       // Pareto: hero SKUs dominate
        cogsR: c.cogs * (0.80 + rng() * 0.44),              // per-SKU COGS ratio (drives GM%)
        retMult: SKU_RETBASE[c.key] * (0.55 + rng() * 0.95),// per-SKU return propensity
        price: Math.round(c.aov * (0.45 + rng() * 1.7)),    // indicative selling price
      }));
      const wSum = out[c.key].reduce((s, x) => s + x.w, 0); // normalise weights
      out[c.key].forEach((x) => x.w /= wSum);
    });
    return out;
  })();

  // ---- Helpers to spread a total across months -----------------------------
  function spread(total) {
    // Returns an 8-length array that sums (after rounding) to within rounding of total.
    const cells = SEASON.map((s) => (total * s) / SEASON_SUM);
    return cells.map((c) => Math.round(c));
  }
  function sumArr(a) { return a.reduce((x, y) => x + y, 0); }
  function addArr(a, b) { return a.map((v, i) => v + b[i]); }

  // ---- Build the full bundle for one channel -------------------------------
  function buildChannel(ch) {
    const rng = makeRng(hashSeed(ch.key));

    // Per-category monthly money arrays (forward / returns / rto / cancelled / net / fees)
    const N = MONTHS.length; // 12
    const cat = {};
    const zeros = () => new Array(N).fill(0);
    const all = { forward: zeros(), returns: zeros(), rto: zeros(), cancelled: zeros(),
                  net: zeros(), comm: zeros(), log: zeros(), fix: zeros(), pay: zeros() };
    const jit = (base, lo, hi) => base * (lo + (hi - lo) * rng()); // organic variation

    CATS.forEach((c) => {
      const catForward = ch.forward * (ch.mix[c.key] || 0);
      const forward = spread(catForward);
      const returns = [], rto = [], cancelled = [], net = [], comm = [], log = [], fix = [], pay = [];
      for (let i = 0; i < N; i++) {
        const f = forward[i];
        returns[i] = Math.round(f * jit(c.ret * RET_SEASON[i], 0.80, 1.22));
        rto[i] = Math.round(f * jit(c.rto, 0.72, 1.32));
        cancelled[i] = Math.round(f * jit(c.cancel, 0.78, 1.26));
        net[i] = f - returns[i] - rto[i] - cancelled[i];
        comm[i] = Math.round(net[i] * jit(c.comm, 0.92, 1.09));
        log[i] = Math.round(net[i] * jit(c.log * LOG_SEASON[i], 0.88, 1.15));
        fix[i] = Math.round(net[i] * jit(c.fix, 0.91, 1.11));
        pay[i] = Math.round(net[i] * (ch.payMix[0] + ch.payMix[1]) * jit(PG_RATE, 0.90, 1.08)); // gateway on non-COD only
      }
      cat[c.key] = { name: c.name, key: c.key, forward, returns, rto, cancelled, net, comm, log, fix, pay };
      ["forward", "returns", "rto", "cancelled", "net", "comm", "log", "fix", "pay"].forEach((k) => {
        all[k] = addArr(all[k], cat[c.key][k]);
      });
    });

    // --- Headline (overview waterfall) from the "all" grand totals ---
    const totalSales = sumArr(all.forward);
    const cancellations = sumArr(all.cancelled);
    const salesAfterCanc = totalSales - cancellations;
    const returnsVal = sumArr(all.returns) + sumArr(all.rto);
    const netSales = salesAfterCanc - returnsVal;

    const refundsMade = Math.round(returnsVal * 0.90);           // ~90% refunded, rest exchanged
    const netReceived = Math.round(netSales * ch.collect);
    const forwardReceipts = netReceived + refundsMade;
    const collectionRate = pct(netReceived, netSales);

    // Orders count derived from per-category AOV (keeps AOV realistic per channel)
    let totalOrders = 0;
    CATS.forEach((c) => { totalOrders += Math.round((ch.forward * (ch.mix[c.key] || 0)) / c.aov); });
    const aov = Math.round(totalSales / totalOrders);
    const healthyOrders = Math.round(totalOrders * ch.reconRate / 100);

    // --- Receivable breakdown ---
    const receivableTotal = Math.round(netSales * (1 - ch.collect));
    const moneyNotReceived = Math.round(receivableTotal * 0.64);
    const refundedNotBack = Math.round(receivableTotal * 0.17);
    const exchangeNotBack = receivableTotal - moneyNotReceived - refundedNotBack;
    const receivableOrders = Math.round(totalOrders * (1 - ch.collect) * 1.6);

    // --- Receipts by channel (sum to forwardReceipts) ---
    const rcpTotalW = ch.receipts.reduce((s, r) => s + r[1], 0);
    const channelReceipts = ch.receipts.map((r) => {
      const share = r[1] / rcpTotalW;
      return { channel: r[0], amount: Math.round(forwardReceipts * share), orders: Math.round(totalOrders * share), pct: +(share * 100).toFixed(1) };
    });

    // --- Payment mode breakdown (value sums to forwardReceipts, orders to total) ---
    const payment_mode = PAY_MODES.map((m, i) => ({
      channel: m, amount: Math.round(forwardReceipts * ch.payMix[i]),
      orders: Math.round(totalOrders * ch.payMix[i]), pct: +(ch.payMix[i] * 100).toFixed(1),
    }));

    // --- Courier partner breakdown (value sums to net received, orders to total) ---
    const couTotalW = ch.couriers.reduce((s, c) => s + c[1], 0);
    const courier_partner = ch.couriers.map((c) => {
      const share = c[1] / couTotalW;
      return { channel: c[0], amount: Math.round(netReceived * share), orders: Math.round(totalOrders * share), pct: +(share * 100).toFixed(1) };
    });

    // --- Returns by cause (value sums to returnsVal) ---
    const rtoVal = sumArr(all.rto);
    const custVal = Math.round((returnsVal - rtoVal) * 0.70); // no "Unclassified" bucket
    const exchVal = returnsVal - rtoVal - custVal;            // remainder → Exchange (sums clean)
    const retUnitsTotal = Math.round(totalOrders * 0.11);
    const mk = (label, value, ordShare) => ({
      type: label, value,
      orders: num(Math.round(totalOrders * ordShare)),
      units: num(Math.round(totalOrders * ordShare * 1.2)),
    });
    const returnsByCause = [
      mk("Customer Return", custVal, 0.059),
      mk("Courier Return (RTO)", rtoVal, 0.018),
      mk("Exchange", exchVal, 0.030),
      { type: "Total", value: returnsVal, orders: num(Math.round(totalOrders * 0.107)), units: num(retUnitsTotal) },
    ];

    // --- Receivable ageing (owed sums to receivableTotal) ---
    const ageW = [[ "0–7 d (in cycle)", .30, false ], [ "8–15 d", .26, false ], [ "16–30 d", .20, false ],
                  [ "31–60 d", .12, true ], [ "61–90 d", .07, true ], [ "90 d +", .05, true ]];
    const ageing = ageW.map((a) => ({
      age: a[0], overdue: a[2],
      owed: Math.round(receivableTotal * a[1]),
      orders: num(Math.round(receivableOrders * a[1])),
    }));

    // --- Recon status (5 buckets, counts sum to totalOrders) ---
    const reconciled = Math.round(totalOrders * (ch.reconRate - 10) / 100);
    const tolerance = Math.round(totalOrders * 10 / 100);
    const rest = totalOrders - reconciled - tolerance;
    const pending = Math.round(rest * 0.45);
    const returnOpen = Math.round(rest * 0.40);
    const exception = rest - pending - returnOpen;
    const reconStatus = [
      { status: "Reconciled", count: reconciled },
      { status: "Reconciled (Tolerance)", count: tolerance },
      { status: "Pending Settlement", count: pending },
      { status: "Return / Exchange Open", count: returnOpen },
      { status: "Exception / Discrepancy", count: exception },
    ].map((s) => ({ ...s, pct: +pct(s.count, totalOrders).toFixed(1), amount: Math.round(s.count * aov) }));

    // --- Category P&L tables (formatted strings; "All categories" = column sums) ---
    const catPnl = buildCategoryPnl(cat, all);

    // SKU P&L and the Orders ledger are built lazily from facts (see DATA.ordersFor) so startup stays fast.

    // --- Returns & custody ---
    const custody = buildCustody(ch, rng);

    // --- Return insights ---
    const insights = buildInsights(ch, rng, returnsByCause, cat, all);

    // --- Daily sales timeline series (varying per-day rates) ---
    const timeline = buildTimeline(rng, {
      forward: totalSales, aov,
      retBase: sumArr(all.returns) / totalSales,
      rtoBase: sumArr(all.rto) / totalSales,
      cancelBase: sumArr(all.cancelled) / totalSales,
      codbRate: (sumArr(all.comm) + sumArr(all.log) + sumArr(all.fix) + sumArr(all.pay)) / netSales,
    }, ch);
    const facts = buildFacts(ch, timeline, rng);

    return {
      key: ch.key, name: ch.name,
      headline: {
        total_sales: totalSales, cancellations, sales_after_cancellations: salesAfterCanc,
        returns: returnsVal, net_sales: netSales,
        forward_receipts: forwardReceipts, refunds_made: refundsMade, net_received: netReceived,
        total_orders: totalOrders, healthy_orders: healthyOrders, reconciliation_rate: ch.reconRate,
        collection_vs_net_sales: +collectionRate.toFixed(1), aov,
      },
      receivable: {
        money_not_received: moneyNotReceived, refunded_goods_not_back: refundedNotBack,
        exchange_sent_original_not_back: exchangeNotBack, total_receivable: receivableTotal,
        receivable_orders: receivableOrders,
      },
      channel_receipts: channelReceipts,
      payment_mode, courier_partner, timeline, facts,
      ratios: { collect: ch.collect, reconRate: ch.reconRate, refundShare: 0.90 },
      returns_by_cause: returnsByCause,
      ageing, recon_status: reconStatus,
      category_pnl: catPnl, custody, insights, mix: ch.mix,
      summary: {
        gross: totalSales, net: netSales, net_settled: netReceived,
        collection: +collectionRate.toFixed(1), recon_rate: ch.reconRate,
        receivables: receivableTotal, orders: totalOrders,
        returns: returnsVal, cust_returns: sumArr(all.returns), rto: sumArr(all.rto),
        commission: sumArr(all.comm), logistics: sumArr(all.log), fixed: sumArr(all.fix), payment: sumArr(all.pay),
        codb_cost: sumArr(all.comm) + sumArr(all.log) + sumArr(all.fix) + sumArr(all.pay),
        net_margin: netSales - (sumArr(all.comm) + sumArr(all.log) + sumArr(all.fix) + sumArr(all.pay)),
        settle_days: Math.round(5 + ch.payMix[2] * 10),
        monthly_net: all.net.slice(), monthly_gross: all.forward.slice(),
      },
    };
  }

  // ---- Category P&L table builders ----------------------------------------
  function rowFromArr(name, arr, fmt) {
    const r = { category: name };
    MONTHS.forEach((m, i) => { r[m.toLowerCase()] = fmt(arr[i]); });
    r.grand_total = fmt(sumArr(arr));
    return r;
  }
  function pctRowFromArrs(name, numer, denom) {
    const r = { category: name };
    MONTHS.forEach((m, i) => { r[m.toLowerCase()] = denom[i] ? pct(numer[i], denom[i]).toFixed(1) + "%" : "-"; });
    r.grand_total = (sumArr(denom) ? pct(sumArr(numer), sumArr(denom)).toFixed(1) : "0") + "%";
    return r;
  }
  function codbRow(name, c) { // CODB = (commission + logistics + fixed + payment) / net
    const numer = addArr(addArr(addArr(c.comm, c.log), c.fix), c.pay);
    return pctRowFromArrs(name, numer, c.net);
  }
  function buildCategoryPnl(cat, all) {
    const cats = CATS.map((c) => cat[c.key]);
    const moneyTable = (field, fmt) =>
      cats.map((c) => rowFromArr(c.name, c[field], fmt)).concat([rowFromArr("All categories", all[field], fmt)]);
    const pctTable = (nField, dField) =>
      cats.map((c) => pctRowFromArrs(c.name, c[nField], c[dField]))
          .concat([pctRowFromArrs("All categories", all[nField], all[dField])]);

    const grand = (field) => aed(sumArr(all[field]));
    const codbNum = addArr(addArr(addArr(all.comm, all.log), all.fix), all.pay);
    return {
      subtitle: `5 categories · Apr–Nov 2026 (through 28 Nov) · forward ${grand("forward")} · returns ${grand("returns")} · RTO ${grand("rto")} · net ${grand("net")}`,
      badges: {
        forward_sales: grand("forward"), returns: grand("returns"), rto: grand("rto"),
        cancelled: grand("cancelled"), commission: grand("comm"), logistics: grand("log"),
        fixed_fees: grand("fix"), payment_fees: grand("pay"), net_sales: grand("net"),
        return_pct: pct(sumArr(all.returns), sumArr(all.forward)).toFixed(1) + "%",
        commission_pct: pct(sumArr(all.comm), sumArr(all.net)).toFixed(1) + "%",
        logistics_pct: pct(sumArr(all.log), sumArr(all.net)).toFixed(1) + "%",
        codb_pct: pct(sumArr(codbNum), sumArr(all.net)).toFixed(1) + "%",
      },
      forward_sales: moneyTable("forward", aed),
      returns: moneyTable("returns", aed),
      rto: moneyTable("rto", aed),
      cancelled: moneyTable("cancelled", aed),
      return_pct: pctTable("returns", "forward"),
      commission: moneyTable("comm", aed),
      logistics: moneyTable("log", aed),
      fixed_fees: moneyTable("fix", aed),
      payment_fees: moneyTable("pay", aed),
      commission_pct: pctTable("comm", "net"),
      logistics_pct: pctTable("log", "net"),
      net_sales: moneyTable("net", aed),
      codb_pct: cats.map((c) => codbRow(c.name, c)).concat([codbRow("All categories", all)]),
    };
  }

  // ---- Full reconciling order ledger (built lazily from daily facts) --------
  // Splits each (day, category) cell into individual orders whose gross sums
  // exactly to the cell, bucketed by status, with SKUs drawn from the catalog
  // and fee/COGS attribution so Orders → SKU P&L → Category P&L all tie out.
  function splitTotal(total, count, rng) {
    total = Math.round(total); if (count <= 0) return [];
    if (total < count) count = Math.max(1, total);
    const out = []; let acc = 0;
    for (let i = 0; i < count; i++) {
      let g;
      if (i === count - 1) g = Math.max(0, total - acc);
      else { g = Math.max(1, Math.round(total / count * (0.55 + rng() * 0.9)));
        const maxRest = total - acc - (count - 1 - i); if (g > maxRest) g = Math.max(1, Math.round((total - acc) / (count - i))); acc += g; }
      out.push(g);
    }
    return out;
  }
  function buildLedger(ch, facts) {
    const rng = makeRng(hashSeed(ch.key + "-ledger"));
    const codShare = ch.payMix[2];
    const orders = []; let seq = 0;
    const catByName = {}; CATS.forEach((c) => catByName[c.name] = c);
    facts.forEach((f) => {
      const mk = (status, g, s, attr) => {
        seq++; const cat = catByName[s.cat];
        const pay = (attr && attr.payMode) ? attr.payMode : (rng() < codShare ? "COD" : "Prepaid");
        const isRev = status === "Returned" || status === "RTO" || status === "Exchange";
        const discount = Math.round(g * (rng() * 0.12));
        const ref = `${ch.idPrefix}-${pad(100000 + seq, 6)}`;
        // Reverse logistics is ALWAYS a fraction (50–75%) of forward logistics, never higher.
        let commission = 0, fwdLog = 0, pg = 0, revLog = 0, refund = 0, netCash = 0, fees = 0, invStatus = "", exRef = null;
        if (status === "Delivered") {
          commission = attr.com; fwdLog = attr.log;
          // Displayed gateway fee: 0 on COD, else ~1.9% of gross, HARD-capped below 2%.
          // (The reconciled P&L attribution lives in a_pay and may differ by rounding.)
          pg = pay === "COD" ? 0 : Math.min(Math.round(g * 0.019), Math.floor(g * 0.02));
          fees = commission + fwdLog + pg;
          netCash = Math.round(g * ch.collect) - fees;
          invStatus = "Dispatched & delivered";
        } else if (status === "Returned") {
          // Selling price reversed cleanly (net revenue 0); commission reversed (0).
          // Seller only bears forward + reverse logistics + gateway. Reverse < forward.
          fwdLog = Math.round(g * cat.log);
          revLog = Math.round(fwdLog * (0.50 + rng() * 0.25));
          pg = pay === "COD" ? 0 : Math.round(g * 0.018); // gateway fee only on prepaid (≤2%), AED 0 on COD
          refund = g;                       // customer refunded (offsets the reversed sale → 0 net)
          fees = fwdLog + revLog + pg;
          netCash = -fees;
          invStatus = "Returned to Warehouse";
        } else if (status === "RTO") {
          // Returned to origin: order reversed, zero seller charges, settles at exactly 0.
          refund = pay === "Prepaid" ? g : 0; // prepaid refunded, but offset by reversal → 0 net
          fees = 0; netCash = 0;
          invStatus = "Returned to Warehouse";
        } else if (status === "Exchange") {
          // Swap: no cash refund. Replacement dispatched (forward), mother returned (reverse < forward).
          fwdLog = Math.round(g * cat.log);
          revLog = Math.round(fwdLog * (0.50 + rng() * 0.25));
          pg = pay === "COD" ? 0 : Math.round(g * 0.015); // gateway on prepaid swap only (≤2%)
          refund = 0;
          fees = fwdLog + revLog + pg;
          netCash = -fees;
          invStatus = "Mother returned · replacement sent";
          exRef = `${ref}-EX`;
        } else { // Cancelled
          refund = pay === "Prepaid" ? g : 0; // prepaid refunded before dispatch → 0 net, no logistics
          fees = 0; netCash = 0;
          invStatus = "Cancelled before dispatch";
        }
        orders.push({ ref, date: f.date, cat: s.cat, catKey: s.cat_key, sku: s.sku, title: s.title,
          pay, status, gross: g, discount, returnValue: isRev ? g : 0, cancelValue: status === "Cancelled" ? g : 0, refund,
          commission, fwdLog, revLog, pg, fees, netCash, invStatus, exRef, logisticsCost: status === "Delivered" ? attr.log : 0,
          a_netRev: attr.netRev || 0, a_cogs: attr.cogs || 0, a_log: attr.log || 0, a_com: attr.com || 0, a_pay: attr.pay || 0, a_ad: attr.ad || 0 });
      };
      CATS.forEach((cat) => {
        const c = f.c[cat.name]; if (!c) return;
        let n = Math.round(c.ord); if (n <= 0) { if (c.g > 0.5) n = 1; else return; }
        const avg = c.g / n || 1;
        // every bucket with a non-zero value gets at least one order so its AED is never dropped
        const retN = c.ret > 0.5 ? Math.max(1, Math.round(c.ret / avg)) : 0;
        const rtoN = c.rto > 0.5 ? Math.max(1, Math.round(c.rto / avg)) : 0;
        const canN = c.can > 0.5 ? Math.max(1, Math.round(c.can / avg)) : 0;
        const delMin = c.net > 0.5 ? 1 : 0;
        let delN = n - retN - rtoN - canN;
        if (delN < delMin) { n = retN + rtoN + canN + delMin; delN = delMin; }
        const list = SKUS[cat.key];
        const pick = (useRet) => { const tot = list.reduce((a, o) => a + (useRet ? o.w * o.retMult : o.w), 0); let t = rng() * tot; for (const o of list) { t -= (useRet ? o.w * o.retMult : o.w); if (t <= 0) return o; } return list[list.length - 1]; };
        // delivered: gross sums to c.net; attribute cell cogs (∝ gross·cogsR) and log/com/ad (∝ gross).
        // Payment-gateway (c.pay) is charged ONLY to non-COD orders → COD rows get 0 gateway fee.
        const delItems = splitTotal(c.net, delN, rng).map((g) => ({ g, s: pick(false), pay: rng() < codShare ? "COD" : "Prepaid" }));
        const cogsW = delItems.reduce((a, it) => a + it.g * it.s.cogsR, 0) || 1;
        const nonCodItems = delItems.filter((it) => it.pay !== "COD");
        const pgW = nonCodItems.reduce((a, it) => a + it.g, 0) || 1;
        const lastNonCod = nonCodItems[nonCodItems.length - 1];
        let cogsAcc = 0, logAcc = 0, comAcc = 0, payAcc = 0, adAcc = 0;
        delItems.forEach((it, i) => {
          const last = i === delItems.length - 1, share = it.g / (c.net || 1);
          const cogs = last ? Math.round(c.cogs - cogsAcc) : Math.round(c.cogs * (it.g * it.s.cogsR) / cogsW); cogsAcc += cogs;
          const log = last ? Math.round(c.log - logAcc) : Math.round(c.log * share); logAcc += log;
          const com = last ? Math.round((c.com + c.fix) - comAcc) : Math.round((c.com + c.fix) * share); comAcc += com;
          let pyy; // gateway: 0 for COD; non-COD share the cell's gateway total exactly
          if (it.pay === "COD") pyy = 0;
          else if (it === lastNonCod) pyy = Math.round(c.pay - payAcc);
          else { pyy = Math.round(c.pay * it.g / pgW); payAcc += pyy; }
          const ad = last ? Math.round(c.ad - adAcc) : Math.round(c.ad * share); adAcc += ad;
          mk("Delivered", it.g, it.s, { netRev: it.g / 1.05, cogs, log, com, pay: pyy, ad, payMode: it.pay });
        });
        splitTotal(c.ret, retN, rng).forEach((g) => mk(rng() < 0.12 ? "Exchange" : "Returned", g, pick(true), {}));
        splitTotal(c.rto, rtoN, rng).forEach((g) => mk("RTO", g, pick(true), {}));
        splitTotal(c.can, canN, rng).forEach((g) => mk("Cancelled", g, pick(false), {}));
      });
    });
    // Snap ledger aggregates to the facts-rounded channel targets so Orders / SKU /
    // Category / Overview tie out to the exact dirham. Residuals (a few AED from
    // per-cell rounding) land on the single largest order of each group — invisible
    // per-row, exact in aggregate.
    const T = { g: 0, net: 0, ret: 0, rto: 0, can: 0, cogs: 0, log: 0, com: 0, pay: 0, ad: 0 };
    facts.forEach((f) => CATS.forEach((cat) => { const c = f.c[cat.name]; if (!c) return;
      T.g += c.g; T.net += c.net; T.ret += c.ret; T.rto += c.rto; T.can += c.can; T.cogs += c.cogs; T.log += c.log; T.com += c.com + c.fix; T.pay += c.pay; T.ad += c.ad; }));
    Object.keys(T).forEach((k) => T[k] = Math.round(T[k]));
    const delTarget = T.g - T.ret - T.rto - T.can; // so Σ(all gross) === round(Σ gross)
    const cur = { del: 0, ret: 0, rto: 0, can: 0, cogs: 0, log: 0, com: 0, pay: 0, ad: 0 };
    let mDel = null, mRet = null, mRto = null, mCan = null;
    orders.forEach((o) => {
      if (o.status === "Delivered") { cur.del += o.gross; cur.cogs += o.a_cogs; cur.log += o.a_log; cur.com += o.a_com; cur.pay += o.a_pay; cur.ad += o.a_ad; if (o.pay !== "COD" && (!mDel || o.gross > mDel.gross)) mDel = o; } // a_pay residual must land on a non-COD order
      else if (o.status === "Returned" || o.status === "Exchange") { cur.ret += o.gross; if (!mRet || o.gross > mRet.gross) mRet = o; }
      else if (o.status === "RTO") { cur.rto += o.gross; if (!mRto || o.gross > mRto.gross) mRto = o; }
      else if (o.status === "Cancelled") { cur.can += o.gross; if (!mCan || o.gross > mCan.gross) mCan = o; }
    });
    const bump = (o, f, d) => { if (o) o[f] = Math.max(0, o[f] + d); };
    if (mDel) {
      bump(mDel, "gross", delTarget - cur.del); mDel.a_netRev = mDel.gross / 1.05;
      bump(mDel, "a_cogs", T.cogs - cur.cogs); bump(mDel, "a_log", T.log - cur.log); bump(mDel, "a_com", T.com - cur.com); bump(mDel, "a_pay", T.pay - cur.pay); bump(mDel, "a_ad", T.ad - cur.ad);
      mDel.commission = mDel.a_com; mDel.fwdLog = mDel.a_log; mDel.logisticsCost = mDel.a_log;
      mDel.pg = Math.min(Math.round(mDel.gross * 0.019), Math.floor(mDel.gross * 0.02)); // display gateway (mDel is non-COD)
      mDel.fees = mDel.commission + mDel.fwdLog + mDel.pg;
      mDel.netCash = Math.round(mDel.gross * ch.collect) - mDel.fees;
    }
    const catLog = (k) => (CATS.find((c) => c.key === k) || CATS[0]).log;
    if (mRet) { // Returned or Exchange — recompute settlement cleanly after the gross bump
      bump(mRet, "gross", T.ret - cur.ret); mRet.returnValue = mRet.gross;
      mRet.fwdLog = Math.round(mRet.gross * catLog(mRet.catKey)); mRet.revLog = Math.round(mRet.fwdLog * 0.6);
      const cod = mRet.pay === "COD";
      if (mRet.status === "Returned") { mRet.refund = mRet.gross; mRet.pg = cod ? 0 : Math.round(mRet.gross * 0.018); }
      else { mRet.refund = 0; mRet.pg = cod ? 0 : Math.round(mRet.gross * 0.015); }
      mRet.fees = mRet.fwdLog + mRet.revLog + mRet.pg;
      mRet.netCash = -mRet.fees;
    }
    if (mRto) { bump(mRto, "gross", T.rto - cur.rto); mRto.returnValue = mRto.gross; mRto.refund = mRto.pay === "Prepaid" ? mRto.gross : 0; mRto.fwdLog = 0; mRto.revLog = 0; mRto.pg = 0; mRto.fees = 0; mRto.netCash = 0; }
    if (mCan) { bump(mCan, "gross", T.can - cur.can); mCan.cancelValue = mCan.gross; mCan.refund = mCan.pay === "Prepaid" ? mCan.gross : 0; mCan.fees = 0; mCan.netCash = 0; }
    // Newest first; interleave categories/statuses within a day via a stable ref hash.
    const hk = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
    orders.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : hk(a.ref) - hk(b.ref)));
    return orders;
  }

  // ---- Orders ledger -------------------------------------------------------
  function pad(n, w) { return String(n).padStart(w, "0"); }

  // ---- Returns & custody ---------------------------------------------------
  function buildCustody(ch, rng) {
    const carriers = ch.couriers.map((c) => `${c[0]} Reverse`);
    const templates = [
      { status: "Delivered to Warehouse", wh: "YES", cond: "Intact", action: "Clear for inspection", days: 3 },
      { status: "In-Transit", wh: "NO", cond: "Pending", action: "Follow up with carrier", days: 7 },
      { status: "Lost in Transit", wh: "NO", cond: "Missing", action: "Raise carrier claim", days: 21 },
      { status: "Delivered Damaged", wh: "DAMAGED", cond: "Damaged", action: "Claim transit insurance", days: 5 },
      { status: "Delivered to Warehouse", wh: "YES", cond: "Intact", action: "Refund approved", days: 2 },
      { status: "Out for Pickup", wh: "NO", cond: "Pending", action: "Awaiting customer handover", days: 1 },
    ];
    const prefix = ch.idPrefix;
    return templates.map((t, i) => ({
      awb: `RET-${pad(80000000 + Math.floor(rng() * 9000000), 8)}`,
      order_ref: `${prefix}-${pad(80000 + Math.floor(rng() * 180), 5)}`,
      courier: carriers[i % carriers.length],
      status: t.status, wh_received: t.wh, days_in_transit: t.days + Math.floor(rng() * 4),
      condition: t.cond, action: t.action,
    }));
  }

  // ---- Return insights -----------------------------------------------------
  function buildInsights(ch, rng, returnsByCause, cat, all) {
    const custReturnsOrders = parseInt(returnsByCause[0].orders.replace(/,/g, ""), 10) || 0;
    const custReturnsUnits = Math.round(custReturnsOrders * 1.2);
    const custReturnsVal = returnsByCause[0].value;
    const rtoUnits = Math.round(parseInt(returnsByCause[1].orders.replace(/,/g, ""), 10) * 1.1);
    const unitsSold = Math.round(ch.forward / 220);

    // Reason groups scaled to this channel's customer returns
    const apparelHeavy = (ch.mix.apparel || 0) > 0.2;
    const sizeShare = apparelHeavy ? 0.42 : 0.18;
    const groups = [
      { category: "Size & Fit", share: sizeShare, subs: [["Too small", .42], ["Too large", .33], ["Didn't fit", .25]] },
      { category: "Change of mind", share: 0.10, subs: [["Style not as expected", .45], ["Didn't like the colour", .28], ["No longer needed", .17], ["Found a better price", .10]] },
      { category: "Quality", share: 0.05, subs: [["Quality not acceptable", 1]] },
      { category: "Wrong item sent", share: 0.035, subs: [["Wrong item sent", 1]] },
      { category: "Damaged in transit", share: 0.025, subs: [["Arrived damaged", 1]] },
    ];
    let allocated = 0;
    const reasons_hierarchy = groups.map((g) => {
      const returns = Math.round(custReturnsOrders * g.share);
      allocated += returns;
      const refund = Math.round(returns * 0.86), exchange = Math.round(returns * 0.11), notKnown = returns - refund - exchange;
      const value = Math.round(custReturnsVal * g.share);
      const subs = g.subs.map((s) => {
        const sr = Math.round(returns * s[1]);
        const sref = Math.round(sr * 0.86), sexc = Math.round(sr * 0.11);
        return {
          name: s[0], returns: sr, pct_all: +pct(sr, custReturnsOrders).toFixed(1), pct_group: +(s[1] * 100).toFixed(1),
          refund: sref, exchange: sexc, not_known: sr - sref - sexc,
          exchange_pct: +pct(sexc, sr).toFixed(1),
          swap_up: g.category === "Size & Fit" ? Math.round(sexc * 0.55) : 0,
          swap_down: g.category === "Size & Fit" ? sexc - Math.round(sexc * 0.55) : 0,
          value: Math.round(value * s[1]),
        };
      });
      return {
        category: g.category, returns, pct_all: +pct(returns, custReturnsOrders).toFixed(1), pct_group: 100,
        refund, exchange, not_known: notKnown, exchange_pct: +pct(exchange, returns).toFixed(1),
        swap_up: g.category === "Size & Fit" ? Math.round(exchange * 0.55) : 0,
        swap_down: g.category === "Size & Fit" ? exchange - Math.round(exchange * 0.55) : 0,
        value, sub_reasons: subs,
      };
    });
    // "Reason not captured" absorbs the remainder
    const notCaptured = Math.max(0, custReturnsOrders - allocated);
    reasons_hierarchy.push({
      category: "Reason not captured", returns: notCaptured,
      pct_all: +pct(notCaptured, custReturnsOrders).toFixed(1), pct_group: 100,
      refund: Math.round(notCaptured * 0.88), exchange: Math.round(notCaptured * 0.1),
      not_known: notCaptured - Math.round(notCaptured * 0.88) - Math.round(notCaptured * 0.1),
      exchange_pct: 10, swap_up: 0, swap_down: 0,
      value: Math.round(custReturnsVal * 0.35), sub_reasons: [],
    });

    const kpis = {
      customer_returns_pct: pct(custReturnsOrders, unitsSold).toFixed(1) + "%",
      customer_returns_units: `${num(custReturnsUnits)} units`,
      customer_returns_val: aed(custReturnsVal),
      customer_returns_sub: pct(custReturnsUnits, unitsSold).toFixed(1) + "% of units sold",
      rto_pct: pct(rtoUnits, unitsSold).toFixed(1) + "%",
      rto_units: `${num(rtoUnits)} units`,
      rto_val: aed(returnsByCause[1].value),
      rto_sub: pct(rtoUnits, unitsSold).toFixed(1) + "% of units sold",
      units_sold: num(unitsSold),
      units_sold_val: aed(ch.forward),
      refund_vs_exchange: "86% / 14%",
      refund_vs_exchange_sub: `${num(Math.round(custReturnsOrders * 0.86))} refunded · ${num(Math.round(custReturnsOrders * 0.14))} exchanged`,
      size_fit_share: (sizeShare * 100).toFixed(1) + "%",
      size_fit_share_sub: `${num(Math.round(custReturnsOrders * sizeShare))} of ${num(allocated)} returns with a reason`,
      reason_not_captured: num(notCaptured),
      reason_not_captured_sub: `Reason not recorded at checkout: ${num(Math.round(notCaptured * 0.9))}`,
    };

    // Category heatmap (5 categories + All)
    const reasonCols = ["size_fit", "quality", "damaged", "wrong_item", "chg_mind", "other", "no_reason"];
    const catHeat = CATS.map((c) => {
      const catReturns = Math.round(sumArr(cat[c.key].returns) / 180); // scaled to a count
      const base = Math.max(12, catReturns);
      const sf = c.key === "apparel" ? Math.round(base * 0.45) : Math.round(base * 0.12);
      const qa = Math.round(base * 0.06), dm = Math.round(base * 0.03), wi = Math.round(base * 0.04);
      const cm = Math.round(base * 0.10), ot = Math.round(base * 0.05);
      const nr = Math.max(0, base - sf - qa - dm - wi - cm - ot);
      const rto = Math.round(base * 0.08);
      const unitsSoldCat = Math.round(sumArr(cat[c.key].forward) / c.aov);
      return {
        category: c.name, size_fit: sf || "-", quality: qa, damaged: dm, wrong_item: wi, chg_mind: cm, other: ot,
        no_reason: nr, returns: base, rto, units_sold: unitsSoldCat,
        return_rate: pct(base, unitsSoldCat).toFixed(1) + "%",
      };
    });
    const allRow = { category: "All categories" };
    reasonCols.forEach((k) => { allRow[k] = catHeat.reduce((s, r) => s + (parseInt(r[k]) || 0), 0); });
    allRow.returns = catHeat.reduce((s, r) => s + r.returns, 0);
    allRow.rto = catHeat.reduce((s, r) => s + r.rto, 0);
    allRow.units_sold = catHeat.reduce((s, r) => s + r.units_sold, 0);
    allRow.return_rate = pct(allRow.returns, allRow.units_sold).toFixed(1) + "%";
    catHeat.push(allRow);

    // Weekly trend (34 weeks)
    const weekly_trend = [];
    const weekLabels = buildWeekLabels();
    weekLabels.forEach((wk, i) => {
      const seasonalW = 1 + 0.4 * Math.sin((i / weekLabels.length) * Math.PI * 1.5) + (rng() - 0.5) * 0.15;
      const returns = Math.max(4, Math.round((custReturnsOrders / weekLabels.length) * seasonalW));
      const refund = Math.round(returns * 0.86), exchange = returns - refund;
      const size_fit = Math.round(returns * sizeShare), quality = Math.round(returns * 0.05),
            damaged = Math.round(returns * 0.025), wrong_item = Math.round(returns * 0.035),
            chg_mind = Math.round(returns * 0.10), other = Math.round(returns * 0.04);
      const no_reason = Math.max(0, returns - size_fit - quality - damaged - wrong_item - chg_mind - other);
      const units = Math.round(unitsSold / weekLabels.length);
      weekly_trend.push({
        week: wk, returns, refund, exchange, not_known: 0, size_fit, quality, damaged, wrong_item, chg_mind, other,
        no_reason, rto: Math.round(returns * 0.08), units_sold: units,
        per_100: pct(returns, units).toFixed(1),
      });
    });

    return { kpis, reasons_hierarchy, category_heatmap: catHeat, weekly_trend, size_fit_share: sizeShare };
  }

  // ---- Daily sales timeline (active window, Apr 1 2026 → 28 Nov 2026) --------
  // Every day gets its OWN return / RTO / CODB rate (seasonal + payday + weekend
  // modifiers plus deterministic jitter) so weekly %-series genuinely oscillate.
  function buildTimeline(rng, p, ch) {
    const chKey = ch ? ch.key : "noon";
    const spike = CH_SPIKE[chKey] != null ? CH_SPIKE[chKey] : 1;
    const start = Date.UTC(2026, 3, 1), end = Date.UTC(2026, 10, 28);
    const days = Math.round((end - start) / 864e5) + 1;
    const weekday = [1.10, 0.96, 0.90, 0.92, 1.02, 1.14, 1.15]; // Sun..Sat — UAE weekend (Fri–Sun) lift, Tue–Wed soft
    const raw = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start + i * 864e5);
      const mo = d.getUTCMonth(), dom = d.getUTCDate(), ord = Math.round(d.getTime() / 864e5);
      let w = SEASON[mo - 3] * weekday[d.getUTCDay()]; // Apr(3)..Nov(10) → index 0..7
      const ev = eventLift(ord, chKey);
      w *= 1 + (ev - 1) * spike;                    // retail-event surge (channel-damped; Spinneys steadier)
      const dip = eventDip(ord);
      if (dip) w *= 1 - dip * (0.5 + spike * 0.5);  // post-promo "wait-and-see" cool-down
      if (dom >= 28 || dom <= 2) w *= 1.18;         // monthly payday bump (28th–2nd)
      w *= 0.82 + rng() * 0.36;                     // ±18% organic daily noise
      if (rng() < 0.045) w *= 0.78;                 // occasional 1–2 day micro-dip
      raw.push({ d, w });
    }
    const sumW = raw.reduce((s, r) => s + r.w, 0);
    return raw.map((r) => {
      const d = r.d, mo = d.getUTCMonth(), dom = d.getUTCDate(), dow = d.getUTCDay();
      const gross = Math.round(p.forward * r.w / sumW);
      // return/RTO waves: higher post-payday (days 5–12), in Nov, and on weekend returns
      const retMod = 1 + (mo === 10 ? 0.22 : 0) + (dom >= 5 && dom <= 12 ? 0.14 : 0) + (dow === 0 || dow === 1 ? 0.06 : 0);
      const returns = Math.round(gross * p.retBase * retMod * (0.70 + rng() * 0.65));
      const rto = Math.round(gross * p.rtoBase * (1 + (mo >= 9 ? 0.18 : 0)) * (0.60 + rng() * 0.80));
      const cancelled = Math.round(gross * p.cancelBase * (0.75 + rng() * 0.55));
      const net = Math.max(1, gross - returns - rto - cancelled);
      // CODB of net moves with logistics surcharges (Oct/Nov) + jitter
      const codbRate = p.codbRate * (1 + (mo >= 9 ? 0.07 : 0)) * (0.88 + rng() * 0.26);
      const codb = Math.round(net * codbRate);
      return {
        date: `${d.getUTCFullYear()}-${pad(mo + 1, 2)}-${pad(dom, 2)}`,
        dow, gross, net, returns, rto, cancelled, codb,
        orders: Math.max(1, Math.round(gross / p.aov)),
        event: activeEvent(Math.round(d.getTime() / 864e5)),
      };
    });
  }

  // ---- Daily channel × category fact records (single source of truth) -------
  // Splits each day's channel totals across the 5 categories by their mix and
  // return/RTO propensity, so any date-range + category filter sums cleanly.
  function buildFacts(ch, timeline, rng) {
    const cats = CATS;
    const nonCodShare = ch.payMix[0] + ch.payMix[1]; // prepaid + BNPL bear the gateway fee; COD does not
    const retW = cats.map((c) => (ch.mix[c.key] || 0) * c.ret); const retSum = retW.reduce((a, b) => a + b, 0) || 1;
    const rtoW = cats.map((c) => (ch.mix[c.key] || 0) * c.rto); const rtoSum = rtoW.reduce((a, b) => a + b, 0) || 1;
    const jit = (b, lo, hi) => b * (lo + (hi - lo) * rng());
    return timeline.map((d) => {
      const mo = +d.date.slice(5, 7);
      const adBoost = mo === 11 ? 1.4 : mo === 10 ? 1.15 : (mo >= 6 && mo <= 7 ? 0.88 : 1); // peak promo months spend more
      const rec = { date: d.date, dow: d.dow, c: {} };
      cats.forEach((c, ci) => {
        const g = d.gross * (ch.mix[c.key] || 0);
        const ret = d.returns * (retW[ci] / retSum);
        const rto = d.rto * (rtoW[ci] / rtoSum);
        const can = d.cancelled * (ch.mix[c.key] || 0);
        const net = Math.max(0, g - ret - rto - can);
        const netRev = net / 1.05;                                   // ex-VAT
        const disc = g * jit(0.09, 0.6, 1.5);                        // listing / coupon discounts (of Total Sales)
        const cogs = netRev * c.cogs * jit(1, 0.95, 1.08);          // + minor monthly stock-provision variance
        const ad = netRev * jit(0.08, 0.55, 1.4) * adBoost;         // performance marketing spend
        rec.c[c.name] = { g, ret, rto, can, net, com: net * c.comm, log: net * c.log, fix: net * c.fix, pay: net * nonCodShare * PG_RATE, disc, cogs, ad, ord: g / c.aov };
      });
      return rec;
    });
  }

  function buildWeekLabels() {
    const labels = [];
    let d = new Date(Date.UTC(2026, 3, 1));
    for (let i = 0; i < 34; i++) {
      const end = new Date(d.getTime() + 6 * 864e5);
      const fmt = (x) => `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][x.getUTCMonth()]} ${x.getUTCDate()}`;
      labels.push(`${fmt(d)}–${end.getUTCDate()}`);
      d = new Date(d.getTime() + 7 * 864e5);
    }
    return labels;
  }

  // ---- Public API ----------------------------------------------------------
  const cache = {};
  const DATA = {
    channelList: CHANNELS.map((c) => ({ key: c.key, name: c.name })),
    categories: CATS.map((c) => c.name),
    reconBuckets: RECON_BUCKETS,
    aed, aedRaw, num,
    get(key) {
      if (!cache[key]) {
        const ch = CHANNELS.find((c) => c.key === key) || CHANNELS[0];
        cache[key] = buildChannel(ch);
      }
      return cache[key];
    },
    // Lazily build the full reconciling order ledger for a channel (cached).
    ordersFor(key) {
      if (!orderCache[key]) {
        const ch = CHANNELS.find((c) => c.key === key) || CHANNELS[0];
        orderCache[key] = buildLedger(ch, this.get(key).facts);
      }
      return orderCache[key];
    },
  };
  const orderCache = {};

  window.DATA = DATA;
})();
