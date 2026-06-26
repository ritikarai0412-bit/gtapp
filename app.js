/* GT App — Application controller (router, screens, interactions) */
(function () {
  const D = window.GT_DATA, I = window.GT_INTEL, t = window.GT_I18N.t;
  const app = document.getElementById("app");
  const sheetHost = document.getElementById("sheetHost");
  const toastEl = document.getElementById("toast");

  /* ---------------- state ---------------- */
  const S = {
    loggedIn: false, firstTime: !localStorage.getItem("gt_lang_chosen"),
    phone: "", screen: "login", tab: "route",
    outletId: null, cartByOutlet: {}, recsCache: {},
    draftByOutlet: {}, expandedWhy: new Set(), recSearch: "",
    lostDemand: null, lostProduct: null, lostItems: [], lostDraft: null, visitNote: "",
    routeFilter: "all", routeSort: "visit",
    analytics: { time: "week", view: "overall", metric: "amount", store: null, cat: "all", area: "all", sort: "attain" },
    catalogBrand: null,
    offline: false,
    lastConfirm: null,
  };

  /* ---------------- helpers ---------------- */
  function inr(x) { return D.inr(x); }
  function cartOf(oid) { return (S.cartByOutlet[oid] = S.cartByOutlet[oid] || {}); }
  function cartItems(oid) { return Object.values(cartOf(oid)); }
  function recsFor(oid) { if (!S.recsCache[oid]) S.recsCache[oid] = I.computeRecs(oid); return S.recsCache[oid]; }

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => toastEl.classList.remove("show"), 1900);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function render(html) { app.innerHTML = html; app.scrollTop = 0; }

  /* ---------------- sheet ---------------- */
  function openSheet(title, bodyHtml) {
    sheetHost.innerHTML =
      '<div class="sheet-backdrop" data-close-sheet>' +
        '<div class="sheet" role="dialog" aria-modal="true">' +
          '<div class="sheet__grip"></div>' +
          '<div class="sheet__head"><div class="sheet__title">' + esc(title) + '</div>' +
            '<button class="sheet__x" data-close-sheet>✕</button></div>' +
          '<div class="sheet__body">' + bodyHtml + '</div>' +
        '</div></div>';
  }
  function closeSheet() { sheetHost.innerHTML = ""; }

  /* ============================================================
     SCREENS
     ============================================================ */

  /* ---- Login ---- */
  function screenLogin() {
    S.screen = "login";
    render(
      '<div class="screen"><div class="auth">' +
        '<div class="auth__brand"><div class="auth__logo">FA</div>' +
          '<div><div style="font-weight:700">' + t("app_name") + '</div>' +
          '<div class="tiny" style="color:#9fb2c9">' + t("tagline") + '</div></div></div>' +
        '<h1>' + t("welcome_back") + '</h1><p class="sub">' + t("login_sub") + '</p>' +
        '<div class="field"><label>' + t("mobile_number") + '</label>' +
          '<input class="input" id="phone" inputmode="numeric" maxlength="10" placeholder="' + t("phone_ph") + '" value="98765 43210" /></div>' +
        '<button class="btn btn--primary" data-act="send-otp">' + t("send_otp") + '</button>' +
        '<div class="auth__foot tiny" style="color:#7e90a8">Demo: any number, any OTP works.</div>' +
      '</div></div>');
  }

  function screenOtp() {
    S.screen = "otp";
    let boxes = "";
    for (let i = 0; i < 6; i++) boxes += '<input class="otp-box" data-otp="' + i + '" inputmode="numeric" maxlength="1" />';
    render(
      '<div class="screen"><div class="auth">' +
        '<div class="auth__brand"><div class="auth__logo">FA</div></div>' +
        '<h1>' + t("enter_otp") + '</h1><p class="sub">' + t("otp_sub") + '</p>' +
        '<div class="otp-row">' + boxes + '</div>' +
        '<div style="height:22px"></div>' +
        '<button class="btn btn--primary" data-act="verify-otp">' + t("verify_signin") + '</button>' +
        '<div class="auth__foot row" style="justify-content:space-between">' +
          '<span class="link" data-act="go-login">' + t("change_number") + '</span>' +
          '<span class="link" data-act="resend">' + t("resend_otp") + '</span></div>' +
      '</div></div>');
    setTimeout(() => { const f = app.querySelector('[data-otp="0"]'); if (f) f.focus(); }, 50);
  }

  /* ---- Language picker (first time after OTP, also from profile) ---- */
  function langOptionsHtml(q) {
    const cur = window.GT_I18N.getLang();
    q = (q || "").toLowerCase();
    const list = window.GT_I18N.LANGS.filter(l => !q || l.native.toLowerCase().includes(q) || l.en.toLowerCase().includes(q));
    if (!list.length) return '<div class="empty-state"><div>—</div></div>';
    return list.map(l =>
      '<button class="lang-opt' + (l.code === cur ? " on" : "") + '" data-lang="' + l.code + '">' +
        '<div><div class="nat">' + esc(l.native) + '</div><div class="en2">' + esc(l.en) + '</div></div>' +
        (l.code === cur ? '<span class="badge badge--info">✓</span>' : '') + '</button>').join("");
  }
  function screenLanguage(fromProfile) {
    S.screen = "language"; S.langFromProfile = fromProfile;
    render(
      '<div class="screen"><div class="auth" style="justify-content:flex-start;padding-top:34px">' +
        (fromProfile ? '<button class="appbar__back" data-act="back-profile" style="background:rgba(255,255,255,.1);color:#fff;margin-bottom:14px">‹</button>' : "") +
        '<h1 style="margin-top:8px">' + t("choose_language") + '</h1>' +
        '<p class="sub">' + t("language_sub") + '</p>' +
        '<div class="lang-select">' +
          '<div class="lang-search"><span>🔎</span><input id="langSearch" placeholder="' + t("search_language") + '" /></div>' +
          '<div class="lang-list" id="langList">' + langOptionsHtml("") + '</div>' +
        '</div>' +
        '<div style="height:18px"></div>' +
        '<button class="btn btn--primary" data-act="confirm-lang">' + t("continue") + '</button>' +
      '</div></div>');
    const inp = document.getElementById("langSearch");
    if (inp) inp.addEventListener("input", e => { document.getElementById("langList").innerHTML = langOptionsHtml(e.target.value); });
  }

  /* ---- App shell with tabs ---- */
  function tabBar() {
    const items = [
      ["route", "🗺️", t("tab_route")], ["outlets", "🏪", t("tab_outlets")],
      ["orders", "🧾", t("tab_orders")], ["analytics", "📊", t("tab_analytics")], ["profile", "👤", t("tab_profile")],
    ];
    return '<div class="tabbar">' + items.map(([k, ic, l]) =>
      '<button class="tabbar__item' + (S.tab === k ? " on" : "") + '" data-tab="' + k + '">' +
        '<span class="tabbar__ic">' + ic + '</span><span>' + esc(l) + '</span></button>').join("") + '</div>';
  }
  function offlineBanner() { return S.offline ? '<div class="offline-banner">⚡ ' + t("offline_note") + '</div>' : ""; }

  function shell(bodyHtml) { return '<div class="screen">' + offlineBanner() + bodyHtml + tabBar() + '</div>'; }

  /* ---- Route tab ---- */
  function screenRoute() {
    S.screen = "main"; S.tab = "route";
    let keys = D.ROUTE.slice();
    if (S.routeFilter !== "all") keys = keys.filter(k => {
      const st = D.OUTLETS[k].state;
      return (S.routeFilter === "risk" && st === "risk") || (S.routeFilter === "ontrack" && st === "ontrack") ||
             (S.routeFilter === "credit" && st === "credit") || (S.routeFilter === "new" && st === "empty");
    });
    const sortFns = {
      visit: () => 0,
      risk: (a, b) => rank(D.OUTLETS[b].state) - rank(D.OUTLETS[a].state),
      revenue: (a, b) => D.OUTLETS[b].rev - D.OUTLETS[a].rev,
      opportunity: (a, b) => D.OUTLETS[b].oppScore - D.OUTLETS[a].oppScore,
    };
    function rank(s) { return s === "risk" ? 3 : s === "credit" ? 2 : s === "empty" ? 1 : 0; }
    keys = keys.slice().sort(sortFns[S.routeSort]);

    const filters = [["all", t("filter_all")], ["risk", t("filter_risk")], ["ontrack", t("filter_ontrack")], ["credit", t("filter_credit")], ["new", t("filter_new")]];
    const chips = filters.map(([k, l]) => '<button class="chip' + (S.routeFilter === k ? " on" : "") + '" data-route-filter="' + k + '">' + esc(l) + '</button>').join("");
    const pending = D.ROUTE.filter(k => !D.VISITED.has(k)).length;

    const body =
      '<div class="appbar"><div style="flex:1"><div class="appbar__title">' + t("todays_route") + '</div>' +
        '<div class="appbar__sub">' + D.ROUTE.length + ' ' + t("outlets_to_cover") + ' · ' + pending + ' ' + t("pending") + '</div></div>' +
        '<button class="appbar__action" data-act="sort">⇅ ' + t("sort_by") + '</button></div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="scroll"><div class="stack" style="padding:0 16px">' +
        keys.map(k => outletCard(k, true)).join("") +
      '</div></div>';
    render(shell(body));
  }

  function outletCard(oid, withSeq) {
    const o = D.OUTLETS[oid];
    const ss = I.stateStyle(o.state);
    const opp = I.oppStyle(o.oppScore);
    const visited = D.VISITED.has(oid);
    const seq = withSeq ? '<div class="outlet__seq">' + (D.ROUTE.indexOf(oid) + 1) + '</div>' : "";
    return '<div class="card"><div class="outlet" data-outlet="' + oid + '">' + seq +
      '<div class="outlet__body"><div class="outlet__name">' + esc(o.name) + (visited ? ' ✓' : '') + '</div>' +
        '<div class="outlet__meta">' + esc(o.type) + ' · ' + esc(o.area) + ' · ' + esc("Seg " + o.seg) + '</div>' +
        '<div class="outlet__tags">' +
          '<span class="badge ' + ss.cls + '">' + t(ss.key) + '</span>' +
          (o.overdue ? '<span class="badge badge--warn">' + inr(o.overdue) + ' ' + t("overdue") + '</span>' : "") +
          (o.state === "risk" ? '<span class="badge badge--ink">⚠ ' + t("gap_insight") + '</span>' : "") +
        '</div></div>' +
        '<div class="opp"><div class="opp__num" style="color:' + opp.fg + '">' + o.oppScore + '</div>' +
          '<div class="opp__lbl" style="color:' + opp.fg + '">' + t(opp.key).split(" ")[0] + '</div></div>' +
      '</div></div>';
  }

  /* ---- Outlets tab (all 40) ---- */
  function screenOutlets() {
    S.screen = "main"; S.tab = "outlets";
    const body =
      '<div class="appbar"><div class="appbar__title">' + t("tab_outlets") + ' · ' + D.OUTLET_KEYS.length + '</div></div>' +
      '<div class="section-pad"><div class="search"><span>🔎</span><input id="outletSearch" placeholder="' + t("search") + '" /></div></div>' +
      '<div class="scroll" id="outletList"><div class="stack" style="padding:0 16px">' +
        D.OUTLET_KEYS.map(k => outletCard(k, false)).join("") + '</div></div>';
    render(shell(body));
    const inp = document.getElementById("outletSearch");
    if (inp) inp.addEventListener("input", e => {
      const q = e.target.value.toLowerCase();
      const list = document.querySelector("#outletList .stack");
      list.innerHTML = D.OUTLET_KEYS.filter(k => (D.OUTLETS[k].name + D.OUTLETS[k].area + D.OUTLETS[k].type).toLowerCase().includes(q)).map(k => outletCard(k, false)).join("");
    });
  }

  /* ---- Outlet detail ---- */
  function screenOutletDetail(oid) {
    S.screen = "outlet"; S.outletId = oid;
    const o = D.OUTLETS[oid];
    const opp = I.oppStyle(o.oppScore);
    const ss = I.stateStyle(o.state);
    const noteStruct = I.parseVisitNote(o.visitNotesRaw);

    let intel = "";
    if (o.demandShift) intel +=
      '<div class="card pad" style="margin-bottom:12px"><div class="section-title">📉 ' + t("demand_shift") + '</div>' +
        '<div class="spread" style="margin-top:8px"><div class="row" style="gap:8px"><span class="badge badge--ink">' + esc(o.demandShift.brand) + ' ' + o.demandShift.from + '%→' + o.demandShift.to + '%</span></div></div>' +
        '<div class="tiny muted" style="margin-top:8px">' + esc(o.demandShift.msg) + '</div></div>';
    if (o.competitorNote) intel +=
      '<div class="card pad" style="margin-bottom:12px"><div class="section-title">🥊 ' + t("competitor_intel") + '</div>' +
        '<div class="tiny" style="margin-top:6px">' + esc(o.competitorNote) + '</div></div>';
    if (noteStruct) intel +=
      '<div class="card pad" style="margin-bottom:12px"><div class="section-title">🧠 ' + t("visit_insights") + '</div>' +
        '<div class="signal-tags" style="margin-top:8px">' +
          (noteStruct.demandShift ? '<span class="signal signal--comp">' + t("demand_shift") + '</span>' : "") +
          (noteStruct.competitor ? '<span class="signal signal--peer">' + esc(noteStruct.competitor) + '</span>' : "") +
          (noteStruct.weather ? '<span class="signal signal--weather">' + t("area_weather") + '</span>' : "") +
          '<span class="signal signal--hist">Risk: ' + noteStruct.risk + '</span></div></div>';

    const riskBlock = o.state === "risk" && o.riskWhy ?
      '<div class="card pad" style="margin-bottom:12px;border-left:4px solid var(--risk)"><div class="section-title" style="color:var(--risk)">⚠ ' + t("risk_reason") + '</div>' +
        '<div class="tiny" style="margin-top:6px">' + esc(o.riskWhy) + '</div></div>' : "";

    const sc = D.SCHEMES[o.scheme];
    const body =
      '<div class="appbar"><button class="appbar__back" data-act="back-route">‹</button>' +
        '<div style="flex:1"><div class="appbar__title">' + esc(o.name) + '</div>' +
        '<div class="appbar__sub">' + esc(o.type) + ' · ' + esc(o.area) + ' · Seg ' + o.seg + '</div></div></div>' +
      '<div class="scroll"><div style="padding:14px 16px">' +
        '<div class="card pad" style="margin-bottom:12px"><div class="spread">' +
          '<div><div class="section-title">' + t("opportunity_score") + '</div>' +
            '<div class="row" style="gap:8px;margin-top:6px"><span style="font-size:30px;font-weight:800;color:' + opp.fg + '">' + o.oppScore + '</span>' +
            '<span class="badge" style="background:' + opp.bg + ';color:' + opp.fg + '">' + t(opp.key) + '</span></div></div>' +
          '<span class="badge ' + ss.cls + '">' + t(ss.key) + '</span></div>' +
          '<div class="bar bar--brand" style="margin-top:12px"><div class="bar__fill" style="width:' + o.oppScore + '%"></div></div>' +
          '<div class="row" style="gap:14px;margin-top:14px;flex-wrap:wrap">' +
            '<div><div class="tiny muted">' + t("last_order") + '</div><div style="font-weight:700">' + o.lastOrderDays + 'd ago</div></div>' +
            '<div><div class="tiny muted">AOV</div><div style="font-weight:700">' + inr(o.aov) + '</div></div>' +
            (o.overdue ? '<div><div class="tiny muted">' + t("outstanding") + '</div><div style="font-weight:700;color:var(--warn)">' + inr(o.overdue) + '</div></div>' : "") +
          '</div></div>' +
        riskBlock + intel +
        (sc ? '<div class="card pad" style="margin-bottom:12px"><div class="section-title">🎁 ' + t("active_scheme") + '</div>' +
          '<div style="font-weight:700;margin-top:6px">' + esc(sc.name) + '</div><div class="tiny muted">' + esc(sc.desc) + ' · ' + esc(sc.window) + '</div></div>' : "") +
        '<div class="card pad" style="margin-bottom:12px;background:#f6fbf8"><div class="section-title">🌤 ' + t("area_weather") + ' / ' + t("area_benchmark") + '</div>' +
          '<div class="tiny" style="margin-top:6px">' + esc(o.weather) + ' · ' + t("filter_all") + ' similar ' + o.seg + ' outlets in ' + esc(o.area) + ' indexing +' + Math.round((o.areaIndex - 1) * 100) + '%</div></div>' +
      '</div></div>' +
      '<div class="sticky-bar"><button class="btn btn--primary" data-act="start-order" data-outlet="' + oid + '">' +
        (o.state === "credit" ? t("start_order") : t("see_smart_reorder")) + '</button></div>';
    render('<div class="screen">' + offlineBanner() + body + '</div>');
  }

  /* ---- Smart Reorder (order booking) ---- */
  function screenReorder(oid) {
    S.screen = "reorder"; S.outletId = oid;
    const o = D.OUTLETS[oid];
    const recs = recsFor(oid);

    let topNote = "";
    if (recs.state === "credit") topNote =
      '<div class="card pad" style="margin:14px 16px 0;border-left:4px solid var(--warn);background:#fffaf0">' +
        '<div style="font-weight:700;color:var(--warn)">🔒 ' + t("credit_hold_title") + '</div>' +
        '<div class="tiny" style="margin-top:6px">' + t("credit_hold_body", { x: inr(o.overdue) }) + '</div></div>';
    else if (recs.state === "ontrack") topNote =
      '<div class="card pad" style="margin:14px 16px 0;border-left:4px solid var(--ok);background:#f6fbf8">' +
        '<div style="font-weight:700;color:var(--ok)">✓ ' + t("on_track_title") + '</div>' +
        '<div class="tiny" style="margin-top:6px">' + t("on_track_body") + '</div></div>';

    const body =
      '<div class="appbar"><button class="appbar__back" data-act="back-outlet" data-outlet="' + oid + '">‹</button>' +
        '<div style="flex:1"><div class="appbar__title">' + t("smart_reorder") + '</div>' +
        '<div class="appbar__sub">' + esc(o.name) + '</div></div></div>' +
      // Fixed Add-another-product CTA + search (always visible, not buried)
      '<div class="section-pad" style="padding-bottom:6px">' +
        '<button class="btn btn--dark" data-act="open-catalog"><span style="font-size:18px">＋</span> ' + t("add_product") + '</button>' +
        (recs.items.length ? '<div class="search" style="margin-top:10px"><span>🔎</span><input id="suggSearch" placeholder="' + t("search_suggested") + '" value="' + esc(S.recSearch || "") + '" /></div>' : "") +
      '</div>' +
      topNote +
      '<div class="scroll" id="reorderScroll">' +
        (recs.items.length ? '<div class="section-title" style="padding:8px 16px 0">✨ ' + t("suggested_for_you") + '</div>' : "") +
        '<div class="stack" id="suggList" style="padding:8px 16px 0">' + suggListHtml(oid) + '</div>' +
        '<div id="cartZone">' + cartSection(oid) + '</div>' +
        '<div style="height:30px"></div>' +
      '</div>' +
      stickyCartBar(oid);
    render('<div class="screen">' + offlineBanner() + body + '</div>');
    const ss = document.getElementById("suggSearch");
    if (ss) ss.addEventListener("input", e => { S.recSearch = e.target.value; const c = document.getElementById("suggList"); if (c) c.innerHTML = suggListHtml(oid); });
  }

  function confBadge(c) {
    const cls = c >= 85 ? "badge--ok" : c >= 70 ? "badge--info" : "badge--warn";
    return '<span class="badge ' + cls + '">' + c + '%</span>';
  }

  // Draft (editable) state for each suggestion before it is added to the cart.
  // Keyed by the ORIGINAL suggested sku so pack swaps keep a stable row.
  function draftFor(oid) {
    if (!S.draftByOutlet[oid]) {
      const map = {};
      recsFor(oid).items.forEach(it => { map[it.skuId] = { sku: it.skuId, qty: it.rec, rec: it.rec }; });
      S.draftByOutlet[oid] = map;
    }
    return S.draftByOutlet[oid];
  }

  function suggListHtml(oid) {
    const recs = recsFor(oid);
    const drafts = draftFor(oid);
    const q = (S.recSearch || "").toLowerCase();
    let items = recs.items;
    if (q) items = items.filter(it => { const d = drafts[it.skuId]; const p = D.PROD_MAP[d ? d.sku : it.skuId]; return (p.label + " " + p.cat).toLowerCase().includes(q); });
    if (!items.length) return recs.items.length ? '<div class="empty-state tiny">🔍</div>' : '';
    return items.map(it => suggRow(oid, it.skuId)).join("");
  }

  // Compact suggested SKU row: name, changeable pack, qty (+/- and typed),
  // an Add button, and a collapsible "See why we recommend this".
  function suggRow(oid, origSku) {
    const drafts = draftFor(oid);
    const d = drafts[origSku];
    const live = I.recForSku(oid, d.sku) || {};
    const p = D.PROD_MAP[d.sku];
    const inCart = cartOf(oid)[d.sku];
    const open = S.expandedWhy.has(origSku);
    const amt = inr(p.price * d.qty);
    const reason =
      '<div class="srow__reason">' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
          '<span class="signal signal--hist">' + t("last_order") + ': ' + (live.usual != null ? live.usual : "—") + '</span>' +
          '<span class="signal signal--peer">' + t("similar_outlets") + ': ~' + (live.peer != null ? live.peer : "—") + '</span>' +
          confBadge(live.confidence || 70) +
        '</div>' +
        '<ul class="reasons">' + (live.reasons || []).map(r => '<li>' + esc(r) + '</li>').join("") + '</ul>' +
        '<div class="signal-tags">' + (live.signals || []).map(s => '<span class="signal signal--' + s.k + '">' + esc(s.l) + '</span>').join("") + '</div>' +
        '<div class="pitch"><div class="pitch__label">🤖 ' + t("why_pitch") + '</div><div class="pitch__text">' + esc(live.pitch || "") + '</div></div>' +
      '</div>';
    return '<div class="card srow">' +
      '<div class="srow__top"><div class="srow__ic">' + p.emoji + '</div>' +
        '<div style="flex:1;min-width:0"><div class="srow__nm">' + esc(p.brand) + '</div>' +
          '<button class="srow__pk" data-act="sugg-pack" data-sugg="' + origSku + '">' + esc(p.pack) + ' ▾</button>' +
          '<div class="srow__amt">' + t("suggested_qty") + ' ' + d.rec + ' · ' + amt + '</div></div>' +
        '<div style="text-align:right">' + confBadge(live.confidence || 70) + '</div>' +
      '</div>' +
      '<div class="srow__ctrls">' + suggStepper(origSku, d.qty) +
        (inCart
          ? '<button class="btn btn--ok btn--sm" style="flex:1" data-act="add-sugg" data-sugg="' + origSku + '">✓ ' + t("added") + ' (' + inCart.qty + ')</button>'
          : '<button class="btn btn--primary btn--sm" style="flex:1" data-act="add-sugg" data-sugg="' + origSku + '">＋ ' + t("add_this") + '</button>') +
      '</div>' +
      '<div class="srow__why" data-act="toggle-why" data-sugg="' + origSku + '">' + (open ? "▾ " + t("hide_why") : "▸ " + t("see_why")) + '</div>' +
      (open ? reason : "") +
    '</div>';
  }

  function suggStepper(origSku, qty) {
    return '<div class="stepper">' +
      '<button data-act="sdec" data-sugg="' + origSku + '">−</button>' +
      '<input inputmode="numeric" value="' + qty + '" data-suggqty="' + origSku + '" />' +
      '<button data-act="sinc" data-sugg="' + origSku + '">+</button></div>';
  }

  function stepper(sku, qty) {
    return '<div class="stepper" data-stepper="' + sku + '">' +
      '<button data-act="dec" data-sku="' + sku + '">−</button>' +
      '<input inputmode="numeric" value="' + qty + '" data-qtyinput="' + sku + '" />' +
      '<button data-act="inc" data-sku="' + sku + '">+</button></div>';
  }

  function cartSection(oid) {
    const items = cartItems(oid);
    if (!items.length) return '<div class="empty-state" style="padding:24px"><div class="empty-state__ic">🛒</div>' +
      '<div style="font-weight:600;margin-top:8px">' + t("no_items_yet") + '</div>' +
      '<div class="tiny">' + t("tap_add_hint") + '</div></div>';
    return '<div class="section-title" style="padding:16px 16px 0">🛒 ' + t("in_this_order") + ' (' + items.length + ')</div>' +
      '<div class="tiny muted" style="padding:2px 16px 8px">' + t("modify_hint") + '</div>' +
      '<div class="card" style="margin:0 16px">' + items.map(ci => cartLine(oid, ci)).join("") + '</div>';
  }

  function cartLine(oid, ci) {
    const p = D.PROD_MAP[ci.sku];
    const rec = ci.rec ? ' · ' + t("recommended") + ' ' + ci.rec : "";
    return '<div class="cartline">' +
      '<div style="flex:1"><div class="cartline__name">' + esc(p.brand) + '</div>' +
        '<button class="cartline__pack" data-act="change-pack" data-sku="' + ci.sku + '">' + esc(p.pack) + ' ▾</button>' +
        '<div class="cartline__sub">' + inr(p.price * ci.qty) + rec + '</div></div>' +
      stepper(ci.sku, ci.qty) +
      '<button class="sheet__x" data-act="remove-cart" data-sku="' + ci.sku + '" aria-label="remove">✕</button>' +
      '</div>';
  }

  function stickyCartBar(oid) {
    const items = cartItems(oid);
    const totalUnits = items.reduce((s, i) => s + i.qty, 0);
    const totalAmt = items.reduce((s, i) => s + i.qty * D.PROD_MAP[i.sku].price, 0);
    return '<div class="sticky-bar"><div class="grow"><div style="font-weight:800;font-size:17px">' + inr(totalAmt) + '</div>' +
      '<div class="tiny muted">' + items.length + ' ' + t("items") + ' · ' + totalUnits + ' ' + t("units") + '</div></div>' +
      '<button class="btn btn--primary" style="width:auto;padding:0 22px" data-act="review" ' + (items.length ? "" : "disabled") + '>' + t("review_order") + ' ›</button></div>';
  }

  /* ---- Catalog (add another product) ---- */
  function openCatalog() {
    const brands = D.BRANDS;
    const chips = brands.map(b => '<button class="chip' + (S.catalogBrand === b ? " on" : "") + '" data-catbrand="' + esc(b) + '">' + esc(b) + '</button>').join("");
    openSheet(t("add_product"),
      '<div class="search" style="margin-bottom:10px"><span>🔎</span><input id="catSearch" placeholder="' + t("search_catalog") + '" /></div>' +
      '<div class="chips" style="padding:0 0 10px">' + '<button class="chip' + (!S.catalogBrand ? " on" : "") + '" data-catbrand="">' + t("filter_all") + '</button>' + chips + '</div>' +
      '<div id="catList">' + catalogList("") + '</div>');
    const inp = document.getElementById("catSearch");
    if (inp) inp.addEventListener("input", e => { document.getElementById("catList").innerHTML = catalogList(e.target.value); });
  }
  function catalogList(q) {
    q = (q || "").toLowerCase();
    let list = D.PRODUCTS;
    if (S.catalogBrand) list = list.filter(p => p.brand === S.catalogBrand);
    if (q) list = list.filter(p => p.search.includes(q));
    if (!list.length) return '<div class="empty-state"><div class="empty-state__ic">🔍</div><div>No products</div></div>';
    const oid = S.outletId;
    return list.map(p => {
      const inCart = cartOf(oid)[p.id];
      return '<div class="prodrow"><div class="prodrow__ic" style="background:#fff5f4">' + p.emoji + '</div>' +
        '<div style="flex:1"><div style="font-weight:600">' + esc(p.label) + '</div>' +
          '<div class="tiny muted">' + esc(p.cat) + ' · ' + inr(p.price) + '</div></div>' +
        (inCart ? '<span class="badge badge--ok">✓ ' + inCart.qty + '</span>' : '') +
        '<button class="btn btn--dark btn--sm" data-act="cat-qty" data-sku="' + p.id + '">＋ ' + t("add_to_order") + '</button>' +
        '</div>';
    }).join("");
  }

  // Add-with-quantity sheet (asks quantity, prefilled from similar-outlet
  // benchmark when we have it) — adds to the PURCHASE cart.
  function openAddQty(sku) {
    const oid = S.outletId;
    const p = D.PROD_MAP[sku];
    const live = I.recForSku(oid, sku) || { rec: 1, peer: null, usual: null, confidence: 70, reasons: [], signals: [] };
    const existing = cartOf(oid)[sku];
    const startQty = existing ? existing.qty : (live.rec || 1);
    const reasons = (live.reasons || []).map(r => '<li>' + esc(r) + '</li>').join("");
    const signals = (live.signals || []).map(s => '<span class="signal signal--' + s.k + '">' + esc(s.l) + '</span>').join("");
    openSheet(t("set_qty_add"),
      '<div class="prodrow" style="border:none"><div class="prodrow__ic" style="background:#fff5f4">' + p.emoji + '</div>' +
        '<div style="flex:1"><div style="font-weight:700">' + esc(p.label) + '</div>' +
          '<div class="tiny muted">' + esc(p.cat) + ' · ' + inr(p.price) + '</div></div>' + confBadge(live.confidence || 70) + '</div>' +
      // Explain WHY this quantity is suggested (so the prefill is never a mystery)
      '<div class="card pad" style="background:#fff5f4;box-shadow:none;margin-top:8px">' +
        '<div class="spread"><span class="section-title" style="margin:0">' + t("suggested_qty") + '</span>' +
          '<span style="font-weight:800;font-size:20px;color:var(--brand)">' + (live.rec || 1) + '</span></div>' +
        (reasons ? '<ul class="reasons" style="margin-top:8px">' + reasons + '</ul>' : "") +
        (signals ? '<div class="signal-tags">' + signals + '</div>' : "") +
      '</div>' +
      '<div class="spread" style="margin-top:16px"><div style="font-weight:600">' + t("quantity") + '</div>' +
        '<div class="stepper"><button data-act="aq-dec">−</button>' +
        '<input inputmode="numeric" id="addQty" value="' + startQty + '" style="width:60px" /><button data-act="aq-inc">+</button></div></div>' +
      '<div style="height:18px"></div>' +
      '<button class="btn btn--primary" data-act="confirm-add-qty" data-sku="' + sku + '">＋ ' + t("add_to_order") + '</button>');
  }

  /* ---- Change pack size (works for suggestions and cart lines) ---- */
  function openPackChange(sku, mode, origSku) {
    const cur = D.PROD_MAP[sku];
    const variants = D.PRODUCTS.filter(p => p.brand === cur.brand);
    const act = mode === "sugg" ? "pick-pack-sugg" : "pick-pack";
    const extra = mode === "sugg" ? ' data-sugg="' + origSku + '"' : "";
    const rows = variants.map(v =>
      '<button class="prodrow" data-act="' + act + '" data-from="' + sku + '" data-to="' + v.id + '"' + extra + ' style="width:100%;text-align:left">' +
        '<div class="prodrow__ic" style="background:#fff5f4">' + v.emoji + '</div>' +
        '<div style="flex:1"><div style="font-weight:600">' + esc(v.pack) + '</div><div class="tiny muted">' + inr(v.price) + '</div></div>' +
        (v.id === sku ? '<span class="badge badge--info">✓</span>' : '') + '</button>').join("");
    openSheet(t("change_pack") + " · " + cur.brand, rows);
  }

  /* ---- Review & confirm ---- */
  function screenReview(oid) {
    S.screen = "review"; S.outletId = oid;
    const o = D.OUTLETS[oid];
    const items = cartItems(oid);

    let subtotal = 0, freeUnits = 0, totalRec = 0, totalOrd = 0;
    items.forEach(ci => {
      const p = D.PROD_MAP[ci.sku]; subtotal += p.price * ci.qty;
      const sc = I.schemeForSku(ci.sku, o);
      if (sc && sc.buy > 0) freeUnits += Math.floor(ci.qty / sc.buy) * sc.free;
      if (ci.rec) { totalRec += ci.rec; totalOrd += ci.qty; }
    });
    // editable lines (change qty / pack / remove right here)
    const lines = items.length
      ? '<div class="card" style="margin-top:8px">' + items.map(ci => cartLine(oid, ci)).join("") + '</div>'
      : '<div class="empty-state"><div class="empty-state__ic">🛒</div><div>' + t("empty_cart") + '</div></div>';

    const tier = totalRec ? I.achievementTier(totalRec, totalOrd) : null;
    const tierColor = tier ? (tier.key === "excellent" ? "var(--ok)" : tier.key === "good" ? "var(--info)" : tier.key === "average" ? "var(--warn)" : "var(--risk)") : "";

    const body =
      '<div class="appbar"><button class="appbar__back" data-act="back-reorder" data-outlet="' + oid + '">‹</button>' +
        '<div class="appbar__title">' + t("review_confirm") + '</div></div>' +
      '<div class="scroll"><div style="padding:14px 16px">' +
        '<div class="spread"><div class="section-title">' + t("order_summary") + ' · ' + items.length + ' ' + t("items") + '</div>' +
          '<button class="btn btn--ghost btn--sm" data-act="open-catalog">＋ ' + t("add_product") + '</button></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + t("modify_hint") + '</div>' +
        lines +
        '<div class="card pad" style="margin-top:12px">' +
          '<div class="spread"><span class="muted">' + t("subtotal") + '</span><span style="font-weight:700">' + inr(subtotal) + '</span></div>' +
          (freeUnits ? '<div class="spread" style="margin-top:6px"><span class="muted">' + t("scheme_benefit") + '</span><span style="font-weight:700;color:var(--ok)">+' + freeUnits + ' ' + t("free_units") + '</span></div>' : "") +
          '<div class="spread" style="margin-top:10px;font-size:18px"><span style="font-weight:700">' + t("total") + '</span><span style="font-weight:800">' + inr(subtotal) + '</span></div>' +
        '</div>' +
        (tier ? '<div class="card pad" style="margin-top:12px;border-left:4px solid ' + tierColor + '">' +
          '<div class="spread"><div><div class="section-title">' + t("achievement") + '</div>' +
            '<div style="font-weight:800;font-size:18px;color:' + tierColor + ';margin-top:4px">' + t(tier.key) + ' · ' + tier.pct + '%</div></div>' +
            '<div style="font-size:30px">' + (tier.key === "excellent" ? "🏆" : tier.key === "good" ? "👍" : "📈") + '</div></div>' +
          '<div class="tiny muted" style="margin-top:6px">' + t("rec_vs_ordered") + ': ' + totalRec + ' → ' + totalOrd + '</div></div>' : "") +
      '</div></div>' +
      '<div class="sticky-bar"><button class="btn btn--primary" data-act="confirm" data-outlet="' + oid + '">' + t("confirm_submit") + '</button></div>';
    render('<div class="screen">' + offlineBanner() + body + '</div>');
  }

  /* ---- Lost demand (2-tap survey, with multi-select pack sizes) ---- */
  const COMP_PACKS = ["200ml", "250ml", "300ml", "500ml", "600ml", "750ml", "1L", "1.25L", "2L"];
  function packsForProduct(product) {
    const own = [...new Set(D.PRODUCTS.filter(p => p.brand === product).map(p => p.pack))];
    return own.length ? own : COMP_PACKS;
  }

  function screenLostDemand(oid) {
    S.screen = "lost"; S.outletId = oid;
    const body =
      '<div class="appbar"><div class="appbar__title">' + t("tab_route") + '</div></div>' +
      '<div class="scroll"><div style="padding:18px 16px">' +
        '<div class="card pad"><div style="font-weight:700;font-size:16px">' + t("lost_demand_q") + '</div>' +
          '<div class="row" style="gap:12px;margin-top:16px">' +
            '<button class="btn ' + (S.lostDemand === "yes" ? "btn--primary" : "btn--ghost") + '" data-act="lost-yes">👍 ' + t("yes") + '</button>' +
            '<button class="btn ' + (S.lostDemand === "no" ? "btn--dark" : "btn--ghost") + '" data-act="lost-no">' + t("no") + '</button></div></div>' +
        '<div id="lostExtra"></div>' +
        '<div class="card pad" style="margin-top:14px"><div class="section-title">📝 ' + t("add_visit_note") + '</div>' +
          '<textarea class="input input--light" id="visitNote" rows="3" style="margin-top:8px;resize:none" placeholder="' + t("visit_note_ph") + '">' + esc(S.visitNote) + '</textarea>' +
          '<div id="noteParse" class="tiny muted" style="margin-top:8px"></div></div>' +
      '</div></div>' +
      '<div class="sticky-bar"><button class="btn btn--ghost" style="width:auto;padding:0 18px" data-act="finish-order" data-outlet="' + oid + '">' + t("skip") + '</button>' +
        '<button class="btn btn--primary" data-act="finish-order" data-outlet="' + oid + '">' + t("save_continue") + '</button></div>';
    render('<div class="screen">' + offlineBanner() + body + '</div>');
    if (S.lostDemand === "yes") renderLostExtra();
    const note = document.getElementById("visitNote");
    if (note) note.addEventListener("input", e => {
      S.visitNote = e.target.value;
      const parsed = I.parseVisitNote(e.target.value);
      const out = document.getElementById("noteParse");
      if (parsed && (parsed.competitor || parsed.weather || parsed.demandShift)) {
        out.innerHTML = '🧠 Detected: ' +
          [parsed.competitor && ("Competitor " + parsed.competitor), parsed.weather && "Weather", "Risk " + parsed.risk].filter(Boolean).join(" · ");
      } else out.innerHTML = "";
    });
  }

  function renderLostExtra() {
    const ex = document.getElementById("lostExtra"); if (!ex) return;
    const list = S.lostItems.map((it, idx) =>
      '<div class="cartline" style="align-items:flex-start">' +
        '<div style="flex:1"><div class="cartline__name">' + (it.isComp ? "🥊 " : "🥤 ") + esc(it.product) + '</div>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' +
            it.packs.map(pk => '<span class="badge badge--ink">' + esc(pk) + '</span>').join("") + '</div></div>' +
        '<button class="sheet__x" data-act="lost-remove" data-idx="' + idx + '">✕</button></div>').join("");
    ex.innerHTML = '<div class="card pad" style="margin-top:14px">' +
      '<div class="section-title">' + t("select_product") + '</div>' +
      (list ? '<div class="card" style="margin-top:8px;box-shadow:none;border-color:var(--line)">' + list + '</div>' : "") +
      '<button class="btn btn--ghost" style="margin-top:12px" data-act="lost-add-product">＋ ' + t("add_lost") + '</button>' +
      '</div>';
  }

  function lostProductSheet() {
    const prods = D.LOST_DEMAND_PRODUCTS.map(p =>
      '<button class="prodrow" data-act="pick-lost" data-p="' + esc(p) + '" style="width:100%;text-align:left">' +
        '<div class="prodrow__ic" style="background:#f0f1f3">' + (p === "Competitor Product" ? "🥊" : "🥤") + '</div>' +
        '<div style="flex:1;font-weight:600">' + (p === "Competitor Product" ? t("competitor_product") : esc(p)) + '</div>' +
        '<span class="list-item__chev">›</span></button>').join("");
    openSheet(t("select_product"), prods);
  }
  function competitorSheet() {
    function rows(q) {
      return D.COMPETITOR_BRANDS.filter(c => !q || c.toLowerCase().includes(q)).map(c =>
        '<button class="prodrow" data-act="pick-comp" data-c="' + esc(c) + '" style="width:100%;text-align:left">' +
        '<div class="prodrow__ic" style="background:#fdecec">🥊</div><div style="flex:1;font-weight:600">' + esc(c) + '</div>' +
        '<span class="list-item__chev">›</span></button>').join("");
    }
    openSheet(t("search_competitor"),
      '<div class="search" style="margin-bottom:10px"><span>🔎</span><input id="compSearch" placeholder="' + t("search_competitor") + '" /></div>' +
      '<div id="compList">' + rows("") + '</div>');
    const inp = document.getElementById("compSearch");
    if (inp) inp.addEventListener("input", e => { document.getElementById("compList").innerHTML = rows(e.target.value.toLowerCase()); });
  }

  // Multi-select pack-size sheet for the chosen lost-demand product
  function lostPackSheet(product, isComp) {
    S.lostDraft = { product, isComp, packs: new Set() };
    openSheet((isComp ? "🥊 " : "🥤 ") + product,
      '<div class="tiny muted" style="margin-bottom:10px">' + t("which_sizes") + '</div>' +
      '<div id="lostPackList">' + lostPackListHtml() + '</div>' +
      '<div style="height:14px"></div>' +
      '<button class="btn btn--primary" data-act="lostpack-done">' + t("done") + '</button>');
  }
  function lostPackListHtml() {
    const d = S.lostDraft; if (!d) return "";
    return packsForProduct(d.product).map(pk => {
      const on = d.packs.has(pk);
      return '<button class="prodrow" data-act="lostpack-toggle" data-pack="' + esc(pk) + '" style="width:100%;text-align:left">' +
        '<div class="prodrow__ic" style="background:' + (on ? "#e7f4ed" : "#f0f1f3") + '">' + (on ? "✓" : "🥤") + '</div>' +
        '<div style="flex:1;font-weight:600">' + esc(pk) + '</div>' +
        '<span class="badge ' + (on ? "badge--ok" : "badge--ink") + '">' + (on ? t("done") : t("sizes")) + '</span></button>';
    }).join("");
  }

  /* ---- Confirmation ---- */
  function screenConfirm(oid) {
    S.screen = "confirm";
    const o = D.OUTLETS[oid];
    const c = S.lastConfirm || {};
    const prev = o.recHistory[1] ? o.recHistory[1].ordered : Math.max(8, c.ordered - 4);
    const body =
      '<div class="scroll"><div style="padding:40px 24px;text-align:center">' +
        '<div class="confetti-burst">🎉</div>' +
        '<h1 style="font-size:24px;margin:14px 0 4px">' + t("order_placed") + '</h1>' +
        '<div class="muted">' + t("order_id") + ': #GT' + Math.floor(Math.random() * 90000 + 10000) + '</div>' +
        '<div class="card pad" style="margin-top:22px;text-align:left">' +
          '<div class="section-title">🏆 ' + t("you_pushed") + '</div>' +
          '<div style="font-weight:700;margin-top:8px">' + t("uplift_msg", { a: prev, b: c.ordered || prev }) + '</div>' +
          '<div class="bar" style="margin-top:12px"><div class="bar__fill" style="width:' + Math.min(100, c.pct || 80) + '%"></div></div>' +
          '<div class="tiny muted" style="margin-top:8px">' + t("rec_was", { r: c.rec || "—", o: c.ordered || "—" }) + ' · ' + (c.tierKey ? t(c.tierKey) : "") + '</div>' +
        '</div>' +
        '<div style="height:20px"></div>' +
        '<button class="btn btn--primary" data-act="back-route">' + t("back_to_route") + '</button>' +
      '</div></div>';
    render('<div class="screen">' + offlineBanner() + body + '</div>');
  }

  /* ---- Orders tab (history) ---- */
  function screenOrders() {
    S.screen = "main"; S.tab = "orders";
    const rows = D.ROUTE.slice(0, 8).map((k, i) => {
      const o = D.OUTLETS[k];
      const amt = o.aov + (i * 350);
      return '<div class="list-item" data-outlet="' + k + '"><div class="list-item__ic">🧾</div>' +
        '<div class="list-item__t"><div style="font-weight:600">' + esc(o.name) + '</div>' +
          '<div class="tiny muted">#GT' + (50231 + i) + ' · ' + (i + 1) + 'd ago · ' + esc(o.area) + '</div></div>' +
        '<div style="text-align:right"><div style="font-weight:700">' + inr(amt) + '</div>' +
          '<div class="tiny" style="color:var(--ok)">' + (i % 3 === 0 ? "✓ " + t("excellent") : t("good")) + '</div></div></div>';
    }).join("");
    const body = '<div class="appbar"><div class="appbar__title">' + t("tab_orders") + '</div></div>' +
      '<div class="scroll">' + rows + '</div>';
    render(shell(body));
  }

  /* ---- Analytics tab ---- */
  function screenAnalytics() {
    S.screen = "main"; S.tab = "analytics";
    if (S.analytics.store) return screenStoreAnalytics(S.analytics.store);
    const A = S.analytics;
    const P = D.PERF[A.time];
    const m = P[A.metric];
    const attain = Math.round((m.achieved / m.target) * 100);
    const fmt = A.metric === "amount" ? inr : (x => x.toLocaleString("en-IN"));
    const toGo = Math.max(0, m.target - m.achieved);

    const timeSeg = seg("anl-time", [["yesterday", t("time_yesterday")], ["week", t("time_week")], ["month", t("time_month")]], A.time);
    const viewSeg = seg("anl-view", [["overall", t("view_overall")], ["store", t("view_store")], ["sku", t("view_sku")]], A.view);
    const metricSeg = seg("anl-metric", [["amount", t("metric_amount")], ["units", t("metric_units")], ["orders", t("metric_orders")]], A.metric);

    let viewBody;
    if (A.view === "store") viewBody = analyticsStoreList(A);
    else if (A.view === "sku") viewBody = analyticsSkuList(A);
    else viewBody = analyticsOverall(P, m, attain, toGo, fmt, A);

    const body =
      '<div class="appbar"><div style="flex:1"><div class="appbar__title">' + t("my_performance") + '</div>' +
        '<div class="appbar__sub">' + esc(D.REP.name) + ' · ' + esc(D.REP.territory) + '</div></div></div>' +
      '<div class="scroll"><div style="padding:14px 16px" class="stack">' +
        timeSeg + viewSeg + metricSeg +
        viewBody +
      '</div></div>';
    render(shell(body));
  }

  function seg(name, opts, cur) {
    return '<div class="seg">' + opts.map(([k, l]) => '<button class="' + (cur === k ? "on" : "") + '" data-seg="' + name + '" data-val="' + k + '">' + esc(l) + '</button>').join("") + '</div>';
  }
  // attainment colour: green ≥85, yellow 50–84, red <50
  function attColor(v) { return v >= 85 ? "var(--ok)" : v >= 50 ? "var(--warn)" : "var(--risk)"; }
  function attBadgeCls(v) { return v >= 85 ? "badge--ok" : v >= 50 ? "badge--warn" : "badge--risk"; }

  function analyticsOverall(P, m, attain, toGo, fmt, A) {
    const series = P.series || [];
    const labels = A.time === "month" ? ["W1", "W2", "W3", "W4"] : ["M", "T", "W", "T", "F", "S", "S"];
    const title = A.time === "month" ? t("time_month") : A.time === "yesterday" ? t("time_yesterday") : t("time_week");
    const bars = series.length ? '<div class="card pad">' +
      '<div class="spread"><div class="section-title">📊 ' + title + ' · ' + t("attainment") + '</div></div>' +
      '<div class="minibars">' +
        '<div class="minibars__base" style="bottom:85%"><span>85%</span></div>' +
        '<div class="minibars__base" style="bottom:50%"><span>50%</span></div>' +
        series.map((v, i) => '<div class="minibars__col">' +
          '<div class="minibars__val" style="color:' + attColor(v) + '">' + v + '%</div>' +
          '<div class="minibars__bar" style="height:' + Math.max(6, v) + '%;background:' + attColor(v) + '"></div>' +
          '<div class="minibars__lbl">' + (labels[i] || "") + '</div></div>').join("") + '</div>' +
      '<div class="att-legend">' +
        '<span><span class="dot" style="background:var(--ok)"></span>' + t("good") + ' ≥85%</span>' +
        '<span><span class="dot" style="background:var(--warn)"></span>50–84%</span>' +
        '<span><span class="dot" style="background:var(--risk)"></span>&lt;50%</span></div>' +
      '</div>' : "";
    return '<div class="card pad"><div class="spread"><div class="section-title">' + t(A.metric === "amount" ? "metric_amount" : A.metric === "units" ? "metric_units" : "metric_orders") + ' · ' + t("attainment") + '</div>' +
        '<span class="badge ' + (attain >= 90 ? "badge--ok" : attain >= 75 ? "badge--info" : "badge--warn") + '">' + attain + '%</span></div>' +
      '<div class="row" style="gap:16px;margin-top:10px">' +
        '<div><div class="kpi__v">' + fmt(m.achieved) + '</div><div class="kpi__l">' + t("achieved") + '</div></div>' +
        '<div><div class="kpi__v" style="color:var(--ink-3)">' + fmt(m.target) + '</div><div class="kpi__l">' + t("target") + '</div></div></div>' +
      '<div class="bar" style="margin-top:12px"><div class="bar__fill" style="width:' + Math.min(100, attain) + '%"></div></div>' +
      '<div class="tiny muted" style="margin-top:8px">' + fmt(toGo) + ' ' + t("to_go") + '</div></div>' +
      bars +
      '<div class="kpi-grid">' +
        kpi(t("conversion_rate"), P.conversion + "%", "up") +
        kpi(t("opp_captured"), P.oppCaptured + "%", "up") +
        kpi(t("value_converted"), inr(P.valueConverted), "up") +
        kpi(t("seasonal_score"), (P.score || "—"), P.tier ? t(P.tier.toLowerCase().replace(" ", "_")) : "") +
      '</div>' +
      scoreCard() +
      trendCard() +
      leaderboardCard();
  }

  function kpi(label, val, delta) {
    return '<div class="kpi"><div class="kpi__v">' + esc(val) + '</div><div class="kpi__l">' + esc(label) + '</div>' +
      (delta ? '<div class="kpi__delta ' + (delta === "up" ? "up" : "") + '">' + (delta === "up" ? "▲ " : "") + (delta !== "up" ? esc(delta) : "vs last") + '</div>' : "") + '</div>';
  }

  function scoreCard() {
    const d = D.PERF.yesterday, w = D.PERF.week, m = D.PERF.month;
    function s(lbl, v, tier) { return '<div style="flex:1;text-align:center"><div style="font-size:22px;font-weight:800">' + v + '</div><div class="tiny muted">' + lbl + '</div><div class="tiny" style="color:var(--ok)">' + tier + '</div></div>'; }
    return '<div class="card pad"><div class="section-title">⭐ ' + t("my_performance") + '</div>' +
      '<div class="row" style="margin-top:10px">' + s(t("daily_score"), d.score, t(d.tier.toLowerCase())) + s(t("weekly_score"), w.score, t(w.tier.toLowerCase())) + s(t("seasonal_score"), m.score, t(m.tier.toLowerCase())) + '</div></div>';
  }

  function trendCard() {
    const T = D.TREND_INSIGHTS;
    function row(b, c) { return '<div class="trend-row"><span>' + esc(b) + '</span><span class="badge ' + (c >= 0 ? "badge--ok" : "badge--risk") + '">' + (c >= 0 ? "+" : "") + c + '%</span></div>'; }
    return '<div class="card pad"><div class="section-title">📈 ' + t("trend_insights") + '</div>' +
      '<div class="tiny muted" style="margin:8px 0 2px">' + t("top_growing") + '</div>' + T.growing.map(x => row(x.brand, x.change)).join("") +
      '<div class="tiny muted" style="margin:10px 0 2px">' + t("top_declining") + '</div>' + T.declining.map(x => row(x.brand, x.change)).join("") +
      '<div class="tiny muted" style="margin:10px 0 2px">' + t("emerging_competitors") + '</div>' + T.emergingCompetitors.map(x => row(x.brand, x.change)).join("") +
      '</div>';
  }

  function leaderboardCard() {
    const badgeMap = { seasonal_champion: "🏅", growth_driver: "🚀", availability_hero: "🛡️" };
    const rows = D.LEADERBOARD.map(r =>
      '<div class="lb-row' + (r.me ? " me" : "") + '"><div class="lb-rank' + (r.rank === 1 ? " gold" : "") + '">' + r.rank + '</div>' +
        '<div style="flex:1"><div style="font-weight:600">' + esc(r.name) + (r.me ? " (You)" : "") + '</div>' +
          '<div class="tiny muted">' + esc(r.territory) + ' · ' + r.conversion + '% ' + t("accepted") + '</div></div>' +
        '<div style="text-align:right"><div style="font-weight:700">' + r.attain + '%</div>' +
          (r.badges ? '<div class="tiny">' + r.badges.map(b => badgeMap[b] || "").join("") + '</div>' : "") + '</div></div>').join("");
    const myBadges = D.PERF.badges.map(b => '<span class="badge badge--warn">' + (badgeMap[b] || "") + " " + t(b) + '</span>').join(" ");
    return '<div class="card"><div class="pad" style="padding-bottom:6px"><div class="spread"><div class="section-title">🏆 ' + t("leaderboard") + '</div>' +
      '<span class="badge badge--info">' + (D.PERF.week.rank) + '</span></div>' +
      '<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">' + myBadges + '</div></div>' + rows + '</div>';
  }

  const SKU_CATS = ["Sparkling", "Juice", "Water", "Energy", "Hydration"];
  function filterBar(chips, sortLabel) {
    return '<div class="fbar">' +
      '<div class="fchips">' + chips + '</div>' +
      '<button class="fbar__sort" data-act="anl-sort">⇅ ' + esc(sortLabel) + '</button></div>';
  }
  function fchip(attr, val, label, cur) {
    return '<button class="chip' + (cur === val ? " on" : "") + '" data-' + attr + '="' + esc(val) + '">' + esc(label) + '</button>';
  }

  function analyticsStoreList(A) {
    const areas = ["all", "Kothrud", "Warje", "Bavdhan", "Pashan"];
    const chips = areas.map(a => fchip("anl-area", a, a === "all" ? t("filter_all") : a, A.area)).join("");
    let keys = D.ROUTE.filter(k => A.area === "all" || D.OUTLETS[k].area === A.area);
    const fmt = A.metric === "amount" ? inr : (x => x.toLocaleString("en-IN"));
    const data = keys.map(k => { const sp = D.storePerf(k); const m = sp[A.metric]; return { k, sp, m, at: Math.round((m.achieved / m.target) * 100) }; });
    const sorters = { attain: (a, b) => b.at - a.at, amount: (a, b) => b.sp.amount.achieved - a.sp.amount.achieved, units: (a, b) => b.sp.units.achieved - a.sp.units.achieved };
    data.sort(sorters[A.sort] || sorters.attain);
    const rows = data.map(({ k, m, at }) => {
      const o = D.OUTLETS[k];
      return '<div class="card" style="margin-bottom:10px"><div class="outlet" data-store-analytics="' + k + '">' +
        '<div class="outlet__body"><div class="outlet__name">' + esc(o.name) + '</div>' +
          '<div class="tiny muted">' + fmt(m.achieved) + ' / ' + fmt(m.target) + ' ' + t(A.metric === "amount" ? "" : A.metric === "units" ? "units" : "") + ' · ' + esc(o.area) + '</div>' +
          '<div class="bar" style="margin-top:8px"><div class="bar__fill" style="width:' + Math.min(100, at) + '%;background:' + attColor(at) + '"></div></div></div>' +
        '<div class="opp"><span class="badge ' + attBadgeCls(at) + '">' + at + '%</span><div class="list-item__chev">›</div></div></div></div>';
    }).join("");
    return filterBar(chips, t(sortLabelKey(A.sort))) + '<div style="height:10px"></div>' + (rows || '<div class="empty-state tiny">—</div>');
  }

  function analyticsSkuList(A) {
    const chips = ["all"].concat(SKU_CATS).map(c => fchip("anl-cat", c, c === "all" ? t("filter_all") : c, A.cat)).join("");
    // aggregate real SKUs across the route: units target/achieved, amount, # orders
    const agg = {};
    D.ROUTE.forEach(k => D.storePerf(k).skuLines.forEach(l => {
      const p = D.PROD_MAP[l.sid]; if (!p) return;
      const a = agg[l.sid] = agg[l.sid] || { p, target: 0, achieved: 0, orders: 0 };
      a.target += l.target; a.achieved += l.achieved; a.orders += 1;
    }));
    let rows = Object.values(agg);
    if (A.cat !== "all") rows = rows.filter(r => r.p.cat === A.cat);
    const sorters = {
      attain: (a, b) => (b.achieved / b.target) - (a.achieved / a.target),
      units: (a, b) => b.achieved - a.achieved,
      amount: (a, b) => b.achieved * b.p.price - a.achieved * a.p.price,
      orders: (a, b) => b.orders - a.orders,
    };
    rows.sort(sorters[A.sort] || sorters.attain);
    const cards = rows.map(r => {
      const at = Math.round((r.achieved / r.target) * 100);
      return '<div class="card skucard">' +
        '<div class="skucard__top"><div class="skucard__ic">' + r.p.emoji + '</div>' +
          '<div style="flex:1;min-width:0"><div class="skucard__nm">' + esc(r.p.brand) + '</div>' +
            '<div class="skucard__sub">' + esc(r.p.pack) + ' · ' + esc(r.p.cat) + '</div></div>' +
          '<span class="badge ' + attBadgeCls(at) + '">' + at + '%</span></div>' +
        '<div class="skucard__metrics">' +
          '<div class="skucard__metric muted">' + t("metric_units") + '<b>' + r.achieved + ' / ' + r.target + '</b></div>' +
          '<div class="skucard__metric muted">' + t("metric_amount") + '<b>' + inr(r.achieved * r.p.price) + '</b></div>' +
          '<div class="skucard__metric muted">' + t("metric_orders") + '<b>' + r.orders + '</b></div>' +
        '</div>' +
        '<div class="bar" style="margin-top:10px"><div class="bar__fill" style="width:' + Math.min(100, at) + '%;background:' + attColor(at) + '"></div></div></div>';
    }).join("");
    return filterBar(chips, t(sortLabelKey(A.sort))) + '<div style="height:10px"></div>' + (cards || '<div class="empty-state tiny">—</div>');
  }

  function sortLabelKey(s) { return s === "amount" ? "metric_amount" : s === "units" ? "metric_units" : s === "orders" ? "metric_orders" : "attainment"; }
  function openSortSheet() {
    const opts = S.analytics.view === "sku"
      ? [["attain", t("attainment")], ["units", t("metric_units")], ["amount", t("metric_amount")], ["orders", t("metric_orders")]]
      : [["attain", t("attainment")], ["amount", t("metric_amount")], ["units", t("metric_units")]];
    openSheet(t("sort_by"), opts.map(([k, l]) =>
      '<button class="list-item" data-act="anl-setsort" data-val="' + k + '" style="width:100%;border-radius:0">' +
        '<div class="list-item__t" style="font-weight:600">' + esc(l) + '</div>' + (S.analytics.sort === k ? '<span class="badge badge--info">✓</span>' : "") + '</button>').join(""));
  }

  function screenStoreAnalytics(oid) {
    const o = D.OUTLETS[oid]; const sp = D.storePerf(oid);
    const skuRows = sp.skuLines.map(l => {
      const at = Math.round((l.achieved / l.target) * 100);
      return '<div class="card pad" style="margin-bottom:10px"><div class="spread"><div style="font-weight:600">' + esc(l.name) + '</div>' +
        '<span class="badge ' + (at >= 90 ? "badge--ok" : at >= 70 ? "badge--info" : "badge--warn") + '">' + at + '%</span></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + l.achieved + ' / ' + l.target + ' ' + t("units") + '</div>' +
        '<div class="bar" style="margin-top:8px"><div class="bar__fill" style="width:' + Math.min(100, at) + '%"></div></div></div>';
    }).join("");
    const body =
      '<div class="appbar"><button class="appbar__back" data-act="back-analytics">‹</button>' +
        '<div style="flex:1"><div class="appbar__title">' + esc(o.name) + '</div><div class="appbar__sub">' + t("store_detail") + '</div></div></div>' +
      '<div class="scroll"><div style="padding:14px 16px" class="stack">' +
        '<div class="kpi-grid">' +
          kpi(t("metric_amount"), inr(sp.amount.achieved), "up") +
          kpi(t("metric_units"), sp.units.achieved + "/" + sp.units.target, "") +
          kpi(t("metric_orders"), sp.orders.achieved + "/" + sp.orders.target, "") +
          kpi(t("attainment"), sp.attain + "%", "") +
        '</div>' +
        '<div class="section-title">' + t("sku_targets") + '</div>' + skuRows +
      '</div></div>';
    render(shell(body));
  }

  /* ---- Profile ---- */
  function screenProfile() {
    S.screen = "main"; S.tab = "profile";
    const r = D.REP;
    const curLang = window.GT_I18N.LANGS.find(l => l.code === window.GT_I18N.getLang());
    const badgeMap = { seasonal_champion: "🏅 " + t("seasonal_champion"), growth_driver: "🚀 " + t("growth_driver"), availability_hero: "🛡️ " + t("availability_hero") };
    const body =
      '<div class="appbar"><div class="appbar__title">' + t("profile") + '</div></div>' +
      '<div class="scroll"><div style="padding:18px 16px" class="stack">' +
        '<div class="card pad"><div class="row" style="gap:14px">' +
          '<div class="auth__logo" style="width:54px;height:54px">' + esc(r.name.split(" ").map(x => x[0]).join("")) + '</div>' +
          '<div><div style="font-weight:800;font-size:18px">' + esc(r.name) + '</div>' +
            '<div class="tiny muted">' + esc(r.phone) + '</div></div></div>' +
          '<div class="row" style="gap:18px;margin-top:14px;flex-wrap:wrap">' +
            '<div><div class="tiny muted">' + t("territory") + '</div><div style="font-weight:700">' + esc(r.territory) + '</div></div>' +
            '<div><div class="tiny muted">' + t("experience") + '</div><div style="font-weight:700">' + r.experience + ' ' + t("years") + '</div></div>' +
            '<div><div class="tiny muted">' + t("monthly_target") + '</div><div style="font-weight:700">' + inr(r.monthlyTarget) + '</div></div></div></div>' +
        '<div class="card pad"><div class="section-title">' + t("badges") + '</div>' +
          '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">' + D.PERF.badges.map(b => '<span class="badge badge--warn">' + (badgeMap[b] || b) + '</span>').join("") + '</div></div>' +
        '<div class="card">' +
          settingRow("🌐", t("change_language"), curLang ? curLang.native : "", "change-lang") +
          settingRow("⚡", t("offline_mode"), S.offline ? "ON" : "OFF", "toggle-offline") +
          settingRow("🚪", t("logout"), "", "logout") +
        '</div>' +
      '</div></div>';
    render(shell(body));
  }
  function settingRow(ic, label, val, act) {
    return '<div class="list-item" data-act="' + act + '"><div class="list-item__ic">' + ic + '</div>' +
      '<div class="list-item__t" style="font-weight:600">' + esc(label) + '</div>' +
      '<div class="tiny muted">' + esc(val) + '</div><div class="list-item__chev">›</div></div>';
  }

  /* ============================================================
     ROUTER + EVENT DELEGATION
     ============================================================ */
  function goTab(tab) {
    S.tab = tab;
    if (tab === "route") screenRoute();
    else if (tab === "outlets") screenOutlets();
    else if (tab === "orders") screenOrders();
    else if (tab === "analytics") screenAnalytics();
    else if (tab === "profile") screenProfile();
  }

  function setQty(oid, sku, qty) {
    qty = Math.max(0, parseInt(qty, 10) || 0);
    const cart = cartOf(oid);
    if (qty === 0) { delete cart[sku]; }
    else if (cart[sku]) { cart[sku].qty = qty; }
    else {
      const r = I.recForSku(oid, sku);
      cart[sku] = { sku, qty, rec: r ? r.rec : 0 };
    }
  }
  // Re-render whichever order screen we're on (reorder or review).
  function refresh() { if (S.screen === "review") screenReview(S.outletId); else screenReorder(S.outletId); }

  document.addEventListener("click", function (e) {
    const target = e.target.closest("[data-act],[data-tab],[data-outlet],[data-route-filter],[data-lang],[data-seg],[data-catbrand],[data-store-analytics],[data-anl-cat],[data-anl-area],[data-close-sheet]");
    if (!target) return;

    // close sheet
    if (target.hasAttribute("data-close-sheet")) { if (e.target === target || target.classList.contains("sheet__x")) closeSheet(); return; }

    // tab nav
    const tab = target.getAttribute("data-tab"); if (tab) { goTab(tab); return; }

    // route filter
    const rf = target.getAttribute("data-route-filter"); if (rf) { S.routeFilter = rf; screenRoute(); return; }

    // language option — apply immediately so the whole screen previews the language
    const lang = target.getAttribute("data-lang"); if (lang) { window.GT_I18N.setLang(lang); screenLanguage(S.langFromProfile); return; }

    // analytics segment
    const segName = target.getAttribute("data-seg");
    if (segName) {
      const val = target.getAttribute("data-val");
      if (segName === "anl-time") S.analytics.time = val;
      if (segName === "anl-view") S.analytics.view = val;
      if (segName === "anl-metric") S.analytics.metric = val;
      S.analytics.store = null; screenAnalytics(); return;
    }
    const sa = target.getAttribute("data-store-analytics"); if (sa) { S.analytics.store = sa; screenAnalytics(); return; }

    // analytics filter/sort (Flipkart-style)
    if (target.hasAttribute("data-anl-cat")) { S.analytics.cat = target.getAttribute("data-anl-cat"); screenAnalytics(); return; }
    if (target.hasAttribute("data-anl-area")) { S.analytics.area = target.getAttribute("data-anl-area"); screenAnalytics(); return; }

    // catalog brand
    if (target.hasAttribute("data-catbrand")) { S.catalogBrand = target.getAttribute("data-catbrand") || null; openCatalog(); return; }

    const act = target.getAttribute("data-act");
    const sku = target.getAttribute("data-sku");
    const oid = target.getAttribute("data-outlet") || S.outletId;

    // open outlet detail from a card (no act)
    if (!act && target.hasAttribute("data-outlet")) { screenOutletDetail(target.getAttribute("data-outlet")); return; }

    switch (act) {
      case "send-otp": { const p = document.getElementById("phone"); S.phone = p ? p.value : ""; screenOtp(); break; }
      case "go-login": screenLogin(); break;
      case "resend": toast("OTP resent"); break;
      case "verify-otp":
        S.loggedIn = true;
        if (S.firstTime) screenLanguage(false);
        else goTab("route");
        break;
      case "confirm-lang":
        localStorage.setItem("gt_lang_chosen", "1"); S.firstTime = false; toast("✓ " + t("language")); goTab("route"); break;
      case "back-profile": screenProfile(); break;
      case "change-lang": screenLanguage(true); break;
      case "toggle-offline": S.offline = !S.offline; screenProfile(); break;
      case "logout": S.loggedIn = false; screenLogin(); break;

      case "sort": {
        openSheet(t("sort_by"),
          [["visit", t("sort_visit")], ["risk", t("sort_risk")], ["revenue", t("sort_revenue")], ["opportunity", t("sort_opportunity")]]
            .map(([k, l]) => '<button class="list-item" data-act="set-sort" data-val="' + k + '" style="width:100%;border-radius:0">' +
              '<div class="list-item__t" style="font-weight:600">' + l + '</div>' + (S.routeSort === k ? '<span class="badge badge--info">✓</span>' : "") + '</button>').join(""));
        break;
      }
      case "set-sort": S.routeSort = target.getAttribute("data-val"); closeSheet(); screenRoute(); break;

      case "back-route": goTab("route"); break;
      case "back-outlet": screenOutletDetail(oid); break;
      case "back-reorder": screenReorder(oid); break;
      case "back-analytics": S.analytics.store = null; screenAnalytics(); break;
      case "anl-sort": openSortSheet(); break;
      case "anl-setsort": S.analytics.sort = target.getAttribute("data-val"); closeSheet(); screenAnalytics(); break;
      case "start-order": S.recSearch = ""; screenReorder(oid); break;

      // ---- Suggestion-row interactions (draft state, before adding) ----
      case "sinc": case "sdec": {
        const og = target.getAttribute("data-sugg"); const d = draftFor(S.outletId)[og];
        d.qty = Math.max(1, d.qty + (act === "sinc" ? 1 : -1));
        const inp = app.querySelector('[data-suggqty="' + og + '"]'); if (inp) inp.value = d.qty;
        if (cartOf(S.outletId)[d.sku]) { setQty(S.outletId, d.sku, d.qty); refresh(); }
        break;
      }
      case "add-sugg": {
        const og = target.getAttribute("data-sugg"); const d = draftFor(S.outletId)[og];
        const inp = app.querySelector('[data-suggqty="' + og + '"]'); if (inp) d.qty = Math.max(1, parseInt(inp.value, 10) || d.qty);
        setQty(S.outletId, d.sku, d.qty); toast("✓ " + t("added")); refresh(); break;
      }
      case "sugg-pack": { const og = target.getAttribute("data-sugg"); const d = draftFor(S.outletId)[og]; openPackChange(d.sku, "sugg", og); break; }
      case "toggle-why": {
        const og = target.getAttribute("data-sugg");
        if (S.expandedWhy.has(og)) S.expandedWhy.delete(og); else S.expandedWhy.add(og);
        const c = document.getElementById("suggList"); if (c) c.innerHTML = suggListHtml(S.outletId); break;
      }
      case "pick-pack-sugg": {
        const og = target.getAttribute("data-sugg"); const to = target.getAttribute("data-to");
        const d = draftFor(S.outletId)[og]; const fromSku = d.sku;
        const ni = I.recForSku(S.outletId, to) || { rec: d.qty };
        // if the old pack was already in cart, move it to the new pack
        const wasInCart = cartOf(S.outletId)[fromSku];
        d.sku = to; d.rec = ni.rec; d.qty = ni.rec;
        if (wasInCart) { setQty(S.outletId, fromSku, 0); setQty(S.outletId, to, d.qty); }
        closeSheet(); refresh(); break;
      }

      // ---- Purchase-cart line interactions ----
      case "remove-cart": setQty(S.outletId, sku, 0); refresh(); break;
      case "inc": { const input = app.querySelector('[data-qtyinput="' + sku + '"]'); if (input) { input.value = (parseInt(input.value, 10) || 0) + 1; setQty(S.outletId, sku, input.value); refresh(); } break; }
      case "dec": { const input = app.querySelector('[data-qtyinput="' + sku + '"]'); if (input) { input.value = Math.max(0, (parseInt(input.value, 10) || 0) - 1); setQty(S.outletId, sku, input.value); refresh(); } break; }
      case "change-pack": openPackChange(sku); break;
      case "pick-pack": {
        const from = target.getAttribute("data-from"), to = target.getAttribute("data-to");
        if (from !== to) { const c = cartOf(S.outletId); const q = c[from] ? c[from].qty : 1; delete c[from]; const r = I.recForSku(S.outletId, to); c[to] = { sku: to, qty: q, rec: r ? r.rec : 0 }; }
        closeSheet(); refresh(); break;
      }

      // ---- Add another product (catalog → quantity → purchase cart) ----
      case "open-catalog": openCatalog(); break;
      case "cat-qty": closeSheet(); openAddQty(sku); break;
      case "aq-inc": { const i = document.getElementById("addQty"); if (i) i.value = (parseInt(i.value, 10) || 0) + 1; break; }
      case "aq-dec": { const i = document.getElementById("addQty"); if (i) i.value = Math.max(1, (parseInt(i.value, 10) || 1) - 1); break; }
      case "confirm-add-qty": { const i = document.getElementById("addQty"); const q = Math.max(1, parseInt(i ? i.value : 1, 10) || 1); setQty(S.outletId, sku, q); closeSheet(); toast("✓ " + t("added")); refresh(); break; }

      case "review": screenReview(S.outletId); break;
      case "confirm": {
        // compute achievement for confirmation (recommended vs actually ordered)
        let tr = 0, to = 0; cartItems(oid).forEach(ci => { if (ci.rec) { tr += ci.rec; to += ci.qty; } });
        const tier = tr ? I.achievementTier(tr, to) : { key: "good", pct: 100 };
        S.lastConfirm = { rec: tr, ordered: to, pct: tier.pct, tierKey: tier.key };
        screenLostDemand(oid); break;
      }
      case "lost-yes": S.lostDemand = "yes"; renderLostExtra(); { const y = app.querySelector('[data-act="lost-yes"]'); if (y) { y.className = "btn btn--primary"; } const nn = app.querySelector('[data-act="lost-no"]'); if (nn) nn.className = "btn btn--ghost"; } break;
      case "lost-no": S.lostDemand = "no"; S.lostItems = []; { const ex = document.getElementById("lostExtra"); if (ex) ex.innerHTML = ""; const y = app.querySelector('[data-act="lost-yes"]'); if (y) y.className = "btn btn--ghost"; const nn = app.querySelector('[data-act="lost-no"]'); if (nn) nn.className = "btn btn--dark"; } toast("✓"); break;
      case "lost-add-product": lostProductSheet(); break;
      case "pick-lost": {
        const p = target.getAttribute("data-p");
        if (p === "Competitor Product") { competitorSheet(); }
        else { lostPackSheet(p, false); }
        break;
      }
      case "pick-comp": { lostPackSheet(target.getAttribute("data-c"), true); break; }
      case "lostpack-toggle": {
        const pk = target.getAttribute("data-pack");
        if (S.lostDraft.packs.has(pk)) S.lostDraft.packs.delete(pk); else S.lostDraft.packs.add(pk);
        const c = document.getElementById("lostPackList"); if (c) c.innerHTML = lostPackListHtml();
        break;
      }
      case "lostpack-done": {
        const d = S.lostDraft;
        if (!d || d.packs.size === 0) { toast(t("no_size_selected")); break; }
        S.lostItems.push({ product: d.product, isComp: d.isComp, packs: [...d.packs] });
        S.lostDraft = null; S.lostDemand = "yes"; closeSheet(); renderLostExtra();
        break;
      }
      case "lost-remove": { S.lostItems.splice(parseInt(target.getAttribute("data-idx"), 10), 1); renderLostExtra(); break; }
      case "finish-order": {
        // clear cart for this outlet, mark visited
        D.VISITED.add(oid); S.cartByOutlet[oid] = {}; S.recsCache[oid] = null; S.draftByOutlet[oid] = null; S.recSearch = "";
        S.lostDemand = null; S.lostItems = []; S.lostDraft = null; S.visitNote = "";
        screenConfirm(oid); break;
      }
    }
  });

  // qty manual input change (typed quantity) — cart lines and suggestion rows
  document.addEventListener("change", function (e) {
    const qi = e.target.closest("[data-qtyinput]");
    if (qi) {
      const sku = qi.getAttribute("data-qtyinput");
      if (cartOf(S.outletId)[sku]) { setQty(S.outletId, sku, qi.value); refresh(); }
      return;
    }
    const sq = e.target.closest("[data-suggqty]");
    if (sq) {
      const og = sq.getAttribute("data-suggqty"); const d = draftFor(S.outletId)[og];
      d.qty = Math.max(1, parseInt(sq.value, 10) || 1); sq.value = d.qty;
      if (cartOf(S.outletId)[d.sku]) { setQty(S.outletId, d.sku, d.qty); refresh(); }
    }
  });

  // OTP auto-advance
  document.addEventListener("input", function (e) {
    const ob = e.target.closest("[data-otp]");
    if (ob && e.target.value) {
      const i = parseInt(ob.getAttribute("data-otp"), 10);
      const next = app.querySelector('[data-otp="' + (i + 1) + '"]');
      if (next) next.focus();
    }
  });

  /* ---------------- demo bar ---------------- */
  document.getElementById("demoBar").addEventListener("click", function (e) {
    const b = e.target.closest("[data-demo]"); if (!b) return;
    const d = b.getAttribute("data-demo");
    S.loggedIn = true; S.firstTime = false;
    if (d === "login") { S.loggedIn = false; screenLogin(); }
    else if (d === "route") goTab("route");
    else if (d === "push") screenOutletDetail("OT003");
    else if (d === "credit") screenOutletDetail("OT004");
    else if (d === "empty") screenOutletDetail("OT024");
    else if (d === "analytics") goTab("analytics");
    else if (d === "offline") { S.offline = !S.offline; b.classList.toggle("on", S.offline); b.textContent = S.offline ? "Online" : "Go offline"; if (S.screen === "main") goTab(S.tab); else if (S.screen === "outlet") screenOutletDetail(S.outletId); }
  });

  /* ---------------- boot ---------------- */
  screenLogin();
})();
