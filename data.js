/* GT App — Mock data layer
   Coca-Cola India SKU master, 40 retailers (Pune West), schemes, per-SKU
   history + peer benchmarks, targets vs achieved, and analytics time series.
   All signals are clearly typed (history / area / weather / competitor / peer)
   so the intelligence layer stays honest and explainable. */
window.GT_DATA = (function () {
  /* ---------------- SKU MASTER ---------------- */
  function mkSku(id, brand, pack, cat, ml, price, emoji) {
    return { id, brand, pack, cat, ml, price, emoji,
      label: brand + " " + pack,
      search: (brand + " " + pack + " " + cat).toLowerCase() };
  }
  const CAT_EMOJI = { Sparkling: "🥤", Juice: "🧃", Water: "💧", Energy: "⚡", Hydration: "🏃" };
  const SKU_SPEC = [
    ["Coca-Cola", "Sparkling", ["200ml RGB", "250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1L PET", "1.25L PET", "2L PET"]],
    ["Coca-Cola Zero", "Sparkling", ["250ml Can", "500ml PET", "750ml PET", "1.25L PET"]],
    ["Thums Up", "Sparkling", ["200ml RGB", "250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Sprite", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Fanta", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Limca", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Maaza", "Juice", ["250ml PET", "600ml PET", "1L Tetra", "1.2L PET"]],
    ["Minute Maid Pulpy Orange", "Juice", ["250ml PET", "400ml PET", "1L PET"]],
    ["Minute Maid Apple", "Juice", ["200ml Tetra", "1L Tetra"]],
    ["Minute Maid Mixed Fruit", "Juice", ["200ml Tetra", "1L Tetra"]],
    ["Kinley Water", "Water", ["250ml PET", "500ml PET", "1L PET", "2L PET"]],
    ["Kinley Soda", "Water", ["500ml PET", "750ml PET"]],
    ["Charged by Thums Up", "Energy", ["250ml Can", "500ml PET"]],
    ["Limca Sportz", "Hydration", ["350ml PET", "500ml PET", "750ml PET"]],
  ];
  const PRICE = { 200: 22, 250: 30, 300: 32, 350: 35, 400: 38, 500: 40, 600: 50, 750: 45, 1000: 90, 1200: 95, 1250: 55, 2000: 85 };
  const PRODUCTS = []; let n = 1;
  SKU_SPEC.forEach(([brand, cat, packs]) => {
    packs.forEach(p => {
      const ml = parseInt(p, 10) * (p.includes("1L") || p.includes("1.2L") || p.includes("1.25L") || p.includes("2L") ? 1 : 1);
      let realMl = parseInt(p, 10);
      if (p.startsWith("1L") || p.startsWith("1 L")) realMl = 1000;
      else if (p.startsWith("1.2L")) realMl = 1200;
      else if (p.startsWith("1.25L")) realMl = 1250;
      else if (p.startsWith("2L")) realMl = 2000;
      PRODUCTS.push(mkSku("SKU" + String(n++).padStart(3, "0"), brand, p, cat, realMl, PRICE[realMl] || 40, CAT_EMOJI[cat] || "🥤"));
    });
  });
  const PROD_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const BRANDS = [...new Set(PRODUCTS.map(p => p.brand))];
  function findSku(brand, packIncludes) {
    return (PRODUCTS.find(p => p.brand === brand && p.pack.includes(packIncludes)) || PRODUCTS.find(p => p.brand === brand)).id;
  }
  const REF = {
    maaza1L: findSku("Maaza", "1L"), maaza600: findSku("Maaza", "600ml"),
    thums750: findSku("Thums Up", "750ml"), thums2L: findSku("Thums Up", "2L"),
    sprite250: findSku("Sprite", "250ml"), sprite500: findSku("Sprite", "500ml"),
    coke500: findSku("Coca-Cola", "500ml"), coke2L: findSku("Coca-Cola", "2L"),
    fanta500: findSku("Fanta", "500ml"), limca500: findSku("Limca", "500ml"),
    kinley1L: findSku("Kinley Water", "1L"), mmpo1L: findSku("Minute Maid Pulpy Orange", "1L"),
    charged250: findSku("Charged by Thums Up", "250ml"),
  };

  const LOST_DEMAND_PRODUCTS = ["Maaza", "Sprite", "Thums Up", "Coca-Cola", "Limca", "Kinley Water",
    "Minute Maid Pulpy Orange", "Minute Maid Apple", "Minute Maid Mixed Fruit", "Charged by Thums Up", "Fanta", "Competitor Product"];
  const COMPETITOR_BRANDS = ["Slice", "Tropicana", "Real", "Real Fruit Power", "Paper Boat", "Frooti", "Sting", "Pepsi", "Mountain Dew", "Mirinda", "7UP", "Bisleri"];

  /* ---------------- SCHEMES ---------------- */
  const SCHEMES = {
    S001: { id: "S001", name: "Juice Summer Surge", desc: "Buy 12 get 2 free", buy: 12, free: 2, brands: ["Maaza", "Minute Maid Pulpy Orange", "Minute Maid Apple", "Minute Maid Mixed Fruit"], window: "Mar 1 – May 31" },
    S002: { id: "S002", name: "Sparkling Heat Push", desc: "Buy 20 get 2 free", buy: 20, free: 2, brands: ["Coca-Cola", "Thums Up", "Sprite", "Fanta", "Limca"], window: "Apr 1 – Jun 30" },
    S004: { id: "S004", name: "New Outlet Activation", desc: "12% off first order", buy: 0, free: 0, brands: ["*"], window: "First 90 days" },
  };

  /* ---------------- OUTLETS ---------------- */
  // [id, name, type, area, seg, monthlyRev, overdue, state, oppScore]
  const OUTLET_DEFS = [
    ["OT001", "Mahadev General Store", "Kirana (High)", "Kothrud", "A", 142000, 0, "risk", 94],
    ["OT002", "Shree Provision Store", "Kirana (High)", "Kothrud", "A", 98000, 2400, "ontrack", 78],
    ["OT003", "Patil Kirana & General", "Kirana (High)", "Warje", "A", 115000, 0, "risk", 91],
    ["OT004", "Ganesh Provision Centre", "Kirana (Medium)", "Warje", "B", 64000, 1200, "credit", 62],
    ["OT005", "Laxmi Stores", "Kirana (Medium)", "Warje", "B", 57000, 0, "ontrack", 74],
    ["OT006", "New Bharat Provision", "Kirana (Medium)", "Kothrud", "B", 72000, 0, "risk", 81],
    ["OT007", "Rajhans Store", "Kirana (Small)", "Bavdhan", "C", 31000, 800, "ontrack", 48],
    ["OT008", "Surya General Store", "Kirana (Small)", "Bavdhan", "C", 28000, 0, "ontrack", 45],
    ["OT009", "Dnyaneshwar Kirana", "Kirana (Small)", "Pashan", "C", 34000, 1600, "credit", 58],
    ["OT010", "Sai Provision", "Kirana (Medium)", "Pashan", "B", 61000, 0, "ontrack", 76],
    ["OT011", "Vitthal Stores", "Kirana (High)", "Pashan", "A", 88000, 0, "risk", 86],
    ["OT012", "Shivshakti Traders", "Kirana (Medium)", "Kothrud", "B", 55000, 3200, "credit", 69],
    ["OT013", "Om Namah Shivay Store", "Kirana (Small)", "Warje", "C", 26000, 0, "ontrack", 42],
    ["OT014", "Balaji Provision Centre", "Kirana (Medium)", "Bavdhan", "B", 69000, 0, "ontrack", 79],
    ["OT015", "Mahesh General", "Kirana (High)", "Bavdhan", "A", 105000, 0, "ontrack", 88],
    ["OT016", "Siddhi Vinayak Store", "Kirana (Small)", "Kothrud", "C", 22000, 0, "ontrack", 38],
    ["OT017", "Hanuman Provision", "Kirana (Medium)", "Pashan", "B", 48000, 900, "ontrack", 65],
    ["OT018", "Sheetal Super Mart", "Kirana (High)", "Kothrud", "A", 112000, 0, "risk", 82],
    ["OT019", "Sahyadri Stores", "Kirana (Medium)", "Pashan", "B", 59000, 0, "ontrack", 77],
    ["OT020", "Krishna Provision", "Kirana (Medium)", "Warje", "B", 64000, 0, "ontrack", 73],
    ["OT021", "Amruta Pan & General", "Pan/Convenience", "Kothrud", "D", 18000, 0, "ontrack", 28],
    ["OT022", "New Style Convenience", "Pan/Convenience", "Warje", "D", 14000, 0, "ontrack", 24],
    ["OT023", "Vishwas Super Store", "Kirana (High)", "Bavdhan", "A", 132000, 1800, "ontrack", 92],
    ["OT024", "Amol General Store", "Kirana (Medium)", "Warje", "B", 43000, 0, "empty", 55],
    ["OT025", "Pramila Ladies Store", "Kirana (Small)", "Pashan", "C", 19000, 0, "ontrack", 36],
    ["OT026", "Green Valley Mart", "Residential Store", "Kothrud", "B", 52000, 0, "risk", 83],
    ["OT027", "Sunrise Provisions", "Kirana (High)", "Warje", "A", 92000, 0, "ontrack", 85],
    ["OT028", "Hill View Store", "Residential Store", "Pashan", "B", 58000, 0, "risk", 80],
    ["OT029", "Metro Kirana Hub", "Kirana (High)", "Bavdhan", "A", 118000, 0, "ontrack", 90],
    ["OT030", "Corner Shop 24", "Kirana (Small)", "Warje", "C", 24000, 0, "ontrack", 40],
    ["OT031", "Family Fresh Store", "Residential Store", "Kothrud", "B", 67000, 0, "ontrack", 77],
    ["OT032", "Lake Side General", "Kirana (High)", "Pashan", "A", 96000, 0, "risk", 87],
    ["OT033", "Quick Buy Mart", "Residential Store", "Bavdhan", "B", 71000, 500, "ontrack", 72],
    ["OT034", "Neighbourhood Store", "Kirana (Small)", "Kothrud", "C", 29000, 0, "ontrack", 44],
    ["OT035", "Royal Provision", "Kirana (High)", "Warje", "A", 108000, 0, "ontrack", 89],
    ["OT036", "Daily Needs Shop", "Residential Store", "Pashan", "B", 51000, 0, "ontrack", 68],
    ["OT037", "Bavdhan Fresh Mart", "Kirana (High)", "Bavdhan", "A", 125000, 0, "risk", 93],
    ["OT038", "Warje Corner Store", "Kirana (Small)", "Warje", "C", 27000, 0, "ontrack", 41],
    ["OT039", "Pashan Heights Kirana", "Kirana (Medium)", "Pashan", "B", 62000, 0, "risk", 82],
    ["OT040", "Kothrud Central Store", "Kirana (High)", "Kothrud", "A", 134000, 0, "ontrack", 95],
  ];

  const AREA_INDEX = { Kothrud: 1.12, Bavdhan: 1.18, Warje: 1.08, Pashan: 0.93 };
  const AREA_WEATHER = { Kothrud: "Heat wave — 39°C", Bavdhan: "Hot & dry — 40°C", Warje: "Warming up — 37°C", Pashan: "Mild, summer building — 35°C" };

  const SHIFTS = [
    { brand: "Maaza", from: 70, to: 40, competitor: "Slice", msg: "Consumer demand shifting from Maaza to Slice." },
    { brand: "Sprite", from: 48, to: 62, competitor: null, msg: "Sprite gaining share — heat-wave lift in sparkling." },
    null, null,
    { brand: "Minute Maid Pulpy Orange", from: 60, to: 44, competitor: "Tropicana", msg: "Pulpy Orange losing ground to Tropicana." },
  ];
  const RISK_WHYS = [
    "Ordered ~5/wk vs similar outlets ~12 on Maaza 1L. Summer window open.",
    "Thums Up 2L: you ~10/wk, similar stores ~26. Likely unmet demand.",
    "Below segment benchmark on juice — peers ordering ~25% more this season.",
    "No advance seasonal order yet — last April this outlet ran out mid-month.",
  ];

  // Build a small but realistic per-SKU set for each outlet
  function skuSetFor(seg) {
    const base = [REF.maaza1L, REF.thums750, REF.sprite250, REF.coke500, REF.kinley1L];
    if (seg === "A") base.push(REF.thums2L, REF.maaza600, REF.fanta500);
    if (seg === "B") base.push(REF.fanta500, REF.limca500);
    return [...new Set(base)];
  }

  const OUTLETS = {};
  const OUTLET_KEYS = [];
  OUTLET_DEFS.forEach((d, i) => {
    const [id, name, type, area, seg, rev, overdue, state, opp] = d;
    const shift = SHIFTS[i % SHIFTS.length];
    const skuSet = skuSetFor(seg);
    const segMult = seg === "A" ? 1 : seg === "B" ? 0.65 : seg === "D" ? 0.3 : 0.45;
    const hist = {}, peerBench = {}, lastYear = {};
    skuSet.forEach((sid, j) => {
      const p = PROD_MAP[sid];
      let usual = Math.round((10 + (j * 3) + (i % 5)) * segMult);
      if (p.ml >= 1000) usual = Math.max(4, Math.round(usual * 0.6));
      usual = Math.max(3, usual);
      const peer = Math.round(usual * (1.35 + (seg === "A" ? 0.45 : 0.25)) * (AREA_INDEX[area] || 1));
      hist[sid] = usual;
      peerBench[sid] = peer;
      lastYear[sid] = Math.round(usual * 1.1); // last year same season
    });
    OUTLETS[id] = {
      id, name, type, area, seg, rev, overdue, state, oppScore: opp,
      aov: Math.round(rev / 24),
      areaIndex: AREA_INDEX[area] || 1, weather: AREA_WEATHER[area] || "",
      oppLabel: opp >= 91 ? "high_opp" : opp >= 71 ? "medium_opp" : "low_opp",
      lastOrderDays: 6 + (i % 20), lastVisitDays: 6 + (i % 20),
      hist, peerBench, lastYear, skuSet,
      scheme: seg === "D" ? "S004" : (i % 2 === 0 ? "S001" : "S002"),
      riskWhy: state === "risk" ? RISK_WHYS[i % RISK_WHYS.length] : "",
      demandShift: shift,
      competitorNote: shift && shift.competitor ? "Retailer says customers are buying " + shift.competitor + " more frequently." : (i % 6 === 0 ? "Retailer mentioned Slice picking up." : ""),
      visitNotesRaw: i % 4 === 0 ? "Customers asking for Slice. Maaza moving slowly. Weather not very hot yet." : (i % 4 === 1 ? "Wants more cold stock for summer. Asked about scheme." : ""),
      lostDemandHistory: i % 3 === 0 ? [{ product: "Maaza", count: 3 }, { product: shift && shift.competitor || "Slice", count: 2 }] : [],
      recHistory: [{ rec: 25, ordered: 23 }, { rec: 20, ordered: 16 }],
    };
    OUTLET_KEYS.push(id);
  });

  /* ---------------- ROUTE (today) ---------------- */
  const ROUTE = ["OT003", "OT001", "OT011", "OT004", "OT006", "OT018", "OT026", "OT028", "OT032", "OT037", "OT039", "OT024", "OT015", "OT040", "OT002"];
  // mark first two as visited for realism
  const VISITED = new Set(["OT015", "OT040"]);

  /* ---------------- TRENDS ---------------- */
  const TREND_INSIGHTS = {
    growing: [{ brand: "Sprite", change: 18 }, { brand: "Kinley Water", change: 22 }, { brand: "Thums Up", change: 15 }, { brand: "Limca", change: 9 }],
    declining: [{ brand: "Maaza", change: -12 }, { brand: "Minute Maid Pulpy Orange", change: -6 }],
    emergingCompetitors: [{ brand: "Slice", change: 34 }, { brand: "Real Fruit Power", change: 21 }, { brand: "Paper Boat", change: 14 }],
  };

  /* ---------------- REP + PERFORMANCE ---------------- */
  const REP = { name: "Ramesh Gaikwad", phone: "98765 43210", territory: "Pune West", areas: "Kothrud · Warje · Bavdhan · Pashan", experience: 4, monthlyTarget: 420000 };

  // Analytics time series: targets vs achieved by metric, per timeframe
  const PERF = {
    yesterday: { score: 84, tier: "Good", conversion: 80, valueConverted: 12400, oppCaptured: 78,
      amount: { target: 18000, achieved: 15300 }, units: { target: 210, achieved: 188 }, orders: { target: 14, achieved: 12 } },
    week: { score: 88, tier: "Good", rank: "Top 15%", rankPct: 15, conversion: 78, valueConverted: 85400, oppCaptured: 84, recsAccepted: 78,
      amount: { target: 105000, achieved: 92600 }, units: { target: 1280, achieved: 1150 }, orders: { target: 82, achieved: 74 },
      series: [62, 78, 71, 85, 90, 83, 88] },
    month: { score: 91, tier: "Excellent", conversion: 85, valueConverted: 365400, oppCaptured: 87,
      amount: { target: 420000, achieved: 383000 }, units: { target: 5200, achieved: 4710 }, orders: { target: 320, achieved: 296 },
      series: [74, 81, 79, 88] },
    badges: ["seasonal_champion", "growth_driver"],
  };

  // Per-store achievement for analytics drill-down (store -> {amount,units,orders} target/achieved + SKU lines)
  function storePerf(oid) {
    const o = OUTLETS[oid];
    const seed = OUTLET_KEYS.indexOf(oid) + 3;
    const attain = 0.7 + ((seed * 7) % 30) / 100; // 0.70 - 0.99
    const amtT = o.aov * 4, unitsT = 40 + (seed % 30), ordersT = 4;
    const skuLines = o.skuSet.slice(0, 5).map((sid, k) => {
      const p = PROD_MAP[sid];
      const tgt = (o.peerBench[sid] || 12);
      const ach = Math.round(tgt * (0.6 + ((seed + k) % 40) / 100));
      return { sid, name: p.label, target: tgt, achieved: ach };
    });
    return {
      amount: { target: amtT, achieved: Math.round(amtT * attain) },
      units: { target: unitsT, achieved: Math.round(unitsT * attain) },
      orders: { target: ordersT, achieved: Math.max(1, Math.round(ordersT * attain)) },
      attain: Math.round(attain * 100), skuLines,
    };
  }

  const LEADERBOARD = [
    { name: "Suresh Patil", territory: "Pune East", attain: 94, conversion: 82, rank: 1 },
    { name: "Ramesh Gaikwad", territory: "Pune West", attain: 88, conversion: 78, rank: 2, me: true, badges: ["growth_driver"] },
    { name: "Vikram Joshi", territory: "Pune North", attain: 85, conversion: 76, rank: 3 },
    { name: "Anil Kulkarni", territory: "Pune South", attain: 82, conversion: 74, rank: 4, badges: ["availability_hero"] },
    { name: "Deepak More", territory: "Pune Central", attain: 79, conversion: 71, rank: 5 },
    { name: "Sanjay Rao", territory: "PCMC", attain: 75, conversion: 69, rank: 6 },
  ];

  function inr(x) { return "₹" + Math.round(x).toLocaleString("en-IN"); }

  return {
    PRODUCTS, PROD_MAP, BRANDS, REF, SCHEMES,
    LOST_DEMAND_PRODUCTS, COMPETITOR_BRANDS,
    OUTLETS, OUTLET_KEYS, ROUTE, VISITED,
    TREND_INSIGHTS, REP, PERF, storePerf, LEADERBOARD, inr,
  };
})();
