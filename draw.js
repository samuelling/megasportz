// The 16-bit look: when on, the match is drawn at console resolution and text uses a pixel font.
const RETRO = { on: false };
function uiFont(px) { return RETRO.on ? "8px 'Press Start 2P', monospace" : "800 " + px + "px 'Avenir Next Condensed','Arial Narrow',sans-serif"; }
// MEGAsportz drawing: the projection, the playing surface, the figures in their kit, the objects.
"use strict";

const SURF = {
  grass: { a: "#5f9e5a", b: "#58955380", line: "#f6f3e7" },
  court: { a: "#d8a868", b: "#c9975a80", line: "#fbf8ee" },
  ice: { a: "#e7f1f6", b: "#d5e6ee90", line: "#c8473a" },
  water: { a: "#3f93c8", b: "#63add880", line: "#f6f3e7" },
  sand: { a: "#e7d09c", b: "#dcc28980", line: "#2f6f9f" },
  dirt: { a: "#bb8c5c", b: "#ad7f5180", line: "#f6f3e7" },
  mat: { a: "#3767b2", b: "#e3b53c", line: "#f6f3e7" },
  table: { a: "#2f7250", b: "#2a674880", line: "#f6f3e7" },
  snow: { a: "#f2f5f8", b: "#d9e3ec", line: "#2f6f9f" },
};
const ARENA_W = { rect: 62, oval: 76, diamond: 96, ring: 96, strip: 34, box: 58, course: 54, table: 56 };

// World: x runs down the screen (0 = far end, 100 = near end), y across, z up.
function makeView(cw, maxH, W, figH, extraTop, extraBottom) {
  const L = 100, k = 0.6, pad = 12;
  let s = (cw - 2 * pad) / Math.max(W, 40);
  const head = figH * 1.35 + (extraTop || 0), foot = extraBottom || 0;
  let h = (L * k + head + foot) * s + 26;
  if (h > maxH) { s = (maxH - 26) / (L * k + head + foot); h = maxH; }
  const ox = (cw - W * s) / 2, oy = head * s + 8;
  const V = { L, W, k, s, ox, oy, cw, h, figH };
  V.P = (x, y, z) => [ox + y * s, oy + x * s * k - (z || 0) * s];
  return V;
}

function arenaPath(shape, W) {
  const pts = [], c = W / 2;
  if (shape === "oval" || shape === "ring") {
    const rx = 50, ry = shape === "ring" ? Math.min(50, W / 2) : W / 2;
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; pts.push([50 + Math.cos(a) * rx, c + Math.sin(a) * ry]); }
  } else if (shape === "diamond") { pts.push([0, c], [50, W], [100, c], [50, 0]); }
  else if (shape === "course") {
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = 1 + 0.045 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 5); pts.push([50 + Math.cos(a) * 52 * r, c + Math.sin(a) * (W / 2 + 2) * r]); }
  } else pts.push([0, 0], [0, W], [100, W], [100, 0]);
  return pts;
}
function clampArena(p, shape, W, m) {
  const c = W / 2; m = m || 0;
  if (shape === "oval" || shape === "ring" || shape === "course") {
    const rx = 50 - m, ry = (shape === "ring" ? Math.min(50, c) : c) - m, dx = (p.x - 50) / rx, dy = (p.y - c) / ry, d = Math.hypot(dx, dy);
    if (d > 1) { p.x = 50 + dx / d * rx; p.y = c + dy / d * ry; }
  } else if (shape === "diamond") {
    const dx = Math.abs(p.x - 50) / (50 - m), dy = Math.abs(p.y - c) / (c - m), d = dx + dy;
    if (d > 1) { p.x = 50 + (p.x - 50) / d; p.y = c + (p.y - c) / d; }
  } else { p.x = Math.max(m, Math.min(100 - m, p.x)); p.y = Math.max(m, Math.min(W - m, p.y)); }
  return p;
}

function vPoly(c, V, pts, fill, stroke, lw) {
  c.beginPath(); pts.forEach((p, i) => { const q = V.P(p[0], p[1], p[2] || 0); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
}
function vLine(c, V, a, b, stroke, lw) { const p = V.P(a[0], a[1], a[2] || 0), q = V.P(b[0], b[1], b[2] || 0); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
function vCircle(c, V, x, y, r, fill, stroke, lw, z) { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z || 0]); } vPoly(c, V, pts, fill, stroke, lw); }

function drawArena(c, V, surface, shape) {
  const st = SURF[surface], pts = arenaPath(shape, V.W), s = V.s;
  c.save();
  if (surface === "table") { // a slab on legs
    const t = 2.6, TH = V.tableH || 12;
    [[98, 4], [98, V.W - 4]].forEach(p => { const a = V.P(p[0], p[1], -t), b = V.P(p[0], p[1], -TH); c.strokeStyle = "#5b3e24"; c.lineWidth = s * 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    vPoly(c, V, [[100, 0, -t], [100, V.W, -t], [100, V.W, 0], [100, 0, 0]], "#6b4a2c");
  }
  vPoly(c, V, pts, st.a);
  c.beginPath(); pts.forEach((p, i) => { const q = V.P(p[0], p[1]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.clip();
  if (surface === "mat") { vPoly(c, V, arenaPath(shape, V.W).map(p => [50 + (p[0] - 50) * 0.8, V.W / 2 + (p[1] - V.W / 2) * 0.8]), st.b); }
  else if (surface === "water") { c.strokeStyle = st.b; c.lineWidth = 1; for (let x = 3; x < 100; x += 6) for (let y = (x % 12) ? 2 : 6; y < V.W; y += 9) { const p = V.P(x, y); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + s * 1.5, p[1] - s * 0.5, p[0] + s * 3, p[1]); c.stroke(); } }
  else if (surface === "sand" || surface === "dirt") { c.fillStyle = st.b; for (let i = 0; i < 160; i++) { const p = V.P((i * 37.7) % 100, (i * 91.3) % V.W); c.fillRect(p[0], p[1], 1.6, 1.2); } }
  else if (surface === "snow") { c.fillStyle = st.b; for (let i = 0; i < 70; i++) { const p = V.P((i * 37.7) % 100, (i * 61.3) % V.W); c.beginPath(); c.ellipse(p[0], p[1], s * (2 + (i % 4)), s * 0.7, 0, 0, 7); c.fill(); } }
  else if (surface === "ice") { c.strokeStyle = st.b; c.lineWidth = 1; for (let i = 0; i < 26; i++) { const p = V.P((i * 41.3) % 100, (i * 67.9) % V.W); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + s * 5, p[1] + s * ((i % 3) - 1)); c.stroke(); } }
  else { for (let x = 0; x < 100; x += 20) vPoly(c, V, [[x, -5], [x, V.W + 5], [x + 10, V.W + 5], [x + 10, -5]], st.b); }
  c.restore();
  vPoly(c, V, pts, null, st.line, Math.max(1.5, s * 0.5));
  if (shape === "box") { // far wall and glass sides
    const h = V.figH * 1.5;
    vPoly(c, V, [[0, 0, 0], [0, V.W, 0], [0, V.W, h], [0, 0, h]], "rgba(240,236,224,.82)", "#1c2a3a", 1.5);
    vLine(c, V, [0, 0, h], [100, 0, h * 0.5], "rgba(28,42,58,.45)", 2); vLine(c, V, [0, V.W, h], [100, V.W, h * 0.5], "rgba(28,42,58,.45)", 2);
    vLine(c, V, [0, 0, 0], [0, 0, h], "#1c2a3a", 2); vLine(c, V, [0, V.W, 0], [0, V.W, h], "#1c2a3a", 2);
  }
}

// ---------- objects ----------
const OBJ_R = { big: 1.7, oval: 1.7, hard: 0.85, hollow: 0.95, shut: 1.0, puck: 1.1, disc: 1.8, stone: 1.9, dart: 1.5, weight: 1.15, none: 0 };
function drawObject(c, x, y, r, type, spin) {
  r = Math.max(2.6, r); c.save(); c.translate(x, y); c.lineWidth = Math.max(1, r * 0.16); c.strokeStyle = "#1c2a3a";
  const a = spin || 0;
  if (type === "big") { c.fillStyle = "#f3efe4"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r, a + 2.2, a + 4.1); c.stroke(); c.beginPath(); c.arc(-Math.cos(a) * r * 0.9, -Math.sin(a) * r * 0.9, r, a - 0.95, a + 0.95); c.stroke(); }
  else if (type === "oval") { c.rotate(a * 0.5 + 0.5); c.fillStyle = "#8f4f2c"; c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#f3efe4"; c.beginPath(); c.moveTo(-r * 0.5, 0); c.lineTo(r * 0.5, 0); c.stroke(); }
  else if (type === "hard") { c.fillStyle = "#c8362b"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#f3efe4"; c.lineWidth = Math.max(0.8, r * 0.12); c.beginPath(); c.arc(0, 0, r * 0.6, a, a + 2.4); c.stroke(); }
  else if (type === "hollow") { c.fillStyle = "#d6e02b"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#f6f6e0"; c.beginPath(); c.arc(r * 0.7, 0, r * 0.9, 2.2 + a, 4.1 + a); c.stroke(); }
  else if (type === "shut") { c.rotate(a); c.fillStyle = "#fbfaf4"; c.beginPath(); c.moveTo(-r * 1.2, -r * 0.9); c.lineTo(r * 0.5, -r * 0.25); c.lineTo(r * 0.5, r * 0.25); c.lineTo(-r * 1.2, r * 0.9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#c98f62"; c.beginPath(); c.arc(r * 0.6, 0, r * 0.4, 0, 7); c.fill(); c.stroke(); }
  else if (type === "puck") { c.fillStyle = "#14161a"; c.beginPath(); c.ellipse(0, 0, r, r * 0.5, 0, 0, 7); c.fill(); c.strokeStyle = "#5b6068"; c.stroke(); }
  else if (type === "disc") { c.fillStyle = "#f3efe4"; c.beginPath(); c.ellipse(0, 0, r * 1.25, r * 0.5, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#d2452e"; c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.26, 0, 0, 7); c.stroke(); }
  else if (type === "stone") { c.fillStyle = "#8d9299"; c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#d2452e"; c.lineWidth = Math.max(1.5, r * 0.3); c.beginPath(); c.moveTo(-r * 0.4, -r * 0.55); c.lineTo(r * 0.4, -r * 0.55); c.stroke(); }
  else if (type === "weight") { const g = c.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, "#9aa0a8"); g.addColorStop(1, "#2c3138"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); }
  else if (type === "dart") { c.rotate(a); c.strokeStyle = "#1c2a3a"; c.lineWidth = Math.max(1.4, r * 0.22); c.beginPath(); c.moveTo(-r * 1.4, 0); c.lineTo(r * 1.4, 0); c.stroke(); c.fillStyle = "#d2452e"; c.beginPath(); c.moveTo(-r * 1.4, 0); c.lineTo(-r * 0.7, -r * 0.6); c.lineTo(-r * 0.5, 0); c.lineTo(-r * 0.7, r * 0.6); c.closePath(); c.fill(); }
  c.restore();
}
function drawShadow(c, x, y, r) { c.fillStyle = "rgba(20,28,38,.22)"; c.beginPath(); c.ellipse(x, y, Math.max(2, r), Math.max(1, r * 0.45), 0, 0, 7); c.fill(); }

// ---------- figures ----------
function kitOf(S, role) {
  const g = k => S.genes[k].v;
  if (role === "official") {
    const m = { stripes: { top: "jersey", bottom: "trousers", head: "cap", c1: "#f6f3e7", c2: "#14161a", pat: "stripes", bc: "#14161a", capc: "#14161a" }, black: { top: "jersey", bottom: "shorts", head: "none", c1: "#14161a", c2: "#14161a", pat: "plain", bc: "#14161a" }, whitecoat: { top: "coat", bottom: "trousers", head: "hat", c1: "#f6f3e7", c2: "#f6f3e7", pat: "plain", bc: "#2a2f3a" }, blazer: { top: "blazer", bottom: "trousers", head: "none", c1: "#22325a", c2: "#f6f3e7", pat: "plain", bc: "#b9b3a2" }, robes: { top: "robe", bottom: "trousers", head: "eboshi", c1: "#6a2f8c", c2: "#e2a21f", pat: "plain", bc: "#6a2f8c" }, bowtie: { top: "formal", bottom: "trousers", head: "none", c1: "#f6f3e7", c2: "#14161a", pat: "plain", bc: "#14161a" } }[g("offkit")];
    return Object.assign({ armor: "none", hands: "bare", feet: "flats", loco: "foot", tool: null }, m);
  }
  return { top: g("top"), bottom: g("bottom"), head: g("head"), armor: g("armor"), hands: g("hands"), feet: g("loco") === "skate" ? "skates" : g("feet"), loco: g("loco"), roller: g("loco") === "skate" && g("surface") === "court" };
}

// Draws one person, feet at (px, py), h pixels tall.
function drawFigure(c, px, py, h, K, o) {
  o = o || {}; const u = h, face = o.face || 1, c1 = o.c1 || K.c1 || "#c8362b", c2 = o.c2 || K.c2 || "#f4efe2", skin = o.skin || "#e6b48a", pat = o.pat || K.pat || "plain", ink = "#1c2a3a";
  const big = u > 70, lw = big ? Math.max(1.5, u * 0.011) : Math.max(1, u * 0.02);
  let pose = o.pose || "stand", ph = o.phase || 0;
  c.save(); c.translate(px, py); c.lineCap = "round"; c.lineJoin = "round";
  const loco = K.loco || "foot";
  // some poses make no sense on a horse, a bike, skis, in water or in a boat: map them to the nearest one that does
  if (!o.dry) {
    if ((loco === "horse" || loco === "wheel") && ["kick", "lunge", "squat", "down"].includes(pose)) pose = pose === "lunge" ? "reach" : "stand";
    if (loco === "ski" && ["kick", "lunge"].includes(pose)) pose = "squat";
    if (loco === "boat" && ["kick", "lunge", "squat", "down", "stand"].includes(pose)) pose = "row";
    if (loco === "swim" && pose === "down") pose = "swim";
  }
  if (loco === "swim" && !o.dry) {
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, u * 0.3, u * 0.09, 0, 0, 7); c.stroke();
    c.beginPath(); c.rect(-u * 2, -u * 3, u * 4, u * 3); c.clip(); c.translate(0, u * 0.56); if (pose === "run") pose = "swim";
  }
  if (loco === "horse" && !o.dry) drawHorse(c, u, ph, pose === "run", face);
  if (loco === "wheel" && !o.dry) drawBike(c, u, ph, face);
  if (loco === "ski" && !o.dry && pose !== "down") drawSkis(c, u, ph, face, pose);
  if (loco === "boat" && !o.dry) { drawBoat(c, u, ph, face); c.beginPath(); c.rect(-u * 2, -u * 3, u * 4, u * 2.78); c.clip(); c.translate(0, u * 0.3); if (pose === "run") pose = "row"; }
  if (o.rot) { c.translate(0, -u * 0.5); c.rotate(o.rot); c.translate(0, u * 0.5); }
  if (pose === "down") { c.translate(0, -u * 0.09); c.rotate(Math.PI / 2 * face); c.translate(0, u * 0.1); }
  c.scale(face, 1);
  const mounted = (loco === "horse" || loco === "wheel") && !o.dry, moving = o.pose === "run";
  // seat the rider: hips on the horse's back (rising a little at the trot), or on the saddle of the bike
  if (loco === "horse" && !o.dry) c.translate(0, -u * 0.28 - (moving ? Math.abs(Math.sin(ph * 1.3)) * 0.04 * u : 0));
  if (loco === "wheel" && !o.dry) c.translate(-0.06 * u, -u * 0.06);
  const hipY = -0.47 * u, shY = -0.79 * u, legL = 0.47 * u;
  const top = K.top, bot = top === "skinsuit" ? "tights" : (top === "dress" ? "skirt" : K.bottom);
  const wide = top === "padded" || K.armor === "shoulders" || K.armor === "full";
  const tw = (wide ? 0.42 : top === "singlet" ? 0.23 : 0.28) * u, bw = 0.2 * u;
  const longCoat = top === "coat" || top === "robe";
  // colours
  const offWhite = "#f4f1e6";
  let topCol = c1, sleeve = c1, sleeveLong = false;
  if (top === "whites") { topCol = offWhite; sleeve = offWhite; sleeveLong = true; }
  else if (top === "flannel") { topCol = "#efe9d8"; sleeve = "#efe9d8"; }
  else if (top === "jacket") { topCol = o.jc || (K.colors === "corners" ? c1 : offWhite); if (K.colors === "corners" && c1 === "#c8362b") topCol = offWhite; sleeve = topCol; sleeveLong = true; }
  else if (top === "bare") { topCol = skin; sleeve = skin; }
  else if (top === "singlet") sleeve = skin;
  else if (top === "silks") { sleeve = c2; sleeveLong = true; }
  else if (top === "skinsuit") sleeveLong = true;
  else if (top === "formal") { topCol = "#f6f3e7"; sleeve = "#f6f3e7"; sleeveLong = true; }
  else if (top === "coat") { topCol = "#f6f3e7"; sleeve = "#f6f3e7"; sleeveLong = true; }
  else if (top === "robe") { sleeve = c1; sleeveLong = true; }
  else if (top === "blazer") { sleeve = c1; sleeveLong = true; }
  else if (top === "padded") sleeve = c1;
  let botCol = K.bc || c2;
  if (!K.bc) {
    if (top === "whites" || top === "flannel") botCol = top === "flannel" ? "#d9d3c2" : offWhite;
    else if (top === "jacket") botCol = topCol;
    else if (top === "formal" || top === "polo") botCol = bot === "trousers" ? "#2a2f3a" : c2;
    else if (top === "skinsuit" || top === "dress") botCol = c1;
    else if (bot === "breeches") botCol = "#efe6d0";
    else if (top === "bare" && (bot === "trunks" || bot === "mawashi" || bot === "shorts")) botCol = c1;
    if (botCol === topCol && top !== "jacket" && top !== "skinsuit" && top !== "dress" && top !== "whites") botCol = c2 === topCol ? ink : c2;
  }
  const sock = (bot === "shorts" || bot === "padpants" || bot === "skirt") && (K.feet === "studs" || K.feet === "skates") ? c1 : null;
  // legs
  let la = 0.07;
  if (pose === "run") la = Math.sin(ph) * (loco === "skate" ? 0.38 : 0.55);
  if (pose === "kick") la = 0.9; if (pose === "lunge") la = 0.6; if (pose === "squat") la = 0.35;
  const legs = mounted ? [] : [-1, 1];
  const drawLeg = sgn => {
    const a = sgn * la * (pose === "squat" ? -1 : 1), hx = sgn * 0.07 * u, kx = hx + Math.sin(a) * legL * 0.5, ky = hipY + Math.cos(a) * legL * 0.5;
    const a2 = pose === "run" ? a - Math.max(0, -Math.sin(ph) * sgn) * 0.5 : a, fx = kx + Math.sin(a2) * legL * 0.5, fy = ky + Math.cos(a2) * legL * 0.5;
    const seg = (x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const covered = ["trousers", "tights", "breeches", "padpants"].includes(bot) || longCoat;
    seg(hx, hipY, kx, ky, covered ? botCol : skin, bot === "padpants" ? 0.15 : 0.1);
    seg(kx, ky, fx, fy, bot === "trousers" || bot === "tights" ? botCol : bot === "breeches" ? "#2b2118" : sock || skin, 0.085);
    if (bot === "shorts") seg(hx, hipY, hx + (kx - hx) * 0.62, hipY + (ky - hipY) * 0.62, botCol, 0.125);
    if (K.feet === "boots" && bot !== "breeches") seg(kx + (fx - kx) * 0.45, ky + (fy - ky) * 0.45, fx, fy, "#2b2118", 0.095);
    if (K.armor === "shins" || K.armor === "full") seg(kx + (fx - kx) * 0.2, ky + (fy - ky) * 0.2, fx - (fx - kx) * 0.1, fy - (fy - ky) * 0.1, "#f6f3e7", 0.06);
    if (K.armor === "legpads") { seg(kx - (kx - hx) * 0.25, ky - (ky - hipY) * 0.25, fx, fy, "#f1ecdd", 0.17); c.strokeStyle = "#b9b3a2"; c.lineWidth = lw; c.beginPath(); c.moveTo(kx - 0.07 * u, ky); c.lineTo(kx + 0.07 * u, ky); c.stroke(); }
    // foot
    const fc = { studs: "#17191d", flats: "#f6f3e7", skates: "#17191d", barefoot: skin, spikes: "#d2452e", boots: "#2b2118" }[K.feet] || "#17191d";
    c.fillStyle = fc; c.beginPath(); c.ellipse(fx + 0.035 * u, fy - 0.012 * u, 0.075 * u, 0.035 * u, 0, 0, 7); c.fill();
    if (K.feet === "flats" && big) { c.strokeStyle = ink; c.lineWidth = lw * 0.7; c.stroke(); }
    if (K.feet === "skates") { c.strokeStyle = K.roller ? "#d2452e" : "#c9d3da"; c.lineWidth = Math.max(1, 0.02 * u); c.beginPath(); c.moveTo(fx - 0.07 * u, fy + 0.03 * u); c.lineTo(fx + 0.14 * u, fy + 0.03 * u); c.stroke(); }
    if (K.feet === "studs" && big) { c.fillStyle = "#f6f3e7"; for (let i = 0; i < 3; i++) c.fillRect(fx - 0.03 * u + i * 0.045 * u, fy + 0.02 * u, 0.015 * u, 0.02 * u); }
  };
  legs.forEach(drawLeg);
  if (mounted) {
    const legCol = ["trousers", "tights", "breeches", "padpants"].includes(bot) ? botCol : skin, shoe = K.feet === "boots" || bot === "breeches" ? "#2b2118" : K.feet === "spikes" ? "#d2452e" : "#17191d";
    const leg = (kx, ky, fx, fy, col) => { c.strokeStyle = col; c.lineWidth = 0.1 * u; c.beginPath(); c.moveTo(0, hipY); c.lineTo(kx, ky); c.stroke(); c.lineWidth = 0.085 * u; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke(); c.fillStyle = shoe; c.beginPath(); c.ellipse(fx + 0.03 * u, fy, 0.07 * u, 0.035 * u, 0, 0, 7); c.fill(); };
    if (loco === "horse") leg(0.13 * u, hipY + 0.17 * u, 0.06 * u, hipY + 0.36 * u, legCol);   // knee forward, foot in the stirrup at the belly
    else {   // pedalling: each foot follows its pedal round the crank; the knee is found from the two leg lengths
      const T = 0.235 * u, cx = 0.08 * u, cy = -0.14 * u, cr = 0.09 * u, a0 = (o.pose === "run" ? ph * 2 : 0.6);
      [a0 + Math.PI, a0].forEach((a, i) => {
        const fx = cx + Math.cos(a) * cr, fy = cy + Math.sin(a) * cr, dx = fx, dy = fy - hipY, L = Math.hypot(dx, dy), D = Math.min(L, 2 * T - 0.001), m = Math.sqrt(Math.max(0, T * T - D * D / 4));
        let nx = -dy / L, ny = dx / L; if (nx < 0) { nx = -nx; ny = -ny; }   // the knee bends forward
        leg(dx / 2 + nx * m, hipY + dy / 2 + ny * m, fx, fy, legCol);
      });
    }
  }
  // riders lean into it: a cyclist far forward over the bars, a galloping rider a little
  const lean = !o.dry && loco === "wheel" ? 0.5 : !o.dry && loco === "horse" && moving ? 0.2 : 0;
  if (lean) { c.save(); c.translate(0, hipY); c.rotate(lean); c.translate(0, -hipY); }
  // skirt / briefs / belt
  if (bot === "skirt" && !longCoat) { c.fillStyle = botCol; c.beginPath(); c.moveTo(-bw * 0.55, hipY - 0.05 * u); c.lineTo(bw * 0.55, hipY - 0.05 * u); c.lineTo(0.2 * u, hipY + 0.17 * u); c.lineTo(-0.2 * u, hipY + 0.17 * u); c.closePath(); c.fill(); if (big) { c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); } }
  if (bot === "trunks" || bot === "mawashi") { c.fillStyle = botCol; c.beginPath(); c.moveTo(-bw * 0.6, hipY - 0.07 * u); c.lineTo(bw * 0.6, hipY - 0.07 * u); c.lineTo(bw * 0.5, hipY + 0.05 * u); c.lineTo(0, hipY + 0.09 * u); c.lineTo(-bw * 0.5, hipY + 0.05 * u); c.closePath(); c.fill(); }
  // torso
  const torso = () => { c.beginPath(); c.moveTo(-tw / 2, shY); c.lineTo(tw / 2, shY); c.lineTo(bw / 2 + 0.02 * u, hipY + 0.02 * u); c.lineTo(-bw / 2 - 0.02 * u, hipY + 0.02 * u); c.closePath(); };
  if (longCoat) { const end = top === "robe" ? -0.06 * u : -0.2 * u; c.fillStyle = topCol; c.beginPath(); c.moveTo(-tw / 2, shY); c.lineTo(tw / 2, shY); c.lineTo(0.2 * u, end); c.lineTo(-0.2 * u, end); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); if (top === "robe") { c.strokeStyle = c2; c.lineWidth = 0.04 * u; c.beginPath(); c.moveTo(-0.1 * u, shY); c.lineTo(0.03 * u, hipY); c.moveTo(-0.14 * u, hipY); c.lineTo(0.14 * u, hipY); c.stroke(); } }
  else {
    c.fillStyle = topCol; torso(); c.fill();
    c.save(); torso(); c.clip();
    if (["jersey", "padded", "singlet", "polo", "silks", "skinsuit", "dress"].includes(top)) {
      c.fillStyle = c2;
      if (pat === "hoops") for (let y = shY + 0.05 * u; y < hipY; y += 0.11 * u) c.fillRect(-u, y, 2 * u, 0.05 * u);
      else if (pat === "stripes") for (let x = -0.21 * u; x < 0.22 * u; x += 0.1 * u) c.fillRect(x, shY, 0.05 * u, u);
      else if (pat === "sash") { c.beginPath(); c.moveTo(-tw / 2, shY); c.lineTo(-tw / 2 + 0.1 * u, shY); c.lineTo(bw / 2 + 0.03 * u, hipY + 0.03 * u); c.lineTo(bw / 2 - 0.08 * u, hipY + 0.03 * u); c.closePath(); c.fill(); }
      else if (pat === "halves") c.fillRect(0, shY, u, u);
      else if (pat === "diamonds") for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) { const dx = j * 0.11 * u + (i % 2) * 0.055 * u, dy = shY + 0.07 * u + i * 0.1 * u; c.beginPath(); c.moveTo(dx, dy - 0.045 * u); c.lineTo(dx + 0.04 * u, dy); c.lineTo(dx, dy + 0.045 * u); c.lineTo(dx - 0.04 * u, dy); c.closePath(); c.fill(); }
    }
    if (top === "flannel") { c.strokeStyle = c1; c.lineWidth = Math.max(0.6, 0.008 * u); for (let x = -0.2 * u; x < 0.21 * u; x += 0.055 * u) { c.beginPath(); c.moveTo(x, shY); c.lineTo(x, hipY + 0.03 * u); c.stroke(); } c.strokeStyle = ink; c.beginPath(); c.moveTo(0, shY); c.lineTo(0, hipY); c.stroke(); }
    if (top === "formal") { c.fillStyle = "#2b2b33"; c.beginPath(); c.moveTo(-u, shY); c.lineTo(-0.02 * u, shY + 0.2 * u); c.lineTo(-0.02 * u, hipY + 0.05 * u); c.lineTo(-u, hipY + 0.05 * u); c.closePath(); c.fill(); c.beginPath(); c.moveTo(u, shY); c.lineTo(0.02 * u, shY + 0.2 * u); c.lineTo(0.02 * u, hipY + 0.05 * u); c.lineTo(u, hipY + 0.05 * u); c.closePath(); c.fill(); }
    if (top === "blazer") { c.fillStyle = "#f6f3e7"; c.beginPath(); c.moveTo(-0.05 * u, shY); c.lineTo(0.05 * u, shY); c.lineTo(0, shY + 0.16 * u); c.closePath(); c.fill(); c.strokeStyle = "#c8362b"; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(0, shY + 0.02 * u); c.lineTo(0, shY + 0.14 * u); c.stroke(); }
    if (top === "jacket") { c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.moveTo(-0.08 * u, shY); c.lineTo(0.05 * u, hipY - 0.08 * u); c.moveTo(0.08 * u, shY); c.lineTo(-0.02 * u, shY + 0.14 * u); c.stroke(); c.fillStyle = K.colors === "corners" ? c1 : ink; c.fillRect(-u, hipY - 0.1 * u, 2 * u, 0.05 * u); }
    if (K.armor === "chest") { c.fillStyle = "#2a2f3a"; c.beginPath(); c.roundRect(-0.1 * u, shY + 0.04 * u, 0.2 * u, 0.24 * u, 0.04 * u); c.fill(); }
    c.restore();
    c.strokeStyle = ink; c.lineWidth = lw; torso(); c.stroke();
    if (top === "polo" || top === "whites" || top === "flannel") { c.fillStyle = top === "polo" ? c2 : "#fffdf5"; c.beginPath(); c.moveTo(-0.06 * u, shY - 0.012 * u); c.lineTo(0, shY + 0.05 * u); c.lineTo(0.06 * u, shY - 0.012 * u); c.closePath(); c.fill(); if (big) c.stroke(); }
    if (top === "formal") { c.fillStyle = ink; c.beginPath(); c.moveTo(0, shY + 0.03 * u); c.lineTo(-0.045 * u, shY); c.lineTo(-0.045 * u, shY + 0.06 * u); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, shY + 0.03 * u); c.lineTo(0.045 * u, shY); c.lineTo(0.045 * u, shY + 0.06 * u); c.closePath(); c.fill(); }
    if (top === "bare" && big) { c.strokeStyle = "rgba(28,42,58,.35)"; c.lineWidth = lw; c.beginPath(); c.arc(-0.06 * u, shY + 0.1 * u, 0.05 * u, 0.3, 2.6); c.arc(0.06 * u, shY + 0.1 * u, 0.05 * u, 0.5, 2.8); c.stroke(); }
    if (wide) { c.fillStyle = topCol; c.strokeStyle = ink; c.lineWidth = lw; [-1, 1].forEach(sg => { c.beginPath(); c.ellipse(sg * tw * 0.42, shY + 0.02 * u, 0.09 * u, 0.055 * u, 0, 0, 7); c.fill(); c.stroke(); }); }
  }
  if (bot === "mawashi") { c.fillStyle = botCol; c.fillRect(-bw * 0.72, hipY - 0.12 * u, bw * 1.44, 0.075 * u); c.strokeStyle = ink; c.lineWidth = lw; c.strokeRect(-bw * 0.72, hipY - 0.12 * u, bw * 1.44, 0.075 * u); }
  if (K.armor === "hips") { c.fillStyle = "#9b9c92"; c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.roundRect(-0.18 * u, hipY - 0.13 * u, 0.36 * u, 0.11 * u, 0.04 * u); c.fill(); c.stroke(); }
  if (big && o.num != null && ["jersey", "padded", "singlet", "polo"].includes(top) && !(RETRO.on && u < 60)) { c.fillStyle = pat === "plain" ? c2 : ink; c.font = "800 " + (0.15 * u) + "px 'Avenir Next Condensed','Arial Narrow',sans-serif"; c.textAlign = "center"; c.save(); c.scale(face, 1); c.fillText(String(o.num), 0, shY + 0.24 * u); c.restore(); }
  // arms
  const armL = 0.33 * u; let aA = [0.12, -0.12];
  if (pose === "run") aA = [-la * 0.9, la * 0.9]; if (pose === "reach") aA = [2.75, -2.75]; if (pose === "swing") aA = [o.toolA != null ? o.toolA : 1.9, -0.4]; if (pose === "hold") aA = [1.0, 0.8];
  if (pose === "guard") aA = [2.1, 1.7]; if (pose === "kick") aA = [-0.7, 0.9]; if (pose === "lunge") aA = [1.55, -0.9]; if (pose === "swim") aA = [2.6 + Math.sin(ph) * 0.5, 1.2 + Math.sin(ph + 3) * 0.6]; if (pose === "squat") aA = [0.8, 0.8];
  if (mounted && (pose === "stand" || pose === "run")) aA = loco === "wheel" ? [0.95, 0.85] : [0.75, 0.65];   // hands on the bars, or on the reins
  if (pose === "row") aA = [1.25 + Math.sin(ph * 0.6) * 0.45, 1.25 + Math.sin(ph * 0.6) * 0.45];
  const hands = [];
  [1, -1].forEach((sg, i) => {
    const a = aA[i], sx = sg * tw * 0.45, sy = shY + 0.035 * u, ex = sx + Math.sin(a) * armL, ey = sy + Math.cos(a) * armL;
    c.strokeStyle = sleeveLong ? sleeve : skin; c.lineWidth = 0.075 * u; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    if (!sleeveLong && sleeve !== skin) { c.strokeStyle = sleeve; c.lineWidth = 0.085 * u; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (ex - sx) * 0.4, sy + (ey - sy) * 0.4); c.stroke(); }
    let hc = skin, hr = 0.035 * u;
    if (K.hands === "gloves" || K.armor === "full") { hc = K.top === "bare" ? "#c8362b" : (c2 === topCol ? ink : c2); hr = 0.052 * u; }
    else if (K.hands === "mitt" && i === 1) { hc = "#8a5a2b"; hr = 0.062 * u; }
    else if (K.hands === "tape") hc = "#f6f3e7";
    c.fillStyle = hc; c.beginPath(); c.arc(ex, ey, hr, 0, 7); c.fill(); if (big && hc !== skin) { c.strokeStyle = ink; c.lineWidth = lw * 0.7; c.stroke(); }
    hands.push([ex, ey]);
  });
  // head
  const hy = -0.905 * u, hr = 0.088 * u;
  c.fillStyle = skin; c.beginPath(); c.arc(0, hy, hr, 0, 7); c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
  const hd = K.head;
  if (hd === "none" || hd === "soft") { c.fillStyle = o.hair || "#2b2118"; c.beginPath(); c.arc(0, hy, hr, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); }
  if (hd === "cap") { c.fillStyle = K.capc || (top === "whites" ? "#22325a" : c1); c.beginPath(); c.arc(0, hy - 0.01 * u, hr * 1.05, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(hr * 0.6, hy - 0.012 * u); c.lineTo(hr * 1.8, hy + 0.012 * u); c.lineWidth = 0.03 * u; c.strokeStyle = K.capc || (top === "whites" ? "#22325a" : c1); c.stroke(); }
  if (hd === "hat") { c.fillStyle = "#f6f3e7"; c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.ellipse(0, hy - hr * 0.6, hr * 1.7, hr * 0.3, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, hy - hr * 0.7, hr * 0.9, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); }
  if (hd === "eboshi") { c.fillStyle = ink; c.beginPath(); c.moveTo(-hr * 0.8, hy - hr * 0.6); c.lineTo(-hr * 0.4, hy - hr * 2.6); c.lineTo(hr * 0.6, hy - hr * 2.3); c.lineTo(hr * 0.8, hy - hr * 0.6); c.closePath(); c.fill(); }
  if (hd === "helmet" || hd === "cage") { c.fillStyle = hd === "cage" ? c1 : (c2 === "#f4efe2" ? "#f6f3e7" : c2); c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.arc(0, hy - 0.006 * u, hr * 1.22, Math.PI * 0.95, Math.PI * 0.05); c.closePath(); c.fill(); c.stroke(); if (hd === "cage") { c.beginPath(); c.arc(-hr * 0.2, hy, hr * 1.22, Math.PI * 0.55, Math.PI * 1.0); c.fill(); c.strokeStyle = "#d7dbe0"; c.lineWidth = Math.max(1, 0.014 * u); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(hr * 0.15, hy + hr * (0.05 + i * 0.36)); c.lineTo(hr * 1.25, hy + hr * (0.0 + i * 0.36)); c.stroke(); } c.beginPath(); c.moveTo(hr * 1.25, hy - hr * 0.05); c.lineTo(hr * 1.25, hy + hr * 0.8); c.stroke(); } else { c.strokeStyle = ink; c.beginPath(); c.moveTo(-hr * 0.3, hy + hr * 0.2); c.lineTo(0, hy + hr * 1.0); c.stroke(); } }
  if (hd === "soft") { c.strokeStyle = c1; c.lineWidth = 0.035 * u; c.beginPath(); c.arc(0, hy, hr * 1.02, Math.PI * 0.9, Math.PI * 2.1); c.stroke(); c.beginPath(); c.moveTo(0, hy - hr); c.lineTo(0, hy - hr * 0.2); c.stroke(); }
  if (hd === "swimcap") { c.fillStyle = c1; c.beginPath(); c.arc(0, hy, hr * 1.04, Math.PI * 0.85, Math.PI * 0.15); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); c.fillStyle = c2; c.beginPath(); c.arc(-hr * 0.85, hy + hr * 0.1, hr * 0.3, 0, 7); c.fill(); }
  if (hd === "mask") { c.fillStyle = "#c3c8ce"; c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.ellipse(hr * 0.12, hy + hr * 0.05, hr * 1.02, hr * 1.12, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "rgba(28,42,58,.45)"; c.lineWidth = Math.max(0.6, 0.008 * u); for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(hr * (0.12 + i * 0.36), hy - hr); c.lineTo(hr * (0.12 + i * 0.36), hy + hr * 1.1); c.stroke(); c.beginPath(); c.moveTo(-hr * 0.9, hy + hr * i * 0.4); c.lineTo(hr * 1.1, hy + hr * i * 0.4); c.stroke(); } }
  if (big && !["mask", "cage"].includes(hd)) { c.fillStyle = ink; c.beginPath(); c.arc(hr * 0.35, hy + hr * 0.05, hr * 0.1, 0, 7); c.arc(-hr * 0.25, hy + hr * 0.05, hr * 0.1, 0, 7); c.fill(); }
  // tool in the leading hand
  const tool = o.tool;
  if (tool && ["stick", "racket", "bat", "blade", "bow"].includes(tool)) {
    const [hx, hy2] = hands[0]; let ta = o.toolAng != null ? o.toolAng : (pose === "swing" ? -0.3 : pose === "lunge" ? 1.45 : 0.55);
    const dx = Math.sin(ta), dy = Math.cos(ta);
    if (tool === "stick") { const L = 0.58 * u; c.strokeStyle = "#8a5a2b"; c.lineWidth = 0.035 * u; c.beginPath(); c.moveTo(hx - dx * 0.08 * u, hy2 - dy * 0.08 * u); c.lineTo(hx + dx * L, hy2 + dy * L); c.lineTo(hx + dx * L + dy * 0.09 * u, hy2 + dy * L - dx * 0.09 * u + 0.0); c.stroke(); }
    if (tool === "bat") { const L = 0.5 * u; c.strokeStyle = "#d3b377"; c.lineWidth = 0.065 * u; c.beginPath(); c.moveTo(hx + dx * 0.14 * u, hy2 + dy * 0.14 * u); c.lineTo(hx + dx * L, hy2 + dy * L); c.stroke(); c.strokeStyle = "#6b4a2c"; c.lineWidth = 0.03 * u; c.beginPath(); c.moveTo(hx - dx * 0.04 * u, hy2 - dy * 0.04 * u); c.lineTo(hx + dx * 0.15 * u, hy2 + dy * 0.15 * u); c.stroke(); }
    if (tool === "racket") { const L = 0.24 * u; c.strokeStyle = ink; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(hx, hy2); c.lineTo(hx + dx * L, hy2 + dy * L); c.stroke(); c.save(); c.translate(hx + dx * (L + 0.12 * u), hy2 + dy * (L + 0.12 * u)); c.rotate(-ta); c.fillStyle = "rgba(246,243,231,.55)"; c.strokeStyle = "#c8362b"; c.lineWidth = 0.025 * u; c.beginPath(); c.ellipse(0, 0, 0.085 * u, 0.125 * u, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
    if (tool === "blade") { const L = 0.78 * u; c.strokeStyle = "#aeb6be"; c.lineWidth = Math.max(1, 0.016 * u); c.beginPath(); c.moveTo(hx, hy2); c.lineTo(hx + dx * L, hy2 + dy * L); c.stroke(); c.fillStyle = "#8a5a2b"; c.beginPath(); c.arc(hx, hy2, 0.035 * u, 0, 7); c.fill(); }
    if (tool === "bow") { c.strokeStyle = "#6b4a2c"; c.lineWidth = 0.028 * u; c.beginPath(); c.arc(hx - 0.02 * u, hy2, 0.3 * u, -1.1, 1.1); c.stroke(); c.strokeStyle = "#f6f3e7"; c.lineWidth = Math.max(0.8, 0.008 * u); c.beginPath(); c.moveTo(hx - 0.02 * u + Math.cos(1.1) * 0.3 * u, hy2 - Math.sin(1.1) * 0.3 * u); c.lineTo(hx - 0.02 * u + Math.cos(1.1) * 0.3 * u, hy2 + Math.sin(1.1) * 0.3 * u); c.stroke(); }
  }
  if (lean) c.restore();
  c.restore();
}

function drawHorse(c, u, ph, moving, face) {
  c.save(); c.scale(face, 1); const H = u * 0.95, by = -0.62 * H, col = "#7a4a2a", ink = "#1c2a3a";
  c.strokeStyle = col; c.lineWidth = 0.075 * H; c.lineCap = "round";
  [[-0.34, 0], [-0.24, Math.PI], [0.26, Math.PI * 0.5], [0.36, Math.PI * 1.5]].forEach(l => { const a = moving ? Math.sin(ph * 1.3 + l[1]) * 0.5 : 0.04; c.beginPath(); c.moveTo(l[0] * H, by + 0.1 * H); c.lineTo(l[0] * H + Math.sin(a) * 0.5 * H, by + 0.1 * H + Math.cos(a) * 0.52 * H); c.stroke(); });
  c.fillStyle = col; c.beginPath(); c.ellipse(0, by, 0.46 * H, 0.2 * H, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0.3 * H, by - 0.1 * H); c.lineTo(0.56 * H, by - 0.46 * H); c.lineTo(0.76 * H, by - 0.36 * H); c.lineTo(0.72 * H, by - 0.26 * H); c.lineTo(0.56 * H, by - 0.26 * H); c.lineTo(0.44 * H, by + 0.06 * H); c.closePath(); c.fill();
  c.strokeStyle = "#2b2118"; c.lineWidth = 0.05 * H; c.beginPath(); c.moveTo(-0.44 * H, by - 0.08 * H); c.quadraticCurveTo(-0.62 * H, by, -0.56 * H, by + 0.26 * H); c.stroke();
  c.fillStyle = ink; c.beginPath(); c.arc(0.66 * H, by - 0.36 * H, 0.018 * H, 0, 7); c.fill();
  c.restore();
}
function drawSkis(c, u, ph, face, pose) {
  c.save(); c.scale(face, 1); c.strokeStyle = "#d2452e"; c.lineWidth = Math.max(1.4, 0.035 * u); c.lineCap = "round";
  const sw = pose === "run" ? Math.sin(ph) * 0.12 * u : 0;
  [[-0.05, sw], [0.06, -sw]].forEach(([dx, sh]) => { c.beginPath(); c.moveTo((-0.42 + dx) * u + sh, -0.01 * u); c.lineTo((0.46 + dx) * u + sh, -0.01 * u); c.quadraticCurveTo((0.56 + dx) * u + sh, -0.01 * u, (0.58 + dx) * u + sh, -0.07 * u); c.stroke(); });
  c.restore();
}
function drawBoat(c, u, ph, face) {
  // a racing shell seen from behind and above, so it points along the lane, with an oar out to each side
  c.save(); const ink = "#1c2a3a", st = Math.sin(ph * 0.6);
  c.strokeStyle = "#e9dfc6"; c.lineWidth = Math.max(1.2, 0.028 * u);
  [-1, 1].forEach(sg => { const ex = sg * 0.78 * u, ey = -0.34 * u + st * 0.16 * u; c.beginPath(); c.moveTo(sg * 0.12 * u, -0.36 * u); c.lineTo(ex, ey); c.stroke(); c.fillStyle = "#d2452e"; c.beginPath(); c.ellipse(ex, ey, 0.09 * u, 0.035 * u, 0, 0, 7); c.fill(); });
  c.fillStyle = "#f4efe2"; c.strokeStyle = ink; c.lineWidth = Math.max(1, 0.02 * u);
  c.beginPath(); c.ellipse(0, -0.2 * u, 0.15 * u, 0.62 * u, 0, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.moveTo(-0.24 * u, 0.42 * u); c.quadraticCurveTo(0, 0.3 * u, 0.24 * u, 0.42 * u); c.stroke();
  c.restore();
}
function drawBike(c, u, ph, face) {
  c.save(); c.scale(face, 1); const r = 0.2 * u, ink = "#1c2a3a"; c.strokeStyle = ink; c.lineWidth = Math.max(1, 0.022 * u);
  [-0.3, 0.3].forEach(x => { c.beginPath(); c.arc(x * u, -r, r, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x * u, -r); c.lineTo(x * u + Math.cos(ph * 2) * r, -r + Math.sin(ph * 2) * r); c.stroke(); });
  c.strokeStyle = "#d2452e"; c.lineWidth = Math.max(1.2, 0.03 * u); c.beginPath(); c.moveTo(-0.3 * u, -r); c.lineTo(-0.05 * u, -0.5 * u); c.lineTo(0.22 * u, -0.5 * u); c.lineTo(0.3 * u, -r); c.moveTo(-0.05 * u, -0.5 * u); c.lineTo(0.02 * u, -r); c.lineTo(-0.3 * u, -r); c.moveTo(0.22 * u, -0.5 * u); c.lineTo(0.2 * u, -0.62 * u); c.stroke();
  c.restore();
}
