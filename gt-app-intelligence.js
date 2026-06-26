/* GT App — Intelligence layer (recommendations, copilot, notes, achievements) */
window.GT_INTEL = (function(){
  const D = window.GT_DATA;

  function prod(id){ return D.PROD_MAP[id]; }

  function confidenceScore(rec, usual, peer, areaIdx, hasScheme) {
    let c = 72;
    if (peer > usual * 1.3) c += 8;
    if (areaIdx > 1.05) c += 5;
    if (hasScheme) c += 4;
    if (rec > usual * 1.5) c += 3;
    return Math.min(96, Math.max(58, c + (rec % 7)));
  }

  function buildReasons(item, o, p) {
    const reasons = [];
    const seasonLift = Math.round((o.areaIndex - 1) * 100) || 20;
    if (seasonLift > 0) reasons.push("Summer demand +" + seasonLift + "%");
    const lo = Math.max(1, item.rec - 3);
    const hi = item.rec + 3;
    reasons.push("Similar outlets ordering " + lo + "–" + hi + " units");
    if (item.scheme) reasons.push("Active Buy 20 Get 2 scheme");
    if (item.gap > 10) reasons.push("Gap vs peers: you " + item.usual + ", peers ~" + item.peer);
    if (o.demandShift && o.demandShift.competitor) reasons.push("Demand shift signal: watch " + o.demandShift.competitor);
    return reasons;
  }

  function generatePitch(item, o) {
    const p = prod(item.skuId);
    const name = p ? p.label : item.nm;
    const parts = [];
    if (o.hist && o.hist[item.skuId] && item.rec > (o.hist[item.skuId] || 0) * 1.3) {
      parts.push("Last summer this outlet ran short on " + name.split(" ")[0] + " in April.");
    }
    if (item.peer > item.usual * 1.2) {
      parts.push("Nearby stores have already increased orders by ~" + Math.round((item.peer / item.usual - 1) * 100) + "%.");
    }
    if (item.scheme) parts.push("Current scheme offers 2 free units on every 20 purchased.");
    if (o.demandShift && o.demandShift.msg) parts.push(o.demandShift.msg);
    if (!parts.length) parts.push("Seasonal curve supports stocking " + item.rec + " units — similar " + o.seg + " outlets in " + o.area + " are ahead.");
    return parts.join(" ");
  }

  function computeRecs(oid) {
    const o = D.OUTLETS[oid];
    if (!o || o.state === "credit" || o.state === "ontrack") return [];
    const skuIds = o.state === "empty"
      ? [D.maaza1L, D.thums750, D.sprite250].filter(Boolean)
      : Object.keys(o.hist || {}).concat(Object.keys(o.peerBench || {}))
          .filter((v, i, a) => a.indexOf(v) === i).slice(0, 6);
    return skuIds.map(sid => {
      const p = prod(sid);
      if (!p) return null;
      const usual = (o.hist && o.hist[sid]) ? o.hist[sid] : (o.seg === "A" ? 14 : 8);
      const peer = (o.peerBench && o.peerBench[sid]) ? o.peerBench[sid] : Math.round(usual * 1.4);
      let rec = Math.round(usual * (o.areaIndex || 1) * 1.15);
      if (peer > rec * 1.3) rec = Math.round((rec + peer) / 2);
      if (o.state === "empty") rec = Math.max(6, Math.round(peer * 0.35));
      const gap = peer - usual;
      const scheme = sid === D.maaza1L ? "sch_s001" : null;
      const conf = confidenceScore(rec, usual, peer, o.areaIndex || 1, !!scheme);
      const item = {
        skuId: sid, nm: p.label, cat: p.cat + " · " + p.pack,
        usual, rec: Math.max(rec, usual), price: p.price, tag: "rec",
        gap, peer, scheme, confidence: conf,
        signals: [
          { k: "hist", l: "Your history" },
          { k: "weather", l: "Area / weather" },
          ...(gap > 10 ? [{ k: "comp", l: "Competitor" }] : []),
          ...(peer > usual * 1.2 ? [{ k: "peer", l: "Similar outlets" }] : []),
          ...(scheme ? [{ k: "scheme", l: "Scheme" }] : []),
        ],
      };
      item.reasons = buildReasons(item, o, p);
      item.reason = item.reasons.map(r => "• " + r).join("\n");
      item.pitch = generatePitch(item, o);
      return item;
    }).filter(Boolean);
  }

  function parseVisitNote(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    const out = { demandShift: false, competitor: null, weather: false, risk: "Low" };
    if (/slice|tropicana|real|pepsi|sting|paper boat|mirinda|competitor/.test(lower)) {
      out.demandShift = true;
      out.competitor = D.COMPETITOR_BRANDS.find(c => lower.includes(c.toLowerCase())) || "Competitor";
    }
    if (/slow|moving slowly|dead stock/.test(lower)) out.risk = "Medium";
    if (/ran out|stock out|asking for|customers asking/.test(lower)) out.risk = "Medium";
    if (/weather|hot|heat|summer|not very hot/.test(lower)) out.weather = true;
    if (/slowly/.test(lower) && out.competitor) out.risk = "Medium";
    if (/urgent|complaint|lost sale/.test(lower)) out.risk = "High";
    return out;
  }

  function achievementTier(rec, ordered) {
    if (!rec || rec === 0) return { tier: "N/A", pct: 0 };
    const pct = Math.round((ordered / rec) * 100);
    let tier = "Needs Attention";
    if (pct >= 90 && pct <= 110) tier = "Excellent";
    else if (pct >= 75) tier = "Good";
    else if (pct >= 50) tier = "Average";
    return { tier, pct };
  }

  function oppScoreColor(score) {
    if (score >= 91) return { bg: "#E7F4ED", fg: "#176B43", label: "High Opportunity" };
    if (score >= 71) return { bg: "#FBF1DC", fg: "#9A6207", label: "Medium Opportunity" };
    return { bg: "#F0F1F3", fg: "#697283", label: "Low Opportunity" };
  }

  return {
    computeRecs, generatePitch, parseVisitNote, achievementTier, oppScoreColor, prod,
  };
})();
