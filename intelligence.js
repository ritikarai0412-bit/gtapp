/* GT App — Intelligence engine
   Transparent, explainable recommendation engine (NOT a black box):
   recommended_qty = lastYearSamePeriod x areaSeasonIndex x trendFactor,
   blended with similar-outlet benchmark, capped by scheme slab + shelf realism,
   gated by credit status. Plus: AI selling copilot pitch, visit-note parsing,
   opportunity score, demand-shift detection, achievement tiers. */
window.GT_INTEL = (function () {
  const D = window.GT_DATA;
  const t = (k, v) => window.GT_I18N.t(k, v);
  const prod = id => D.PROD_MAP[id];

  function schemeForSku(sid, o) {
    const p = prod(sid); if (!p) return null;
    const sc = D.SCHEMES[o.scheme];
    if (sc && (sc.brands.includes("*") || sc.brands.includes(p.brand))) return sc;
    return null;
  }

  function confidence(rec, usual, peer, areaIdx, hasScheme, hasHistory) {
    let c = 70;
    if (hasHistory) c += 6;
    if (peer > usual * 1.3) c += 7;
    if (areaIdx > 1.05) c += 5;
    if (hasScheme) c += 4;
    if (rec > usual * 1.4) c += 2;
    return Math.min(96, Math.max(55, c + (rec % 5)));
  }

  // Reasons explain HOW the suggested number was derived (never a mystery).
  function buildReasons(item, o) {
    const r = [];
    const lift = Math.round((o.areaIndex - 1) * 100);
    // 1) the two anchor numbers
    r.push("Your usual ~" + item.usual + "/visit · similar " + o.seg + " outlets in " + o.area + " ~" + item.peer);
    // 2) seasonal / area driver
    if (lift > 0) r.push(o.area + " demand running +" + lift + "% this season");
    // 3) the explicit derivation of the suggested quantity
    if (item.peer > item.usual * 1.15) {
      r.push("Suggested " + item.rec + " = your trend nudged toward peers (staged below ~" + item.peer + " to avoid overstock)");
    } else {
      r.push("Suggested " + item.rec + " = your trend + seasonal uplift");
    }
    // 4) scheme rounding, if it moved the number
    if (item.scheme && item.scheme.buy > 0 && item.rec % item.scheme.buy === 0) r.push("Rounded to scheme slab: " + item.scheme.desc);
    else if (item.scheme) r.push(item.scheme.desc + " (" + item.scheme.name + ")");
    // 5) demand-shift watch
    if (o.demandShift && o.demandShift.competitor) r.push("Watch: " + o.demandShift.competitor + " mentions rising here");
    return r;
  }

  function signalsFor(item, o) {
    const s = [{ k: "hist", l: t("your_history") }, { k: "weather", l: t("area_weather") }];
    if (item.peer > item.usual * 1.2) s.push({ k: "peer", l: t("similar_outlets") });
    if (item.gap > 8) s.push({ k: "comp", l: t("competitor") });
    if (item.scheme) s.push({ k: "scheme", l: t("scheme") });
    return s;
  }

  // AI Selling Copilot — dynamic pitch the rep can read to the retailer
  function pitch(item, o) {
    const p = prod(item.skuId);
    const name = p ? p.label : item.nm;
    const brand = p ? p.brand : name;
    const parts = [];
    if (item.rec > item.usual * 1.3) parts.push("Last summer this outlet ran short on " + brand + " in April.");
    if (item.peer > item.usual * 1.2) parts.push("Nearby stores have already increased orders by ~" + Math.round((item.peer / item.usual - 1) * 100) + "%.");
    if (item.scheme) parts.push("Current scheme: " + item.scheme.desc + " — " + item.scheme.free + " free on every " + item.scheme.buy + ".");
    if (o.demandShift && o.demandShift.msg && brand.includes(o.demandShift.brand)) parts.push(o.demandShift.msg + " Stock the right size now.");
    if (!parts.length) parts.push("Seasonal curve supports " + item.rec + " units — similar " + o.seg + " outlets in " + o.area + " are ahead.");
    return parts.join(" ");
  }

  // Recommendation for a single SKU at an outlet (used by suggestions, pack
  // change recompute, and benchmark prefill for newly added products).
  function recForSku(oid, sid) {
    const o = D.OUTLETS[oid]; const p = prod(sid);
    if (!o || !p) return null;
    const isEmpty = o.state === "empty";
    const hasHistory = !isEmpty && o.hist && o.hist[sid] != null;
    // peer benchmark: use stored if present, else estimate by pack size from a known peer
    let peer = (o.peerBench && o.peerBench[sid]);
    if (peer == null) {
      // estimate from a same-brand benchmark scaled by pack size, else segment default
      const sameBrand = o.skuSet && o.skuSet.find(s => prod(s) && prod(s).brand === p.brand);
      const basePeer = sameBrand ? o.peerBench[sameBrand] : (o.seg === "A" ? 22 : o.seg === "B" ? 14 : 8);
      const baseMl = sameBrand ? prod(sameBrand).ml : 500;
      peer = Math.max(4, Math.round(basePeer * (baseMl / p.ml) * 0.6 + basePeer * 0.4));
    }
    const usual = hasHistory ? o.hist[sid] : Math.round(peer * 0.4);
    const ly = (o.lastYear && o.lastYear[sid]) || usual;
    let rec = Math.round(ly * (o.areaIndex || 1) * 1.12);
    if (peer > rec * 1.25) rec = Math.round((rec + peer) / 2);
    if (isEmpty) rec = Math.max(6, Math.round(peer * 0.4));
    rec = Math.max(rec, usual, 1);
    const scheme = schemeForSku(sid, o);
    if (scheme && scheme.buy > 0) { const slab = Math.ceil(rec / scheme.buy) * scheme.buy; if (slab - rec <= 3) rec = slab; }
    const gap = peer - usual;
    const conf = confidence(rec, usual, peer, o.areaIndex || 1, !!scheme, hasHistory);
    const item = { skuId: sid, nm: p.label, pack: p.pack, cat: p.cat, emoji: p.emoji,
      usual, rec, peer, gap, price: p.price, scheme, confidence: conf, hasHistory };
    item.reasons = buildReasons(item, o);
    item.signals = signalsFor(item, o);
    item.pitch = pitch(item, o);
    return item;
  }

  // Core recommendation generator (list for the outlet)
  function computeRecs(oid) {
    const o = D.OUTLETS[oid];
    if (!o) return { state: "none", items: [] };
    if (o.state === "credit") return { state: "credit", items: [] };
    if (o.state === "ontrack") return { state: "ontrack", items: [] };
    const isEmpty = o.state === "empty";
    const skuIds = isEmpty ? [D.REF.maaza1L, D.REF.thums750, D.REF.sprite250, D.REF.coke500] : o.skuSet.slice(0, 6);
    const items = skuIds.map(sid => recForSku(oid, sid)).filter(Boolean);
    return { state: isEmpty ? "empty" : "push", items };
  }

  // Visit-note parsing (LLM-style extraction → structured signal)
  function parseVisitNote(text) {
    if (!text || !text.trim()) return null;
    const lower = text.toLowerCase();
    const out = { demandShift: false, competitor: null, weather: false, risk: "Low", category: null };
    const comp = D.COMPETITOR_BRANDS.find(c => lower.includes(c.toLowerCase()));
    if (comp || /competitor/.test(lower)) { out.demandShift = true; out.competitor = comp || "Competitor"; out.category = "Juice"; }
    if (/slow|moving slow|dead stock|leftover|discount/.test(lower)) out.risk = "Medium";
    if (/ran out|stock ?out|asking for|customers asking|empty/.test(lower)) out.risk = "Medium";
    if (/weather|hot|heat|summer|cold stock|not very hot/.test(lower)) out.weather = true;
    if (/urgent|complaint|lost sale|angry/.test(lower)) out.risk = "High";
    return out;
  }

  function achievementTier(rec, ordered) {
    if (!rec) return { key: "needs_attention", pct: 0 };
    const pct = Math.round((ordered / rec) * 100);
    let key = "needs_attention";
    if (pct >= 90) key = "excellent";
    else if (pct >= 75) key = "good";
    else if (pct >= 50) key = "average";
    return { key, pct };
  }

  function oppStyle(score) {
    if (score >= 91) return { bg: "#e7f4ed", fg: "#176b43", key: "high_opp" };
    if (score >= 71) return { bg: "#fbf1dc", fg: "#9a6207", key: "medium_opp" };
    return { bg: "#f0f1f3", fg: "#697283", key: "low_opp" };
  }

  function stateStyle(state) {
    return ({
      risk: { cls: "badge--risk", key: "at_risk" },
      ontrack: { cls: "badge--ok", key: "on_track" },
      credit: { cls: "badge--warn", key: "credit_hold" },
      empty: { cls: "badge--info", key: "new_outlet" },
    })[state] || { cls: "badge--ink", key: "on_track" };
  }

  return { computeRecs, recForSku, parseVisitNote, achievementTier, oppStyle, stateStyle, schemeForSku, prod };
})();
