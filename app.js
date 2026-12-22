// MEGAsportz app: the map, the four steps, the workshop.
"use strict";
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FORMCOL = { inv: "#2f7d4f", net: "#7b5ea7", wall: "#a06bb0", str: "#8a5a2b", tgt: "#2f6f9f", cmb: "#c23b2e", race: "#5b6b7a", jdg: "#c0568f", fld: "#a3672f" };
  const FORMNAME = { inv: "Invasion", net: "Net", wall: "Wall", str: "Striking", tgt: "Target", cmb: "Combat", race: "Race", jdg: "Judged", fld: "Measured" };
  const cfg = Object.assign({}, MAPCFG);
  const wp0 = GEO.proj(22, 79);
  const st = { pos: null, posT: null, pos0: null, year: NOW, era: null, popNow: {}, tintCv: null, tintY: null, mode: "space", pins: { space: { x: 0.42, y: 0.36 }, world: { x: wp0[0], y: wp0[1] } }, pin: null, place: null, ll: null, scr: {}, reroll: 0, ov: {}, S: null, rb: null, sim: null, panel: "map", zoom: 1, vx: 0.5, vy: 0.5, picked: null, speed: 1, paused: false, caps: [] };
  let regionCv = null;

  // ---------- state in the address bar ----------
  function readHash() {
    const ym = location.hash.match(/y=(-?\d+)/); if (ym) st.year = Math.max(-1500, Math.min(NOW, +ym[1]));
    const rm = location.hash.match(/r=([\d.]+)/); if (rm) cfg.pool = Math.max(0, Math.min(1, +rm[1]));
    let m = location.hash.match(/w=(-?[\d.]+),(-?[\d.]+),(\d+)/);
    if (m) { st.mode = "world"; const q = GEO.proj(+m[1], +m[2]); st.pins.world = { x: q[0], y: q[1] }; st.reroll = +m[3]; }
    else { m = location.hash.match(/p=([\d.]+),([\d.]+),(\d+)/); if (m) { st.pins.space = { x: Math.min(1, +m[1]), y: Math.min(1, +m[2]) }; st.reroll = +m[3]; } }
    const om = location.hash.match(/o=([\w:,]+)/);
    if (om) om[1].split(",").forEach(q => { const [k, v] = q.split(":"), G = GENE[k]; if (G && v && (G.num ? +v >= 1 && +v <= 18 : G.opts[v])) st.ov[k] = v; });
    st.pin = st.pins[st.mode];
  }
  function writeHash() { history.replaceState(null, "", (st.mode === "world" ? "#w=" + st.ll[0] + "," + st.ll[1] + "," + st.reroll : "#p=" + st.pin.x.toFixed(3) + "," + st.pin.y.toFixed(3) + "," + st.reroll) + (st.year !== NOW ? ";y=" + st.year : "") + (Math.abs(cfg.pool - POOL0) > 0.001 ? ";r=" + cfg.pool.toFixed(3) : "") + (Object.keys(st.ov).length ? ";o=" + Object.keys(st.ov).map(k => k + ":" + st.ov[k]).join(",") : "")); }

  // ---------- time ----------
  function eraFor(Y) { return { year: Y, genes: id => eraOf(id, Y).g, note: (id, k) => eraOf(id, Y).notes[k] || null, pop: id => GEO.popAt(id, Y) }; }
  function posFor(Y) { if (Y === NOW) return st.pos0; return alignTo(layoutMap(cfg, SPORTS.map(s => ({ id: s.id, g: eraOf(s.id, Y).g, parents: s.parents, pop: s.pop }))), st.pos0); }
  function setEra() { st.era = eraFor(st.year); SPORTS.forEach(s => st.popNow[s.id] = GEO.popAt(s.id, st.year)); }
  function relayout() { st.pos0 = layoutMap(cfg); st.pos = st.posT = posFor(st.year); regionCv = null; }
  let tw = 0;
  function tweenTo(target) {
    cancelAnimationFrame(tw); st.posT = target;
    if (st.panel !== "map" || st.mode !== "space") { st.pos = target; regen(); return; }
    const from = st.pos, t0 = performance.now();
    const step = now => {
      const u = Math.min(1, (now - t0) / 550), e = u * u * (3 - 2 * u), p = {};
      for (const id in target) p[id] = [from[id][0] + (target[id][0] - from[id][0]) * e, from[id][1] + (target[id][1] - from[id][1]) * e];
      st.pos = p; drawMap();
      if (u < 1) tw = requestAnimationFrame(step); else { st.pos = target; regionCv = null; regen(); drawMap(); }
    };
    tw = requestAnimationFrame(step);
  }
  let heavyT = 0;
  // Cheap work happens as the slider moves; the map re-layout and the world tint wait until it settles.
  function setYear(Y, settle) {
    if (Y === st.year && !settle) return;
    st.year = Y; setEra(); yearUI(); regen(); drawMap();
    clearTimeout(heavyT); heavyT = setTimeout(() => {
      if (st.mode === "space") tweenTo(posFor(st.year)); else { st.posT = st.pos = posFor(st.year); }
      regionCv = null; if (st.mode === "world") { st.tintCv = GEO.tint(id => FAMILIES[SPORT[id].fam].c, st.year); st.tintY = st.year; } drawMap();
    }, settle ? 0 : 260);
  }
  // ---------- pooling window ----------
  const fmtKm = R => (R >= 1000 ? Math.round(R / 100) * 100 : Math.round(R / 10) * 10).toLocaleString("en-US") + " km";
  const POOLPRE = [[0.08, "Pinpoint", "Tight"], [POOL0, "Default", "Default"], [0.5, "Region", "Neighbourhood"], [0.72, "Continent", "Wide"], [1, "Whole world", "Whole map"]];
  function poolUI() {
    const u = cfg.pool, W = isW(), n = st.S ? st.S.recipe.length : 0;
    let lab;
    if (W) { const R = poolKm(u); lab = R === Infinity ? "Whole world" : R === 0 ? "Pinpoint" : "≈ " + fmtKm(R); }
    else { const sv = poolS(u); lab = sv === Infinity ? "Whole map" : sv < 0.012 ? "Pinpoint" : sv < 0.04 ? "Tight" : sv < 0.12 ? "Neighbourhood" : sv < 0.4 ? "Wide" : "Most of the map"; }
    $("poollabel").textContent = lab;
    const flat = W ? poolKm(u) === Infinity : poolS(u) === Infinity;
    $("poolinfo").textContent = "pooling window · " + n + (n === 1 ? " sport" : " sports") + (W && st.place && st.place.R > 0 && st.place.samples ? " · " + st.place.samples + " land points" : "") + (flat ? " · any can lend to any" : "");
    const sl = $("pool"); if (document.activeElement !== sl) sl.value = Math.round(u * 1000);
    $("poolpre").innerHTML = POOLPRE.map(p => `<button data-u="${p[0]}" class="${Math.abs(p[0] - u) < 0.005 ? "on" : ""}">${esc(W ? p[1] : p[2])}</button>`).join("");
    document.querySelectorAll("#poolpre button").forEach(b => b.onclick = () => setPool(+b.dataset.u, true));
  }
  let poolT = 0;
  function setPool(u, settle) {
    cfg.pool = Math.max(0, Math.min(1, u)); if (cfg.pool > 0.995) cfg.pool = 1;
    regen(); poolUI(); drawMap();
    clearTimeout(poolT); poolT = setTimeout(() => { regionCv = null; drawMap(); }, settle ? 0 : 220);
  }
  let poolRaf = 0, poolV = null;
  $("pool").addEventListener("input", e => { poolV = +e.target.value / 1000; if (!poolRaf) poolRaf = requestAnimationFrame(() => { poolRaf = 0; if (poolV != null) setPool(poolV, false); poolV = null; }); });
  $("pool").addEventListener("change", e => setPool(+e.target.value / 1000, true));
  function yearUI() {
    const Y = st.year, live = SPORTS.filter(s => existsAt(s.id, Y)).length;
    $("yrlabel").textContent = Y === NOW ? "Today" : yearText(Y);
    $("yrinfo").textContent = Y === NOW ? "all " + SPORTS.length + " sports in play" : live + " of the " + SPORTS.length + " being played";
    const sl = $("yr"); if (+sl.value !== Math.round(yearToSlider(Y)) && document.activeElement !== sl) sl.value = Math.round(yearToSlider(Y));
    document.querySelectorAll("#eras button").forEach(b => b.classList.toggle("on", +b.dataset.y === Y));
  }
  function regen() {
    if (st.mode === "world") { const ll = GEO.unproj(st.pin.x, st.pin.y); st.ll = [+ll[0].toFixed(2), +ll[1].toFixed(2)]; st.place = GEO.recipeAt(st.ll[0], st.ll[1], cfg, st.year); st.S = generate(st.ll[0], st.ll[1], st.reroll, st.posT, cfg, st.ov, st.place.recipe, st.era); }
    else st.S = generate(+st.pin.x.toFixed(3), +st.pin.y.toFixed(3), st.reroll, st.posT, cfg, st.ov, null, st.era);
    st.rb = buildRulebook(st.S); st.sim = null; st.caps = []; st.mus = null; if (bandLive && bandLive.piece && st.panel !== "match") stopMusic();
    writeHash(); renderHere(); if (typeof poolUI === "function" && $("poollabel")) poolUI();
    if (st.panel === "rules") renderRules(); if (st.panel === "kit") renderKit(); if (st.panel === "match") { startMatch(); renderAnthem(); } if (st.panel === "shop") renderShop();
  }
  const donorName = d => d === "committee" ? "the rule makers" : d === "you" ? "you, in the workshop" : SPORT[d].name.toLowerCase();
  const donorCol = d => SPORT[d] ? FAMILIES[SPORT[d].fam].c : "#1c2a3a";
  // Ingredient chips: all of them for a small blend; the top few and a count for a wide pool.
  const chipsFor = rec => { const top = rec.slice(0, 8), rest = rec.slice(8); return top.map(t => chip(t.id, Math.round(t.w * 100) + "%")).join("") + (rest.length ? `<span class="chip more">+${rest.length} more · ${Math.round(rest.reduce((a, t) => a + t.w, 0) * 100)}%</span>` : ""); };
  const chip = (id, extra) => `<span class="chip"><i style="background:${donorCol(id)}"></i>${esc(SPORT[id] ? SPORT[id].name : donorName(id))}${extra ? " " + extra : ""}</span>`;

  // ---------- step 1: the map (two views: by rules, or on the globe) ----------
  const map = $("map"), mc = map.getContext("2d");
  const isW = () => st.mode === "world";
  const LEDE = {
    space: "Each dot is a real sport. Close together means their rules are alike, and lines show who borrowed from whom. <b>Tap anywhere to make a new sport</b> out of what is nearby.",
    world: "The same sports, each where it was invented. <b>Tap a place to make a new sport</b> out of what gets played there.",
  };
  function mapSize() { const w = map.clientWidth, h = isW() ? Math.round(w / GEO.ASPECT) : Math.round(Math.min(w * 1.06, window.innerHeight * 0.62)), d = window.devicePixelRatio || 1; map.style.height = h + "px"; map.width = w * d; map.height = h * d; mc.setTransform(d, 0, 0, d, 0, 0); return [w, h]; }
  const toS = (x, y, w, h) => [w / 2 + (x - st.vx) * w * st.zoom, h / 2 + (y - st.vy) * h * st.zoom];
  const toW = (sx, sy, w, h) => [st.vx + (sx - w / 2) / (w * st.zoom), st.vy + (sy - h / 2) / (h * st.zoom)];
  const live = id => existsAt(id, st.year);
  const popV = s => Math.max(0.6, Math.min(5, st.popNow[s.id] || 0));
  const rOf = s => isW() ? (2 + popV(s) * 0.9) * Math.min(2, Math.pow(st.zoom, 0.35)) : (3 + popV(s) * 1.5) * Math.sqrt(st.zoom);
  function buildRegions() {
    const N = 56, cv = document.createElement("canvas"); cv.width = cv.height = N; const c = cv.getContext("2d"), im = c.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = formVotes(blendAt((i + 0.5) / N, (j + 0.5) / N, st.posT, cfg, st.era.pop), st.era.genes); let bf = null, bv = 0; for (const f in v) if (v[f] > bv) { bv = v[f]; bf = f; }
      if (!bf) continue;
      const col = FORMCOL[bf], o = (j * N + i) * 4; im.data[o] = parseInt(col.slice(1, 3), 16); im.data[o + 1] = parseInt(col.slice(3, 5), 16); im.data[o + 2] = parseInt(col.slice(5, 7), 16); im.data[o + 3] = 26 + 46 * Math.max(0, (bv - 0.4) / 0.6);
    }
    c.putImageData(im, 0, 0); regionCv = cv;
  }
  let landPath = null, tintCv = null;
  // The land and its tint change only with size, zoom, view, year or the Regions box, so they are drawn once and reused.
  let backCv = null, backKey = "";
  function worldBack(w, h) {
    const d = window.devicePixelRatio || 1, key = [w, h, d, st.zoom.toFixed(3), st.vx.toFixed(4), st.vy.toFixed(4), $("tRegions").checked, st.tintCv ? st.tintY : "x"].join("|");
    if (backCv && key === backKey) { mc.save(); mc.setTransform(1, 0, 0, 1, 0, 0); mc.drawImage(backCv, 0, 0); mc.restore(); return; }
    const real = mc; backCv = backCv || document.createElement("canvas"); backCv.width = Math.round(w * d); backCv.height = Math.round(h * d);
    const bc = backCv.getContext("2d"); bc.setTransform(d, 0, 0, d, 0, 0);
    drawBack(bc, w, h);
    backKey = [w, h, d, st.zoom.toFixed(3), st.vx.toFixed(4), st.vy.toFixed(4), $("tRegions").checked, st.tintCv ? st.tintY : "x"].join("|");
    real.save(); real.setTransform(1, 0, 0, 1, 0, 0); real.drawImage(backCv, 0, 0); real.restore();
  }
  function drawBack(mc, w, h) {
    if (!landPath) landPath = GEO.landPath();
    mc.fillStyle = "#d9e6ec"; mc.fillRect(0, 0, w, h);
    const k = w * st.zoom / 1000, o = toS(0, 0, w, h);
    mc.save(); mc.translate(o[0], o[1]); mc.scale(k, k);
    mc.fillStyle = "#f6f0df"; mc.fill(landPath, "evenodd");
    if ($("tRegions").checked) { if (!st.tintCv) { st.tintCv = GEO.tint(id => FAMILIES[SPORT[id].fam].c, st.year); st.tintY = st.year; } mc.save(); mc.clip(landPath, "evenodd"); mc.imageSmoothingEnabled = true; mc.imageSmoothingQuality = "high"; mc.drawImage(st.tintCv, 0, 0, 1000, 1000 / GEO.ASPECT); mc.restore(); }
    mc.strokeStyle = "rgba(28,42,58,.45)"; mc.lineWidth = 0.55 / k; mc.lineJoin = "round"; mc.stroke(landPath);
    mc.restore();
  }
  // Where each dot is drawn. On the globe, sports born in the same town are nudged apart so they can all be seen.
  function screenPos(w, h) {
    const SP = {};
    if (!isW()) { SPORTS.forEach(s => SP[s.id] = toS(st.pos[s.id][0], st.pos[s.id][1], w, h)); return SP; }
    const maxD = 4 + 5 * st.zoom, P0 = {}, L = SPORTS.filter(s => live(s.id)), n = L.length;
    L.forEach((s, i) => { const q = GEO.pos[s.id], p = toS(q[0], q[1], w, h); P0[s.id] = p; SP[s.id] = [p[0] + Math.cos(i * 2.4) * 0.6, p[1] + Math.sin(i * 2.4) * 0.6]; });
    for (let it = 0; it < 40; it++) {
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = SP[L[i].id], b = SP[L[j].id], dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 0.01, m = rOf(L[i]) + rOf(L[j]) + 1;
        if (d < m) { const push = (m - d) / 2; a[0] += dx / d * push; a[1] += dy / d * push; b[0] -= dx / d * push; b[1] -= dy / d * push; }
      }
      L.forEach(s => { const p = SP[s.id], o = P0[s.id], dx = p[0] - o[0], dy = p[1] - o[1], d = Math.hypot(dx, dy); if (d > maxD) { p[0] = o[0] + dx / d * maxD; p[1] = o[1] + dy / d * maxD; } });
    }
    return SP;
  }
  function drawMap() {
    const [w, h] = mapSize(); mc.clearRect(0, 0, w, h);
    const z = st.zoom, W = isW(), SP = st.scr = screenPos(w, h), P = id => SP[id];
    if (W) worldBack(w, h);
    else if ($("tRegions").checked) {
      if (!regionCv) buildRegions();
      const a = toS(0, 0, w, h), b = toS(1, 1, w, h); mc.imageSmoothingEnabled = true; mc.imageSmoothingQuality = "high"; mc.drawImage(regionCv, a[0], a[1], b[0] - a[0], b[1] - a[1]);
      const LS = SPORTS.filter(s => live(s.id)), fm = s => st.era.genes(s.id).form;
      const cen = {}; LS.forEach(s => { const f = fm(s), c = cen[f] || (cen[f] = [0, 0, 0]); c[0] += st.pos[s.id][0]; c[1] += st.pos[s.id][1]; c[2]++; });
      const c2 = {}; LS.forEach(s => { const f = fm(s), m = cen[f], q = st.pos[s.id]; if (Math.hypot(q[0] - m[0] / m[2], q[1] - m[1] / m[2]) < 0.22) { const c = c2[f] || (c2[f] = [0, 0, 0]); c[0] += q[0]; c[1] += q[1]; c[2]++; } }); for (const f in c2) cen[f] = c2[f];
      mc.textAlign = "center"; mc.font = "800 " + Math.round(15 * Math.sqrt(z)) + "px 'Avenir Next Condensed','Arial Narrow',sans-serif";
      for (const f in cen) { const p = toS(cen[f][0] / cen[f][2], cen[f][1] / cen[f][2], w, h); mc.fillStyle = FORMCOL[f] + "66"; mc.fillText(FORMNAME[f].toUpperCase().split("").join("\u200a"), p[0], p[1] + 5); }
    }
    if ($("tLines").checked) {
      const ah = W ? 3.5 + Math.min(3.5, z) : 7;
      SPORTS.forEach(s => s.parents.forEach(pid => {
        if (!live(s.id) || !live(pid)) return;
        const a = P(pid), b = P(s.id); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 4) return;
        const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12;
        mc.strokeStyle = FAMILIES[s.fam].c + "aa"; mc.lineWidth = W ? 1.1 : 1.4; mc.beginPath(); mc.moveTo(a[0], a[1]); mc.quadraticCurveTo(mx, my, b[0], b[1]); mc.stroke();
        const ang = Math.atan2(b[1] - my, b[0] - mx), r = rOf(s) + 1.5; mc.fillStyle = FAMILIES[s.fam].c; mc.beginPath(); mc.moveTo(b[0] - Math.cos(ang) * r, b[1] - Math.sin(ang) * r); mc.lineTo(b[0] - Math.cos(ang - 0.4) * (r + ah), b[1] - Math.sin(ang - 0.4) * (r + ah)); mc.lineTo(b[0] - Math.cos(ang + 0.4) * (r + ah), b[1] - Math.sin(ang + 0.4) * (r + ah)); mc.closePath(); mc.fill();
      }));
    }
    // the blend: lines from the pin to its donors
    const pin = toS(st.pin.x, st.pin.y, w, h), rec = st.S ? st.S.recipe : [];
    // the pooling window
    mc.save();
    const whole = W ? poolKm(cfg.pool) === Infinity : poolS(cfg.pool) === Infinity;
    if (whole) { mc.strokeStyle = "rgba(210,69,46,.85)"; mc.lineWidth = 5; mc.setLineDash([10, 6]); mc.strokeRect(3, 3, w - 6, h - 6); }
    else if (W && st.place && st.place.R > 0) {
      const pts = GEO.circle(st.ll[0], st.ll[1], st.place.R).map(q => { const xy = GEO.proj(q[0], q[1]); return toS(xy[0], xy[1], w, h); });
      mc.beginPath(); pts.forEach((p, i) => { if (i && Math.abs(p[0] - pts[i - 1][0]) > w * st.zoom * 0.5) mc.moveTo(p[0], p[1]); else if (i) mc.lineTo(p[0], p[1]); else mc.moveTo(p[0], p[1]); });
      mc.fillStyle = "rgba(210,69,46,.08)"; if (st.place.R < 6000) mc.fill(); mc.strokeStyle = "rgba(210,69,46,.8)"; mc.lineWidth = 2; mc.setLineDash([6, 4]); mc.stroke();
    } else if (!W) {
      const sv = poolS(cfg.pool), rx = sv * w * st.zoom, ry = sv * h * st.zoom;
      if (rx > 6) { mc.beginPath(); mc.ellipse(pin[0], pin[1], rx, ry, 0, 0, 7); mc.fillStyle = "rgba(210,69,46,.07)"; mc.fill(); mc.strokeStyle = "rgba(210,69,46,.7)"; mc.lineWidth = 2; mc.setLineDash([6, 4]); mc.stroke(); }
    }
    mc.restore(); mc.setLineDash([]);
    const lend = st.S ? st.S.adds.map(a => a.from) : [], par = st.S ? st.S.base : null;
    rec.concat(lend.filter(id => !rec.some(t => t.id === id)).map(id => ({ id }))).forEach(t => {
      const p = P(t.id), k = t.id === par ? 2 : lend.includes(t.id) ? 1 : 0; if (!p) return;
      mc.strokeStyle = k ? "#1c2a3a" : "rgba(28,42,58,.22)"; mc.lineWidth = k === 2 ? (W ? 3 : 4.5) : k ? (W ? 2 : 2.6) : 1; mc.setLineDash(k === 2 ? [] : k ? [6, 5] : [2, 4]);
      mc.beginPath(); mc.moveTo(pin[0], pin[1]); mc.lineTo(p[0], p[1]); mc.stroke(); mc.setLineDash([]);
    });
    const inRec = {}; if (par) inRec[par] = 1; lend.forEach(id => inRec[id] = 1);
    const order = SPORTS.slice().sort((a, b) => (inRec[a.id] ? 9 : 0) + a.pop - ((inRec[b.id] ? 9 : 0) + b.pop)), boxes = [];
    // not yet played (or no longer): a ghost on the rules map, nothing on the globe
    if (!W) SPORTS.forEach(s => { if (live(s.id)) return; const p = P(s.id), r = 3 * Math.sqrt(z); mc.setLineDash([2, 2]); mc.strokeStyle = FAMILIES[s.fam].c + "99"; mc.lineWidth = 1.2; mc.beginPath(); mc.arc(p[0], p[1], r, 0, 7); mc.stroke(); mc.setLineDash([]); if (st.picked === s.id) { mc.strokeStyle = "#d2452e"; mc.lineWidth = 2.5; mc.beginPath(); mc.arc(p[0], p[1], r + 4, 0, 7); mc.stroke(); } });
    order.forEach(s => { if (!live(s.id)) return; const p = P(s.id), r = rOf(s); mc.fillStyle = FAMILIES[s.fam].c; mc.strokeStyle = "#1c2a3a"; mc.lineWidth = inRec[s.id] ? (W ? 2.2 : 3) : (W ? 0.9 : 1.3); mc.beginPath(); mc.arc(p[0], p[1], r, 0, 7); mc.fill(); mc.stroke(); if (st.picked === s.id) { mc.strokeStyle = "#d2452e"; mc.lineWidth = 2.5; mc.beginPath(); mc.arc(p[0], p[1], r + 4, 0, 7); mc.stroke(); } });
    // names, most popular first, skipping any that would collide
    const all = $("tAll").checked, fs = W ? 10.5 : 11.5 + (z > 1 ? 1 : 0);
    const lab = SPORTS.slice().sort((a, b) => (inRec[b.id] ? 9 : 0) + b.pop - ((inRec[a.id] ? 9 : 0) + a.pop));
    lab.forEach(s => {
      const p = P(s.id), r = live(s.id) ? rOf(s) : 3 * Math.sqrt(z), strong = inRec[s.id] || st.picked === s.id;
      if (!p || (!live(s.id) && !all && st.picked !== s.id)) return;
      if (W && z < 2.5 && !strong && !all) return;
      if (p[0] < -40 || p[0] > w + 40 || p[1] < -10 || p[1] > h + 10) return;
      mc.font = (strong ? "800 " : "600 ") + fs + "px 'Avenir Next Condensed','Arial Narrow',sans-serif";
      const tw = mc.measureText(s.name).width; let x = p[0] + r + 3; if (x + tw > w - 4) x = p[0] - r - 3 - tw;
      const bx = [x - 2, p[1] - fs * 0.62, x + tw + 2, p[1] + fs * 0.5];
      if (!all && (!strong || W)) { if (boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) { if (!strong) return; bx[1] += fs + 1; bx[3] += fs + 1; if (boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) { bx[1] -= 2 * fs + 2; bx[3] -= 2 * fs + 2; } } }
      boxes.push(bx); mc.textAlign = "left"; const ty = bx[1] + fs * 0.95;
      if (strong) { mc.fillStyle = "rgba(251,247,234,.92)"; mc.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]); }
      else { mc.strokeStyle = "rgba(251,247,234,.9)"; mc.lineWidth = 3; mc.strokeText(s.name, x, ty); }
      mc.fillStyle = live(s.id) ? "#1c2a3a" : "#8a857a"; mc.fillText(s.name, x, ty);
    });
    // the pin
    mc.strokeStyle = "#1c2a3a"; mc.lineWidth = 3; mc.beginPath(); mc.arc(pin[0], pin[1], 11, 0, 7); mc.stroke(); mc.strokeStyle = "#d2452e"; mc.lineWidth = 2; mc.beginPath(); mc.arc(pin[0], pin[1], 11, 0, 7); mc.moveTo(pin[0] - 17, pin[1]); mc.lineTo(pin[0] - 5, pin[1]); mc.moveTo(pin[0] + 5, pin[1]); mc.lineTo(pin[0] + 17, pin[1]); mc.moveTo(pin[0], pin[1] - 17); mc.lineTo(pin[0], pin[1] - 5); mc.moveTo(pin[0], pin[1] + 5); mc.lineTo(pin[0], pin[1] + 17); mc.stroke();
    mc.fillStyle = "#d2452e"; mc.beginPath(); mc.arc(pin[0], pin[1], 2.5, 0, 7); mc.fill();
  }
  // "Take [netball]. Put everyone on ice skates, like [speed skating]. Then, to make it work, ..."
  const slink = (id, tap) => tap ? `<button class="sl" data-s="${id}"><i style="background:${donorCol(id)}"></i>${esc(spoken(id))}</button>` : `<b class="sl"><i style="background:${donorCol(id)}"></i>${esc(spoken(id))}</b>`;
  const pitchHTML = (S, tap) => `Take ${slink(S.base, tap)}. ` + S.bits.map(b => esc(cap1(b.t)) + ", like " + slink(b.from, tap) + ".").join(" ") + (S.then ? ` Then, to make it work, ${esc(S.then)}.` : "");
  const mineHTML = S => S.mine.length ? `<p class="mine"><b>Your own rules are on:</b> ${S.mine.map(k => esc(GENE[k].label.toLowerCase())).join(", ")}. <button class="unmine">Clear them</button></p>` : "";
  const wireMine = () => document.querySelectorAll(".unmine").forEach(b => b.onclick = () => { st.ov = {}; regen(); if (st.panel === "map") drawMap(); });
  async function shareIt(e) {
    const b = e.currentTarget, url = location.href, text = st.S.name + ": " + (st.S.pitch || "a real sport") , say = t => { b.textContent = t; setTimeout(() => b.textContent = "Share this sport", 1800); };
    try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: "MEGAsportz: " + st.S.name, text, url }); return; } await navigator.clipboard.writeText(text + "\n" + url); say("Link copied"); }
    catch (err) { if (!err || err.name !== "AbortError") say("Copy the address bar instead"); }
  }
  function renderHere() {
    const S = st.S, f = S.genes.form.v, pure = S.pure;
    const past = st.year !== NOW, when = past ? " in " + yearText(st.year) : "";
    const R = isW() ? st.place.R : 0, verb = past ? "Made from what was played " : "Made from what gets played ";
    const kind = isW() ? (R === Infinity ? verb + "across all the world's land" + when : R > 0 ? verb + "within " + fmtKm(R) + " of " + (st.place.country ? GEO.nice(st.place.country) : "here") + when : st.place.country ? verb + "in " + GEO.nice(st.place.country) + when : "Open water: made from the sea, plus what reaches here from land" + when) : (pure ? "You are standing on a real sport" + (past ? ", as played" + when : "") : (past ? "A sport nobody played" + when : "A sport nobody plays"));
    const pitch = S.adds.length ? pitchHTML(S, true) : pure ? (S.mine.length ? "This is " + slink(S.base) + " with your own rules." : "This one is real. Tap a gap between the dots for a sport nobody plays, or ask for another version of this one.") : "Close enough to " + slink(S.base) + " that nothing needed to change.";
    $("here").innerHTML = `<div class="kind">${esc(kind)} · ${esc(GENE.form.opts[f][0])}${["race", "fld"].includes(f) ? "" : " game"}</div><div class="nm">${esc(S.name)}</div>
      <p class="pitch">${pitch}</p>${mineHTML(S)}
      <div class="next two"><button class="ghost" id="again1">Another version</button><button class="go" id="golaws">Rulebook →</button></div>
      <div class="extras"><details class="near"><summary>What it drew on</summary><div class="bar">${S.recipe.map(t => `<span style="width:${t.w * 100}%;background:${donorCol(t.id)}"></span>`).join("")}</div><div class="chips">${chipsFor(S.recipe)}</div></details>
      <button class="share" id="share">Share this sport</button></div>`;
    $("again1").onclick = () => { reroll(); drawMap(); }; $("golaws").onclick = () => go("rules"); $("share").onclick = shareIt; wireMine();
    $("here").querySelectorAll(".sl").forEach(b => b.onclick = () => { st.picked = b.dataset.s; renderHere(); drawMap(); const c = $("sportcard"); if (c.scrollIntoView) c.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    const c = $("sportcard"), s = st.picked && SPORT[st.picked];
    if (s) {
      const Y = st.year, alive = existsAt(s.id, Y), E = eraOf(s.id, Y), diff = Object.keys(E.notes);
      let then = "";
      if (!alive) then = `<p class="then"><b>${Y < startOf(s.id) ? "Not yet played in " + esc(yearText(Y)) : "Not being played in " + esc(yearText(Y))}.</b>${Y < startOf(s.id) ? " First played " + esc(yearText(startOf(s.id))) + "." : ""}</p>`;
      else if (diff.length) then = `<p class="then"><b>As played in ${esc(yearText(Y))}:</b> ${diff.map(k => esc(GENE[k].label.toLowerCase()) + ": " + esc(GENE[k].num ? E.g[k] : GENE[k].opts[E.g[k]][0].toLowerCase())).join("; ")}.</p>`;
      c.hidden = false; c.innerHTML = `<b class="t">${esc(s.name)}</b> <span class="meta">${esc(s.yl)} · ${esc(s.place)} · ${esc(FAMILIES[s.fam].n)}</span><br>${esc(s.note)}${isW() && ORIGIN_NOTE[s.id] ? " " + esc(ORIGIN_NOTE[s.id]) : ""}${then}${s.parents.length ? `<div class="chips">Borrowed from ${s.parents.map(p => chip(p)).join("")}</div>` : ""}`;
    } else c.hidden = true;
  }
  let dragging = false;
  function pinFrom(e, tap) {
    const r = map.getBoundingClientRect(), w = r.width, h = r.height, sx = e.clientX - r.left, sy = e.clientY - r.top, [x, y] = toW(sx, sy, w, h);
    st.pin.x = Math.max(0, Math.min(1, x)); st.pin.y = Math.max(0, Math.min(1, y));
    if (tap) { st.picked = null; let bd = 16; for (const id in st.scr) { if (isW() && !live(id)) continue; const p = st.scr[id], d = Math.hypot(p[0] - sx, p[1] - sy); if (d < bd) { bd = d; st.picked = id; } } if (st.picked && !isW() && live(st.picked)) { st.pin.x = st.posT[st.picked][0]; st.pin.y = st.posT[st.picked][1]; } }
    st.reroll = 0; regen(); drawMap();
  }
  map.addEventListener("pointerdown", e => { dragging = true; map.setPointerCapture(e.pointerId); pinFrom(e, true); });
  // Drag moves arrive faster than a frame; keep only the latest and redraw once per frame.
  let moveEv = null, moveRaf = 0;
  map.addEventListener("pointermove", e => { if (!dragging) return; moveEv = { clientX: e.clientX, clientY: e.clientY }; if (!moveRaf) moveRaf = requestAnimationFrame(() => { moveRaf = 0; if (moveEv && dragging) { st.picked = null; pinFrom(moveEv, false); } moveEv = null; }); });
  const clampV = v => { const half = 0.5 / st.zoom; return Math.max(half, Math.min(1 - half, v)); };
  const recentre = () => { st.vx = clampV(st.pin.x); st.vy = clampV(st.pin.y); };
  const endDrag = e => { if (!dragging) return; if (moveEv) { cancelAnimationFrame(moveRaf); moveRaf = 0; st.picked = null; pinFrom(moveEv, false); moveEv = null; } dragging = false; if (st.zoom > 1) { recentre(); drawMap(); } };
  map.addEventListener("pointerup", endDrag); map.addEventListener("pointercancel", endDrag);
  const zoomBy = dir => { st.zoom = isW() ? Math.max(1, Math.min(16, st.zoom * (dir > 0 ? 1.8 : 1 / 1.8))) : Math.max(1, Math.min(3, st.zoom + dir * 0.75)); if (st.zoom < 1.05) st.zoom = 1; recentre(); drawMap(); };
  $("zin").onclick = () => zoomBy(1); $("zout").onclick = () => zoomBy(-1);
  ["tLines", "tRegions", "tAll"].forEach(id => $(id).onchange = drawMap);
  function modeUI() { document.querySelectorAll("#modeseg button").forEach(b => b.classList.toggle("on", b.dataset.m === st.mode)); $("maplede").innerHTML = LEDE[st.mode]; }
  function setMode(m) { if (m === st.mode) return; st.mode = m; st.pin = st.pins[m]; st.zoom = 1; st.vx = st.vy = 0.5; st.picked = null; st.reroll = 0; if (m === "world" && st.tintY !== st.year) st.tintCv = null; if (m === "space") { st.pos = st.posT; regionCv = null; } modeUI(); regen(); poolUI(); drawMap(); }
  $("yr").addEventListener("input", e => setYear(sliderToYear(+e.target.value), false));
  $("yr").addEventListener("change", e => setYear(sliderToYear(+e.target.value), true));
  $("eras").innerHTML = ERAS.map(([y, n]) => `<button data-y="${y}"><b>${esc(y === NOW ? "Now" : yearText(y))}</b> ${esc(n)}</button>`).join("");
  document.querySelectorAll("#eras button").forEach(b => b.onclick = () => { setYear(+b.dataset.y, true); yearUI(); });
  document.querySelectorAll("#modeseg button").forEach(b => b.onclick = () => setMode(b.dataset.m));

  // ---------- step 2: the rulebook ----------
  // Where a trait came from. The parent sport's own rules go unmarked; only what was borrowed or had to change is called out.
  function fromLine(k) {
    const G = st.S.genes[k], Y = st.S.year != null ? st.S.year : NOW, then = G.hist && SPORT[G.donor] ? " as played in " + esc(yearText(Y)) : "";
    if (G.role === "borrow") return `<div class="src borrow"><i style="background:${donorCol(G.donor)}"></i>From ${esc(spoken(G.donor))}${then}</div>`;
    if (G.role === "you") return `<div class="src you">Your rule</div>`;
    if (G.role === "fix" || G.role === "follow") return `<div class="src changed">Changed to fit</div>${G.why ? `<p class="fit">${esc(G.why)}</p>` : ""}`;
    return "";
  }
  function whyFold(k) {
    const G = st.S.genes[k], gd = GENE[k], opt = gd.num ? null : gd.opts[G.v], tag = opt && opt[2] ? TAGS[opt[1]] : null, Y = st.S.year != null ? st.S.year : NOW;
    const why = (G.hist ? `<p class="hist"><b>In ${esc(yearText(Y))}.</b> ${esc(G.hist)}</p>` : "") + (opt && opt[2] ? `<p>${tag ? `<span class="tagp" style="background:${tag.c}">${tag.n}</span> ` : ""}${esc(opt[2])}</p>` : "");
    return why ? `<details class="why"${G.hist ? " open" : ""}><summary>${G.hist ? "Then and now" : "Why this rule exists"}</summary>${why}</details>` : "";
  }
  const ruleSrc = k => fromLine(k) + whyFold(k);
  // A rule can speak for two traits (the ball and what moves it): show the one that is news.
  const lead = r => ["you", "borrow", "fix", "follow"].map(o => (r.ks || [r.k]).find(k => st.S.genes[k].role === o)).find(Boolean) || r.k;
  function renderRules() {
    const S = st.S, rb = st.rb, f = S.genes.form.v;
    const Yr = S.year != null ? S.year : NOW, PR = st.mode === "world" && st.place ? st.place.R : 0;
    const whereW = st.mode !== "world" || !st.place ? "" : PR === Infinity ? " anywhere on Earth" : PR > 0 ? " within " + fmtKm(PR) + (st.place.country ? " of " + GEO.nice(st.place.country) : "") : st.place.country ? " in " + GEO.nice(st.place.country) : "";
    let h = `<div class="rb-sub">Step 2 · the laws of</div><div class="rb-name">${esc(S.name)}</div>${Yr !== NOW ? `<div class="rb-when">as it might have been played${esc(whereW)} in ${esc(yearText(Yr))}</div>` : whereW ? `<div class="rb-when">as it might be played${esc(whereW)} today</div>` : ""}${S.adds.length ? `<p class="pitch">${pitchHTML(S, false)}</p>` : ""}${mineHTML(S)}`;
    h += `<div class="goal"><div class="l">The object of the game</div><p>${esc(rb.goal)}</p>${rb.goalKs.map(fromLine).join("")}</div><p class="eff">${esc(rb.eff)}</p>`;
    if (S.adds.length) h += `<p class="fine key">Unmarked rules are ${esc(spoken(S.base))}'s own. Only the borrowed and changed ones are labelled.</p>`;
    rb.secs.forEach(s => { if (!s.rules.length) return; h += `<h3>${esc(s.title)}</h3><ol class="rules">` + s.rules.map(r => { const k = lead(r), role = S.genes[k].role; return `<li id="rule-${r.k}" class="r-${role}"><span class="n">${r.n}</span><span class="tx">${esc(r.text)}</span>${[...new Set([k].concat(r.ks || []).map(fromLine))].join("")}${whyFold(k)}</li>`; }).join("") + `</ol>`; });
    // ledger
    const tot = rb.total, keys = Object.keys(TAGS).filter(k => rb.ledger[k]);
    h += `<h3>Why it is like this</h3><div class="ledger"><div class="bar">${keys.map(k => `<span style="width:${rb.ledger[k] / tot * 100}%;background:${TAGS[k].c}"></span>`).join("")}</div><div class="legend">${keys.map(k => `<span><i style="background:${TAGS[k].c}"></i>${TAGS[k].n} ${rb.ledger[k]}</span>`).join("")}</div></div>`;
    const acc = (rb.ledger.A || 0) + (rb.ledger.C || 0) + (rb.ledger.M || 0);
    h += `<p>Of the ${tot} choices that define this sport and its kit, ${acc} began as an accident, a custom or a commercial decision${rb.ledger.S ? ", " + rb.ledger.S + " because somebody got hurt" : ""}, and ${rb.ledger.P || 0} were the practical choice at the time, though usually one of several that would have worked.</p>`;
    $("rulebook").innerHTML = h; wireMine();
  }

  // ---------- step 3: the kit ----------
  function renderKit() {
    const S = st.S, cv = $("kitc"), w = cv.clientWidth, h = Math.round(Math.min(360, w * 0.92)), d = window.devicePixelRatio || 1; cv.style.height = h + "px"; cv.width = w * d; cv.height = h * d; const R = st.look !== "smooth", NES = st.look === "nes", kk = (w < 700 ? 2 : 3) + (NES ? 1 : 0), kitLo = R ? (renderKit.lo = renderKit.lo || document.createElement("canvas")) : null;
    if (R) { kitLo.width = Math.ceil(w / kk); kitLo.height = Math.ceil(h / kk); }
    const c = R ? kitLo.getContext("2d", { willReadFrequently: true }) : cv.getContext("2d"); if (R) c.setTransform(1 / kk, 0, 0, 1 / kk, 0, 0); else c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); cv.classList.toggle("retro", R);
    const KF = R ? (8 * kk) + "px 'Press Start 2P', monospace" : "800 13px 'Avenir Next Condensed','Arial Narrow',sans-serif"; RETRO.on = R;
    const g = k => S.genes[k].v, K = kitOf(S, "player"), O = kitOf(S, "official"), fh = h * (g("loco") === "horse" ? 0.42 : 0.66), base = h - 34;
    c.fillStyle = SURF[g("surface")].a; c.fillRect(0, base - 6, w, h); c.fillStyle = "rgba(28,42,58,.25)"; c.fillRect(0, base - 6, w, 2);
    const tool = ["stick", "racket", "bat", "blade", "bow"].includes(g("tool")) && (g("object") !== "none" || g("form") === "cmb") ? g("tool") : null, dry = g("loco") === "swim";
    const xs = [w * 0.2, w * 0.52, w * 0.83];
    [[S.look.home, S.look.pat[0], 7, "Home"], [S.look.away, S.look.pat[1], 11, "Away"]].forEach((t, i) => {
      drawShadow(c, xs[i], base, fh * 0.24);
      drawFigure(c, xs[i], base, fh, K, { c1: t[0][0], c2: t[0][1], pat: t[1], skin: S.look.skin[i * 2], num: t[2], tool, pose: "stand", face: i ? -1 : 1, dry, toolAng: 0.5 });
      c.fillStyle = "#1c2a3a"; c.font = KF; c.textAlign = "center"; c.fillText(t[3].toUpperCase(), xs[i], R ? 30 : 20);
    });
    drawShadow(c, xs[2], base, fh * 0.2);
    drawFigure(c, xs[2], base, (g("loco") === "horse" ? h * 0.5 : fh) * 0.94, O, { c1: O.c1, c2: O.c2, pat: O.pat, skin: S.look.skin[3], pose: "stand", face: -1, dry: true });
    c.fillStyle = "#1c2a3a"; c.font = KF; c.textAlign = "center"; { const lab = g("officials") === "self" ? (R ? "OFFICIAL?" : "OFFICIAL, IF ANY") : "OFFICIAL", tw = c.measureText(lab).width; c.fillText(lab, Math.min(xs[2], w - tw / 2 - 6), R ? 30 : 20); }
    if (g("object") !== "none") { const r = Math.max(6, OBJ_R[g("object")] * fh * 0.05); drawShadow(c, w * 0.36, base, r); drawObject(c, w * 0.36, base - r * 0.7, r, g("object"), 0.6); }
    if (R && kitLo.width > 0 && kitLo.height > 0) { c.setTransform(1, 0, 0, 1, 0, 0); pixelize(c, kitLo.width, kitLo.height, mkPX(NES ? 14 : 40, NES)); const o = cv.getContext("2d"); o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false; o.clearRect(0, 0, cv.width, cv.height); o.drawImage(kitLo, 0, 0, kitLo.width * kk * d, kitLo.height * kk * d); }
    let html = "";
    GENES.filter(G => G.group === "kit").forEach(G => { const o = G.opts[g(G.k)]; html += `<div class="kitrow"><div class="k">${esc(G.label)}</div><div class="v">${esc(o[0])}${ruleSrc(G.k)}</div></div>`; });
    if (g("object") !== "none") { const o = GENE.object.opts[g("object")], t = GENE.tool.opts[g("tool")]; html += `<div class="kitrow"><div class="k">Object</div><div class="v">${esc(o[0])}${ruleSrc("object")}</div></div><div class="kitrow"><div class="k">Moved with</div><div class="v">${esc(t[0])}${ruleSrc("tool")}</div></div>`; }
    if (dry) html += `<p class="fine">Shown out of the water so the kit is visible. In the match, only heads and shoulders show.</p>`;
    $("kitlist").innerHTML = html;
  }

  // ---------- step 4: the match ----------
  const mcv = $("matchc"), mxReal = mcv.getContext("2d"); let mx = mxReal, raf = 0, last = 0;
  // ---------- the 16-bit look ----------
  // The match is drawn small, at about the console's 256 x 224, snapped to a palette of the few dozen colours actually
  // on screen (5 bits a channel, like the console's 15-bit colour), and then blown up with hard square pixels.
  const lo = document.createElement("canvas"), lx = lo.getContext("2d", { willReadFrequently: true });
  // three looks: "snes" (16-bit), "nes" (8-bit) and "smooth"
  st.look = (() => { try { const v = localStorage.getItem("msz.look"); if (["snes", "nes", "smooth"].includes(v)) return v; return localStorage.getItem("msz.retro") === "0" ? "smooth" : "snes"; } catch (_) { return "snes"; } })();
  st.retro = st.look !== "smooth";
  // The 8-bit console could only show colours from its own fixed list of about fifty (the 2C02 palette, as emulators render it),
  // and only a handful at once. In 8-bit mode every colour on screen is first moved to its nearest entry in that list.
  const NESPAL = ["7C7C7C","0000FC","0000BC","4428BC","940084","A80020","A81000","881400","503000","007800","006800","005800","004058","000000",
    "BCBCBC","0078F8","0058F8","6844FC","D800CC","E40058","F83800","E45C10","AC7C00","00B800","00A800","00A844","008888",
    "F8F8F8","3CBCFC","6888FC","9878F8","F878F8","F85898","F87858","FCA044","F8B800","B8F818","58D854","58F898","00E8D8","787878",
    "FCFCFC","A4E4FC","B8B8F8","D8B8F8","F8B8F8","F8A4C0","F0D0B0","FCE0A8","F8D878","D8F878","B8F8B8","B8F8D8","00FCFC","F8D8F8"]
    .map(h => [parseInt(h.slice(0, 2), 16) >> 3, parseInt(h.slice(2, 4), 16) >> 3, parseInt(h.slice(4, 6), 16) >> 3]);
  const nearestNes = (r, g, b) => { let best = NESPAL[0], bd = 1e9; for (const p of NESPAL) { const dd = 2 * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + 3 * (p[2] - b) ** 2; if (dd < bd) { bd = dd; best = p; } } return best; };
  st.pxd = window.devicePixelRatio || 1; let retroK = 3;
  const mkPX = (max, nes) => ({ lut: new Int32Array(32768).fill(-1), pal: [], frame: 0, max, nes }), PX = mkPX(48);
  const PX0 = PX;
  function pxReset() { PX.pal = []; PX.lut.fill(-1); PX.frame = 0; PX.nes = st.look === "nes"; PX.max = PX.nes ? 16 : 48; }
  function pixelize(c, w, h, PX_) {
    const PX = PX_ || PX0, im = c.getImageData(0, 0, w, h), d = im.data;
    if (PX.frame++ % 40 === 0 || PX.pal.length < 8) {   // which colours the console gets: the ones drawn most, kept from frame to frame
      const cnt = new Uint32Array(32768); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) cnt[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)]++;
      const idx = []; for (let b = 0; b < 32768; b++) if (cnt[b] > 3) idx.push(b); idx.sort((a, b) => cnt[b] - cnt[a]);
      let added = false;
      for (const b of idx) { if (PX.pal.length >= PX.max) break; let r = b >> 10, g = (b >> 5) & 31, bl = b & 31; if (PX.nes) [r, g, bl] = nearestNes(r, g, bl); if (PX.pal.every(p => (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - bl) ** 2 > (PX.nes ? 0 : 5))) { PX.pal.push([r, g, bl]); added = true; } }
      if (added) PX.lut.fill(-1);
    }
    const pal = PX.pal, lut = PX.lut, n = pal.length;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) { d[i + 3] = 0; continue; }   // a sprite's edge is in or out: no half-transparent pixels
      const b = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); let v = lut[b];
      if (v < 0) { const r = b >> 10, g = (b >> 5) & 31, bl = b & 31; let best = 0, bd = 1e9; for (let k = 0; k < n; k++) { const p = pal[k], dd = 2 * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + 3 * (p[2] - bl) ** 2; if (dd < bd) { bd = dd; best = k; } } const p = pal[best]; v = lut[b] = ((p[0] << 3 | p[0] >> 2) << 16) | ((p[1] << 3 | p[1] >> 2) << 8) | (p[2] << 3 | p[2] >> 2); }
      d[i] = v >> 16; d[i + 1] = (v >> 8) & 255; d[i + 2] = v & 255; d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  }
  if (document.fonts && document.fonts.load) document.fonts.load("8px 'Press Start 2P'").then(() => { standKey = ""; });
  function sizeMatch() {
    const sim = st.sim; if (!sim) return;
    // As big as the window allows, leaving room for the scoreboard and the commentary beneath.
    const full = document.fullscreenElement === $("stadium"), w = mcv.clientWidth, d = window.devicePixelRatio || 1;
    const room = full ? window.innerHeight - 250 : Math.min(window.innerHeight * 0.8, 900);
    st.retro = st.look !== "smooth"; RETRO.on = st.retro; $("stadium").classList.toggle("retro", st.retro); $("stadium").classList.toggle("nes", st.look === "nes"); $("retro").textContent = { snes: "16-bit", nes: "8-bit", smooth: "Smooth" }[st.look];
    if (st.retro) {
      const k = retroK = st.look === "nes" ? Math.max(3, Math.floor(Math.max(320, room) / 176)) : Math.max(2, Math.floor(Math.max(320, room) / 224)), lw = Math.ceil(w / k), V = sim.layout(lw, Math.max(150, Math.floor(Math.max(320, room) / k)));
      lo.width = lw; lo.height = V.h; mcv.style.height = V.h * k + "px"; mcv.width = Math.round(w * d); mcv.height = Math.round(V.h * k * d); st.pxd = 1; lx.setTransform(1, 0, 0, 1, 0, 0);
    } else { const V = sim.layout(w, Math.max(320, room)); mcv.style.height = V.h + "px"; mcv.width = w * d; mcv.height = V.h * d; mxReal.setTransform(d, 0, 0, d, 0, 0); st.pxd = d; }
    standKey = ""; pxReset(); }
  $("retro").onclick = () => { st.look = { snes: "nes", nes: "smooth", smooth: "snes" }[st.look]; try { localStorage.setItem("msz.look", st.look); } catch (_) { } sizeMatch(); renderKit(); };
  const HELP = {
    inv: "Move with the arrow keys, WASD or the stick. With the ball: A shoots, B passes. Without it: A tackles, B switches player.",
    net: "Move to the dashed marker. Press A as it reaches you; the stick aims (up for deep, sideways for the lines). A also serves.",
    wall: "Move to the dashed marker. Press A as it reaches you; the stick aims. A also serves.",
    str: "Batting: press A as the ball arrives, aim with the stick, push down for a grounder. Pitching: A throws; up for fast, down for slow.",
    tgt: "Aim with the stick. Hold A: the power meter swings; let go near 75%.",
    cmb: "Stick in and out, A to strike when in range, hold B to guard.",
    race: "Tap A and B as fast as you can. B jumps a barrier. Don't move before the gun.",
    jdg: "A to take off at the end of the run-up, B for each twist in the air, A again just before landing.",
    fld: "Run-ups: tap B to build speed and press A right at the line. Throws from a circle: hold A and let go with the meter in the green. Lifts: hold A to pull and let go with the bar in the green.",
  };
  const net = { ws: null, code: null, id: null, n: 0, role: null, peers: new Map(), ready: false, peerCount: 0, lastSnap: 0, S: null, err: "" };
  function startMatch() {
    const S = (net.role === "guest" && net.S) ? net.S : st.S; st.caps = []; st.sim = new Sim(S);
    if (st.play === "cpu") st.sim.control(0, true);
    if (st.play === "online" && net.ready) { st.sim.control(0, net.role === "host"); st.sim.control(1, net.role === "host" && net.peerCount > 0); }
    if (st.play === "online" && net.role === "guest") st.sim.remote = true;
    { const ph = $("playhelp"), f = S.genes.form.v; ph.hidden = st.play === "watch"; ph.innerHTML = st.play === "watch" ? "" : "<b>" + (st.play === "online" && net.role === "guest" ? "You are P2, the blue ring." : st.play === "online" && net.role === "watcher" ? "You are watching." : "You are P1, the gold ring.") + "</b> " + esc(HELP[f] || "") + " <span>Keys: arrows or WASD · A = Space, J or Z · B = Shift, K or X. A gamepad works too.</span>"; }
    if (st.play === "online" && net.role === "host" && net.ready) netSend({ k: "sport", S });
    st.sim.onSay = (text, k) => { st.caps.unshift({ text, k }); st.caps.length = Math.min(st.caps.length, 4); renderCaps(); if (net.role === "host" && net.ready) netSend({ k: "cap", text, kk: k }); };
    sizeMatch(); renderCaps(); billing();
    const n = S.genes.team.v, shown = st.sim.nShow, f = S.genes.form.v;
    $("matchfine").textContent = (n > shown && !["race", "jdg", "cmb", "tgt", "fld"].includes(f) ? "Showing " + shown + " a side of the " + n + " so you can see what is going on. " : "") + "Every line under the pitch names the rule that just did something.";
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    walkOn();
  }
  function billing() {
    const S = st.S, Y = S.year != null ? S.year : NOW, where = st.mode === "world" && st.place && st.place.country ? GEO.nice(st.place.country) : "";
    $("billing").innerHTML = `The main event · <b>${esc(S.name)}</b>${where ? " · " + esc(where) : ""}${Y !== NOW ? " · " + esc(yearText(Y)) : ""}`;
  }
  function renderCaps() {
    const rb = st.rb, num = {}; rb.secs.forEach(s => s.rules.forEach(r => num[r.k] = r.n));
    const c = st.caps;
    if (!c.length) { $("capbox").innerHTML = `<div class="now">${esc(rb.goal)}</div><div class="rule">The object of the game</div>`; return; }
    const tagOf = k => k && st.S.genes[k] ? (num[k] ? "Rule " + num[k] + " · " : "") + esc(GENE[k].label) + ({ borrow: () => " · from " + esc(spoken(st.S.genes[k].donor)), follow: () => " · changed to fit", fix: () => " · changed to fit", you: () => " · your rule" }[st.S.genes[k].role] || (() => ""))() : "";
    $("capbox").innerHTML = `<div class="now">${esc(c[0].text)}</div><div class="rule">${tagOf(c[0].k)}</div>` + c.slice(1, 3).map(o => `<div class="old">${esc(o.text)}</div>`).join("");
  }
  function hud() {
    const m = st.sim, c = m.cols, fmt = v => Number.isInteger(v) ? v : (m.def === FORMS.fld && v < 50 ? v.toFixed(2) : v.toFixed(1));
    $("hud").innerHTML = `<div class="tm"><span class="sw" style="background:${c[0][0]}"></span>${esc(m.names[0])}</div><div><div class="sc">${fmt(m.score[0])} – ${fmt(m.score[1])}</div><div class="ck">${esc(m.over ? "final" : m.clockTxt || "")}</div></div><div class="tm">${esc(m.names[1])}<span class="sw" style="background:${c[1][0]}"></span></div>`;
  }
  // The stands: terraces round the pitch, fans in both colours, who jump when their side scores and wave at the end.
  let standKey = "", standCv = null, fans = [];
  function stands(m) {
    const V = m.V, w = V.cw, h = V.h, d = st.pxd, fz = st.retro ? 0.5 : 1;
    const ax0 = V.ox - 10, ax1 = V.ox + V.W * V.s + 10, ay0 = V.oy - 14, ay1 = V.oy + V.L * V.k * V.s + 10 + (V.tableH || 0) * V.s;
    const key = [w, h, d, ax0, ay0, ax1, ay1, m.cols[0][0], m.cols[1][0]].join("|");
    if (key !== standKey) {
      standKey = key; standCv = standCv || document.createElement("canvas"); standCv.width = Math.round(w * d); standCv.height = Math.round(h * d);
      const c = standCv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#101a25"); g.addColorStop(1, "#24344a"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      // terrace steps
      c.strokeStyle = "rgba(255,255,255,.05)"; c.lineWidth = 1; for (let y = 8 * fz; y < h; y += 13 * fz) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke(); }
      // floodlight glow over the pitch
      const gl = c.createRadialGradient(w / 2, (ay0 + ay1) / 2, 10, w / 2, (ay0 + ay1) / 2, Math.max(w, h) * 0.7); gl.addColorStop(0, "rgba(255,248,220,.16)"); gl.addColorStop(1, "rgba(255,248,220,0)"); c.fillStyle = gl; c.fillRect(0, 0, w, h);
      c.fillStyle = "#0c141d"; c.fillRect(ax0 - 4, ay0 - 4, ax1 - ax0 + 8, ay1 - ay0 + 8);
      const R = mulberry32(hashStr(key)), sk = st.S.look.skin; fans = [];
      for (let y = 4 * fz, row = 0; y < h - 6 * fz; y += 13 * fz, row++) for (let x = (4 + (row % 2) * 5) * fz; x < w - 4 * fz; x += 10 * fz) {
        if (x > ax0 - 8 * fz && x < ax1 + 8 * fz && y > ay0 - 12 * fz && y < ay1 + 4 * fz) continue;
        if (R() < 0.3) continue;
        const side = x < w / 2 ? 0 : 1, team = R() < 0.8 ? side : 1 - side, neutral = R() < 0.12;
        fans.push({ x: x + (R() - 0.5) * 2, y, team: neutral ? -1 : team, shirt: neutral ? "#6b7889" : m.cols[team][R() < 0.75 ? 0 : 1], skin: sk[Math.floor(R() * sk.length)], ph: R() * 6.28 });
      }
    }
    mx.save(); mx.setTransform(1, 0, 0, 1, 0, 0); mx.drawImage(standCv, 0, 0); mx.restore();
    // fans, batched by colour
    const t = m.t, fl = m.flash && t - m.flash.t < 2.4 ? m.flash.team : -2, won = m.over ? m.over.w : -2, paths = {};
    const P = col => paths[col] || (paths[col] = new Path2D());
    fans.forEach(f => {
      const happy = f.team >= 0 && (f.team === fl || f.team === won), jump = (happy ? Math.abs(Math.sin(t * 9 + f.ph)) * 4 : Math.sin(t * 1.3 + f.ph) * 0.4) * fz;
      const y = st.retro ? Math.round(f.y - jump) : f.y - jump, x = st.retro ? Math.round(f.x) : f.x;
      if (st.retro) { P(f.shirt).rect(x - 1, y + 1, 3, 2); P(f.skin).rect(x, y - 1, 1, 2); if (happy && won === f.team && Math.sin(t * 3 + f.ph) > 0) P(f.shirt).rect(x + 2, y - 3, 1, 3); }
      else { P(f.shirt).rect(x - 3, y + 2.5, 6, 5); P(f.skin).rect(x - 1.6, y - 1, 3.2, 3.2); if (happy && won === f.team && Math.sin(t * 3 + f.ph) > 0) P(f.shirt).rect(x + 2, y - 5, 1.6, 6); }
    });
    for (const col in paths) { mx.fillStyle = col; mx.fill(paths[col]); }
  }
  let hudT = 0;
  function loop(now) {
    raf = 0; if (st.panel !== "match" || !st.sim) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const m = st.sim;
    pollInput();
    if (m.remote) m.ease(dt);
    else if (!st.paused) for (let i = 0; i < (st.play === "watch" ? st.speed : 1); i++) m.step(dt);
    if (net.role === "host" && net.ready && now - net.lastSnap > 66) { net.lastSnap = now; netSend({ k: "sn", s: m.snap() }); }
    const pr = $("prompt"); const ptxt = st.play !== "watch" && net.role !== "watcher" ? ((m.prompts || [])[net.role === "guest" ? 1 : 0] || "") : ""; if (pr.textContent !== ptxt) pr.textContent = ptxt; pr.hidden = !ptxt;
    mx = st.retro ? lx : mxReal;
    const V = m.V; mx.clearRect(0, 0, V.cw, V.h); stands(m); m.draw(mx); matchSounds(m);
    if (m.over) { const R = st.retro; mx.fillStyle = R ? "#1c2a3a" : "rgba(28,42,58,.78)"; mx.fillRect(0, 0, V.cw, R ? 18 : 40); mx.fillStyle = R ? "#ffcf4a" : "#f3ecdc"; mx.font = R ? "8px 'Press Start 2P', monospace" : "800 20px 'Avenir Next Condensed','Arial Narrow',sans-serif"; mx.textAlign = "center"; mx.fillText(m.over.w < 0 ? "A DRAW" : (m.names[m.over.w] + " WIN").toUpperCase(), Math.round(V.cw / 2), R ? 13 : 27); }
    if (st.retro) { pixelize(lx, lo.width, lo.height); mxReal.setTransform(1, 0, 0, 1, 0, 0); mxReal.imageSmoothingEnabled = false; const sc = retroK * (window.devicePixelRatio || 1); mxReal.drawImage(lo, 0, 0, lo.width * sc, lo.height * sc); }
    if (now - hudT > 150) { hudT = now; hud(); }
    raf = requestAnimationFrame(loop);
  }
  $("pp").onclick = () => { st.paused = !st.paused; $("pp").textContent = st.paused ? "Play" : "Pause"; };
  $("spd").onclick = () => { st.speed = st.speed === 1 ? 2 : st.speed === 2 ? 4 : 1; $("spd").textContent = "Speed " + st.speed + "×"; };
  $("again").onclick = () => startMatch();
  // Sound is on unless you turned it off (remembered). Browsers only allow audio after a tap or key press, so the
  // band is woken by the first one anywhere on the page.
  st.sound = (() => { try { return localStorage.getItem("msz.sound") !== "0"; } catch (_) { return true; } })();
  let lastFlash = null, playedEnd = null;
  const sndLabel = () => { $("snd").textContent = st.sound ? "Sound on" : "Sound off"; $("snd").classList.toggle("on", st.sound); };
  sndLabel();
  $("snd").onclick = async () => { st.sound = !st.sound; try { localStorage.setItem("msz.sound", st.sound ? "1" : "0"); } catch (_) { } sndLabel(); if (st.sound) { await getBand(); walkOn(); } else stopMusic(); };
  const unlock = () => { if (st.sound) getBand().then(() => { if (st.panel === "match" && !(bandLive && bandLive.piece)) walkOn(); }).catch(() => { }); window.removeEventListener("pointerdown", unlock, true); window.removeEventListener("keydown", unlock, true); };
  window.addEventListener("pointerdown", unlock, true); window.addEventListener("keydown", unlock, true);
  // the teams walk out to the sport's own music: the short version, so the match is not kept waiting
  function walkOn() {
    if (!st.sound || !bandLive || bandLive.ctx.state !== "running" || st.panel !== "match") return;
    const mu = music(); bandLive.stop(); setTimeout(() => { if (st.panel !== "match") return; bandLive.play(mu.sting); rollLoop(mu.sting); }, 200);
  }
  let lastSting = -1e9;
  function matchSounds(m) {
    if (!st.sound || !bandLive) return;
    // a sting for a score, but not on top of one still ringing: fast-scoring sports would otherwise restart it every second
    if (m.flash && m.flash !== lastFlash) { lastFlash = m.flash; const now = performance.now(); if (!m.over && now - lastSting > 3500) { lastSting = now; const mu = music(); bandLive.stop(); setTimeout(() => { bandLive.play(mu.sting); rollLoop(mu.sting); }, 190); } }
    if (m.over && playedEnd !== m) { playedEnd = m; const mu = music(); bandLive.stop(); setTimeout(() => { const pc = m.over.w < 0 ? mu.sting : mu.piece; bandLive.play(pc); rollLoop(pc); }, 400); }
  }
  $("fs").onclick = () => { const el = $("stadium"); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
  document.addEventListener("fullscreenchange", () => { $("fs").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(sizeMatch, 60); });

  // ---------- workshop ----------
  const SL = [["kit", "Kit counts toward likeness", 0, 3, 0.1, "At zero the map ignores clothing entirely and sorts by rules alone."], ["lineage", "Ancestry pulls relatives together", 0, 1.5, 0.05, "At zero, a parent and child sit together only if their rules still match."], ["pull", "Pull of popular sports", 0, 2, 0.1, "How much likelier a globally popular sport is to be chosen than an obscure one."], ["sharp", "Sharpness of the pick", 0.6, 3, 0.1, "High: nearly always the nearest sports. Low: any sport in the neighbourhood."], ["k", "Neighbours in the mix", 2, 8, 1, "How many nearby sports there are to choose from at the default window. Widening the pooling window on Step 1 raises this, up to all of them."]];
  function renderShop() {
    if (!$("sliders").children.length) {
      $("sliders").innerHTML = SL.map(s => `<label>${s[1]} <output id="o-${s[0]}">${cfg[s[0]]}</output><input type="range" id="s-${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}" value="${cfg[s[0]]}"><small>${s[5]}</small></label>`).join("");
      SL.forEach(s => $("s-" + s[0]).oninput = e => { cfg[s[0]] = +e.target.value; $("o-" + s[0]).textContent = cfg[s[0]]; if (s[0] === "kit" || s[0] === "lineage") relayout(); else regionCv = null; regen(); });
    }
    const S = st.S; let h = "", grp = "";
    GENES.forEach(G => {
      if (G.group !== grp) { grp = G.group; h += `<h4>${grp === "core" ? "How it plays" : "What they wear"}</h4>`; }
      const set = st.ov[G.k] != null;
      if (G.num) h += `<label class="${set ? "set" : ""}">${esc(G.label)}<input type="number" min="1" max="18" data-k="${G.k}" value="${S.genes[G.k].v}"></label>`;
      else h += `<label class="${set ? "set" : ""}">${esc(G.label)}<select data-k="${G.k}"><option value="">As made: ${esc(G.opts[S.genes[G.k].v][0])}</option>${Object.keys(G.opts).map(o => `<option value="${o}" ${set && st.ov[G.k] === o ? "selected" : ""}>${esc(G.opts[o][0])}</option>`).join("")}</select></label>`;
    });
    $("splice").innerHTML = h;
    $("splice").querySelectorAll("select,input").forEach(el => el.onchange = () => { const k = el.dataset.k; if (el.value === "") delete st.ov[k]; else st.ov[k] = el.value; regen(); });
  }
  $("clearov").onclick = () => { st.ov = {}; regen(); };

  // ---------- notes ----------
  function renderNotes() {
    $("notes").innerHTML = `<h3>What this is</h3>
<p>The philosopher Bernard Suits defined playing a game as “the voluntary attempt to overcome unnecessary obstacles.” A game has a goal you could reach easily (put the ball in the hole), rules that forbid the easy way (not with your hands, from 400 yards, with a stick), and players who accept those rules only because without them there would be no game. He called that acceptance the lusory attitude.</p>
<p>If that is right, the rules of any sport are a list of obstacles that could have been otherwise. This page plays with the idea. It takes 82 real sports, breaks each into the same 27 traits, and makes new ones out of them.</p>
<h3>How the map is made</h3>
<p>Each sport is scored on 19 traits of play (what kind of game it is, what the object is, how it may be moved, whether you can run with it, what happens when it hits the ground, how you score, who decides) and 8 traits of kit. Two sports are close on the map when many traits match; the layout is multidimensional scaling of those distances, so only nearness means anything, not left or right. Physical education teachers sort games into four families by their central problem (invasion, net and wall, striking and fielding, target); those families show up here as continents without being told to.</p>
<h3>How a new sport is made</h3>
<p>Real sports are rarely stitched together rule by rule. Somebody takes a game they know, changes one or two things about it (hangs up a basket, moves it onto ice, swaps the ball), and the rest of the rules shift until it works. This does the same, in three steps.</p>
<ul>
<li><b>A parent.</b> The sports near the pin are weighted by distance and by how widely they are played. The commonest kind of game among them wins, and one sport of that kind is drawn as the parent. It supplies every rule and the whole kit to begin with.</li>
<li><b>One or two borrowed ideas.</b> An idea is a set of rules that travel together: where it is played (the ground and how you get about), what you play with (the ball, what moves it and whether you may hold it), how you score, where the play may go, the rhythm of play, or what counts as rough. Each comes whole from one neighbour. Ideas that people would notice, like skates or a hoop, are likelier than small print.</li>
<li><b>Whatever has to change to fit.</b> At most two more rules move, and only where at least three in five of the real sports with the borrowed idea do it that way. Anything still physically impossible (a puck that bounces, a table for eleven a side) is put right, and the rulebook says why.</li>
</ul>
<p>Up to two dozen versions are tried and the first that hangs together about as well as real sports do is kept. “Hangs together” is counted, not judged: for each pair of rules, how much more often do they turn up in the same real sport than chance would give? Names follow the habits of real ones: what sets it apart (ice hockey, netball), where the parent began (rugby, badminton), how many play (fives), what you do (curling) or the noise it makes (squash).</p>
<h3>What the research turned up</h3>
<ul>
<li><b>Most modern sports are recent and deliberate.</b> A burst of codification between about 1845 and 1900 produced baseball, soccer, both rugbys, Australian and American football, lawn tennis, badminton, ice hockey, basketball, volleyball and netball. Several were written by one person in one winter.</li>
<li><b>They descend from each other.</b> Soccer and rugby are the two halves of a failed 1863 attempt at a single football. American football is rugby with the scrum removed. Basketball's inventor studied the existing games first; volleyball was built four years later from basketball, tennis and handball, nine miles away.</li>
<li><b>The defining rules are often side effects.</b> Basketball's dribble grew out of a rule against running. The forward pass came from an injury crisis. Squash came from a queue. Butterfly came from a loophole in breaststroke.</li>
<li><b>Kit is borrowed sideways.</b> Soccer's shin guard is a cut-down cricket pad. The baseball catcher's mask is a fencing mask. Hockey goalie pads are cricket pads. The referee's stripes exist because a quarterback threw one the ball.</li>
<li><b>Very little is forced.</b> Each rule here is tagged by why it exists. Many are practical, but practical is not the same as necessary: there is nearly always another option that would also have worked, which is why the gaps on the map are playable. The rest is accident, taste, class and television.</li>
</ul>
<h3>The world map</h3>
<p>The second view puts the same sports on the globe. A dot marks where a sport was invented, codified or first recorded, so the lineage lines become routes: rugby crossing to New Haven, cricket pads reaching Winnipeg, a Montevideo gym shrinking soccer to a basketball court. England is crowded because the Victorians wrote everything down first, not because they invented play.</p>
<p>Tap a place and the new sport comes from what is played there now. Each sport has a set of soft-edged hotspots with a strength from 0 to 10, where 10 means it is the dominant sport of that place, plus a small worldwide base for the truly global ones. The strongest few at the tapped point are the ones it can draw on. Out at sea, swimming, water polo and diving get a boost, because something has to.</p>
<p>Those strengths are my own estimates, cross-checked against published lists of each country's most popular and national sports. They are a sketch of the pattern (cricket across South Asia, baseball around the Caribbean and East Asia, basketball in the Philippines and Lithuania, archery in Bhutan, wrestling in Mongolia and Senegal), not survey data, and they blur at borders.</p>
<h3>The pooling window</h3>
<p>The second slider on Step 1 sets how far a sport may reach for its parent and its ideas. On the rules map, at the tight end only the nearest sport counts; at the default there are about five neighbours to choose from; widen it and more distant sports join, until at "Whole map" distance stops mattering and any sport can lend to any other, weighted only by how widely it is played. Wide windows give the odder pairings. On the world map it averages what is played over a circle of land around the tap, drawn on the map, from a single point up to all the land on Earth. Land is counted by area, not by population, so at continental scale Canada and Siberia pull towards ice hockey more than their people would. At "Whole world" the parent is very often soccer.</p>
<h3>Going back in time</h3>
<p>The year slider changes three things at once.</p>
<ul>
<li><b>What exists.</b> Each sport is in play from the year it was first played (or, for very old ones, first recorded) and, for a few, only until it faded. Before 1500 BCE there is little but archery and wrestling. The Mesoamerican ballgame arrives around 1400 BCE, Olympic running, wrestling and boxing in the 700s BCE, cuju under the Han, mob football and real tennis in the Middle Ages, and then the Victorian burst.</li>
<li><b>Where it is played, and how much.</b> Each hotspot on the world map has a year it took hold (and sometimes a year it faded). Where I had no date, the sport spreads outward from its birthplace at the speed of its age: about 15 km a year before 1500, 60 with ocean sailing, 400 with steamships and empire. On the rules map, a dot's size is how much of the world it occupied that year compared with today.</li>
<li><b>How it was played.</b> A real sport is not one fixed thing. In 1864 soccer had rugby's offside law and no goalkeeper; until 1901 basketball had no dribble and nine a side; until 1906 gridiron had no forward pass; boxing was bare-knuckle until 1867 and fought in leather thongs at Olympia; referees wore bow ties until 1921. About sixty such changes are built in, and new sports inherit the period version. On the rules map the dots drift as their rules change: early soccer sits close to rugby.</li>
</ul>
<p>The same named sport, a few decades apart, would land in different places on the map.</p>
<p>Caveats specific to time: a sport's period rules are applied worldwide, so 1000 CE wrestling is one thing everywhere; arrival dates are rounded and many are estimates; folk games before codification are represented only where a dataset sport stands in for them (mob football, lacrosse, sepak raga), so most of the world's traditional games are missing, and pre-modern Africa, Australia and the Pacific in particular look emptier than they were.</p>
<h3>Jumps, throws and lifts</h3>
<p>Twenty individual sports joined the map later: the eight jumps and throws of athletics, the marathon, race walking, cross country and the decathlon, the caber toss, weightlifting, rowing, alpine and cross-country skiing, ski jumping, biathlon and the modern pentathlon. Most of them needed a ninth kind of game, the <b>measured attempt</b>: nobody defends, you get a few tries, and a tape, a bar or three referees' lights decide. They land together in their own corner of the rules map, between the races and the judged sports, and they lend their ideas wherever the map leans that way.</p>
<p>Their rules have been changed on purpose more than most. The men's javelin was redesigned in 1986, its centre of gravity moved forward, because throwers had got too good for the stadium; the 104.80 metre record set before the change can never be beaten. The marathon is 42.195 km because the 1908 London course ran from Windsor Castle to the royal box. The Fosbury flop became possible only when foam replaced the sawdust pit. The caber toss is not about distance at all. Weightlifting dropped the press in 1972 because its judges could no longer agree what a press was. And ski jumpers who spread their skis in a V flew further and were marked down for it until the judges gave in.</p>
<h3>Playing it</h3>
<p>Step 4 can be watched or played. <b>Play the computer</b> hands you the home side; the computer still plays everyone else on it, and you take over whoever matters at that moment: the ball carrier or the nearest chaser, the receiver, the batter or pitcher, the thrower, the fighter, the runner, the diver. Every engine gets the same two buttons. A is the main act (shoot, hit, swing, throw, strike, take off) and B the second one (pass, switch, guard, jump, twist). The rules still bite you: in a one-touch sport the ball must leave your feet in under half a second, a must-pass restart cannot be shot, a tap before the gun is a false start.</p>
<p><b>Play online</b> opens a room with a four-letter code on the same small Cloudflare relay Beat-Off and Crush Commando use. The host's browser runs the match and the rules, and sends the picture about fifteen times a second; the second player sends only their stick and buttons, so the two of you can never disagree about what happened. The second player also gets the host's sport, whatever their own map says. Anyone else who joins watches, and steps in if a player leaves.</p>
<h3>The victory music</h3>
<p>Each made-up sport also gets the music a crowd would play when it is won: the winners hear it at full time, with its words on the jumbotron, and the anthem section under the match shows where it came from. ${TRADS.length} traditions are written down the same way the sports are: eleven musical habits each (lead instrument, drums, meter, tempo, scale, harmony, shape, what the crowd does, hands and feet, noisemakers, words), with a place, a starting year and a reason tag. They run from Pindar's odes and the Roman triumph to sumo's tower drums, the zurkhaneh, Kırkpınar's davul and zurna, Naadam's praise singers, Bhutanese archery songs, kabaddi's one-breath cant, calypso at Lord's in 1950, Anfield's hymn, the Belgian "olé", the Brugge riff, the haka, samba drums, the bombo, vuvuzelas, college fight songs, the stadium organ and "Charge!", the goal horn, NFL Films brass, the TV theme, the stomp-stomp-clap, the synth anthem and the silence of Wimbledon.</p>
<p>The music follows the sport's family. The parent sport has 60% of the say and the sports it borrowed from share the rest. Each passes on its own crowd's music (72% of its share) and the music of the town where it was born (28%). On the world map, the music of the place you tapped joins at 30%. Then each musical habit is spliced from one of those traditions by weighted draw, and a bandleader fixes what cannot be played: bagpipes force a drone, a bugle can only play its natural notes, a drum ends free time, vuvuzelas set the key to B-flat, and silence wins only if the sports that ask for it are the majority. The year slider applies too: before 1929 there is no stadium organ, before 1963 no terrace hymn, before 1985 no "olé".</p>
<p>The band plays through the 16-bit sampler from The Mutt, so every tradition shares one sound and only its grammar differs; the crowd (roar, claps, stomps, shouts, applause) is synthesized. The tunes are generated: no real melody is copied, only each tradition's shape. Turn on Sound in the match to hear a sting at every score and the full piece at the end.</p>
<p>Victory music sources: ${MSOURCES.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join("; ")}.</p>
<h3>Caveats</h3>
<p>The trait scores are one person's reading of each rulebook, simplified to a single value per trait; real sports are messier (rugby has a keeper of sorts, cricket has several ways of ending). Lines on the map mean “borrowed rules or equipment from,” on the historical record, not strict descent. Origin stories marked as stories are stories. The matches are cartoons that obey the generated rules, not simulations of how the sport would really be played.</p>
<h3>Sources</h3>
<ul>${SOURCES.map(s => `<li class="src-l"><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>. ${esc(s[2])}</li>`).join("")}</ul>`;
  }

  // ---------- navigation ----------
  // ---------- step 5: the anthem ----------
  let bandLive = null, rollRaf = 0;
  const music = () => st.mus || (st.mus = makeMusic(st.S, isW() && st.ll ? { ll: st.ll } : null));
  async function getBand() { if (!bandLive) bandLive = await MUSICAUDIO.band(); if (bandLive.ctx.state === "suspended") await bandLive.ctx.resume(); return bandLive; }
  function stopMusic() { if (bandLive) bandLive.stop(); cancelAnimationFrame(rollRaf); rollRaf = 0; drawRoll(); lyricAt(-1); }
  async function playMusic(which) {
    const mu = music(), b = await getBand(); b.stop(); await new Promise(r => setTimeout(r, 200));
    const piece = which === "sting" ? mu.sting : mu.piece; b.play(piece); rollLoop(piece);
  }
  const PARTCOL = { lead: "#ffcf4a", crowd: "#9fd0e8", solo: "#ff8a6b", comp: "#7d8fa6", bass: "#5b6b80", drone: "#5b6b80", chant: "#e3a5ff", timp: "#c9b37e", drum: "#f3ecdc" };
  function drawRoll(piece, now) {
    const cv = $("rollc"); if (!cv) return; const mu = st.mus; piece = piece || (mu && mu.piece); if (!piece) return;
    const w = cv.clientWidth, h = cv.clientHeight, d = window.devicePixelRatio || 1; if (cv.width !== w * d) { cv.width = w * d; cv.height = h * d; }
    const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const T = piece.total, X = t => 6 + (t / T) * (w - 12);
    const notes = piece.ev.filter(e => e.part !== "drum"); let lo = 127, hi = 0; notes.forEach(e => { lo = Math.min(lo, e.n); hi = Math.max(hi, e.n); }); if (hi < lo) { lo = 48; hi = 72; }
    const Y = n => 8 + (1 - (n - lo) / Math.max(12, hi - lo)) * (h - 40);
    (piece.sections || []).forEach(sx => { c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(X(sx.t), 0, 1, h); c.fillStyle = "#6d7b8c"; c.font = "700 10px sans-serif"; c.fillText(sx.name.toUpperCase(), X(sx.t) + 4, 11); });
    notes.forEach(e => { c.fillStyle = PARTCOL[e.part] || "#ccc"; c.globalAlpha = now != null && e.t <= now && e.t + e.d >= now ? 1 : 0.62; c.fillRect(X(e.t), Y(e.n) - 2, Math.max(2, X(e.t + e.d) - X(e.t)), 4); });
    c.globalAlpha = 1;
    piece.ev.filter(e => e.part === "drum").forEach(e => { c.fillStyle = PARTCOL.drum; c.globalAlpha = 0.5; c.fillRect(X(e.t), h - 24 + (e.n % 5) * 3, 2, 3); });
    piece.fx.forEach(f => { if (["clap", "stomp", "slap", "shout"].includes(f.kind)) { c.fillStyle = f.kind === "shout" ? "#e3a5ff" : "#ff8a6b"; c.globalAlpha = 0.7; c.fillRect(X(f.t), h - 9, 2, 6); } });
    c.globalAlpha = 1;
    if (!notes.length && !piece.ev.length) { c.fillStyle = "#9fb0c2"; c.font = "700 15px sans-serif"; c.textAlign = "center"; c.fillText("Silence. Then applause.", w / 2, h / 2); c.textAlign = "left"; }
    if (now != null) { c.fillStyle = "#ff8a6b"; c.fillRect(X(now), 0, 2, h); }
  }
  function lyricAt(now) {
    const mu = st.mus, el = $("lyric"), jl = $("jlyric"); if (!mu || !el) return; const L = (bandLive && bandLive.piece) ? bandLive.piece.lyr : mu.piece.lyr;
    if (jl) { const on = now >= 0 && L.length > 0; jl.style.visibility = on ? "visible" : "hidden"; if (on) { let k = 0; while (k + 1 < L.length && L[k + 1].t <= now) k++; const a = Math.max(0, k - 2), seg = L.slice(a, a + 6); jl.innerHTML = "♪ " + seg.map((x, j) => `<span class="${a + j < k ? "done" : a + j === k && L[k].t <= now ? "on" : ""}">${esc(x.w)}</span>`).join(" "); } }
    if (!L.length) { el.innerHTML = "<span>(no words)</span>"; return; }
    let i = 0; while (i + 1 < L.length && L[i + 1].t <= now) i++;
    const a = Math.max(0, i - 3), seg = L.slice(a, a + 9);
    el.innerHTML = seg.map((x, j) => `<span class="${now < 0 ? "" : a + j < i ? "done" : a + j === i && L[i].t <= now ? "on" : ""}">${esc(x.w)}</span>`).join(" ");
  }
  function rollLoop(piece) {
    cancelAnimationFrame(rollRaf);
    const f = () => { const b = bandLive; if (!b || b.piece !== piece) { rollRaf = 0; return; } const now = b.ctx.currentTime - b.t0; if (st.panel === "match") { drawRoll(piece, now); lyricAt(now); } if (now > piece.total) { rollRaf = 0; drawRoll(piece); lyricAt(-1); return; } rollRaf = requestAnimationFrame(f); };
    rollRaf = requestAnimationFrame(f);
  }
  function drawMusicMap() {
    const cv = $("mmap"), mu = music(), w = cv.clientWidth;
    // fit the view to the places involved, so a cluster of traditions in one region spreads out
    const pts = []; mu.mix.forEach(m => { if (m.t.ll) pts.push(m.t.ll); m.via.forEach(v => v.id && pts.push(ORIGIN[v.id])); }); if (isW() && st.ll) pts.push(st.ll);
    // work in the land drawing's units: x across the world 0..1, y = projected y / aspect
    const A = GEO.ASPECT, U = ll => { const q = GEO.proj(ll[0], ll[1]); return [q[0], q[1] / A]; };
    let x0 = 1, x1 = 0, y0 = 9, y1 = -9; pts.forEach(ll => { const q = U(ll); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    const h = Math.round(Math.min(w * 0.62, Math.max(w * 0.36, w / A * 0.75)));
    const span = Math.min(1, Math.max(0.18, (x1 - x0) * 1.35, (y1 - y0) * 1.35 * w / h)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, d = window.devicePixelRatio || 1;
    cv.style.height = h + "px"; cv.width = w * d; cv.height = h * d;
    const kx = w / span, sx = w / 2 - cx * kx, sy = h / 2 - cy * kx;
    const P = ll => { const q = U(ll); return [sx + q[0] * kx, sy + q[1] * kx]; };
    const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); if (!landPath) landPath = GEO.landPath();
    c.fillStyle = "#d9e6ec"; c.fillRect(0, 0, w, h); c.save(); c.translate(sx, sy); c.scale(kx / 1000, kx / 1000); c.fillStyle = "#f6f0df"; c.fill(landPath, "evenodd"); c.strokeStyle = "rgba(28,42,58,.35)"; c.lineWidth = 0.6 * 1000 / kx; c.stroke(landPath); c.restore();
    mu.mix.forEach(m => m.via.forEach(v => { if (!m.t.ll) return; const a = v.id ? P(ORIGIN[v.id]) : st.ll ? P(st.ll) : null; if (!a) return; const b = P(m.t.ll); c.strokeStyle = v.why === "here" ? "rgba(210,69,46,.7)" : "rgba(28,42,58,.45)"; c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); }));
    const donors = {}; mu.mix.forEach(m => m.via.forEach(v => v.id && (donors[v.id] = 1)));
    const labels = [], place = (txt, x, y, r, font, col, bg) => {
      c.font = font; const tw = c.measureText(txt).width, th = 12;
      const cand = [[x + r + 3, y + 4], [x - r - 3 - tw, y + 4], [x - tw / 2, y - r - 4], [x - tw / 2, y + r + 12], [x + r + 3, y + 16], [x + r + 3, y - 8], [x - r - 3 - tw, y - 8], [x - r - 3 - tw, y + 16]];
      for (const [lx, ly] of cand) { const box = [lx - 2, ly - th, lx + tw + 2, ly + 3]; if (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h) continue; if (labels.some(o => !(box[2] < o[0] || box[0] > o[2] || box[3] < o[1] || box[1] > o[3]))) continue; labels.push(box); c.lineWidth = 3; c.strokeStyle = bg; c.strokeText(txt, lx, ly); c.fillStyle = col; c.fillText(txt, lx, ly); return; }
    };
    const used = {}; for (const k in mu.M.G) used[mu.M.G[k].from] = (used[mu.M.G[k].from] || 0) + 1;
    const dots = mu.mix.filter(m => m.t.ll).map(m => ({ m, p: P(m.t.ll), r: 4 + Math.sqrt(m.w) * 14, u: used[m.t.id] }));
    Object.keys(donors).forEach(id => { const p = P(ORIGIN[id]); c.fillStyle = "#8a857a"; c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fill(); });
    if (isW() && st.ll) { const p = P(st.ll); c.strokeStyle = "#d2452e"; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 7, 0, 7); c.stroke(); }
    dots.forEach(o => { c.fillStyle = o.u ? "#d2452e" : "rgba(28,42,58,.55)"; c.globalAlpha = o.u ? 0.9 : 0.6; c.beginPath(); c.arc(o.p[0], o.p[1], o.r, 0, 7); c.fill(); c.globalAlpha = 1; c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); });
    dots.sort((a, b) => b.m.w - a.m.w).forEach(o => place(o.m.t.name + (o.u ? " ×" + o.u : ""), o.p[0], o.p[1], o.r, "700 11px 'Avenir Next Condensed','Arial Narrow',sans-serif", "#1c2a3a", "#f6f0df"));
    Object.keys(donors).forEach(id => { const p = P(ORIGIN[id]); place(SPORT[id].name.toLowerCase(), p[0], p[1], 3, "italic 10px sans-serif", "#6b665c", "#f6f0df"); });
  }
  document.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("mwhere") && e.target.open) drawMusicMap(); }, true);
  function renderAnthem() {
    const mu = music(), G = mu.M.G, p = mu.piece, Y = st.S.year != null ? st.S.year : NOW;
    const v = k => k === "tempo" ? p.bpm + " beats a minute" : MGENE[k].opts[G[k].v];
    const meterTxt = { two: "2/4", four: "4/4", three: "3/4", six: "6/8", nine: "9/8", free: "free time" }[G.meter.v];
    $("anthem").innerHTML = `<div class="ttl">${esc(mu.title)}</div>
      <div class="meta">${G.form.v === "hush" ? "no music" : esc(mu.key) + " " + esc(MGENE.scale.opts[G.scale.v]) + " · " + meterTxt + " · " + p.bpm + " bpm · " + esc(MGENE.lead.opts[G.lead.v]) + (G.drum.v !== "none" ? ", " + esc(MGENE.drum.opts[G.drum.v]) : "")} · ${Math.round(p.total)} s${Y !== NOW ? " · as it might have sounded in " + esc(yearText(Y)) : ""}</div>
      <div class="play"><button class="main" id="mplay">▶ Play the victory music</button><button id="msting">▶ Score sting</button><button id="mstop">■ Stop</button></div>
      ${mu.M.fixes.length ? `<div class="fixes"><b>The bandleader's changes.</b> ${mu.M.fixes.map(f => esc(f.why)).join(" ")}</div>` : ""}`;
    $("mplay").onclick = () => playMusic("piece"); $("msting").onclick = () => playMusic("sting"); $("mstop").onclick = stopMusic;
    const nm = id => id === "band" ? "the bandleader" : TRAD[id] ? TRAD[id].name : id;
    const tagN = t => TAGS[t] ? TAGS[t].n : t;
    $("mledger").innerHTML = `<table class="mtab">${MGENES.map(g => { const x = G[g.k], t = TRAD[x.from]; return `<tr><td>${esc(g.label)}</td><td><b>${esc(v(g.k))}</b><div class="from">from ${esc(nm(x.from))}${t && t.ll ? ", " + esc(t.place) : ""}${x.was ? " (was " + esc(MGENE[g.k].opts[x.was] || x.was) + ")" : ""}${t ? " · " + esc(tagN(t.tag)) : ""}</div></td></tr>`; }).join("")}</table>
      <h3>The traditions in the mix</h3><div class="trads">${mu.mix.map(m => { const via = m.via.map(x => x.why === "here" ? "the crowd where you tapped" : x.why === "home" ? "the home town of " + SPORT[x.id].name.toLowerCase() : SPORT[x.id].name.toLowerCase() + " crowds"); return `<div class="tr"><span class="w">${Math.round(m.w * 100)}%</span><b>${esc(m.t.name)}</b> · ${esc(m.t.place)} · since ${esc(yearText(m.t.from))}<br>${esc(m.t.note)}<div class="via">via ${esc([...new Set(via)].join(", "))}</div></div>`; }).join("")}</div>`;
    if (document.querySelector(".mwhere").open) drawMusicMap(); drawRoll(bandLive && bandLive.piece ? bandLive.piece : p); lyricAt(-1);
  }

  function show(p) {
    st.panel = p; document.querySelectorAll(".panel").forEach(e => e.classList.toggle("on", e.id === "p-" + p)); document.querySelectorAll("#steps button").forEach(b => b.classList.toggle("on", b.dataset.p === p));
    if (p === "map") drawMap(); if (p === "rules") renderRules(); if (p === "kit") renderKit(); if (p === "match") { startMatch(); renderAnthem(); } if (p === "shop") renderShop(); if (p === "notes") renderNotes();
    const on = document.querySelector("#steps button.on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "nearest", block: "nearest" });
  }
  document.querySelectorAll("#steps button").forEach(b => b.onclick = () => { show(b.dataset.p); });
  function go(p) { show(p); window.scrollTo({ top: document.getElementById("steps").offsetTop, behavior: "auto" }); }
  document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  // on a phone the two sliders fold to a label each, so the map comes first
  document.querySelectorAll(".timebar .yrrow").forEach(b => { b.onclick = () => { const t = b.parentElement, on = !t.classList.contains("open"); document.querySelectorAll(".timebar").forEach(o => o.classList.remove("open")); t.classList.toggle("open", on); }; });
  const reroll = () => { st.reroll++; regen(); if (st.panel === "match") window.scrollTo({ top: document.getElementById("steps").offsetTop }); };
  $("reroll").onclick = reroll; $("reroll2").onclick = reroll;
  let rz = 0; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (st.panel === "map") drawMap(); if (st.panel === "kit") renderKit(); if (st.panel === "match") sizeMatch(); }, 120); });

  // the explanation at the top: shown on a first visit, folded to a "What is this?" link once dismissed
  (function intro() {
    const el = $("intro"), seen = (() => { try { return localStorage.getItem("msz.intro") === "1"; } catch (_) { return false; } })();
    const set = closed => { el.classList.toggle("closed", closed); $("introtoggle").hidden = !closed; try { localStorage.setItem("msz.intro", closed ? "1" : "0"); } catch (_) { } };
    if (seen || location.hash.length > 1 || new URLSearchParams(location.search).get("room")) { el.classList.add("closed"); $("introtoggle").hidden = false; }
    $("introgo").onclick = () => { set(true); show("map"); $("steps").scrollIntoView({ behavior: "smooth" }); };
    $("introtoggle").onclick = () => set(false);
    $("introx").onclick = () => set(true);
    $("introsteps").onclick = () => { const o = el.classList.toggle("open"); $("introsteps").setAttribute("aria-expanded", o); $("introsteps").textContent = o ? "Less ▴" : "How it works ▾"; };
  })();
  readHash(); setEra(); relayout(); modeUI(); yearUI(); regen(); poolUI(); drawMap();
  // ======================= play =======================
  // Watch: the computer plays both sides. Play the computer: you take the home side (yellow ring, P1).
  // Play online: two people, one room on the shared Cloudflare relay; the host's browser runs the match.
  st.play = "watch";
  function setPlay(pm) {
    if (pm === st.play) return; st.play = pm;
    document.querySelectorAll("#playseg button").forEach(b => b.classList.toggle("on", b.dataset.pm === pm));
    const touch = matchMedia("(pointer: coarse)").matches; $("touchpad").hidden = pm === "watch" || !touch;
    $("spd").hidden = pm !== "watch";
    if (pm !== "online") netClose();
    $("online").hidden = pm !== "online"; if (pm === "online") onlineUI();

    st.speed = 1; $("spd").textContent = "Speed 1×"; startMatch();
    if (pm !== "watch") setTimeout(() => $("stadium").scrollIntoView({ block: "start", behavior: "smooth" }), 50);
  }
  document.querySelectorAll("#playseg button").forEach(b => b.onclick = () => setPlay(b.dataset.pm));
  // ---- input: keys, a touch stick and buttons, a gamepad ----
  const keys = {}, KA = ["Space", "KeyJ", "KeyZ", "Enter"], KB = ["ShiftLeft", "ShiftRight", "KeyK", "KeyX"];
  const playing = () => st.panel === "match" && st.play !== "watch" && st.sim;
  window.addEventListener("keydown", e => { if (!playing() || e.target.tagName === "INPUT") return; keys[e.code] = true; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
  window.addEventListener("keyup", e => { keys[e.code] = false; });
  const touchIn = { x: 0, y: 0, a: false, b: false };
  (function stickUI() {
    const el = $("stick"), knob = el.querySelector("i"); let id = null;
    const at = e => { const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } touchIn.x = x; touchIn.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
    el.addEventListener("pointerdown", e => { id = e.pointerId; el.setPointerCapture(id); at(e); });
    // iOS: a held touch would otherwise start text selection or the callout menu
    $("touchpad").addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    $("touchpad").addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("pointermove", e => { if (e.pointerId === id) at(e); });
    const up = e => { if (e.pointerId !== id) return; id = null; touchIn.x = touchIn.y = 0; knob.style.transform = ""; };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    [["bA", "a"], ["bB", "b"]].forEach(([b, k]) => { const x = $(b); x.addEventListener("pointerdown", e => { e.preventDefault(); touchIn[k] = true; }); ["pointerup", "pointercancel", "pointerleave"].forEach(ev => x.addEventListener(ev, () => { touchIn[k] = false; })); });
  })();
  let lastSent = "";
  function readInput() {
    let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    let a = KA.some(k => keys[k]) || touchIn.a, b = KB.some(k => keys[k]) || touchIn.b;
    if (touchIn.x || touchIn.y) { x = touchIn.x; y = touchIn.y; }
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null;
    if (gp) { if (Math.hypot(gp.axes[0], gp.axes[1]) > 0.2) { x = gp.axes[0]; y = gp.axes[1]; } if (gp.buttons[14] && gp.buttons[14].pressed) x = -1; if (gp.buttons[15] && gp.buttons[15].pressed) x = 1; if (gp.buttons[12] && gp.buttons[12].pressed) y = -1; if (gp.buttons[13] && gp.buttons[13].pressed) y = 1; a = a || gp.buttons[0].pressed; b = b || (gp.buttons[1] && gp.buttons[1].pressed) || (gp.buttons[2] && gp.buttons[2].pressed); }
    const mg = Math.hypot(x, y); if (mg > 1) { x /= mg; y /= mg; }
    return { pad: { x, y }, a, b };
  }
  function pollInput() {
    if (!playing()) return; const inp = readInput(), m = st.sim;
    if (net.role === "guest") { const k = JSON.stringify([Math.round(inp.pad.x * 20), Math.round(inp.pad.y * 20), inp.a, inp.b]); if (k !== lastSent) { lastSent = k; netSend({ k: "in", i: inp }); } return; }
    m.input(0, inp);
  }
  // ---- online: rooms on the shared relay (the same one Beat-Off and Crush Commando use) ----
  const MP_SERVER = new URLSearchParams(location.search).get("server") || "wss://crush-commando-mp.samuelling.workers.dev";
  const code4 = () => Array.from({ length: 4 }, () => "BCDFGHJKLMNPQRSTVWXZ"[Math.floor(Math.random() * 20)]).join("");
  function netSend(e, to) { const ws = net.ws; if (!ws || ws.readyState !== 1 || !net.id) return; const o = { t: "ev", e }; if (to) o.to = to; ws.send(JSON.stringify(o)); }
  function netClose() { if (net.ws) { const w = net.ws; net.ws = null; try { w.close(); } catch (_) { } } Object.assign(net, { code: null, id: null, role: null, ready: false, peerCount: 0, S: null }); net.peers.clear(); history.replaceState(null, "", location.pathname + location.hash); }
  function roles() {
    const all = [{ id: net.id, n: net.n }].concat([...net.peers.values()]).sort((a, b) => a.n - b.n);
    net.hostId = all[0].id; const was = net.role; net.role = net.hostId === net.id ? "host" : all[1] && all[1].id === net.id ? "guest" : "watcher";
    net.peerCount = all.length - 1; net.ready = all.length >= 2;
    if (was !== net.role || true) { onlineUI(); if (st.play === "online") startMatch(); }
  }
  function joinRoom(code) {
    netClose(); net.code = code.toUpperCase(); onlineUI("Connecting…");
    let ws; try { ws = new WebSocket(MP_SERVER + "/room/megasportz-" + net.code.toLowerCase()); } catch (e) { return onlineUI("Could not reach the game server."); }
    net.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: "hi", name: "Player", col: 0 }));
    ws.onmessage = ev => { if (net.ws !== ws || ev.data === "pong") return; let m; try { m = JSON.parse(ev.data); } catch (_) { return; } onNet(m); };
    ws.onclose = ev => { if (net.ws !== ws) return; net.ws = null; net.ready = false; onlineUI(ev.reason === "room full" ? "That room is full." : "Lost the connection to the room."); if (st.play === "online") startMatch(); };
    history.replaceState(null, "", location.pathname + "?room=" + net.code + location.hash);
  }
  setInterval(() => { if (net.ws && net.ws.readyState === 1) net.ws.send("ping"); }, 20000);
  function onNet(m) {
    if (m.t === "welcome") { net.id = m.id; net.n = m.n; (m.peers || []).forEach(p => net.peers.set(p.id, { id: p.id, n: p.n })); roles(); return; }
    if (m.t === "join") { net.peers.set(m.id, { id: m.id, n: m.n }); roles(); return; }
    if (m.t === "leave") { net.peers.delete(m.id); roles(); return; }
    if (m.t !== "ev" || !m.e) return;
    const e = m.e, from = m.id;
    if (e.k === "sport" && from === net.hostId && e.S && e.S.genes) { net.S = e.S; st.S = e.S; st.rb = buildRulebook(e.S); st.mus = null; if (st.play === "online") { startMatch(); renderAnthem(); }; return; }
    if (e.k === "sn" && from === net.hostId && st.sim && st.sim.remote) { st.sim.applySnap(e.s); return; }
    if (e.k === "cap" && from === net.hostId) { st.caps.unshift({ text: e.text, k: e.kk }); st.caps.length = Math.min(st.caps.length, 4); renderCaps(); return; }
    if (e.k === "in" && net.role === "host" && st.sim && st.sim.ctl && st.sim.ctl[1]) { const g = [...net.peers.values()].sort((a, b) => a.n - b.n)[0]; if (g && g.id === from) st.sim.input(1, e.i); return; }
  }
  function onlineUI(msg) {
    const el = $("online"); if (st.play !== "online") return;
    const link = location.origin + location.pathname + "?room=" + net.code + location.hash;
    if (!net.code) { el.innerHTML = `<div class="row"><button id="mkroom">Create a room</button> or <input id="joincode" maxlength="4" placeholder="CODE" aria-label="Room code"><button id="joinroom">Join</button></div><div class="who">${esc(msg || "Two players: the room's host plays the home side (P1, yellow ring), the second player the away side (P2, blue). Anyone else watches.")}</div>`; $("mkroom").onclick = () => joinRoom(code4()); $("joinroom").onclick = () => { const c = $("joincode").value.trim(); if (/^[a-z]{4}$/i.test(c)) joinRoom(c); }; return; }
    const who = !net.id ? (msg || "Connecting…") : net.role === "host" ? (net.ready ? "You host and play the home side (P1). " + net.peerCount + (net.peerCount === 1 ? " other person" : " others") + " in the room." : "Waiting for a second player. Send them the code or the link.") : net.role === "guest" ? "You play the away side (P2, blue ring). The host's browser runs the match." : "The room has two players already; you are watching.";
    el.innerHTML = `<div>Room</div><div class="code">${esc(net.code)}</div><div class="link">${esc(link)}</div><div class="row"><button id="cplink">Copy link</button><button id="leave">Leave</button></div><div class="who">${esc(msg && net.id ? msg : who)}</div>`;
    $("cplink").onclick = () => { navigator.clipboard && navigator.clipboard.writeText(link); $("cplink").textContent = "Copied"; };
    $("leave").onclick = () => { netClose(); onlineUI(); startMatch(); };
  }
  { const rc = new URLSearchParams(location.search).get("room"); if (rc && /^[a-z]{4}$/i.test(rc)) setTimeout(() => { show("match"); setPlay("online"); joinRoom(rc); }, 300); }

  window.MEGA = { st, show, regen, cfg, setMode, drawMap, setPlay, net, dbg: () => ({ band: !!bandLive, piece: !!(bandLive && bandLive.piece), raf: rollRaf, sound: st.sound }) };
})();
