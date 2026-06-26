/* GT App — Production mock data layer (40 retailers, SKU master, trends, rep perf) */
window.GT_DATA = (function(){
  function mkSku(id, brand, pack, cat, sizeMl, price) {
    return { id, brand, name: pack, cat, pack, sizeMl, price,
      label: brand + " " + pack,
      search: (brand + " " + pack + " " + cat).toLowerCase() };
  }

  /* SKU Master — Coca-Cola India portfolio per spec */
  const SKU_SPEC = [
    ["Coca-Cola", "Sparkling", ["200ml RGB", "250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1L PET", "1.25L PET", "2L PET"]],
    ["Thums Up", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Sprite", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Fanta", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Limca", "Sparkling", ["250ml Can", "300ml RGB", "500ml PET", "750ml PET", "1.25L PET", "2L PET"]],
    ["Maaza", "Juice", ["250ml PET", "600ml PET", "1L Tetra", "1.2L PET"]],
    ["Minute Maid Pulpy Orange", "Juice", ["250ml PET", "400ml PET", "1L PET"]],
    ["Minute Maid Apple", "Juice", ["200ml Tetra", "1L Tetra"]],
    ["Minute Maid Mixed Fruit", "Juice", ["200ml Tetra", "1L Tetra"]],
    ["Kinley Water", "Water", ["250ml PET", "500ml PET", "1L PET", "2L PET"]],
    ["Charged by Thums Up", "Energy", ["250ml Can"]],
    ["Coca-Cola Zero", "Sparkling", ["250ml Can", "500ml PET", "750ml PET", "1.25L PET"]],
    ["Limca Sportz", "Hydration", ["500ml PET", "750ml PET"]],
  ];
  const PRICE = { 200: 22, 250: 30, 300: 32, 400: 38, 500: 40, 600: 50, 750: 45, 1000: 90, 1200: 95, 1250: 55, 2000: 85 };
  const PRODUCTS = [];
  let n = 1;
  SKU_SPEC.forEach(([brand, cat, packs]) => {
    packs.forEach(p => {
      const ml = parseInt(p, 10) || 1000;
      PRODUCTS.push(mkSku("SKU-" + String(n++).padStart(3, "0"), brand, p, cat, ml, PRICE[ml] || 40));
    });
  });
  const PROD_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const BRAND_TO_SKU = {};
  PRODUCTS.forEach(p => {
    if (!BRAND_TO_SKU[p.brand]) BRAND_TO_SKU[p.brand] = p.id;
    if (p.pack.includes("1L") && p.brand === "Maaza") BRAND_TO_SKU["Maaza 1L"] = p.id;
  });
  BRAND_TO_SKU["Maaza"] = PRODUCTS.find(p => p.brand === "Maaza" && p.pack.includes("1L"))?.id;
  BRAND_TO_SKU["Sprite"] = PRODUCTS.find(p => p.brand === "Sprite" && p.pack === "250ml Can")?.id;
  BRAND_TO_SKU["Thums Up"] = PRODUCTS.find(p => p.brand === "Thums Up" && p.pack === "750ml PET")?.id;
  BRAND_TO_SKU["Coca-Cola"] = PRODUCTS.find(p => p.brand === "Coca-Cola" && p.pack === "500ml PET")?.id;
  BRAND_TO_SKU["Limca"] = PRODUCTS.find(p => p.brand === "Limca" && p.pack === "500ml PET")?.id;
  BRAND_TO_SKU["Kinley Water"] = PRODUCTS.find(p => p.brand === "Kinley Water" && p.pack === "1L PET")?.id;
  BRAND_TO_SKU["Charged"] = PRODUCTS.find(p => p.brand.includes("Charged"))?.id;
  BRAND_TO_SKU["Fanta"] = PRODUCTS.find(p => p.brand === "Fanta" && p.pack === "500ml PET")?.id;
  BRAND_TO_SKU["Minute Maid Pulpy Orange"] = PRODUCTS.find(p => p.brand.includes("Pulpy Orange"))?.id;
  BRAND_TO_SKU["Minute Maid Apple"] = PRODUCTS.find(p => p.brand.includes("Apple"))?.id;
  BRAND_TO_SKU["Minute Maid Mixed Fruit"] = PRODUCTS.find(p => p.brand.includes("Mixed Fruit"))?.id;

  const LOST_DEMAND_PRODUCTS = [
    "Maaza", "Sprite", "Thums Up", "Coca-Cola", "Limca", "Kinley Water",
    "Minute Maid Pulpy Orange", "Minute Maid Apple", "Minute Maid Mixed Fruit", "Charged", "Fanta", "Competitor Product"
  ];
  const COMPETITOR_BRANDS = ["Slice", "Tropicana", "Real", "Paper Boat", "Sting", "Pepsi", "Mountain Dew", "Mirinda"];

  const OUTLET_DEFS = [
    ["OT001","Mahadev General Store","Kirana (High)","Kothrud","A",142000,5800,0,"ontrack",94],
    ["OT002","Shree Provision Store","Kirana (High)","Kothrud","A",98000,4200,2400,"ontrack",78],
    ["OT003","Patil Kirana & General","Kirana (High)","Warje","A",115000,4900,0,"risk",91],
    ["OT004","Ganesh Provision Centre","Kirana (Medium)","Warje","B",64000,2700,1200,"credit",62],
    ["OT005","Laxmi Stores","Kirana (Medium)","Warje","B",57000,2400,0,"ontrack",74],
    ["OT006","New Bharat Provision","Kirana (Medium)","Kothrud","B",72000,3100,0,"ontrack",81],
    ["OT007","Rajhans Store","Kirana (Small)","Bavdhan","C",31000,1400,800,"ontrack",48],
    ["OT008","Surya General Store","Kirana (Small)","Bavdhan","C",28000,1200,0,"ontrack",45],
    ["OT009","Dnyaneshwar Kirana","Kirana (Small)","Pashan","C",34000,1500,1600,"risk",58],
    ["OT010","Sai Provision","Kirana (Medium)","Pashan","B",61000,2600,0,"ontrack",76],
    ["OT011","Vitthal Stores","Kirana (High)","Pashan","A",88000,3700,0,"risk",86],
    ["OT012","Shivshakti Traders","Kirana (Medium)","Kothrud","B",55000,2300,3200,"ontrack",69],
    ["OT013","Om Namah Shivay Store","Kirana (Small)","Warje","C",26000,1100,0,"ontrack",42],
    ["OT014","Balaji Provision Centre","Kirana (Medium)","Bavdhan","B",69000,2900,0,"ontrack",79],
    ["OT015","Mahesh General","Kirana (High)","Bavdhan","A",105000,4400,0,"ontrack",88],
    ["OT016","Siddhi Vinayak Store","Kirana (Small)","Kothrud","C",22000,950,0,"ontrack",38],
    ["OT017","Hanuman Provision","Kirana (Medium)","Pashan","B",48000,2000,900,"ontrack",65],
    ["OT018","Sheetal Medical & Gen","Chemist","Kothrud","A",112000,4600,0,"ontrack",82],
    ["OT019","Dr. Pharmacy & Store","Chemist","Pashan","A",89000,3700,0,"ontrack",77],
    ["OT020","Krishna Chemist","Chemist","Warje","A",74000,3100,0,"ontrack",73],
    ["OT021","Amruta Pan & General","Pan/Convenience","Kothrud","D",18000,750,0,"ontrack",28],
    ["OT022","New Style Pan Stall","Pan/Convenience","Warje","D",14000,600,0,"ontrack",24],
    ["OT023","Vishwas Super Store","Kirana (High)","Bavdhan","A",132000,5400,1800,"ontrack",92],
    ["OT024","Amol General Store","Kirana (Medium)","Warje","B",43000,1800,0,"empty",55],
    ["OT025","Pramila Ladies Store","Kirana (Small)","Pashan","C",19000,800,0,"ontrack",36],
    ["OT026","Green Valley Mart","Kirana (Medium)","Kothrud","B",52000,2200,0,"risk",83],
    ["OT027","Sunrise Provisions","Kirana (High)","Warje","A",92000,3900,0,"ontrack",85],
    ["OT028","Hill View Store","Kirana (Medium)","Pashan","B",58000,2500,0,"risk",80],
    ["OT029","Metro Kirana Hub","Kirana (High)","Bavdhan","A",118000,4800,0,"ontrack",90],
    ["OT030","Corner Shop 24","Kirana (Small)","Warje","C",24000,1000,0,"ontrack",40],
    ["OT031","Family Fresh Store","Kirana (Medium)","Kothrud","B",67000,2800,0,"ontrack",77],
    ["OT032","Lake Side General","Kirana (High)","Pashan","A",96000,4100,0,"risk",87],
    ["OT033","Quick Buy Mart","Kirana (Medium)","Bavdhan","B",71000,3000,500,"ontrack",72],
    ["OT034","Neighbourhood Store","Kirana (Small)","Kothrud","C",29000,1200,0,"ontrack",44],
    ["OT035","Royal Provision","Kirana (High)","Warje","A",108000,4500,0,"ontrack",89],
    ["OT036","Daily Needs Shop","Kirana (Medium)","Pashan","B",51000,2100,0,"ontrack",68],
    ["OT037","Bavdhan Fresh Mart","Kirana (High)","Bavdhan","A",125000,5200,0,"ontrack",93],
    ["OT038","Warje Corner Store","Kirana (Small)","Warje","C",27000,1150,0,"ontrack",41],
    ["OT039","Pashan Heights Kirana","Kirana (Medium)","Pashan","B",62000,2650,0,"risk",82],
    ["OT040","Kothrud Central Store","Kirana (High)","Kothrud","A",134000,5600,0,"ontrack",95],
  ];

  const SHIFT_TEMPLATES = [
    { brand: "Maaza", from: 70, to: 40, competitor: "Slice", msg: "Consumer demand shifting from Maaza to Slice." },
    { brand: "Sprite", from: 55, to: 68, competitor: null, msg: "Sprite gaining share in sparkling — heat wave lift." },
    null, null, null,
  ];
  const RISK_WHYS = [
    "Ordered ~5/wk vs peers ~10 on Maaza 1L. Summer window open.",
    "Thums Up 2L: you 10/wk, similar stores ~100. Likely unmet demand.",
    "Below segment benchmark on juice — peers ordering 25% more.",
    "No advance seasonal order yet — history shows April stock-out.",
    "",
  ];

  const maaza1L = PRODUCTS.find(p => p.brand === "Maaza" && p.pack.includes("1L"))?.id || "SKU-040";
  const thums750 = PRODUCTS.find(p => p.brand === "Thums Up" && p.pack === "750ml PET")?.id;
  const thums2L = PRODUCTS.find(p => p.brand === "Thums Up" && p.pack === "2L PET")?.id;
  const sprite250 = PRODUCTS.find(p => p.brand === "Sprite" && p.pack === "250ml Can")?.id;
  const kinley1L = PRODUCTS.find(p => p.brand === "Kinley Water" && p.pack === "1L PET")?.id;

  const OUTLETS = {};
  const OUTLET_KEYS = [];
  OUTLET_DEFS.forEach((d, i) => {
    const [key, name, type, area, seg, rev, aov, overdue, state, oppScore] = d;
    const oid = key.replace("OT", "OT");
    const k = key.length === 5 ? key : key;
    const ok = "OT" + key.replace("OT-", "").replace("OT", "");
    const idKey = "OT" + String(i + 1).padStart(3, "0");
    const actualKey = ["OT001","OT002","OT003","OT004","OT005","OT006","OT007","OT008","OT009","OT010",
      "OT011","OT012","OT013","OT014","OT015","OT016","OT017","OT018","OT019","OT020",
      "OT021","OT022","OT023","OT024","OT025","OT026","OT027","OT028","OT029","OT030",
      "OT031","OT032","OT033","OT034","OT035","OT036","OT037","OT038","OT039","OT040"][i];
    const shift = SHIFT_TEMPLATES[i % SHIFT_TEMPLATES.length];
    const usual = seg === "A" ? 14 + (i % 8) : seg === "B" ? 8 + (i % 6) : 5 + (i % 4);
    const peer = Math.round(usual * (1.4 + (seg === "A" ? 0.5 : 0.2)));
    OUTLETS[actualKey] = {
      id: d[0], name, type, area, seg,
      rev, aov: "₹" + aov.toLocaleString("en-IN"), overdue,
      state: state === "empty" && i > 23 ? "ontrack" : state,
      areaIndex: area === "Pashan" ? 0.92 : area === "Bavdhan" ? 1.15 : 1.1,
      note: "note_ot003", offer: seg === "D" ? "offer_s004" : "offer_s001",
      riskWhy: state === "risk" ? RISK_WHYS[i % RISK_WHYS.length] : "",
      oppScore,
      oppLabel: oppScore >= 91 ? "High Opportunity" : oppScore >= 71 ? "Medium Opportunity" : "Low Opportunity",
      peerBench: { [maaza1L]: peer, [thums750]: peer - 5, [thums2L]: Math.round(peer * 1.2), [sprite250]: peer + 10, [kinley1L]: Math.round(peer * 0.6) },
      hist: { [maaza1L]: usual, [thums750]: usual + 4, [sprite250]: usual + 8, [kinley1L]: Math.max(4, usual - 4) },
      demandShift: shift,
      competitorNote: shift ? "Retailer says customers are buying " + shift.competitor + " more frequently." : (i % 7 === 0 ? "Retailer says customers are buying Slice more frequently." : ""),
      visitNotesRaw: i % 5 === 0 ? "Customers asking for Slice. Maaza moving slowly. Weather not very hot yet." : "",
      visitNotesStructured: i % 5 === 0 ? { demandShift: true, competitor: "Slice", weather: true, risk: "Medium" } : null,
      lostDemandHistory: i % 4 === 0 ? [{ product: "Maaza", count: 3 }] : [],
      recHistory: [{ rec: 25, ordered: 23 }, { rec: 20, ordered: 15 }],
    };
    OUTLET_KEYS.push(actualKey);
  });

  const TREND_INSIGHTS = {
    growing: [
      { brand: "Sprite", change: 18 },
      { brand: "Kinley Water", change: 22 },
      { brand: "Thums Up", change: 15 },
      { brand: "Limca", change: 9 },
    ],
    declining: [
      { brand: "Maaza", change: -12 },
      { brand: "Minute Maid Pulpy Orange", change: -6 },
    ],
    emergingCompetitors: [
      { brand: "Slice", change: 34 },
      { brand: "Real Fruit Power", change: 21 },
      { brand: "Paper Boat", change: 14 },
    ],
  };

  const REP_PERFORMANCE = {
    daily: { score: 86, conversion: 82, valueConverted: 12400, opportunity: 78, tier: "Good" },
    weekly: { score: 88, conversion: 78, valueConverted: 85400, opportunity: 84, tier: "Good", rank: "Top 15%" },
    seasonal: { score: 91, conversion: 85, valueConverted: 365400, opportunity: 87, tier: "Excellent" },
    badges: ["Seasonal Champion", "Growth Driver"],
  };

  const LEADERBOARD = [
    { name: "Suresh Patil", territory: "Pune East", attain: 94, conversion: 82, rank: 1 },
    { name: "Ramesh Gaikwad", territory: "Pune West", attain: 87, conversion: 78, rank: 2, me: true, badges: ["Growth Driver"] },
    { name: "Vikram Joshi", territory: "Pune North", attain: 85, conversion: 76, rank: 3 },
    { name: "Anil Kulkarni", territory: "Pune South", attain: 82, conversion: 74, rank: 4, badges: ["Availability Hero"] },
    { name: "Deepak More", territory: "Pune Central", attain: 79, conversion: 71, rank: 5 },
  ];

  const ROUTE = ["OT015","OT003","OT001","OT011","OT004","OT024","OT026","OT032","OT037","OT040"];

  return {
    PRODUCTS, PROD_MAP, BRAND_TO_SKU, LOST_DEMAND_PRODUCTS, COMPETITOR_BRANDS,
    OUTLETS, OUTLET_KEYS, ROUTE, TREND_INSIGHTS, REP_PERFORMANCE, LEADERBOARD,
    maaza1L, thums750, thums2L, sprite250, kinley1L,
  };
})();
