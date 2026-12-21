// MEGAsportz match engine: plays any generated sport. One small simulator per game family,
// each one reading the same genes the rulebook was written from.
"use strict";

const FIGH = n => n <= 2 ? 10 : n <= 4 ? 8.6 : n <= 7 ? 7.4 : 6.4;
const LOCO_SP = { foot: 1, skate: 1.3, horse: 1.35, swim: 0.62, wheel: 1.2, ski: 1.25, boat: 0.95 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const COLNAME = { "#c8362b": "Reds", "#1f4e8c": "Blues", "#1d7a4c": "Greens", "#e2a21f": "Golds", "#5a3b8c": "Purples", "#111418": "Blacks", "#d9622b": "Oranges", "#0f7d86": "Teals", "#8c1f3f": "Maroons", "#f4efe2": "Whites", "#6fb3d9": "Skies", "#3c4b2a": "Olives", "#f4f1e6": "Whites" };
const FORMS = {};

function Sim(S) {
  this.S = S; this.g = k => S.genes[k].v; this.R = mulberry32((S.seed ^ 0x51ed27) >>> 0);
  this.def = FORMS[this.g("form")]; this.shape = this.g("arena"); this.W = ARENA_W[this.shape];
  this.on = ON[this.g("object")]; this.speed = 20 * LOCO_SP[this.g("loco")];
  this.kits = [kitOf(S, "player"), kitOf(S, "player")]; this.offKit = kitOf(S, "official");
  const L = S.look; this.cols = [L.home, L.away];
  let n0 = COLNAME[L.home[0]] || "Home", n1 = COLNAME[L.away[0]] || "Away";
  if (n0 === n1) { n0 = COLNAME[L.home[1]] || "Home"; n1 = COLNAME[L.away[1]] || "Away"; if (n0 === n1) { n0 = "Home"; n1 = "Away"; } }
  this.names = [n0, n1]; this.matches = 0;
  this.newMatch();
}
Sim.prototype.newMatch = function () {
  this.t = 0; this.q = []; this.tableH = 0; this.W = ARENA_W[this.shape]; this.score = [0, 0]; this.over = null; this.agents = []; this.extras = []; this.cap = null; this.pause = 0; this.clockTxt = "";
  this.ball = { x: 50, y: this.W / 2, z: 0, type: this.g("object"), owner: null, fly: null, vis: this.g("object") !== "none", loose: false, spin: 0 };
  this.matches++;
  this.def.init(this);
  this.fence = ["oval", "ring", "diamond", "course"].includes(this.shape) && ["inv", "net"].includes(this.g("form")) && !this.tableH;
  if (this.V) this.layout(this.V.cw, this.maxH);
};
// ---------- play: a person (or a remote person) can take one side ----------
// ctl[team] = { on, pad: {x, y} (screen directions, -1..1), held: {a, b}, edge: {a, b}, aT, bT, cur (the controlled agent), idle }
Sim.prototype.setPrompt = function (t, v) { if (!this.prompts) this.prompts = ["", ""]; if (t < 0) this.prompts = [v, v]; else this.prompts[t] = v; };
Object.defineProperty(Sim.prototype, "prompt", { get() { return this.prompts ? this.prompts[0] || this.prompts[1] : ""; }, configurable: true });
Sim.prototype.control = function (team, on) { this.ctl = this.ctl || [null, null]; this.ctl[team] = on ? { on: true, pad: { x: 0, y: 0 }, held: { a: false, b: false }, edge: { a: 0, b: 0 }, aT: -9, bT: -9, cur: null, idle: 9, taps: [] } : null; };
Sim.prototype.isHum = function (a) { const c = this.ctl && a && this.ctl[a.team]; return !!(c && c.on && (c.cur === a || a.humAll)); };
Sim.prototype.humTeam = function (t) { return !!(this.ctl && this.ctl[t] && this.ctl[t].on); };
Sim.prototype.press = function (t, k) { const c = this.ctl && this.ctl[t]; if (!c || !c.on || !c.edge[k]) return false; c.edge[k] = 0; return true; };
Sim.prototype.input = function (t, inp) {   // from keys, touch, a gamepad or the network
  const c = this.ctl && this.ctl[t]; if (!c) return;
  if (inp.pad) { c.pad.x = inp.pad.x; c.pad.y = inp.pad.y; }
  ["a", "b"].forEach(k => { if (inp[k] === undefined) return; if (inp[k] && !c.held[k]) { c.edge[k] = 1; c[k + "T"] = this.t; if (k === "a" || k === "b") c.taps.push(this.t); } c.held[k] = !!inp[k]; });
};
// The controlled player moves where the stick points; left alone for a moment, the computer steers it.
Sim.prototype.humanMove = function (dt) {
  if (!this.ctl || !this.def.free) return;
  for (let t = 0; t < 2; t++) {
    const c = this.ctl[t]; if (!c || !c.on) continue; const a = c.cur; if (!a || a.down > 0 || a.bench > 0 || a.noMove) continue;
    const p = c.pad, m = Math.hypot(p.x, p.y);
    if (m > 0.2) { const k = Math.min(1, m); a.tx = a.x + p.y / m * 8 * k; a.ty = a.y + p.x / m * 8 * k; c.idle = 0; a.spMul = Math.max(a.spMul || 1, 1.05); }
    else { c.idle += dt; if (c.idle < 0.7 && this.def.hold) { a.tx = a.x; a.ty = a.y; } }
  }
};
Sim.prototype.mark = function (x, y, dur, col) { this.marks = (this.marks || []).filter(k => k.until > this.t); this.marks.push({ x, y, until: this.t + dur, col: col || "#ffcf4a" }); };
// What the guest needs to draw the host's match
const SNAP_A = ["x", "y", "z", "pose", "face", "phase", "act", "actPose", "down", "rot", "tag", "tagT", "tool", "toolAng", "bench", "out", "dry", "idle", "team", "role", "noTool", "num", "skin", "cols", "plain", "cards", "cardT", "i"];
const SNAP_M = ["score", "clockTxt", "lying", "pins", "gateAt", "pinsDown", "flash", "over", "marks", "aim", "prompts", "fv", "W", "poss", "tot", "heat", "pts", "tableH", "phase", "t", "turn"];
Sim.prototype.snap = function () {
  const o = {}; SNAP_M.forEach(k => { if (this[k] !== undefined) o[k] = this[k]; });
  o.cardsJ = this.def === FORMS.jdg ? this.cards : undefined;
  o.A = this.agents.map(a => { const q = {}; SNAP_A.forEach(k => { if (a[k] !== undefined && a[k] !== null) q[k] = typeof a[k] === "number" ? Math.round(a[k] * 100) / 100 : a[k]; }); if (a.kit === this.offKit) q.off = 1; if (this.ctl) { const c = this.ctl.findIndex(c => c && c.cur === a); if (c >= 0) q.hum = c; } return q; });
  const b = this.ball; o.B = { x: b.x, y: b.y, z: b.z, vis: b.vis, type: b.type, spin: b.spin, own: b.owner ? this.agents.indexOf(b.owner) : -1 };
  return o;
};
Sim.prototype.applySnap = function (o) {
  SNAP_M.forEach(k => { if (o[k] !== undefined) this[k] = o[k]; });
  if (this.def === FORMS.jdg) this.cards = o.cardsJ || null;
  const A = o.A || [];
  while (this.agents.length > A.length) this.agents.pop();
  A.forEach((q, i) => { let a = this.agents[i]; if (!a) { a = { x: q.x, y: q.y }; this.agents.push(a); } const px = a.x, py = a.y; Object.assign(a, q); a.kit = q.off ? this.offKit : undefined; a.hum = q.hum; a.sx = px; a.sy = py; a.gx = q.x; a.gy = q.y; a.x = px === undefined ? q.x : px; a.y = py === undefined ? q.y : py; });
  const b = this.ball; Object.assign(b, { x: o.B.x, y: o.B.y, z: o.B.z, vis: o.B.vis, type: o.B.type, spin: o.B.spin }); b.owner = o.B.own >= 0 ? this.agents[o.B.own] : null; b.fly = null;
  this.snapT = performance.now();
};
// between snapshots the guest slides everyone toward where the host last saw them
Sim.prototype.ease = function (dt) { const k = Math.min(1, dt * 14); this.agents.forEach(a => { if (a.gx === undefined) return; a.x += (a.gx - a.x) * k; a.y += (a.gy - a.y) * k; }); if (this.ball.owner) { const o = this.ball.owner; this.ball.x = o.x; this.ball.y = o.y + o.face * 1.6; } };
Sim.prototype.layout = function (cw, maxH) { this.maxH = maxH; this.V = makeView(cw, maxH, this.W, this.figH, this.extraTop || 0, this.tableH ? this.tableH + 6 : 0); this.V.tableH = this.tableH || 0; return this.V; };
Sim.prototype.say = function (text, k) { this.cap = { text, k, t: this.t }; if (this.onSay) this.onSay(text, k); };
Sim.prototype.after = function (d, fn) { this.q.push({ t: this.t + d, fn }); };
Sim.prototype.mk = function (team, i, x, y, role) {
  const a = { team, i, x, y, tx: x, ty: y, z: 0, sp: this.speed * (0.93 + this.R() * 0.14), pose: "stand", phase: this.R() * 6, face: team === 0 ? 1 : -1, down: 0, role: role || "field", num: 1 + Math.floor(this.R() * 30), act: 0, actPose: "stand", bench: 0, busy: 0, holdT: 0, spMul: 1, skin: this.S.look.skin[Math.floor(this.R() * 6)], rot: 0 };
  this.agents.push(a); return a;
};
Sim.prototype.fly = function (to, dur, apex, cb, ease) { const b = this.ball; b.owner = null; b.loose = false; b.fly = { x0: b.x, y0: b.y, z0: b.z, x1: to.x, y1: to.y, z1: to.z || 0, t0: this.t, dur: Math.max(0.05, dur), apex: apex || 0, cb, ease }; };
Sim.prototype.give = function (a) { const b = this.ball; b.owner = a; b.fly = null; b.loose = false; a.holdT = 0; if (this.poss !== a.team) { this.poss = a.team; this.downs = 0; this.pclock = 12; } };
Sim.prototype.finish = function (text) {
  if (this.over) return;
  const s = this.score, low = this.g("scoring") === "fewest" && ["tgt", "jdg"].includes(this.g("form"));
  let w = s[0] === s[1] ? -1 : ((s[0] > s[1]) !== low ? 0 : 1);
  let line = text || (w < 0 ? "Level at the end." + (this.g("clock") === "decision" ? " The judges confer." : " A draw.") : this.names[w] + " win, " + Math.max(s[0], s[1]) + " to " + Math.min(s[0], s[1]) + ".");
  this.over = { text: line, until: this.t + 4.5, w }; this.say(line, "clock");
};
Sim.prototype.addScore = function (team, pts, text, k) { this.score[team] += pts; this.flash = { team, t: this.t }; if (text) this.say(text, k); };
Sim.prototype.step = function (dt) {
  dt = Math.min(dt, 0.05); this.t += dt;
  this.q.sort((a, b) => a.t - b.t); while (this.q.length && this.q[0].t <= this.t) this.q.shift().fn();
  if (this.over) { if (this.t > this.over.until) this.newMatch(); }
  else if (this.pause > 0) this.pause -= dt;
  else this.def.step(this, dt);
  this.humanMove(dt);
  // move people
  for (const a of this.agents) {
    if (a.bench > 0 && a.bench < 900) a.bench -= dt;
    if (a.down > 0) { a.down -= dt; a.pose = "down"; continue; }
    if (this.fence) { const q = clampArena({ x: a.tx, y: a.ty }, this.shape, this.W, 2); a.tx = q.x; a.ty = q.y; }
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); let moving = false;
    if (d > 0.35) { const st = Math.min(d, a.sp * a.spMul * dt); a.x += dx / d * st; a.y += dy / d * st; a.phase += dt * 13; moving = true; if (Math.abs(dy) > Math.abs(dx) * 0.25) a.face = dy > 0 ? 1 : -1; }
    if (a.act > 0) { a.act -= dt; a.pose = a.actPose; } else a.pose = moving ? "run" : (a.idle || "stand");
    if (!moving && this.g("loco") === "swim") a.phase += dt * 3;
  }
  // move the object
  const b = this.ball;
  if (b.fly) {
    const f = b.fly; let u = (this.t - f.t0) / f.dur;
    if (u >= 1) { b.x = f.x1; b.y = f.y1; b.z = f.z1; b.fly = null; if (f.cb) f.cb(); }
    else { const e = f.ease === "out" ? 1 - (1 - u) * (1 - u) : u; b.x = f.x0 + (f.x1 - f.x0) * e; b.y = f.y0 + (f.y1 - f.y0) * e; b.z = f.z0 + (f.z1 - f.z0) * e + f.apex * 4 * u * (1 - u); b.spin += dt * 9; }
  } else if (b.owner) {
    const o = b.owner, c = this.carryLook || "free"; b.x = o.x + (o.team === 0 ? -0.4 : 0.4); b.y = o.y + o.face * 1.6;
    b.z = c === "bounce" ? Math.abs(Math.sin(this.t * 9)) * this.figH * 0.42 : c === "ground" ? 0 : c === "onetouch" ? this.figH * (0.9 + Math.abs(Math.sin(this.t * 7)) * 0.5) : c === "notravel" ? this.figH * 0.72 : this.figH * 0.45;
    if (c === "ground") { b.x = o.x + (o.tx - o.x > 0 ? 1.6 : -1.6) * (Math.abs(o.tx - o.x) > 1 ? 1 : 0); b.spin += dt * 6; }
  }
};
Sim.prototype.draw = function (c) {
  const V = this.V, s = V.s, m = this;
  const hasTool = ["stick", "racket", "bat", "blade", "bow"].includes(this.g("tool")), TH = this.tableH || 0;
  const person = a => {
    const p = V.P(a.x, a.y, (a.z || 0) - TH), g0 = V.P(a.x, a.y, -TH), K = a.kit || this.kits[a.team], col = a.cols || this.cols[a.team];
    drawShadow(c, g0[0], g0[1], this.figH * s * 0.26);
    const tool = a.noTool ? null : (a.tool !== undefined ? a.tool : (hasTool && a.role !== "official" ? this.g("tool") : null));
    drawFigure(c, p[0], p[1], this.figH * s, K, { c1: a.role === "keeper" && !a.plain ? col[1] : col[0], c2: a.role === "keeper" && !a.plain ? col[0] : col[1], pat: a.role === "official" ? K.pat : this.S.look.pat[a.team], skin: a.skin, phase: a.phase, pose: a.pose, face: a.face, tool, rot: a.rot, toolAng: a.toolAng, dry: a.dry });
    if (a.cardT > this.t) { c.fillStyle = a.cards >= 2 ? "#d2452e" : "#f2d24b"; c.strokeStyle = "#1c2a3a"; c.lineWidth = 1; const cx = p[0] + 5, cy = p[1] - this.figH * s * 1.25; c.fillRect(cx, cy, 6, 9); c.strokeRect(cx, cy, 6, 9); }
    if (a.tag && a.tagT > this.t) { c.fillStyle = "#1c2a3a"; c.font = uiFont(Math.max(11, s * 3.4)); c.textAlign = "center"; c.fillText(a.tag, p[0], p[1] - this.figH * s * 1.12); }
  };
  if (TH) this.agents.filter(a => a.x < 50).forEach(person);
  drawArena(c, V, this.g("surface"), this.shape);
  if (this.def.back) this.def.back(this, c);
  (this.marks || []).forEach(k => { if (k.until < this.t) return; const p = V.P(k.x, k.y, 0); c.strokeStyle = k.col; c.lineWidth = 2.5; c.setLineDash([4, 3]); c.beginPath(); c.ellipse(p[0], p[1], 3.2 * s, 3.2 * s * V.k, 0, 0, 7); c.stroke(); c.setLineDash([]); });
  for (const a of this.agents) { const h = a.hum !== undefined ? a.hum : (this.ctl ? this.ctl.findIndex(q => q && q.on && q.cur === a) : -1); if (h === undefined || h < 0) continue; const p = V.P(a.x, a.y, -TH); c.strokeStyle = h === 0 ? "#ffcf4a" : "#7fe0ff"; c.lineWidth = RETRO.on ? 1 : 3; c.beginPath(); c.ellipse(p[0], p[1], this.figH * s * 0.42, this.figH * s * 0.42 * V.k, 0, 0, 7); c.stroke(); c.fillStyle = c.strokeStyle; c.font = uiFont(Math.max(11, s * 3)); c.textAlign = "center"; c.fillText(h === 0 ? "P1" : "P2", Math.round(p[0]), Math.round(p[1] + this.figH * s * 0.42 * V.k + (RETRO.on ? 9 : 12))); }
  if (this.aim && this.aim.show) { const A = this.aim, a = V.P(A.fx, A.fy, 0), b = V.P(A.lx, A.ly, 0); c.strokeStyle = "#ffcf4a"; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); c.beginPath(); c.ellipse(b[0], b[1], 2.4 * s, 2.4 * s * V.k, 0, 0, 7); c.stroke(); }
  const ents = [];
  for (const a of this.agents) if (!(TH && a.x < 50)) ents.push({ x: a.x, a });
  for (const e of this.extras) ents.push(e);
  const b = this.ball; if (b.vis) ents.push({ x: b.owner ? b.x + 0.01 : b.x, ball: 1 });
  ents.sort((p, q) => p.x - q.x);
  for (const e of ents) {
    if (e.draw) e.draw(c, V);
    else if (e.ball) { const p = V.P(b.x, b.y, 0), q = V.P(b.x, b.y, b.z), r = OBJ_R[b.type] * s * (TH ? 1.6 : 1); if (b.z > 0.3 || !b.owner) drawShadow(c, p[0], p[1], r * 0.9); drawObject(c, q[0], q[1] - r * 0.5, r, b.type, b.spin); }
    else person(e.a);
  }
  if (this.def.front) this.def.front(this, c);
};
Sim.prototype.strikePose = function () { const t = this.g("tool"); return t === "foot" ? "kick" : ["stick", "racket", "bat", "blade"].includes(t) ? "swing" : t === "body" ? "squat" : "reach"; };
Sim.prototype.tick = function (dt) { if (this.g("clock") === "timed" || this.timedAnyway) { this.clock -= dt; const s = Math.max(0, Math.ceil(this.clock)); this.clockTxt = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); if (this.clock <= 0) { this.finish(); return true; } } return false; };

// =====================================================================================
// INVASION
// =====================================================================================
const HOOPZ = 11;
function invA(a, x) { return a.team === 0 ? 100 - x : x; }           // distance from own end line
function invX(team, A) { return team === 0 ? 100 - A : A; }
function invHome(m, a, ballX, has) {
  if (a.role === "keeper") { const gw = { frame: 7, posts: 5, hoop: 3, pins: 3, hole: 3, body: 10 }[m.tgt] || 6; return { x: invX(a.team, m.tgt === "body" ? 6 : 3), y: clamp(m.ball.y, m.W / 2 - gw, m.W / 2 + gw) }; }
  const bA = invA(a, ballX); let A = a.d * 100 + (bA - 50) * 0.55 + (has ? 5 + a.row * 4 : -4);
  if (m.zones) A = clamp(A, [4, 32, 62][a.row], [38, 68, 97][a.row]);
  A = clamp(A, 4, 97);
  if (m.tgt === "spot" && has && a.row === 2) return { x: invX(a.team, A), y: m.W / 2 + (a.lat - 0.5) * 9 };
  return { x: invX(a.team, A), y: clamp(a.lat * m.W + (m.ball.y - m.W / 2) * 0.22 + Math.sin(m.t * 0.7 + a.i * 2.1) * 2, 3, m.W - 3) };
}
function invTurnover(m, team, fromCentre) {
  const b = m.ball; b.owner = null; b.fly = null; b.loose = false; b.z = 0; m.pause = 0.8;
  m.after(0.8, () => {
    if (fromCentre) return invRestart(m, team, "kickoff");
    let best = null, bd = 1e9; for (const a of m.agents) if (a.team === team && a.role !== "keeper" && a.bench <= 0) { const d = dist(a, b); if (d < bd) { bd = d; best = a; } }
    if (best) { best.x = clamp(b.x, 4, 96); best.y = clamp(b.y, 3, m.W - 3); best.tx = best.x; best.ty = best.y; best.down = 0; m.give(best); }
  });
}
function invRestart(m, team, kind) {
  const b = m.ball, W = m.W; b.fly = null; b.owner = null; b.loose = false; b.z = 0; b.x = 50; b.y = W / 2; m.poss = null;
  m.agents.forEach(a => { if (a.bench > 0) return; const h = invHome(m, a, 50, false); a.x = h.x; a.y = h.y; a.tx = a.x; a.ty = a.y; a.down = 0; a.busy = 0; a.mustPass = false; a.caught = false; });
  const fp = t => m.agents.filter(a => a.team === t && a.role !== "keeper" && a.bench <= 0).sort((p, q) => q.d - p.d);
  const mine = fp(team); if (!mine.length) return;
  if (kind === "faceoff" || kind === "scrum") {
    const c0 = fp(0)[0], c1 = fp(1)[0]; if (!c1) return m.give(c0);
    c0.x = 53; c1.x = 47; c0.y = c1.y = W / 2; c0.tx = c0.x; c1.tx = c1.x; c0.ty = c1.ty = W / 2;
    if (kind === "scrum") { fp(0).slice(1, 3).forEach((a, i) => { a.x = 55; a.y = W / 2 + (i ? 3 : -3); a.tx = a.x; a.ty = a.y; }); fp(1).slice(1, 3).forEach((a, i) => { a.x = 45; a.y = W / 2 + (i ? 3 : -3); a.tx = a.x; a.ty = a.y; }); }
    b.z = kind === "scrum" ? 0 : m.figH; m.pause = 0.9;
    m.after(0.9, () => { const w = m.R() < 0.5 ? c0 : c1; m.give(w); m.say(kind === "scrum" ? "The scrum is won: a shoving match decides who restarts." : "Face-off: dropped between two players, and one of them wins it.", "restart"); });
  } else if (kind === "serve") { const a = mine[mine.length - 1]; a.x = invX(team, 5); a.y = W / 2; a.tx = a.x; a.ty = a.y; a.mustPass = true; m.give(a); }
  else if (kind === "throwin") { const a = mine[0]; a.x = 50; a.y = 2; a.tx = a.x; a.ty = a.y; a.mustPass = true; m.give(a); }
  else { const a = mine[0]; a.x = invX(team, 49); a.y = W / 2; a.tx = a.x; a.ty = a.y; m.give(a); }
}
function invScore(m, team, pts, text) {
  const b = m.ball; b.owner = null; b.fly = null; b.loose = false;
  m.addScore(team, pts, text, m.zoneT ? "target" : (pts > 1 ? "scoring" : "target"));
  const ck = m.g("clock"), need = m.tiered ? 12 : 7;
  if (ck === "first") return m.finish(m.names[team] + " score first, and in this sport the first score wins.");
  if (ck === "toN" && m.score[team] >= need) return m.finish();
  m.pause = 1.5; m.after(1.5, () => invRestart(m, 1 - team, m.restartKind));
}
function invShoot(m, c, dG) {
  const tgt = m.tgt, dir = c.team === 0 ? -1 : 1, goalX = c.team === 0 ? 0 : 100, cy = m.W / 2, frac = dG / m.range;
  let p = { frame: 0.5, posts: 0.62, hoop: 0.52, pins: 0.42, hole: 0.5, body: 0.42 }[tgt] - frac * 0.28;
  if (m.keeperOn && tgt !== "body") p *= 0.62;
  const pts = m.tiered ? (frac > 0.6 ? 3 : 2) : 1, hit = m.R() < p, keeper = m.agents.find(a => a.team !== c.team && a.role === "keeper" && a.bench <= 0);
  let ty = cy + (m.R() - 0.5) * ({ frame: 11, posts: 8 }[tgt] || 1), tz = { frame: 1.5, posts: 9, hoop: HOOPZ, pins: 0.6, hole: 0, body: 3 }[tgt], saved = false;
  if (!hit) { if (m.keeperOn && keeper && tgt !== "body" && m.R() < 0.6) { saved = true; ty = keeper.y; tz = 2; } else ty = cy + (m.R() < 0.5 ? -1 : 1) * ({ frame: 11, posts: 9, hoop: 3.4, pins: 5, hole: 3.5, body: 6 }[tgt]); }
  if (tgt === "body" && keeper) ty = hit ? keeper.y : keeper.y + (m.R() < 0.5 ? -5 : 5);
  c.act = 0.3; c.actPose = m.strikePose(); c.holdT = 0;
  const flat = m.flat || tgt === "hole" || tgt === "pins", apex = tgt === "hoop" ? dG * 0.45 + 5 : tgt === "posts" ? dG * 0.28 : flat ? 0 : dG * 0.1;
  const tx = goalX - dir * (tgt === "hoop" ? 3 : tgt === "body" ? 6 : tgt === "hole" ? 5 : tgt === "pins" ? 3 : 0);
  if (keeper && tgt !== "body") { keeper.act = 0.5; keeper.actPose = "reach"; }
  m.fly({ x: tx, y: ty, z: tz }, Math.max(0.35, dG / (tgt === "hoop" ? 34 : 55)), apex, () => {
    if (hit) { if (tgt === "pins") m.pinsDown[c.team === 0 ? 0 : 1] = m.t + 1.6; if (tgt === "body" && keeper) keeper.down = 0.7; return invScore(m, c.team, pts, ({ frame: "Goal", posts: "Through the posts", hoop: "Through the hoop", pins: "Pins down", hole: "Holed", body: "Target player hit" }[tgt]) + (m.tiered ? (pts === 3 ? ": three, from long range." : ": two.") : ".")); }
    if (saved) { m.say("Saved by the keeper, the one player allowed to do that.", "keeper"); keeper.mustPass = true; return m.give(keeper); }
    if (tgt === "hoop") return m.fly({ x: goalX - dir * (6 + m.R() * 9), y: cy + (m.R() - 0.5) * 18, z: 0 }, 0.55, 5, () => { m.ball.loose = true; });
    invTurnover(m, 1 - c.team);
  });
}
function invPass(m, c, opp) {
  const b = m.ball, A = x => invA(c, x), mates = m.agents.filter(a => a.team === c.team && a !== c && a.bench <= 0 && a.down <= 0);
  const oppA = opp.map(o => 100 - invA(o, o.x)).sort((p, q) => q - p), lineA = oppA.length > 1 ? oppA[1] : 100;
  let best = null, bs = -1e9, offs = null, bestOpen = 9;
  for (const a of mates) {
    const d = dist(a, c); if (d < 5 || d > 60) continue;
    const prog = A(a.x) - A(c.x);
    if (m.offside === "backward" && prog > 0.5) continue;
    if (a.role === "keeper" && prog > -5) continue;
    if (m.offside === "offside" && prog > 0 && A(a.x) > lineA + 0.5 && A(a.x) > 50) { offs = a; continue; }
    let open = 99; for (const o of opp) open = Math.min(open, dist(o, a));
    const sc = prog * (m.offside === "backward" ? 0.25 : 0.7) + Math.min(open, 12) * 1.3 + m.R() * 9 - (d > 40 ? 8 : 0);
    if (sc > bs) { bs = sc; best = a; bestOpen = open; }
  }
  let kind = "ok"; if (offs && m.R() < 0.12) { best = offs; kind = "offside"; }
  const dir = c.team === 0 ? -1 : 1;
  if (!best) {
    if (m.offside === "backward" && m.R() < 0.5) { m.say("Nobody behind to pass to, so the " + m.on + " goes forward the only legal way: off the boot.", "offside"); c.act = 0.3; c.actPose = "kick"; c.holdT = 0; m.fly({ x: clamp(c.x + dir * 28, 6, 94), y: clamp(c.y + (m.R() - 0.5) * 30, 5, m.W - 5), z: 0 }, 1.0, 9, () => { b.loose = true; }); return true; }
    return false;
  }
  const tx = clamp(best.x + dir * 1.5, 2, 98), ty = best.y, d = Math.hypot(tx - c.x, ty - c.y), dur = Math.max(0.25, d / 60);
  const pInt = Math.min(0.35, 0.05 + d / 60 * 0.12 + (bestOpen < 4 ? 0.14 : 0)), pDrop = m.ground === "dead" ? 0.06 + d / 60 * 0.1 : 0, r = m.R();
  const out = kind === "offside" ? "offside" : r < pInt ? "int" : r < pInt + pDrop ? "drop" : "ok";
  best.busy = m.t + dur + 0.1; best.bx = tx; best.by = ty;
  let thief = null; if (out === "int") { let bd = 1e9; for (const o of opp) if (o.role !== "keeper") { const dd = Math.hypot(o.x - tx, o.y - ty); if (dd < bd) { bd = dd; thief = o; } } if (thief) { thief.busy = m.t + dur + 0.1; thief.bx = tx - dir * 1.5; thief.by = ty; } }
  c.act = 0.25; c.actPose = m.strikePose(); c.holdT = 0; c.mustPass = false;
  m.fly({ x: out === "int" && thief ? tx - dir * 1.5 : tx, y: ty, z: m.flat ? 0 : m.figH * 0.5 }, dur, m.flat ? 0 : d * 0.16, () => {
    if (out === "offside") { m.say("Offside: the receiver was behind the last defender when the pass was made.", "offside"); return invTurnover(m, 1 - c.team); }
    if (out === "int" && thief) { thief.x = tx - dir * 1.5; thief.y = ty; return m.give(thief); }
    if (out === "drop") { b.z = 0; m.say("Dropped. Once the " + m.on + " touches the ground it is dead, and the other side takes it.", "ground"); return invTurnover(m, 1 - c.team); }
    best.x = tx; best.y = ty; best.caught = true; m.give(best);
  });
  return true;
}
function invLineUp(m, c) {
  const dir = c.team === 0 ? -1 : 1, bx = clamp(c.x, 8, 92);
  // the defence must drop back before each play, as in rugby league and gridiron
  m.agents.forEach(a => { if (a.bench > 0 || a.role === "keeper") return; const off = a.team === c.team; a.x = clamp(bx + (off ? -dir * (2.5 + a.row * 5) : dir * (11 + a.row * 6)), 3, 97); a.y = clamp(a.lat * m.W, 3, m.W - 3); a.tx = a.x; a.ty = a.y; a.down = 0; a.busy = off ? 0 : m.t + 0.55; a.bx = a.x; a.by = a.y; });
  c.x = clamp(bx - dir * 2, 3, 97); c.y = m.W / 2; c.tx = c.x; c.ty = c.y; c.holdT = 0; m.ball.owner = c; m.tackleCool = m.t + 0.6;
}
function invFoul(m, d, c) {
  const pen = m.g("penalty"), dir = c.team === 0 ? -1 : 1; m.pause = 0.7;
  if (pen === "sinbin") { d.bench = 8; m.say("Foul. Into the penalty box; the side plays a player short until they come back.", "penalty"); }
  else if (pen === "cards") { d.cards = (d.cards || 0) + 1; d.cardT = m.t + 1.8; if (d.cards >= 2) { d.bench = 999; m.say("Second yellow card: off for the rest of the game.", "penalty"); } else m.say("Foul: a yellow card.", "penalty"); }
  else if (pen === "point") { m.addScore(c.team, 1, "Foul: a point to the other side.", "penalty"); }
  else if (pen === "yardage") { c.x = clamp(c.x + dir * 10, 4, 96); c.tx = c.x; m.say("Foul: ten paces of ground handed over.", "penalty"); }
  else if (pen === "dq") { d.bench = 999; m.say("Serious foul: sent off for good.", "penalty"); }
  else { m.say("Foul: a free shot.", "penalty"); if (m.range) { const dG = Math.min(Math.hypot((c.team === 0 ? 0 : 100) - c.x, m.W / 2 - c.y), m.range * 0.9); m.pause = 0; m.after(0.5, () => { if (m.ball.owner === c) invShoot(m, c, dG); }); } }
}
function invChallenge(m, d, c) {
  const ct = m.contact, b = m.ball;
  if (m.R() < 0.06) return invFoul(m, d, c);
  if (m.tempo === "downs") {
    if (ct === "full") { c.down = 0.8; d.down = 0.6; }
    m.downs++;
    if (m.downs >= 4) { m.say("Four plays used up without scoring. The other side takes over.", "tempo"); return invTurnover(m, d.team); }
    m.say((ct === "full" ? "Tackled" : "Touched") + ": play " + m.downs + " of four is over. Line up and go again.", "tempo"); m.pause = 0.9; m.after(0.9, () => invLineUp(m, c)); return;
  }
  if (ct === "full") { c.down = 0.9; d.down = 0.6; if (m.R() < 0.4) m.say("Tackled to the ground. In this sport that is legal.", "contact"); b.owner = null; b.loose = true; b.x = clamp(c.x + (m.R() - 0.5) * 4, 2, 98); b.y = clamp(c.y + (m.R() - 0.5) * 4, 2, m.W - 2); b.z = 0; return; }
  const ps = { none: ["bounce", "ground"].includes(m.carry) ? 0.2 : 0, incidental: 0.32, limited: 0.45 }[ct];
  if (m.R() < ps) { m.give(d); if (m.R() < 0.4) m.say(ct === "limited" ? "Shouldered off the " + m.on + ": legal here." : ct === "none" ? "Picked off the bounce without touching the player." : "Stolen cleanly.", "contact"); }
}
function invThink(m, c, dt) {
  const W = m.W, dir = c.team === 0 ? -1 : 1, goalX = c.team === 0 ? 0 : 100, cy = W / 2;
  c.holdT += dt;
  const opp = m.agents.filter(a => a.team !== c.team && a.bench <= 0 && a.down <= 0);
  let press = 99, near = null; for (const o of opp) if (o.role !== "keeper") { const d = dist(o, c); if (d < press) { press = d; near = o; } }
  const dG = Math.hypot(goalX - c.x, cy - c.y), aC = invA(c, c.x), canRun = ["free", "bounce", "ground"].includes(m.carry) && !c.mustPass;
  if (m.isHum(c)) return invHuman(m, c, dt, opp, dG, aC, canRun);
  if (m.zoneT && aC > 100 - m.zd && (m.tgt !== "spot" || Math.abs(c.y - cy) < 6) && (canRun || c.caught)) {
    const conv = m.tiered && m.R() < 0.55;
    return invScore(m, c.team, m.tiered ? (conv ? 7 : 5) : 1, (m.tgt === "spot" ? "Grounded on the mark" : canRun ? "Carried over the line" : "Caught in the end zone") + (m.tiered ? (conv ? ": five, and the free shot adds two." : ": five. The free shot misses.") : "."));
  }
  c.caught = false;
  if (m.range && dG < m.range && c.holdT > (m.carry === "onetouch" ? 0.08 : 0.25) && (press < 5 || dG < m.range * 0.5 || m.carry === "onetouch" && dG < m.range * 0.8 || m.R() < dt * 1.4)) return invShoot(m, c, dG);
  const holdMax = m.carry === "onetouch" ? 0.16 : m.carry === "notravel" ? 0.9 : 99;
  const want = c.holdT > holdMax || (c.mustPass && c.holdT > 0.5) || (press < 4.5 && m.R() < dt * 3) || m.R() < dt * 0.3 || (c.stuck || 0) > 0.7;
  if (want && c.holdT > 0.14 && invPass(m, c, opp)) { c.stuck = 0; return; }
  if (canRun) {
    let tx = m.zoneT ? goalX - dir * m.zd * 0.4 : goalX - dir * m.range * 0.45, ty = (m.tgt === "spot" || !m.zoneT) ? cy + (c.y - cy) * 0.55 : c.y;
    if (near && press < 9) ty += (c.y - near.y > 0 ? 1 : -1) * 7;
    if (m.zones) { const lim = [38, 68, 99][c.row]; if (invA(c, tx) > lim) { tx = invX(c.team, lim); if (aC > lim - 1.5) c.stuck = (c.stuck || 0) + dt; } }
    c.tx = clamp(tx, 2, 98); c.ty = clamp(ty, 3, W - 3); c.spMul = { free: 0.95, bounce: 0.86, ground: 0.9 }[m.carry];
  } else { c.tx = c.x; c.ty = c.y; }
}
// A person has the ball: they run, shoot (A) and pass (B). The rules still bite: a one-touch or no-travel sport
// makes them let go in time, and a must-pass restart cannot be shot.
function invHuman(m, c, dt, opp, dG, aC, canRun) {
  const t = c.team, cy = m.W / 2;
  if (m.zoneT && aC > 100 - m.zd && (m.tgt !== "spot" || Math.abs(c.y - cy) < 6) && (canRun || c.caught)) {
    const conv = m.tiered && m.R() < 0.55;
    return invScore(m, t, m.tiered ? (conv ? 7 : 5) : 1, (m.tgt === "spot" ? "Grounded on the mark" : canRun ? "Carried over the line" : "Caught in the end zone") + (m.tiered ? (conv ? ": five, and the free shot adds two." : ": five. The free shot misses.") : "."));
  }
  c.caught = false; c.noMove = !canRun;
  const holdMax = m.carry === "onetouch" ? 0.45 : m.carry === "notravel" ? 1.6 : 99;
  m.setPrompt(t, (m.range && !c.mustPass ? "A shoot · " : "") + "B pass" + (holdMax < 99 ? " · let go fast: " + (m.carry === "onetouch" ? "one touch only" : "no running with it") : c.mustPass ? " · this restart must be passed" : ""));
  if (m.press(t, "a")) { if (m.range && !c.mustPass) return invShoot(m, c, dG); if (!invPass(m, c, opp) && canRun) c.holdT = 0; return; }
  if (m.press(t, "b")) { if (!invPass(m, c, opp)) m.say("Nobody to pass to.", "team"); return; }
  if (c.holdT > holdMax) { m.say(m.carry === "onetouch" ? "Held it too long: one touch is the rule, so it goes to the other side." : "Held it too long: no running with it, and only a moment to let go.", "carry"); c.holdT = 0; return invTurnover(m, 1 - t); }
  if (!canRun) { c.tx = c.x; c.ty = c.y; } else c.spMul = { free: 0.95, bounce: 0.86, ground: 0.9 }[m.carry];
}
// Who the person controls: the ball carrier when their side has it, otherwise the nearest player to the ball (B switches).
function invPick(m) {
  if (!m.ctl) return;
  const b = m.ball, own = b.owner;
  for (let t = 0; t < 2; t++) {
    const c = m.ctl[t]; if (!c || !c.on) continue;
    const pool = m.agents.filter(a => a.team === t && a.role !== "keeper" && a.bench <= 0);
    if (own && own.team === t) { c.cur = own; continue; }
    const near = pool.slice().sort((p, q) => dist(p, b) - dist(q, b));
    if (!c.cur || c.cur.bench > 0 || c.cur.team !== t || (b.loose && c.idle > 0.4) || c.wasOwn) c.cur = near[0];
    c.wasOwn = false;
    if (m.press(t, "b") && near.length > 1) { c.cur = near[0] === c.cur ? near[1] : near[0]; c.idle = 0; }
    m.setPrompt(t, own ? "A tackle when close · B switch player" : "Get to the " + m.on + " · B switch player");
  }
}
function drawGoal(m, c, end) {
  const V = m.V, gx = end ? 100 : 0, din = end ? -1 : 1, cy = m.W / 2, t = m.tgt, ink = "#1c2a3a", wh = "#fbf8ee";
  if (t === "frame") { const w = 7, h = 5; vPoly(c, V, [[gx - din * 3, cy - w, 0], [gx - din * 3, cy + w, 0], [gx, cy + w, h], [gx, cy - w, h]], "rgba(255,255,255,.35)", "rgba(255,255,255,.7)", 1); vLine(c, V, [gx, cy - w, 0], [gx, cy - w, h], wh, 3); vLine(c, V, [gx, cy + w, 0], [gx, cy + w, h], wh, 3); vLine(c, V, [gx, cy - w, h], [gx, cy + w, h], wh, 3); }
  else if (t === "posts") { vLine(c, V, [gx, cy - 5, 0], [gx, cy - 5, 15], wh, 3); vLine(c, V, [gx, cy + 5, 0], [gx, cy + 5, 15], wh, 3); vLine(c, V, [gx, cy - 5, 5], [gx, cy + 5, 5], wh, 3); }
  else if (t === "hoop") { vLine(c, V, [gx, cy, 0], [gx, cy, HOOPZ + 3], ink, 3); vPoly(c, V, [[gx, cy - 3.5, HOOPZ - 1], [gx, cy + 3.5, HOOPZ - 1], [gx, cy + 3.5, HOOPZ + 4], [gx, cy - 3.5, HOOPZ + 4]], "rgba(251,248,238,.9)", ink, 1.5); vCircle(c, V, gx + din * 3, cy, 2.2, null, "#d2452e", 2.5, HOOPZ); }
  else if (t === "hole") { vCircle(c, V, gx + din * 5, cy, 2, "#1c2a3a"); vLine(c, V, [gx + din * 5, cy, 0], [gx + din * 5, cy, 9], ink, 1.5); vPoly(c, V, [[gx + din * 5, cy, 9], [gx + din * 5, cy + 4, 8], [gx + din * 5, cy, 7]], "#d2452e"); }
  else if (t === "pins") { const dn = m.pinsDown[end ? 1 : 0] > m.t; [-1.7, 0, 1.7].forEach(o => { if (dn) vLine(c, V, [gx + din * 3, cy + o, 0.3], [gx + din * 1, cy + o + 1.5, 0.3], wh, 4); else { vLine(c, V, [gx + din * 3, cy + o, 0], [gx + din * 3, cy + o, 4], wh, 4); vLine(c, V, [gx + din * 3, cy + o, 2.6], [gx + din * 3, cy + o, 3], "#d2452e", 4); } }); }
  else if (t === "spot") { vCircle(c, V, gx + din * 5, cy, 4.5, "rgba(210,69,46,.5)", wh, 2); }
  else if (t === "body") { vCircle(c, V, gx + din * 6, cy, 10, "rgba(255,255,255,.14)", wh, 1.5); }
  else { vPoly(c, V, [[gx, 0], [gx, m.W], [gx + din * m.zd, m.W], [gx + din * m.zd, 0]], "rgba(210,69,46,.28)"); vLine(c, V, [gx + din * m.zd, 0], [gx + din * m.zd, m.W], wh, 2); }
}
FORMS.inv = {
  free: true, hold: true,
  init(m) {
    const g = m.g, W = m.W; m.nShow = Math.min(g("team"), 8); m.figH = FIGH(m.nShow); m.extraTop = g("target") === "hoop" || g("target") === "posts" ? 9 : 0;
    m.tgt = g("target"); m.zoneT = ["zone", "spot", "line", "floor"].includes(m.tgt); m.zd = m.tgt === "spot" ? 10 : 11;
    m.keeperOn = (g("keeper") === "y" && ["frame", "posts", "hoop", "pins", "hole"].includes(m.tgt)) || m.tgt === "body";
    m.range = { frame: 30, posts: 42, hoop: 30, pins: 26, hole: 17, body: 26 }[m.tgt] || 0;
    m.carry = g("carry"); m.carryLook = m.carry; m.offside = g("offside"); m.zones = m.offside === "zones"; m.ground = g("ground"); m.contact = g("contact");
    m.flat = m.ground === "required" || m.carry === "ground" || ["puck", "stone"].includes(g("object"));
    m.tempo = { cont: "cont", rally: "cont", downs: "downs" }[g("tempo")] || "poss"; m.restartKind = g("tempo") === "rally" ? "serve" : g("restart");
    m.tiered = g("scoring") === "tiered"; m.pinsDown = [0, 0]; m.tackleCool = 0; m.clock = 80; m.timedAnyway = !["toN", "first"].includes(g("clock")); m.downs = 0; m.pclock = 12;
    for (let t = 0; t < 2; t++) {
      if (m.keeperOn) { const k = m.mk(t, 0, invX(t, 3), W / 2, "keeper"); k.d = 0.03; k.row = 0; k.lat = 0.5; if (m.tgt === "body") k.idle = "guard"; }
      const nf = Math.max(1, m.nShow - (m.keeperOn ? 1 : 0)), nd = Math.ceil(nf / 3), nm = Math.ceil((nf - nd) / 2), na = nf - nd - nm;
      [[nd, 0.2], [nm, 0.46], [na, 0.72]].forEach((r, row) => { for (let j = 0; j < r[0]; j++) { const a = m.mk(t, m.agents.length, 0, 0); a.d = r[1]; a.row = row; a.lat = (j + 1) / (r[0] + 1); } });
    }
    m.extras = [{ x: -1, draw: c => drawGoal(m, c, 0) }, { x: 101, draw: c => drawGoal(m, c, 1) }];
    invRestart(m, m.matches % 2, g("restart") === "faceoff" || g("restart") === "scrum" ? g("restart") : "kickoff");
  },
  step(m, dt) {
    const b = m.ball, own = b.owner;
    if (m.tick(dt)) return;
    invPick(m);
    if (m.tempo === "poss" && own) { m.pclock -= dt; if (m.pclock <= 0) { m.say("Time up. Each attack gets twenty seconds; now the other side has its turn.", "tempo"); return invTurnover(m, 1 - own.team, true); } }
    for (const a of m.agents) {
      a.spMul = 1;
      if (a.bench > 0) { a.tx = 50 + (a.team ? -8 : 8) + (a.i % 3) * 3; a.ty = 1; a.idle = "squat"; continue; } else if (a.idle === "squat") a.idle = "stand";
      if (a === own) continue;
      if (a.busy > m.t) { a.tx = a.bx; a.ty = a.by; continue; }
      const h = invHome(m, a, b.x, own && own.team === a.team); a.tx = h.x; a.ty = h.y;
    }
    if (own) {
      invThink(m, own, dt);
      if (b.owner !== own) return;
      const ch = m.agents.filter(a => a.team !== own.team && a.role !== "keeper" && a.bench <= 0 && a.down <= 0 && a.busy <= m.t && !(m.zones && Math.abs(a.row - (2 - own.row)) > 1)).sort((p, q) => dist(p, own) - dist(q, own)).slice(0, 2);
      for (const d of ch) { d.tx = own.x; d.ty = own.y; }
      if (m.ctl && m.humTeam(1 - own.team)) { const hc = m.ctl[1 - own.team].cur; if (m.press(1 - own.team, "a") && hc && dist(hc, own) < 4.2 && m.t > m.tackleCool) { m.tackleCool = m.t + 0.75; invChallenge(m, hc, own); return; } }
      if (m.t > m.tackleCool) for (const d of ch) if (dist(d, own) < 2.5 && !m.isHum(d)) { m.tackleCool = m.t + 0.75; invChallenge(m, d, own); break; }
    } else if (b.loose) {
      const bd = [1e9, 1e9], best = [null, null];
      for (const a of m.agents) if (a.bench <= 0 && a.down <= 0 && a.role !== "keeper") { const d = dist(a, b); if (d < bd[a.team]) { bd[a.team] = d; best[a.team] = a; } }
      best.forEach(a => { if (a) { a.tx = b.x; a.ty = b.y; } });
      const w = bd[0] < bd[1] ? best[0] : best[1]; if (w && Math.min(bd[0], bd[1]) < 2.2) m.give(w);
    }
  },
  back(m, c) { const V = m.V; vLine(c, V, [50, 0], [50, m.W], SURF[m.g("surface")].line, 1.5); if (m.zones) { vLine(c, V, [34, 0], [34, m.W], "rgba(255,255,255,.5)", 1); vLine(c, V, [66, 0], [66, m.W], "rgba(255,255,255,.5)", 1); } },
};

// =====================================================================================
// NET and WALL
// =====================================================================================
function netServe(m) {
  const t = m.server, W = m.W, b = m.ball, s = m.side[t][m.srvIdx[t] % m.side[t].length];
  m.rally = 0; m.touch = 0; m.lastHit = t;
  s.x = m.wall ? 78 : (t === 0 ? (m.table ? 106 : 96) : (m.table ? -6 : 4)); s.y = W / 2 + (m.R() - 0.5) * W * 0.4; s.tx = s.x; s.ty = s.y; s.busy = m.t + 1;  s.bx = s.x; s.by = s.y;
  b.x = m.table ? (t === 0 ? 101 : -1) : s.x; b.y = s.y + (m.table ? 0 : s.face * 1.4); b.z = m.hitZ; b.fly = null; b.vis = true;
  if (m.humTeam(t)) { m.ctl[t].cur = s; s.busy = m.t + 99; m.waitServe = { s, until: m.t + 5 }; m.setPrompt(t, "A to serve · aim with the stick"); m.ctl[t].edge.a = 0; return; }
  m.pause = 0.7; m.after(0.7, () => netHit(m, s, true));
}
function netPoint(m, winner, why, k) {
  const tp = m.g("tempo"); let scored = true;
  if (tp === "innings" && winner !== m.server) { scored = false; m.say(why + " Only the server's side can score, so all the receivers win is the serve.", "tempo"); }
  let pts = 1; if (scored && m.bonusHit) { pts = 3; why += " It found the " + WORDS.tgt[m.tgt] + ": triple."; k = "target"; } else if (scored && m.tiered && m.deep) { pts = 2; why += " Deep in the back third: two."; k = "scoring"; }
  m.bonusHit = false; m.deep = false;
  if (scored) m.addScore(winner, pts, why, k);
  m.served++;
  if (tp === "turns") m.server = 1 - m.server; else if (tp === "downs") { if (m.served % 4 === 0) m.server = 1 - m.server; } else if (m.server !== winner) { m.server = winner; m.srvIdx[winner]++; }
  const s = m.score, hi = Math.max(s[0], s[1]);
  if (m.g("clock") !== "timed" && hi >= 7 && Math.abs(s[0] - s[1]) >= (hi >= 11 ? 1 : 2)) return m.finish();
  m.pause = 1.1; m.after(1.1, () => netServe(m));
}
// One side sends the object over (or, in wall games, off the front wall).
function netHit(m, h, serve, attack) {
  const W = m.W, b = m.ball, from = h.team, to = m.wall ? 1 - from : 1 - from;
  // a person's shot: timed (A pressed as it arrived) or snatched; aimed with the stick
  let hum = null;
  if (m.humTeam(from)) { const c = m.ctl[from], good = serve || (c.aT >= (m.inbound || 0) - 0.05 && m.t - c.aT < 0.75); hum = { good, ax: c.pad.x, ay: c.pad.y }; if (!good && !serve) m.say("Snatched at it: no time to set up the shot.", "form"); m.setPrompt(from, ""); }
  h.act = 0.28; h.actPose = m.strikePose(); m.lastHit = from; m.touch = 0; if (!serve) m.rally++; m.inbound = m.t;
  // where it should land
  const far = to === 1;                       // target court: team 1 plays the far half (x < 50) in net games
  let lx, ly;
  const tgtSide = m.side[to];
  if (m.wall) { lx = 38 + m.R() * 50; ly = 5 + m.R() * (W - 10); }
  else {
    lx = far ? 6 + m.R() * 36 : 58 + m.R() * 36; ly = 4 + m.R() * (W - 8);
    if (m.table) lx = far ? 5 + m.R() * 22 : 73 + m.R() * 22;
    if (m.bonus && m.R() < 0.3) { lx = far ? 8 : 92; ly = W / 2 + (m.R() - 0.5) * 6; }
    if (m.fence) { const q = clampArena({ x: lx, y: ly }, m.shape, W, 3); lx = q.x; ly = q.y; }
  }
  if (hum && !m.wall) { const depth = clamp(0.5 - hum.ay * 0.5, 0, 1), side = clamp(0.5 + hum.ax * 0.5, 0, 1); lx = far ? 42 - depth * 36 : 58 + depth * 36; ly = 4 + side * (W - 8); if (m.table) lx = far ? 27 - depth * 22 : 73 + depth * 22; }
  if (hum && m.wall) { lx = 38 + clamp(0.5 - hum.ay * 0.5, 0, 1) * 50; ly = 5 + clamp(0.5 + hum.ax * 0.5, 0, 1) * (W - 10); }
  let pf = serve ? 0.05 : Math.min(0.45, 0.12 + m.rally * 0.04);
  if (hum) pf = hum.good ? 0.05 + (Math.abs(hum.ax) > 0.85 || Math.abs(hum.ay) > 0.85 ? 0.12 : 0) : 0.5;
  const fault = m.R() < pf ? (m.R() < 0.5 ? "net" : "out") : null;
  const d = Math.hypot(lx - b.x, ly - b.y), slow = b.type === "shut" ? 1.25 : 1;
  const finishFlight = () => {   // the object has reached the floor (or its first bounce)
    const rx = tgtSide.slice().sort((p, q) => Math.hypot(p.x - lx, p.y - ly) - Math.hypot(q.x - lx, q.y - ly))[0];
    return rx;
  };
  if (fault === "net" && !m.wall) {
    m.fly({ x: 50 + (from === 0 ? 1 : -1), y: (b.y + ly) / 2, z: 0 }, 0.5 * slow, m.netZ * 0.6, () => netPoint(m, 1 - from, "Into the net.", "form"));
    return;
  }
  if (fault) { lx = m.wall ? 102 : (far ? -6 : 106); ly = clamp(ly, -4, W + 4); }
  const dur = (m.table ? Math.max(0.4, d / 140) : Math.max(0.55, d / 62) * slow) + (m.wall ? 0.25 : 0);
  const rx = fault ? null : finishFlight();
  // can the receiver get there?
  const gr = m.ground, extra = gr === "dead" ? 0 : gr === "live" ? 0.85 : 0.5;
  let reach = false, meet = null;
  if (rx) {
    const need = (m.table ? Math.abs(rx.y - ly) : Math.hypot(rx.x - lx, rx.y - ly)) / (rx.sp * 0.92), avail = dur + extra;
    reach = need <= avail && !(attack && m.R() < 0.38);
    if (m.humTeam(to)) { m.ctl[to].cur = rx; m.mark(meet ? meet.x : lx, ly, avail + 0.3); reach = "person"; }
    const dx = m.wall ? 1 : (far ? -1 : 1), bounceX = clamp(lx + dx * 5, m.table ? -8 : 1, m.table ? 108 : 99);
    meet = { x: gr === "dead" ? lx : bounceX, y: ly, bounce: gr !== "dead" };
    if (m.table) meet = { x: far ? -2 : 102, y: ly, bounce: true };
    if (!m.humTeam(to)) rx.busy = m.t + avail + 0.2; else rx.busy = m.ctl[to].idle > 0.5 ? m.t + avail * 0.8 : 0; rx.bx = clamp(meet.x + (m.wall ? 2 : (far ? -1.5 : 1.5)), m.table ? -12 : 2, m.table ? 112 : 98); rx.by = clamp(meet.y - rx.face * 1.2, 1, W - 1);
    if (m.table) { rx.bx = far ? -6 : 106; rx.by = clamp(ly, 2, W - 2); }
  }
  const apex = Math.max(m.netZ * (m.wall ? 0.5 : 1.25), d * (m.table ? 0.1 : 0.2));
  const land = () => {
    if (fault) return netPoint(m, 1 - from, m.wall ? "Out of court." : "Long: out of court.", "form");
    if (!m.wall) { m.deep = far ? lx < 18 : lx > 82; if (m.bonus && Math.hypot(lx - (far ? 8 : 92), ly - W / 2) < 7) m.bonusHit = true; }
    if (reach === "person") { const d = Math.hypot(rx.x - meet.x, rx.y - meet.y); reach = d < (m.table ? 9 : 4.5 + (meet.bounce ? 2.5 : 0)) && !(attack && m.R() < 0.2); if (!reach) m.say("Not there in time: get under the marker.", "form"); }
    if (!reach) { b.z = 0; return netPoint(m, from, attack ? "Hit too hard to dig out." : gr === "dead" ? "It touched the floor before anyone could reach it." : "Nobody could get there in time.", attack ? "form" : "ground"); }
    if (!meet.bounce) return netReturn(m, rx);
    // bounce up to the receiver
    m.bonusHit = false; m.deep = false;
    m.fly({ x: meet.x, y: meet.y, z: m.hitZ }, Math.max(0.3, extra * 0.8), m.hitZ * 0.8, () => netReturn(m, rx));
  };
  if (m.wall) {
    const wy = clamp((b.y + ly) / 2 + (m.R() - 0.5) * 10, 2, W - 2), wz = 3 + m.R() * m.figH;
    m.fly({ x: 0.5, y: wy, z: wz }, dur * 0.45, 2, () => m.fly({ x: lx, y: ly, z: gr === "dead" ? m.hitZ : 0 }, dur * 0.55, apex * 0.6, land));
  } else m.fly({ x: lx, y: ly, z: gr === "dead" && reach && !m.table ? m.hitZ : 0 }, dur, apex, land);
}
// The receiving side has the object: one touch, three touches, or a catch and throw.
function netReturn(m, rx) {
  const b = m.ball, t = rx.team, W = m.W, mates = m.side[t];
  if (!m.humTeam(t)) { rx.x = rx.bx; rx.y = rx.by; } if (m.table) b.z = m.hitZ;
  // a person gets a moment to press A if they have not already
  if (m.humTeam(t) && !rx.waited && !(m.ctl[t].aT >= (m.inbound || 0) - 0.05)) { rx.waited = true; m.setPrompt(t, "A to hit!"); return m.after(0.22, () => netReturn(m, rx)); }
  rx.waited = false;
  if (m.catchOK) {
    rx.act = 0.5; rx.actPose = "hold"; b.z = m.hitZ;
    if (m.rally === 1 || m.R() < 0.3) m.say("Caught, which is legal here, and thrown back within three seconds.", "carry");
    m.pause = 0.45; return m.after(0.45, () => netHit(m, rx));
  }
  if (m.touches === 3 && mates.length >= 2 && !m.wall) {
    const net = t === 0 ? 58 : 42, setter = mates.filter(a => a !== rx).sort((p, q) => Math.abs(p.x - net) - Math.abs(q.x - net))[0];
    const hitter = mates.length > 2 ? mates.filter(a => a !== rx && a !== setter)[0] : rx;
    rx.act = 0.25; rx.actPose = "hold";
    setter.busy = m.t + 1.4; setter.bx = net + (t === 0 ? 2 : -2); setter.by = W / 2; hitter.busy = m.t + 1.6; hitter.bx = net; hitter.by = clamp(W / 2 + (m.R() < 0.5 ? -1 : 1) * W * 0.28, 3, W - 3);
    if (m.rally === 1) m.say("Three touches a side: dig, set, hit.", "team");
    m.fly({ x: setter.bx, y: setter.by + 1, z: m.figH * 0.9 }, 0.55, m.figH * 0.9, () => {
      setter.act = 0.25; setter.actPose = "reach";
      m.fly({ x: hitter.bx, y: hitter.by, z: m.netZ + m.figH * 0.5 }, 0.6, m.figH * 0.8, () => { hitter.x = hitter.bx; hitter.y = hitter.by; hitter.z = 0; netHit(m, hitter, false, true); });
    });
    return;
  }
  netHit(m, rx);
}
function netInit(m, wall) {
  const g = m.g, W = m.W; m.wall = wall; m.table = g("surface") === "table";
  m.nShow = Math.min(g("team"), wall ? 2 : 6); m.figH = m.table ? 36 : FIGH(m.nShow * 1.4); m.tableH = m.table ? m.figH * 0.42 : 0; m.hitZ = m.table ? 4 : m.figH * 0.6;
  m.tgt = g("target"); m.bonus = !wall && !["floor", "zone", "line"].includes(m.tgt); m.ground = g("ground"); m.tiered = g("scoring") === "tiered";
  const hi = ["palm", "hand", "body"].includes(g("tool")) || g("object") === "big" || m.nShow >= 3;
  m.netZ = m.table ? 2.2 : (hi && g("tool") !== "foot" ? m.figH * 1.2 : g("tool") === "foot" ? m.figH * 0.85 : m.figH * 0.42);
  m.extraTop = wall ? m.figH * 0.6 : 0;
  m.catchOK = ["free", "bounce", "notravel"].includes(g("carry")); m.touches = m.nShow >= 3 ? 3 : 1; m.carryLook = "free";
  m.side = [[], []]; m.srvIdx = [0, 0]; m.server = m.matches % 2; m.served = 0; m.clock = 70;
  for (let t = 0; t < 2; t++) {
    const n = m.nShow, rows = n > 3 ? 2 : 1, per = Math.ceil(n / rows);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / per), j = i % per, cnt = r === rows - 1 ? n - per * (rows - 1) : per;
      let x, y = W * (j + 1) / (cnt + 1);
      if (wall) { x = 55 + i * 14 + t * 7; y = W * (t ? 0.35 : 0.65) + (i ? (t ? 8 : -8) : 0); }
      else if (m.table) { x = t === 0 ? 106 : -6; y = W * (j + 1) / (cnt + 1); }
      else { const depth = rows === 1 ? 0.6 : (r === 0 ? 0.3 : 0.75); x = t === 0 ? 50 + depth * 46 : 50 - depth * 46; }
      const a = m.mk(t, i, x, y); a.hx = x; a.hy = y; m.side[t].push(a);
    }
  }
  if (!wall) m.extras.push({ x: 50, draw: c => {
    const V = m.V; if (m.g("object") === "big" && m.g("tool") === "body") return vLine(c, V, [50, 0], [50, W], "#fbf8ee", 3);
    vPoly(c, V, [[50, 0, m.table ? 0 : m.netZ * 0.25], [50, W, m.table ? 0 : m.netZ * 0.25], [50, W, m.netZ], [50, 0, m.netZ]], "rgba(28,42,58,.22)", "#1c2a3a", 1);
    vLine(c, V, [50, 0, m.netZ], [50, W, m.netZ], "#fbf8ee", 2.5); vLine(c, V, [50, 0, 0], [50, 0, m.netZ], "#1c2a3a", 2.5); vLine(c, V, [50, W, 0], [50, W, m.netZ], "#1c2a3a", 2.5);
  } });
  if (m.bonus) [8, 92].forEach((bx, e) => m.extras.push({ x: bx, draw: c => { const sv = m.tgt; m.tgt = { body: "spot", posts: "spot" }[sv] || sv; const V = m.V; if (["hoop", "frame"].includes(m.tgt)) vCircle(c, V, bx, W / 2, 3, null, "#d2452e", 2.5, m.figH * 0.9); else if (m.tgt === "pins") [-1.7, 0, 1.7].forEach(o => vLine(c, V, [bx, W / 2 + o, 0], [bx, W / 2 + o, 4], "#fbf8ee", 4)); else if (m.tgt === "hole") vCircle(c, V, bx, W / 2, 2.4, "#1c2a3a"); else vCircle(c, V, bx, W / 2, 4, "rgba(210,69,46,.5)", "#fbf8ee", 2); m.tgt = sv; } }));
  netServe(m);
}
function netStep(m, dt) {
  if (m.g("clock") === "timed" && m.tick(dt)) return;
  if (m.waitServe) { const w = m.waitServe; if (m.press(w.s.team, "a") || m.t > w.until) { m.waitServe = null; w.s.busy = m.t + 0.4; netHit(m, w.s, true); } }
  if (m.ctl) for (let t = 0; t < 2; t++) if (m.humTeam(t) && !m.ctl[t].cur) m.ctl[t].cur = m.side[t][0];
  for (const a of m.agents) { if (a.busy > m.t) { a.tx = a.bx; a.ty = a.by; } else { a.tx = a.hx; a.ty = a.hy + Math.sin(m.t * 1.3 + a.i) * 1.2; } a.spMul = 1.1; }
}
function netBack(m, c) {
  const V = m.V, W = m.W, ln = SURF[m.g("surface")].line;
  if (m.wall) { vLine(c, V, [0.3, 0, 2.2], [0.3, W, 2.2], "#d2452e", 2.5); vLine(c, V, [45, 0], [45, W], ln, 1.5); return; }
  if (m.table) { vLine(c, V, [0, W / 2], [100, W / 2], ln, 1); return; }
  const k = m.g("offside") === "zones" ? 12 : 22; [50 - k, 50 + k].forEach(x => vLine(c, V, [x, 0], [x, W], ln, 1.5));
  if (m.g("offside") === "zones") vPoly(c, V, [[50 - k, 0], [50 - k, W], [50 + k, W], [50 + k, 0]], "rgba(210,69,46,.16)");
}
FORMS.net = { free: true, init: m => netInit(m, false), step: netStep, back: netBack };
FORMS.wall = { free: true, init: m => netInit(m, true), step: netStep, back: netBack };

// =====================================================================================
// STRIKING AND FIELDING
// =====================================================================================
function strSetup(m) {
  const W = m.W, c = W / 2, bat = m.batting, fld = 1 - bat;
  m.agents = []; m.runners = []; m.strikes = 0;
  const nF = m.nShow;
  const spots = [[m.pit.x, m.pit.y, "pitcher"]];
  if (m.g("keeper") === "y") spots.push([m.home.x + 6, c, "keeper"]);
  const rest = nF - spots.length, inf = Math.min(rest, m.bases.length > 2 ? 3 : 2);
  for (let i = 0; i < inf; i++) { const a = (-0.9 + 1.8 * (i + 0.5) / inf); spots.push([m.home.x - Math.cos(a) * 30, c + Math.sin(a) * 30, "field"]); }
  for (let i = 0; i < rest - inf; i++) { const a = (-1.0 + 2.0 * (i + 0.5) / Math.max(1, rest - inf)); spots.push([m.home.x - Math.cos(a) * 58, c + Math.sin(a) * 58, "field"]); }
  spots.forEach((s, i) => { const p = clampArena({ x: s[0], y: s[1] }, m.shape, W, 3); const a = m.mk(fld, i, p.x, p.y, s[2]); a.hx = p.x; a.hy = p.y; a.noTool = true; });
  m.fielders = m.agents.slice();
  m.bench = []; for (let i = 0; i < Math.min(3, m.nShow - 1); i++) { const a = m.mk(bat, 20 + i, 97, W - 4 - i * 4); a.noTool = true; a.idle = "stand"; m.bench.push(a); }
  strNewBatter(m);
}
function strNewBatter(m) {
  const a = m.mk(m.batting, 10 + m.agents.length, m.home.x, m.home.y + 2.5); a.face = -1; a.idle = "guard"; a.tool = ["bat", "racket", "stick"].includes(m.g("tool")) ? m.g("tool") : null; a.toolAng = -0.5; m.batter = a; m.strikes = 0;
  m.phase = "wait"; m.wait = 0.9;
}
function strOut(m, who, text, k) {
  m.outs++; m.say(text + " " + (m.outs >= 3 ? "Three out: the sides swap." : "Out number " + m.outs + "."), k);
  if (who) { who.gone = true; m.agents = m.agents.filter(a => a !== who); m.runners = m.runners.filter(a => a !== who); }
  if (m.outs >= 3) { m.pause = 1.6; m.after(1.6, () => strSwap(m)); return true; }
  return false;
}
function strSwap(m) {
  m.outs = 0; m.half++;
  if (m.half >= m.halves) return m.finish();
  m.batting = 1 - m.batting; strSetup(m);
}
function strRun(m, runs, text, k) { if (runs > 0) { m.addScore(m.batting, runs, text, k); if (m.g("clock") === "toN" && m.score[m.batting] >= 10) { m.finish(); return true; } } return false; }
function strResolve(m) {
  const g = m.g, W = m.W, c = W / 2, b = m.ball, bt = m.batter, tgt = m.tgt; let r = m.R();
  // a person batting: the swing is theirs, and its timing decides everything
  let H = null;
  if (m.humTeam(m.batting)) {
    const C = m.ctl[m.batting], sw = C.aT >= m.pitchT0 ? C.aT - m.pitchArr : null; m.setPrompt(-1, "");
    if (sw === null) { r = 0.2; m.say("Left it alone.", "target"); }
    else { const q = 1 - Math.abs(sw) / 0.26; if (q <= 0) { r = 0.2; m.say(sw < 0 ? "Swung too early." : "Swung too late.", "target"); } else { r = 0.5; H = { q, ang: clamp(C.pad.x * 0.85 - sw * 3, -0.95, 0.95), grounder: C.pad.y > 0.35, lofted: C.pad.y < -0.35 }; } }
  }
  if (m.humTeam(1 - m.batting) && m.pitchSpeed) r = r * (m.pitchSpeed > 0 ? 0.8 : 1.2);
  const bowlable = ["pins", "frame", "hoop", "hole"].includes(tgt);
  bt.act = 0.35; bt.actPose = m.strikePose(); bt.toolAng = 1.3;
  if (bowlable && r < 0.1) { if (tgt === "pins") m.pinsDown = m.t + 1.5; b.z = 0; const end = strOut(m, bt, { pins: "Bowled: the delivery knocked over the pins.", frame: "The delivery went into the goal behind the striker.", hoop: "The delivery went through the hoop.", hole: "The delivery dropped into the hole." }[tgt], "target"); if (!end) m.after(1.1, () => strNewBatter(m)); m.phase = "dead"; return; }
  if (r < 0.3) {
    m.strikes++; const kp = m.fielders.find(a => a.role === "keeper");
    if (kp) m.fly({ x: kp.x, y: kp.y, z: m.figH * 0.5 }, 0.2, 0, null); else m.fly({ x: 99, y: c + (m.R() - 0.5) * 10, z: 0 }, 0.6, 0, null, "out");
    if (m.strikes >= 3) { const end = strOut(m, bt, "Three misses.", "target"); if (!end) m.after(1.1, () => strNewBatter(m)); m.phase = "dead"; return; }
    m.say("A swing and a miss: strike " + m.strikes + (kp ? ", gathered by the keeper." : ". With no keeper it just rolls away."), kp ? "keeper" : "keeper");
    m.phase = "wait"; m.wait = 1.3; return;
  }
  // a hit
  let ang = (m.R() - 0.5) * 1.9, grounder = m.R() < 0.4, d = 20 + m.R() * m.R() * 95 + (grounder ? 0 : 10);
  if (H) { ang = H.ang; grounder = H.grounder; d = 16 + H.q * H.q * 100 + (H.lofted ? 12 : 0) + (grounder ? -6 : 4); }
  let lx = m.home.x - Math.cos(ang) * d, ly = m.home.y + Math.sin(ang) * d;
  const inside = clampArena({ x: lx, y: ly }, m.shape, W, 0), over = Math.hypot(inside.x - lx, inside.y - ly) > 4 || lx < -2;
  const dur = grounder ? d / 45 : 0.9 + d / 60;
  const cl = m.fielders.filter(a => a.role !== "pitcher" || d < 28).sort((p, q) => Math.hypot(p.x - lx, p.y - ly) - Math.hypot(q.x - lx, q.y - ly))[0] || m.fielders[0];
  const fd = Math.hypot(cl.x - lx, cl.y - ly), tReach = fd / cl.sp;
  const gr = m.ground, runners = m.runners.concat([bt]);
  m.phase = "play";
  if (over) {
    m.fly({ x: lx, y: ly, z: 0 }, dur, grounder ? 0 : d * 0.3, null);
    const runs = m.tiered ? (grounder ? 4 : 6) : runners.length;
    runners.forEach(a => strSend(m, a, m.bases.length, 0));
    m.after(dur + 0.9, () => { runners.forEach(a => { a.gone = true; }); m.agents = m.agents.filter(a => !a.gone); m.runners = []; });
    m.after(dur, () => { if (!strRun(m, runs, m.tiered ? (grounder ? "To the boundary along the ground: four." : "Over the boundary on the full: six.") : "Out of the ground: everyone comes home, " + runs + ".", "scoring")) m.after(1.6, () => strClear(m)); });
    return;
  }
  cl.busy = m.t + Math.max(dur, tReach) + 0.3; cl.bx = lx; cl.by = ly;
  const catchable = !grounder && tReach <= dur * 0.78 + (gr === "once" ? 0.5 : 0);
  if (catchable && (gr === "dead" || gr === "once")) {
    m.fly({ x: lx, y: ly, z: m.figH * 0.8 }, dur, d * 0.32, () => { cl.act = 0.5; cl.actPose = "reach"; const end = strOut(m, bt, gr === "once" && tReach > dur ? "Caught on the first bounce, which still counts." : "Caught before it landed.", "ground"); if (!end) m.after(1.2, () => strClear(m)); });
    bt.tx = m.bases[1 % m.bases.length].x; bt.ty = m.bases[1 % m.bases.length].y; return;
  }
  if (catchable && gr === "required") { m.fly({ x: lx, y: ly, z: m.figH * 0.8 }, dur, d * 0.32, () => { m.say("Caught on the full, so it is void: the " + m.on + " has to bounce inside the field first.", "ground"); m.after(1.0, () => strClear(m, true)); }); return; }
  if (catchable && gr === "live" && m.R() < 0.6) m.after(dur, () => m.say("Caught, but in this sport a catch puts nobody out. They keep running.", "ground"));
  m.fly({ x: lx, y: ly, z: 0 }, dur, grounder ? 0.5 : d * 0.32, null);
  // how far can they get before the ball comes back?
  const tField = Math.max(dur, tReach) + 0.35, bd = m.baseDist, vR = bt.sp * 0.98;
  let nb = 0; const maxB = m.bases.length;
  while (nb < maxB) { const tb = m.bases[(nb + 1) % maxB], throwT = Math.hypot(tb.x - lx, tb.y - ly) / 75; if ((nb + 1) * bd / vR < tField + throwT - 0.15) nb++; else break; }
  let gamble = false; if (nb < maxB && m.R() < (nb === 0 ? 1 : 0.22)) { nb++; gamble = true; }
  const dest = m.bases[nb % maxB], throwT = Math.hypot(dest.x - lx, dest.y - ly) / 75, tArr = tField + throwT, tRun = nb * bd / vR, safe = tRun < tArr || !gamble;
  runners.forEach(a => strSend(m, a, nb, 0));
  const plug = tgt === "body";
  m.after(tField, () => {
    cl.act = 0.3; cl.actPose = "reach";
    const guard = m.fielders.filter(a => a !== cl).sort((p, q) => dist(p, dest) - dist(q, dest))[0];
    if (guard && !plug) { guard.busy = m.t + throwT + 0.6; guard.bx = dest.x - 1.5; guard.by = dest.y; }
    const aim = plug ? { x: bt.x + (dest.x - bt.x) * 0.3, y: bt.y + (dest.y - bt.y) * 0.3 } : dest;
    m.fly({ x: aim.x, y: aim.y, z: m.figH * 0.5 }, throwT, Math.hypot(aim.x - lx, aim.y - ly) * 0.08, () => {
      let runs = 0, ended = false;
      if (!safe) { bt.down = plug ? 0.8 : 0; ended = strOut(m, bt, plug ? "Hit by the throw between bases: out, the old way." : "The throw beat the runner to the base.", plug ? "target" : "form"); }
      if (m.strip) { runs = safe ? nb : Math.max(0, nb - 1); }
      else runners.forEach(a => { if (a.gone) return; if (a.baseIdx >= maxB) { runs++; a.gone = true; m.agents = m.agents.filter(x => x !== a); } });
      m.runners = m.strip ? [] : runners.filter(a => !a.gone);
      if (strRun(m, runs, runs + (runs === 1 ? " run." : " runs."), "scoring")) return;
      if (!ended) m.after(1.0, () => strClear(m));
    });
  });
}
function strSend(m, a, nb, delay) { a.baseIdx = (a.baseIdx || 0) + nb; a.path = []; const start = (a.baseIdx - nb); for (let i = 1; i <= nb; i++) a.path.push(m.bases[(start + i) % m.bases.length]); a.idle = "stand"; a.tool = null; }
function strClear(m, sameBatter) {
  if (m.over) return;
  m.ball.fly = null; m.ball.z = 0; m.fielders.forEach(a => { a.busy = 0; });
  if (m.strip) { m.agents = m.agents.filter(a => a !== m.batter); m.runners = []; }
  if (sameBatter) { m.phase = "wait"; m.wait = 0.8; return; }
  if (!m.strip && !m.batter.gone && !m.runners.includes(m.batter)) m.runners.push(m.batter);
  strNewBatter(m);
}
FORMS.str = {
  init(m) {
    const g = m.g, W = m.W, c = W / 2; m.nShow = Math.min(g("team"), 9); m.figH = 7; m.tgt = g("target"); m.ground = g("ground"); m.tiered = g("scoring") === "tiered"; m.carryLook = "free";
    m.strip = m.shape === "strip" || m.tgt === "pins"; m.home = { x: m.shape === "diamond" ? 88 : 84, y: c }; m.pit = { x: m.home.x - 22, y: c };
    const hx = m.home.x, s = Math.min(18, W * 0.3);
    m.bases = m.strip ? [{ x: hx, y: c }, { x: hx - 22, y: c - 3 }] : [{ x: hx, y: c }, { x: hx - 18, y: c + s }, { x: hx - 36, y: c }, { x: hx - 18, y: c - s }];
    m.baseDist = Math.hypot(m.bases[1].x - m.bases[0].x, m.bases[1].y - m.bases[0].y);
    m.batting = m.matches % 2; m.outs = 0; m.half = 0; m.halves = g("clock") === "fixed" || g("clock") === "toN" ? 4 : 4; m.clock = 90; m.pinsDown = 0;
    m.extras.push({ x: m.home.x + 2.5, draw: cx => { const V = m.V, t = m.tgt, x = m.home.x + 2.5;
      if (t === "pins") { const dn = m.pinsDown > m.t; [-1, 0, 1].forEach(o => dn ? vLine(cx, V, [x, c + o, 0.3], [x + 2, c + o + 1, 0.3], "#fbf8ee", 3) : vLine(cx, V, [x, c + o, 0], [x, c + o, 4.2], "#fbf8ee", 3)); [-1, 0, 1].forEach(o => vLine(cx, V, [m.bases[1].x - 2.5, c + o, 0], [m.bases[1].x - 2.5, c + o, 4.2], "#fbf8ee", 3)); }
      else if (t === "frame") { vLine(cx, V, [x, c - 4, 0], [x, c - 4, 4], "#fbf8ee", 3); vLine(cx, V, [x, c + 4, 0], [x, c + 4, 4], "#fbf8ee", 3); vLine(cx, V, [x, c - 4, 4], [x, c + 4, 4], "#fbf8ee", 3); }
      else if (t === "hoop") vCircle(cx, V, x, c, 2.2, null, "#d2452e", 2.5, 5);
      else if (t === "hole") vCircle(cx, V, x, c, 1.8, "#1c2a3a");
      else if (t === "posts") { vLine(cx, V, [x, c - 3, 0], [x, c - 3, 9], "#fbf8ee", 3); vLine(cx, V, [x, c + 3, 0], [x, c + 3, 9], "#fbf8ee", 3); }
    } });
    strSetup(m);
  },
  step(m, dt) {
    if (m.g("clock") === "timed" && m.tick(dt)) return;
    const b = m.ball;
    for (const a of m.fielders) { if (a.busy > m.t) { a.tx = a.bx; a.ty = a.by; } else { a.tx = a.hx; a.ty = a.hy; } }
    for (const a of m.agents) if (a.path && a.path.length) { const p = a.path[0]; a.tx = p.x; a.ty = p.y; if (Math.hypot(a.x - p.x, a.y - p.y) < 0.8) a.path.shift(); }
    if (m.phase === "wait") {
      m.wait -= dt; const p = m.fielders[0]; if (!b.fly) { b.x = p.x; b.y = p.y + 1.3; b.z = m.figH * 0.5; }
      const hp = m.humTeam(1 - m.batting); if (hp) { m.ctl[1 - m.batting].cur = p; m.setPrompt(1 - m.batting, "A to pitch · stick up for fast, down for slow"); }
      if (m.humTeam(m.batting)) { m.ctl[m.batting].cur = m.batter; m.setPrompt(m.batting, "A to swing as it arrives · stick aims · down for a grounder"); }
      if (hp && m.wait <= 0 && !m.press(1 - m.batting, "a") && m.wait > -4) return;
      if (m.wait <= 0) {
        if (hp) { const y = m.ctl[1 - m.batting].pad.y; m.pitchSpeed = y < -0.35 ? 1 : y > 0.35 ? -1 : 0; }
        m.pitchT0 = m.t; m.pitchArr = m.t + 0.6;
        m.phase = "pitch"; p.act = 0.35; p.actPose = "reach"; const low = m.ground === "once" || m.ground === "required" || m.g("tool") === "foot";
        m.batter.toolAng = -0.5;
        m.fly({ x: m.home.x - 1, y: m.home.y, z: low ? 0.8 : m.figH * 0.45 }, 0.6, low ? 0 : 1.5, () => m.humTeam(m.batting) ? m.after(0.2, () => strResolve(m)) : strResolve(m));
      }
    }
  },
  back(m, c) {
    const V = m.V, ln = "#fbf8ee";
    if (m.strip) { vPoly(c, V, [[m.bases[0].x + 2, m.W / 2 - 4], [m.bases[0].x + 2, m.W / 2 + 4], [m.bases[1].x - 2, m.W / 2 + 4], [m.bases[1].x - 2, m.W / 2 - 4]], "rgba(233,214,170,.75)", ln, 1.5); return; }
    vPoly(c, V, m.bases.map(b => [b.x, b.y]), "rgba(185,138,90,.5)", ln, 1.5);
    m.bases.forEach((b, i) => vCircle(c, V, b.x, b.y, i ? 1.5 : 1.9, ln, "#1c2a3a", 1));
    vCircle(c, V, m.pit.x, m.pit.y, 2.2, "rgba(185,138,90,.9)");
  },
};

// =====================================================================================
// TARGET
// =====================================================================================
function tgtNext(m) {
  if (m.over) return;
  const g = m.g, W = m.W, c = W / 2, t = m.tgt, b = m.ball;
  if (m.sent >= m.perEnd * 2) return tgtEndScore(m);
  const side = m.turn, team = m.side[side], p = team[m.sentBy[side] % team.length];
  m.side.flat().forEach(a => { a.tx = a.hx; a.ty = a.hy; });
  let from = { x: m.mark.x, y: c + (side ? 2 : -2) };
  if (t === "hole" && m.lie[side]) from = { x: m.lie[side].x + 2, y: m.lie[side].y + (side ? 1.5 : -1.5) };
  if (t === "hoop" && m.lie[side]) from = { x: m.lie[side].x + 2, y: m.lie[side].y };
  p.x = from.x + 1.5; p.y = from.y - 2.5; p.tx = p.x; p.ty = p.y; p.face = 1;
  if (m.humTeam(side)) { m.ctl[side].cur = p; }
  b.vis = true; b.x = from.x; b.y = from.y; b.z = m.thrown && !m.table ? m.figH * 0.6 : 0; b.fly = null;
  if (m.table) { p.x = 106; p.y = clamp(from.y, 2, W - 2); p.tx = p.x; p.ty = p.y; }
  m.pause = 0.8;
  if (m.humTeam(side)) { m.after(0.5, () => { m.aim = { side, p, from, fx: from.x, fy: from.y, lx: m.target.x, ly: m.target.y, ang: 0, pow: 0, phase: 0, charging: false, until: m.t + 12, show: true }; m.setPrompt(side, "Stick: aim · hold A, release at the right power"); m.ctl[side].edge.a = 0; }); return; }
  m.after(0.8, () => tgtSend(m, side, p, from));
}
// a person's turn at a target: aim with the stick, hold A to swing a power meter, release to send it
function tgtAim(m, dt) {
  const A = m.aim, C = m.ctl[A.side], T = m.target, base = Math.atan2(T.y - A.fy, T.x - A.fx), dT = Math.hypot(T.x - A.fx, T.y - A.fy);
  A.ang = clamp(A.ang + C.pad.x * dt * 0.55, -0.6, 0.6);
  if (C.held.a) { A.charging = true; A.phase += dt * 1.25; A.pow = 0.5 - 0.5 * Math.cos(A.phase * Math.PI); }
  const reach = dT * (A.charging ? A.pow / 0.75 : 1);
  A.lx = A.fx + Math.cos(base - A.ang) * reach; A.ly = A.fy + Math.sin(base - A.ang) * reach;
  m.setPrompt(A.side, "Power " + Math.round(A.pow * 100) + "% · aim " + (A.ang > 0.02 ? "left " : A.ang < -0.02 ? "right " : "straight ") + "· ideal power 75%");
  if ((A.charging && !C.held.a) || m.t > A.until) { m.aim = null; m.setPrompt(A.side, ""); m.humShot = { ang: A.ang, pow: A.charging ? A.pow : 0.75, base, dT }; tgtSend(m, A.side, A.p, A.from); m.humShot = null; }
}
function tgtSend(m, side, p, from) {
  const g = m.g, W = m.W, c = W / 2, t = m.tgt, b = m.ball, T = m.target, gr = m.ground;
  p.act = 0.45; p.actPose = m.strikePose(); p.toolAng = 1.2;
  const air = gr === "dead", sd = m.thrown ? 7 : 6;
  const H = m.humShot, gauss = H ? () => (m.R() + m.R() + m.R() - 1.5) * 0.35 : () => (m.R() + m.R() + m.R() - 1.5) * 1.15;
  // where a person's shot would go before any wobble
  const HX = H ? from.x + Math.cos(H.base - H.ang) * H.dT * H.pow / 0.75 : 0, HY = H ? from.y + Math.sin(H.base - H.ang) * H.dT * H.pow / 0.75 : 0, Herr = H ? Math.hypot(HX - T.x, HY - T.y) : 0;
  const rec = (x, y, z) => { m.lying.push({ x, y, z: z || 0, side, type: b.type }); };
  const advance = () => { m.sent++; m.sentBy[side]++; m.turn = 1 - m.turn; b.vis = false; m.pause = 0.5; m.after(0.5, () => tgtNext(m)); };
  if (t === "hole") {
    const dH = Math.hypot(T.x - from.x, T.y - from.y), putt = dH < 14;
    let nx, ny, holed = false;
    if (H) { holed = putt && Herr < 1.6; const go = Math.min(H.dT * H.pow / 0.75, putt ? 30 : 62), a = H.base - H.ang + gauss() * 0.04; nx = holed ? T.x : from.x + Math.cos(a) * go; ny = holed ? T.y : clamp(from.y + Math.sin(a) * go, 3, W - 3); if (!putt && Math.hypot(nx - T.x, ny - T.y) < 1.4) { holed = true; nx = T.x; ny = T.y; } }
    else if (putt) { holed = m.R() < (dH < 6 ? 0.85 : 0.5); nx = holed ? T.x : T.x + gauss() * 2.5 + 1; ny = holed ? T.y : T.y + gauss() * 2.5; }
    else { const go = Math.min(dH, 52) * (0.85 + m.R() * 0.2), a = Math.atan2(T.y - from.y, T.x - from.x) + gauss() * 0.14; nx = from.x + Math.cos(a) * go; ny = clamp(from.y + Math.sin(a) * go, 3, W - 3); }
    m.strokes[side]++;
    m.fly({ x: nx, y: ny, z: 0 }, putt ? 0.9 : 1.3, putt || gr === "required" ? 0 : dH * 0.22, () => {
      if (holed) { m.holed[side] = true; m.say(m.names[side] + " hole out in " + m.strokes[side] + ".", "target"); b.vis = false; }
      else m.lie[side] = { x: nx, y: ny };
      rec(nx, ny); m.lying = m.lying.filter(o => !(o.side === side) || (o.x === nx && o.y === ny && !holed));
      if (m.holed[0] && m.holed[1]) return tgtEndScore(m);
      // furthest from the hole plays next, as in golf
      const d0 = m.holed[0] ? -1 : Math.hypot((m.lie[0] || m.mark).x - T.x, (m.lie[0] || m.mark).y - T.y), d1 = m.holed[1] ? -1 : Math.hypot((m.lie[1] || m.mark).x - T.x, (m.lie[1] || m.mark).y - T.y);
      m.turn = d0 >= d1 ? 0 : 1; if (m.strokes[m.turn] > 9) { m.holed[m.turn] = true; if (m.holed[0] && m.holed[1]) return tgtEndScore(m); m.turn = 1 - m.turn; }
      m.sentBy[side]++; m.pause = 0.5; m.after(0.5, () => tgtNext(m));
    }, "out");
    return;
  }
  if (t === "pins") {
    const off = H ? HY - c + gauss() : gauss() * 4.2, ty = c + off; let down = 0;
    m.fly({ x: T.x - 4, y: ty, z: 0 }, 1.5, air ? 6 : 0, () => {
      m.pins.forEach(pn => { if (pn.up && m.R() < clamp(1.25 - Math.abs(pn.y - ty) / 4.2, 0.02, 0.97)) { pn.up = false; down++; } });
      const left = m.pins.filter(pn => pn.up).length; let pts = down;
      if (m.tiered && left === 0 && m.roll[side] === 0) { pts += 5; m.say("All ten at the first attempt: a five-point bonus.", "scoring"); } else m.say(down ? down + " down." : "Missed everything.", "target");
      m.addScore(side, pts); m.roll[side]++;
      const again = m.roll[side] < 2 && left > 0;
      b.vis = false; m.pause = 0.9;
      m.after(0.9, () => { if (!again) { m.roll[side] = 0; m.pins.forEach(pn => pn.up = true); m.sent++; m.sentBy[side]++; m.turn = 1 - m.turn; } tgtNext(m); });
    }, air ? null : "out");
    return;
  }
  if (t === "hoop") {
    const gi = m.gateAt[side], G = m.gates[gi], thru = H ? Math.abs(Math.atan2(G.y - from.y, G.x - from.x) - (H.base - H.ang)) < 0.09 : m.R() < 0.55;
    const nx = thru ? G.x - 6 : G.x + 2 + m.R() * 6, ny = thru ? G.y + gauss() : G.y + (m.R() < 0.5 ? -1 : 1) * (2.5 + m.R() * 3);
    m.fly({ x: nx, y: ny, z: 0 }, 1.1, air ? 5 : 0, () => {
      m.lie[side] = { x: nx, y: ny }; m.lying = m.lying.filter(o => o.side !== side); rec(nx, ny);
      if (thru) { m.gateAt[side]++; m.addScore(side, 1, "Through hoop " + (gi + 1) + ".", "target"); if (m.gateAt[side] >= m.gates.length) return m.finish(m.names[side] + " are through every hoop first."); }
      if (m.contact !== "none" && m.contact !== "incidental" && m.lie[1 - side] && m.R() < 0.25) { const o = m.lie[1 - side]; o.y = clamp(o.y + (m.R() < 0.5 ? -9 : 9), 3, W - 3); m.lying.forEach(l => { if (l.side !== side) l.y = o.y; }); m.say("Knocked the other ball away, which is allowed here.", "contact"); }
      advance();
    }, "out");
    return;
  }
  if (["frame", "posts", "body"].includes(t)) {
    const kp = m.keeper, base = t === "body" ? 0.45 : (kp ? 0.45 : 0.68), hit = H ? Math.abs(HY - (t === "body" && kp ? kp.y : c)) < (t === "body" ? 2 : 5.5) && Math.abs(H.pow - 0.75) < 0.3 && !(kp && t !== "body" && Math.abs(HY - kp.y) < 2.2 && m.R() < 0.7) : m.R() < base;
    const ty = t === "body" ? (hit ? kp.y : kp.y + (m.R() < 0.5 ? -5 : 5)) : c + (hit ? (m.R() - 0.5) * 9 : (kp && m.R() < 0.6 ? 0 : (m.R() < 0.5 ? -10 : 10)));
    const saved = !hit && kp && t !== "body" && Math.abs(ty - c) < 1; if (saved) { kp.busy = m.t + 1; kp.bx = kp.x; kp.by = c; kp.act = 0.8; kp.actPose = "reach"; }
    m.fly({ x: T.x, y: saved ? kp.y : ty, z: t === "posts" ? 8 : 2 }, 1.0, air || t === "posts" ? 9 : 1, () => {
      if (hit) { if (t === "body") kp.down = 0.7; m.addScore(side, 1, t === "body" ? "Hit." : "Scores.", "target"); } else m.say(saved ? "Saved by the keeper." : "Wide.", saved ? "keeper" : "target");
      advance();
    });
    return;
  }
  // closest to the mark, or scoring zones
  const board = m.board;
  let nx = T.x + gauss() * sd * 0.9, ny = T.y + gauss() * sd * 0.8, nz = 0;
  if (H) { nx = HX + gauss(); ny = HY + gauss(); }
  if (board) { nx = T.x; ny = H ? HY + gauss() : T.y + gauss() * 3.4; nz = H ? m.boardZ + (H.pow - 0.75) * 16 + gauss() : m.boardZ + gauss() * 3.2; }
  if (t === "line") nx = H ? HX : T.x + 2 + Math.abs(gauss()) * 9 - (m.R() < 0.18 ? 8 : 0);
  ny = clamp(ny, 2, W - 2);
  m.fly({ x: nx, y: ny, z: nz }, board ? 0.6 : 1.7, board ? 1.5 : air ? Math.hypot(nx - from.x, ny - from.y) * 0.22 : 0, () => {
    if (!board && (m.contact === "limited" || m.contact === "full")) { const hitO = m.lying.find(o => Math.hypot(o.x - nx, o.y - ny) < 3.2); if (hitO) { hitO.x -= 5 + m.R() * 5; hitO.y += (m.R() - 0.5) * 8; m.say("A takeout: the " + m.on + " already lying there is knocked away, which is legal here.", "contact"); } }
    rec(nx, ny, nz); advance();
  }, board ? null : "out");
}
function tgtEndScore(m) {
  const t = m.tgt, T = m.target, low = m.g("scoring") === "fewest";
  if (t === "hole") {
    const s = m.strokes; if (low) { m.score[0] += s[0]; m.score[1] += s[1]; m.say("Strokes added: " + s[0] + " and " + s[1] + ". Low total wins.", "scoring"); } else if (s[0] !== s[1]) m.addScore(s[0] < s[1] ? 0 : 1, 1, m.names[s[0] < s[1] ? 0 : 1] + " take the hole.", "scoring"); else m.say("Hole halved.", "scoring");
  } else if (!["pins", "frame", "posts", "body", "hoop"].includes(t)) {
    const dOf = o => m.board ? Math.hypot(o.y - T.y, o.z - m.boardZ) : t === "line" ? (o.x < T.x ? 99 : o.x - T.x) : Math.hypot(o.x - T.x, o.y - T.y);
    if (m.tiered || ["zone", "floor"].includes(t)) { const R = m.board ? [1.6, 3.4, 5.5] : [4, 8, 12]; m.lying.forEach(o => { const d = dOf(o), p = d < R[0] ? 3 : d < R[1] ? 2 : d < R[2] ? 1 : 0; m.score[o.side] += p; }); m.say("Zones counted: nearer the middle scores more.", "scoring"); }
    else {
      const best = [0, 1].map(s => Math.min(99, ...m.lying.filter(o => o.side === s).map(dOf))), w = best[0] < best[1] ? 0 : 1;
      const n = m.lying.filter(o => o.side === w && dOf(o) < best[1 - w]).length;
      if (low) { m.score[1 - w] += n; m.say(m.names[w] + " lie nearest. The count goes against the other side.", "scoring"); } else m.addScore(w, n, m.names[w] + " lie nearest: " + n + (n === 1 ? " point." : " points, one for each closer than the best of the others."), "target");
    }
  }
  m.ends++;
  const need = m.g("clock") === "toN" ? 5 : 99;
  if (m.ends >= m.endsN || Math.max(m.score[0], m.score[1]) >= need && !low) { m.pause = 1.4; m.after(1.4, () => m.finish()); return; }
  m.pause = 2.0; m.after(2.0, () => { tgtReset(m); tgtNext(m); });
}
function tgtReset(m) {
  const W = m.W, c = W / 2;
  m.lying = []; m.sent = 0; m.sentBy = [0, 0]; m.lie = [null, null]; m.strokes = [0, 0]; m.holed = [false, false]; m.roll = [0, 0]; m.turn = m.ends % 2;
  if (m.tgt === "hole") m.target = { x: 10 + m.R() * 12, y: 8 + m.R() * (W - 16) };
  if (m.pins) m.pins.forEach(p => p.up = true);
}
FORMS.tgt = {
  init(m) {
    const g = m.g, W = m.W, c = W / 2; m.nShow = Math.min(g("team"), 3); m.figH = g("surface") === "table" ? 36 : 9; m.tableH = g("surface") === "table" ? m.figH * 0.42 : 0; m.tgt = g("target"); m.ground = g("ground"); m.contact = g("contact"); m.tiered = g("scoring") === "tiered";
    m.thrown = ["hand", "bow"].includes(g("tool")); m.carryLook = "free"; m.table = g("surface") === "table";
    m.mark = { x: 88, y: c }; m.target = { x: 16, y: c }; m.ends = 0; m.endsN = m.tgt === "hoop" ? 99 : 3; m.perEnd = { hole: 99, pins: 2, hoop: 99, frame: 3, posts: 3, body: 3 }[m.tgt] || (m.nShow >= 2 ? 4 : 3);
    m.board = m.ground === "dead" && ["spot", "zone", "floor", "line"].includes(m.tgt); m.boardZ = 7; if (m.board) { m.target.x = 10; m.extraTop = 4; }
    m.side = [[], []];
    for (let t = 0; t < 2; t++) for (let i = 0; i < m.nShow; i++) { const a = m.mk(t, i, m.table ? 104 : 95 + (i % 2) * 3, c + (t ? 1 : -1) * (6 + i * 4.5)); a.hx = a.x; a.hy = a.y; a.face = t ? -1 : 1; m.side[t].push(a); }
    if (["frame", "posts", "body"].includes(m.tgt) && (g("keeper") === "y" || m.tgt === "body")) { const k = m.mk(0, 9, m.target.x + 2, c, "keeper"); k.cols = ["#3a3f48", "#f4efe2"]; k.plain = true; k.noTool = true; k.idle = "guard"; k.hx = k.x; k.hy = c; m.keeper = k; } else m.keeper = null;
    if (m.tgt === "pins") { m.pins = []; for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) m.pins.push({ x: m.target.x - r * 2.2, y: c + (j - r / 2) * 2.6, up: true }); }
    if (m.tgt === "hoop") { m.gates = [{ x: 66, y: c - 8 }, { x: 44, y: c + 8 }, { x: 22, y: c - 4 }]; m.gateAt = [0, 0]; }
    tgtReset(m);
    m.extras.push({ x: m.target.x - 0.5, draw: cx => {
      const V = m.V, T = m.target, t = m.tgt, wh = "#fbf8ee";
      if (m.board) { const p = V.P(T.x, T.y, m.boardZ), r = 5.5 * V.s; vLine(cx, V, [T.x, T.y, 0], [T.x, T.y, m.boardZ], "#6b4a2c", 3); [[1, "#f4efe2"], [0.62, "#d2452e"], [0.3, "#e2a21f"]].forEach(k => { cx.fillStyle = k[1]; cx.beginPath(); cx.arc(p[0], p[1], r * k[0], 0, 7); cx.fill(); cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1; cx.stroke(); }); }
      else if (t === "hole" && m.table) vCircle(cx, V, T.x, T.y, 3.2, "#10151c", "#6b4a2c", 2);
      else if (t === "hole") { vCircle(cx, V, T.x, T.y, 9, "rgba(140,200,120,.55)"); vCircle(cx, V, T.x, T.y, 1.6, "#1c2a3a"); vLine(cx, V, [T.x, T.y, 0], [T.x, T.y, 10], "#1c2a3a", 1.5); vPoly(cx, V, [[T.x, T.y, 10], [T.x, T.y + 4.5, 9], [T.x, T.y, 8]], "#d2452e"); }
      else if (t === "pins") m.pins.forEach(p => p.up ? (vLine(cx, V, [p.x, p.y, 0], [p.x, p.y, 4], wh, 4), vLine(cx, V, [p.x, p.y, 2.7], [p.x, p.y, 3.1], "#d2452e", 4)) : vLine(cx, V, [p.x, p.y, 0.3], [p.x - 2.5, p.y + 1, 0.3], wh, 3));
      else if (t === "frame" || t === "posts") { const w = 8, h = t === "posts" ? 14 : 5; vLine(cx, V, [T.x, T.y - w, 0], [T.x, T.y - w, h], wh, 3); vLine(cx, V, [T.x, T.y + w, 0], [T.x, T.y + w, h], wh, 3); vLine(cx, V, [T.x, T.y - w, 5], [T.x, T.y + w, 5], wh, 3); if (t === "frame") vPoly(cx, V, [[T.x - 3, T.y - w, 0], [T.x - 3, T.y + w, 0], [T.x, T.y + w, 5], [T.x, T.y - w, 5]], "rgba(255,255,255,.3)"); }
      else if (t === "body") vCircle(cx, V, T.x + 2, T.y, 8, "rgba(255,255,255,.14)", wh, 1.5);
      else if (t === "line") { vLine(cx, V, [T.x, 0], [T.x, m.W], "#d2452e", 2.5); }
      else if (t !== "hoop") { [[12, "rgba(246,243,231,.35)"], [8, "rgba(47,111,159,.55)"], [4, "rgba(210,69,46,.75)"]].forEach(k => vCircle(cx, V, T.x, T.y, k[0], k[1], wh, 1)); vCircle(cx, V, T.x, T.y, 0.8, wh); }
    } });
    if (m.tgt === "hoop") m.gates.forEach((G, i) => m.extras.push({ x: G.x, draw: cx => { const V = m.V; vLine(cx, V, [G.x, G.y - 2.2, 0], [G.x, G.y - 2.2, 4], "#fbf8ee", 3); vLine(cx, V, [G.x, G.y + 2.2, 0], [G.x, G.y + 2.2, 4], "#fbf8ee", 3); vLine(cx, V, [G.x, G.y - 2.2, 4], [G.x, G.y + 2.2, 4], i < Math.min(m.gateAt[0], m.gateAt[1]) ? "#9aa" : "#d2452e", 3); } }));
    m.extras.push({ x: -2, draw: cx => { const V = m.V, r = OBJ_R[m.ball.type] * V.s; m.lying.forEach(o => { const p = V.P(o.x, o.y, o.z); if (!o.z) drawShadow(cx, p[0], p[1], r * 0.9); drawObject(cx, p[0], p[1] - (o.z ? 0 : r * 0.5), r, o.type, 0.3); cx.fillStyle = m.cols[o.side][0]; cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1; cx.beginPath(); cx.arc(p[0], p[1] - (o.z ? 0 : r * 0.5), Math.max(2, r * 0.42), 0, 7); cx.fill(); cx.stroke(); }); } });
    m.extras[m.extras.length - 1].x = 200;
    m.ball.vis = false; m.after(0.5, () => tgtNext(m));
  },
  step(m, dt) {
    if (m.g("clock") === "timed" && m.tick(dt)) return;
    if (m.aim) tgtAim(m, dt);
    const k = m.keeper; if (k) { if (k.busy > m.t) { k.tx = k.bx; k.ty = k.by; } else { k.tx = k.hx; k.ty = m.W / 2 + Math.sin(m.t * (m.tgt === "body" ? 2.3 : 1.2)) * (m.tgt === "body" ? 6 : 4); } }
  },
  back(m, c) { const V = m.V; vLine(c, V, [m.mark.x + 2, m.W / 2 - 6], [m.mark.x + 2, m.W / 2 + 6], SURF[m.g("surface")].line, 2); },
};

// =====================================================================================
// COMBAT  (fighters are separated along y, so they face each other across the screen)
// =====================================================================================
function cmbBout(m) {
  const c = m.W / 2; m.bouts++;
  [0, 1].forEach(t => { const a = m.act[t]; a.y = c + (t ? -1 : 1) * m.gap0; a.x = 52; a.tx = a.x; a.ty = a.y; a.down = 0; a.idle = "guard"; a.face = t ? 1 : -1; });
  m.pts = [0, 0]; m.next = m.t + 1.2; m.btime = 22; m.holder = m.hasObj ? m.act[m.bouts % 2] : null; m.held = 0;
  if (m.hasObj) m.ball.owner = m.holder;
  m.say({ hand: "Begin. Touches only.", palm: "Seconds out.", blade: "On guard. Ready. Fence.", body: "Both crouch, and go on the same instant." }[m.g("tool")] || "Begin.", "restart");
}
function cmbWin(m, t, text, k) {
  m.addScore(t, 1, text, k); const need = m.g("team") > 1 ? Math.min(3, m.g("team")) : (m.g("clock") === "first" ? 1 : 2);
  m.act[1 - t].idle = "stand"; m.busyEnd = true;
  if (m.score[t] >= need) { m.pause = 1.3; m.after(1.3, () => m.finish(m.names[t] + " win it, " + m.score[t] + " bout" + (m.score[t] > 1 ? "s" : "") + " to " + m.score[1 - t] + ".")); return; }
  m.pause = 1.8; m.after(1.8, () => {
    m.busyEnd = false;
    const lose = 1 - t, q = m.wait[lose]; if (q.length) { const out = m.act[lose], inn = q.shift(); q.push(out); out.x = inn.x; out.y = inn.y; out.tx = out.x; out.ty = out.y; out.idle = "stand"; out.down = 0; m.act[lose] = inn; }
    cmbBout(m);
  });
}
FORMS.cmb = {
  init(m) {
    const g = m.g; m.strip = m.shape === "strip"; if (m.strip) m.W = 84;
    const W = m.W, c = W / 2; m.nShow = Math.min(g("team"), 4); m.figH = m.nShow > 1 ? 11 : 13; m.tgt = g("target"); m.ground = g("ground"); m.tiered = g("scoring") === "tiered";
    const tool = g("tool"); m.reach = ["blade", "stick"].includes(tool) ? 11 : tool === "foot" ? 7 : 5.5; m.gap0 = m.reach / 2 + 6;
    m.mode = ["line", "zone", "floor"].includes(m.tgt) ? "out" : ["spot", "hole"].includes(m.tgt) ? "pin" : "hit";
    m.hasObj = g("object") !== "none"; if (m.hasObj) m.mode = "keep"; m.carryLook = "free"; m.ball.y = c;
    m.ringR = m.strip ? W / 2 - 5 : Math.min(30, W * 0.4);
    m.act = [null, null]; m.wait = [[], []]; m.bouts = 0; m.busyEnd = false;
    for (let t = 0; t < 2; t++) for (let i = 0; i < m.nShow; i++) { const a = m.mk(t, i, 94, c + (t ? -1 : 1) * (9 + i * 7)); a.face = t ? 1 : -1; if (i === 0) m.act[t] = a; else m.wait[t].push(a); }
    const ref = m.mk(0, 99, 28, c, "official"); ref.kit = m.offKit; ref.cols = [m.offKit.c1, m.offKit.c2]; ref.noTool = true; m.ref = ref;
    cmbBout(m);
  },
  step(m, dt) {
    const A = m.act[0], B = m.act[1], c = m.W / 2; if (m.busyEnd) return;
    const d = Math.abs(A.y - B.y);
    m.ref.tx = 30 + Math.sin(m.t * 0.6) * 3; m.ref.ty = (A.y + B.y) / 2;
    const mid = (A.y + B.y) / 2, sway = m.strip ? 0 : Math.sin(m.t * 0.8) * 4;
    A.ty = mid + m.reach / 2 + Math.sin(m.t * 1.7) * 0.8; B.ty = mid - m.reach / 2 + Math.sin(m.t * 1.3) * 0.8; A.tx = 52 + sway; B.tx = 52 - sway * 0.6;
    A.spMul = B.spMul = 0.5; A.face = -1; B.face = 1;
    if (m.mode === "keep" && m.holder) { m.held += dt; if (m.held > 6) { m.held = 0; m.pts[m.holder.team]++; m.say("Kept hold of the " + m.on + " for a full count: a point.", "target"); if (m.pts[m.holder.team] >= 3) return cmbWin(m, m.holder.team, m.names[m.holder.team] + " keep the " + m.on + " three times.", "target"); } }
    m.btime -= dt; const s = Math.max(0, Math.ceil(m.btime)); m.clockTxt = "bout " + m.bouts + " · 0:" + String(s).padStart(2, "0") + " · points " + m.pts[0] + "–" + m.pts[1];
    if (m.btime <= 0) { const w = m.pts[0] === m.pts[1] ? (m.R() < 0.5 ? 0 : 1) : (m.pts[0] > m.pts[1] ? 0 : 1); return cmbWin(m, w, m.pts[0] === m.pts[1] ? "Time. Level on points, so the judges pick " + m.names[w] + "." : "Time. " + m.names[w] + " ahead on points.", "clock"); }
    // a person steps in and out with the stick, strikes with A and guards with B
    let at = null, ok = false;
    if (m.ctl) for (let t = 0; t < 2; t++) if (m.humTeam(t)) {
      const me = m.act[t], C = m.ctl[t]; C.cur = me; if (t === 0) A.ty += C.pad.x * 6; else B.ty += C.pad.x * 6;
      m.setPrompt(t, "A strike when close · hold B to guard");
      if (m.press(t, "a")) { if (d <= m.reach + 3 && m.t > (C.cool || 0)) { C.cool = m.t + 0.45; at = me; ok = m.R() < (m.ctl[1 - t] && m.ctl[1 - t].held.b ? 0.25 : 0.55); } }
    }
    if (!at) {
      if (m.t < m.next || d > m.reach + 4) return;
      m.next = m.t + 0.7 + m.R() * 0.6;
      const cand = [A, B].filter(x => !m.humTeam(x.team)); if (!cand.length) return;
      at = cand[Math.floor(m.R() * cand.length)]; const df0 = at === A ? B : A;
      ok = m.R() < (m.humTeam(df0.team) && m.ctl[df0.team].held.b ? 0.14 : 0.42);
    }
    const df = at === A ? B : A, dir = at === A ? -1 : 1, tool = m.g("tool");
    at.act = 0.35; at.actPose = tool === "blade" || tool === "stick" ? "lunge" : tool === "foot" ? "kick" : tool === "palm" ? "swing" : "hold"; at.toolAng = 1.5;
    at.y += dir * 1.5; at.ty = at.y;
    if (m.R() < 0.045) {
      const pen = m.g("penalty");
      if (pen === "dq") return cmbWin(m, df.team, "A serious foul: disqualified.", "penalty");
      if (pen === "cards") { at.cards = (at.cards || 0) + 1; at.cardT = m.t + 1.6; m.say("Foul: a card.", "penalty"); if (at.cards >= 2) return cmbWin(m, df.team, "Second card: the bout is forfeit.", "penalty"); }
      else { m.pts[df.team]++; m.say("Foul: a point to the other side.", "penalty"); }
      return;
    }
    if (!ok) return;
    if (m.mode === "keep") { if (m.holder !== at) { m.holder = at; m.held = 0; m.ball.owner = at; m.say("Stripped: the " + m.on + " changes hands.", "target"); } return; }
    if (m.mode === "out") {
      const push = 6 + m.R() * 5; df.y += dir * push; df.ty = df.y; at.y += dir * push * 0.7; at.ty = at.y;
      const out = m.strip ? Math.abs(df.y - c) > m.ringR : Math.hypot(df.x - 52, df.y - c) > m.ringR;
      if (out) return cmbWin(m, at.team, m.names[at.team] + " force the opponent out.", "target");
      if (m.ground === "dead" && m.R() < 0.14) { df.down = 1.5; return cmbWin(m, at.team, "Down: touching the ground with anything but the feet loses.", "ground"); }
      return;
    }
    if (m.mode === "pin") {
      if (m.R() < 0.3) { df.down = 1.6; return cmbWin(m, at.team, "Thrown flat on the back: that ends it.", "target"); }
      const p = m.tiered ? [1, 2, 4][Math.floor(m.R() * 3)] : 1; m.pts[at.team] += p; df.down = 0.5; m.say(m.tiered ? "Takedown: " + p + (p > 1 ? " points." : " point.") : "Takedown: a point.", "scoring"); return;
    }
    df.y += dir * 1.5; df.ty = df.y;
    if (m.R() < 0.12) {
      df.down = 1.6;
      if (m.ground === "dead") return cmbWin(m, at.team, "Down: touching the ground loses.", "ground");
      if (m.ground === "once") { if (m.R() < 0.5) return cmbWin(m, at.team, "Down, and still down at the count of ten.", "ground"); m.say("Down, but up again inside the count.", "ground"); m.next = m.t + 1.8; return; }
    }
    const p = m.tiered ? [1, 2, 4][Math.floor(m.R() * m.R() * 3)] : 1; m.pts[at.team] += p;
    if (m.R() < 0.5) m.say(({ blade: "A touch", palm: "A clean punch", foot: "A clean kick", stick: "A clean strike", hand: "Tagged" }[tool] || "A score") + (m.tiered && p > 1 ? ": " + p + " points." : "."), "scoring");
    if (m.g("clock") === "toN" && m.pts[at.team] >= 5) return cmbWin(m, at.team, m.names[at.team] + " reach five.", "clock");
  },
  back(m, c) {
    const V = m.V, cy = m.W / 2, ln = SURF[m.g("surface")].line;
    if (m.strip) { vPoly(c, V, [[47, cy - m.ringR], [47, cy + m.ringR], [57, cy + m.ringR], [57, cy - m.ringR]], "rgba(255,255,255,.2)", ln, 2); vLine(c, V, [47, cy], [57, cy], ln, 1.5); }
    else if (m.shape === "rect" || m.shape === "box") vPoly(c, V, [[52 - m.ringR, cy - m.ringR], [52 - m.ringR, cy + m.ringR], [52 + m.ringR, cy + m.ringR], [52 + m.ringR, cy - m.ringR]], "rgba(255,255,255,.16)", ln, 2.5);
    else vCircle(c, V, 52, cy, m.ringR, "rgba(255,255,255,.16)", ln, 3);
  },
};

// =====================================================================================
// RACE
// =====================================================================================
function racePath(m, u, lane) {
  const W = m.W, c = W / 2, n = m.agents.length;
  if (m.loop) { const a = Math.PI / 2 + u * Math.PI * 2 * m.laps, rx = 43 - lane * 3.3, ry = Math.max(8, W / 2 - 5 - lane * 2.6); return { x: 50 + Math.sin(a) * rx, y: c + Math.cos(a) * ry * -1 }; }
  const y0 = c + (lane - (n - 1) / 2) * Math.min(6, (W - 8) / n);
  if (m.shape === "course") return { x: 93 - u * 86, y: clamp(c + Math.sin(u * Math.PI * 3) * W * 0.28 + (lane - (n - 1) / 2) * 1.6, 3, W - 3) };
  return { x: 93 - u * 86, y: y0 };
}
function raceStart(m) {
  m.heat++; m.done = []; m.go = m.t + 1.6; m.finished = false; if (m.ctl) m.ctl.forEach(c => c && (c.taps = []));
  m.agents.forEach((a, i) => { a.u = 0; a.v = m.v0 * (0.9 + m.R() * 0.2); a.lane = m.lanes ? i : i * 0.85; a.stun = 0; a.out = false; a.z = 0; const p = racePath(m, 0, a.lane); a.x = p.x; a.y = p.y; a.tx = p.x; a.ty = p.y; a.idle = "squat"; a.rot = 0; a.pose = "squat"; a.tag = null; });
  m.say("On your marks. Go early and you are out.", "restart");
}
FORMS.race = {
  init(m) {
    const g = m.g, W = m.W; const per = g("team") > 1 ? Math.min(g("team"), 4) : 3; m.nShow = per; m.figH = 7.6; m.tgt = g("target");
    m.loop = ["oval", "ring", "diamond", "box", "table"].includes(m.shape); m.laps = 1; m.lanes = g("offside") === "zones"; m.contact = g("contact"); m.ground = g("ground");
    m.hasObj = g("object") !== "none"; m.carry = g("carry"); m.ball.vis = false; m.heat = 0; m.heatsN = 3;
    m.v0 = (m.loop ? 0.062 : 0.095) * LOCO_SP[g("loco")];
    for (let i = 0; i < per * 2; i++) { const a = m.mk(i % 2, i, 0, 0); a.noTool = true; }
    m.obst = m.tgt === "pins" || m.tgt === "hoop" ? [0.2, 0.4, 0.6, 0.8] : [];
    m.obst.forEach(u => { const p0 = racePath(m, u, 0); m.extras.push({ x: p0.x, draw: c => { const V = m.V; m.agents.forEach(a => { const p = racePath(m, u, a.lane); if (m.tgt === "pins") { vLine(c, V, [p.x, p.y - 2, 0], [p.x, p.y - 2, 3], "#fbf8ee", 2); vLine(c, V, [p.x, p.y + 2, 0], [p.x, p.y + 2, 3], "#fbf8ee", 2); vLine(c, V, [p.x, p.y - 2, 3], [p.x, p.y + 2, 3], "#d2452e", 3); } else { vLine(c, V, [p.x, p.y - 2.4, 0], [p.x, p.y - 2.4, 6], "#d2452e", 2.5); vLine(c, V, [p.x, p.y + 2.4, 0], [p.x, p.y + 2.4, 6], "#2f6f9f", 2.5); } }); } }); });
    if (m.hasObj) m.extras.push({ x: 300, draw: c => { const V = m.V, r = OBJ_R[m.ball.type] * V.s; m.agents.forEach(a => { if (a.out) return; const k = m.carry, z = k === "bounce" ? Math.abs(Math.sin(m.t * 9 + a.i)) * m.figH * 0.45 : k === "ground" ? 0 : k === "onetouch" ? m.figH * (1.15 + Math.abs(Math.sin(m.t * 7 + a.i)) * 0.4) : k === "notravel" ? m.figH * 1.12 : m.figH * 0.5; const dx = k === "ground" ? -2 : 0, p = V.P(a.x + dx, a.y + (k === "free" ? a.face * 1.5 : 0), (a.z || 0) + (a.drop > m.t ? 0 : z)); drawObject(c, p[0], p[1] - r * 0.5, r, m.ball.type, m.t * 5); }); } });
    raceStart(m);
  },
  step(m, dt) {
    // people run by tapping A and B as fast as they can, and jump with B at a barrier; a tap before the gun is a false start
    if (m.ctl) for (let t = 0; t < 2; t++) if (m.humTeam(t)) {
      const C = m.ctl[t], me = m.agents.filter(a => a.team === t).sort((p, q) => p.i - q.i)[0]; C.cur = me;
      if (m.t < m.go) { m.setPrompt(t, "Wait for it… then tap A and B fast"); if (C.taps.length && !me.out) { me.out = true; me.tag = "DQ"; me.tagT = m.t + 99; m.say("False start: out of this heat.", "restart"); } C.taps = []; continue; }
      C.taps = C.taps.filter(x => x > m.t - 1); const rate = C.taps.length; me.v = m.v0 * (0.45 + Math.min(1, rate / 8) * 0.8);
      m.setPrompt(t, "Tap A and B fast" + (m.obst.length ? " · B to jump the barriers" : "") + " · " + rate + " taps a second");
      me.jumpT = C.bT;
    }
    if (m.t < m.go) return;
    let lead = 0;
    m.agents.forEach(a => {
      if (a.out) return; a.idle = "stand";
      if (a.u >= 1) return;
      if (a.stun > 0) { a.stun -= dt; return; }
      const before = a.u; a.u = Math.min(1, a.u + a.v * (m.isHum(a) ? 1 : 0.9 + m.R() * 0.2) * dt); a.phase += dt * 13; a.pose = "run"; a.act = 0.1; a.actPose = "run";
      if (!m.lanes) a.lane += (a.i * 0.55 - a.lane) * dt * 0.5;
      const p = racePath(m, a.u, a.lane), q = racePath(m, Math.min(1, a.u + 0.01), a.lane); a.face = q.y - p.y >= 0 ? 1 : -1; if (Math.abs(q.y - p.y) < 0.05) a.face = 1;
      a.x = a.tx = p.x; a.y = a.ty = p.y; a.z = 0;
      for (const ou of m.obst) {
        const du = a.u - ou; if (m.tgt === "pins" && Math.abs(du) < 0.03) a.z = (1 - Math.abs(du) / 0.03) * m.figH * 0.6;
        const jumped = m.isHum(a) && m.t - (a.jumpT || -9) < 0.45;
        if (before < ou && a.u >= ou && (m.isHum(a) ? !jumped && m.R() < 0.85 : m.R() < (m.tgt === "hoop" ? 0.04 : 0.1))) {
          if (m.tgt === "hoop") { a.out = true; a.tag = "DQ"; a.tagT = m.t + 99; m.say("Missed a gate: disqualified.", "target"); }
          else if (m.ground === "dead") { a.out = true; a.down = 99; m.say("Clipped the barrier and fell. In this sport a fall ends your race.", "ground"); }
          else { a.stun = 0.7; a.down = 0.6; m.say("Clipped a barrier: it costs time, not the race.", "target"); }
        }
      }
      if (m.hasObj && m.R() < dt * 0.09) { a.stun = 0.8; a.drop = m.t + 0.8; m.say({ bounce: "Lost the bounce, and has to stop to get the " + m.on + " back.", ground: "Overran the " + m.on + " and has to go back for it.", onetouch: "The " + m.on + " touched the ground: stop and start it again.", notravel: "The " + m.on + " fell: gripping is not allowed, only balancing.", free: "Dropped the " + m.on + "." }[m.carry], "carry"); }
      if (m.contact === "full" && !m.lanes && m.R() < dt * 0.06) { a.stun = 0.7; a.down = 0.6; m.say("Bumped off the line. Blocking is legal here.", "contact"); }
      if (a.u >= 1 && !m.done.includes(a)) { m.done.push(a); a.tag = String(m.done.length); a.tagT = m.t + 4; }
      lead = Math.max(lead, a.u);
    });
    const alive = m.agents.filter(a => !a.out);
    if (!m.finished && (m.done.length >= Math.min(3, alive.length) || alive.length === 0)) {
      m.finished = true; const w = m.done[0];
      if (w) { const pts = m.g("scoring") === "tiered" ? [5, 3, 1] : [1, 0, 0]; m.done.slice(0, 3).forEach((a, i) => m.score[a.team] += pts[i]); m.say(m.names[w.team] + " take heat " + m.heat + (m.g("scoring") === "tiered" ? ". Points for the first three home." : "."), "clock"); }
      m.after(2.4, () => { if (m.heat >= m.heatsN) m.finish(); else raceStart(m); });
    }
    m.clockTxt = "heat " + m.heat + " of " + m.heatsN;
  },
  back(m, c) {
    const V = m.V, ln = SURF[m.g("surface")].line, n = m.agents.length;
    if (m.loop) { for (let l = 0; l <= (m.lanes ? n : 0); l += Math.max(1, n)) { const pts = []; for (let i = 0; i < 40; i++) { const p = racePath(m, i / 40, l - 0.5); pts.push([p.x, p.y]); } vPoly(c, V, pts, null, ln, 1.5); } const s = racePath(m, 0, -0.6), e = racePath(m, 0, n - 0.4); vLine(c, V, [s.x, s.y], [e.x, e.y], "#fbf8ee", 3); }
    else { const s = racePath(m, 1, -0.7), e = racePath(m, 1, n - 0.3); vLine(c, V, [s.x, s.y], [e.x, e.y], "#fbf8ee", 3); if (m.lanes && m.shape !== "course") for (let l = 0; l <= n; l++) { const a = racePath(m, 0, l - 0.5), b = racePath(m, 1, l - 0.5); vLine(c, V, [a.x, a.y], [b.x, b.y], "rgba(255,255,255,.5)", 1); } }
  },
};

// =====================================================================================
// MEASURED: jumps, throws and lifts. Everyone gets attempts; a tape, a bar or the referees' lights decide.
// =====================================================================================
function fldMode(m) {
  const g = m.g, o = g("object");
  if (o === "weight" && ["mat", "court"].includes(g("surface")) && ["rect", "box"].includes(m.shape)) return "lift";
  if (g("target") === "pins") return "bar";
  return o === "none" ? "jump" : "throw";
}
function fldFmt(m, v) { return m.mode === "lift" ? Math.round(v) + " kg" : (v >= 50 ? v.toFixed(1) : v.toFixed(2)) + " m"; }
function fldPts(m, v) { return v == null ? 0 : Math.round(1000 * Math.pow(Math.max(0, v) / m.rng[1], 1.6)); }
function fldScore(m) {
  for (let t = 0; t < 2; t++) {
    const mine = m.order.filter(a => a.team === t && a.best != null);
    m.score[t] = m.tiered ? mine.reduce((s, a) => s + fldPts(m, a.best), 0) : mine.length ? Math.round(Math.max(...mine.map(a => a.best)) * 100) / 100 : 0;
  }
}
function fldGeo(m) {   // where the attempt starts, where it is let go, and how far the measured ground runs
  const c = m.W / 2;
  if (m.mode === "jump") return { sx: 95, sy: c, rx: 58, ry: c, far: m.ski ? 8 : 24 };
  if (m.mode === "bar") return { sx: 92, sy: c - 12, rx: 53, ry: c - 2.5 };
  if (m.mode === "lift") return { sx: 56, sy: c, rx: 56, ry: c };
  return m.runUp ? { sx: 95, sy: c, rx: 70, ry: c, far: 8 } : { sx: 79, sy: c, rx: 79, ry: c, far: 8 };
}
function fldEnd(m) {
  fldScore(m);
  if (m.score[0] === m.score[1] && m.score[0] > 0) {   // countback: fewer failures wins
    const f = t => m.order.filter(a => a.team === t).reduce((s, a) => s + (a.fails || 0) + (a.fouls || 0), 0), f0 = f(0), f1 = f(1);
    if (f0 !== f1) { const w = f0 < f1 ? 0 : 1; m.finish("Level on the best mark. " + m.names[w] + " win on countback: fewer failed attempts."); m.over.w = w; return; }
  }
  m.finish();
}
function fldNext(m) {
  if (m.over) return;
  m.fv.meter = null; m.fv.lights = null; m.fv.aim = null;
  // whose turn: round robin; in a bar event the same jumper stays until they clear or go out
  let a = null;
  if (m.mode === "bar") {
    if (m.cur && !m.cur.out && !m.cur.cleared && m.cur.tries < 3) a = m.cur;
    else {
      const left = m.order.filter(o => !o.out && !o.cleared && o.tries === 0 && !o.passed);
      if (left.length) a = left[0];
      else {
        const alive = m.order.filter(o => !o.out);
        if (alive.length === 0 || (alive.length === 1 && m.order.some(o => o.out) && alive[0].best != null && m.heightN > 2)) return fldEnd(m);
        if (m.barH >= m.rng[1] + m.barStep * 1.5 || m.heightN >= 9) return fldEnd(m);
        m.barH = Math.round((m.barH + m.barStep) * 100) / 100; m.heightN++; m.fv.bar = m.barH; m.fv.barDown = 0;
        alive.forEach(o => { o.cleared = false; o.tries = 0; });
        m.say("The bar goes up to " + fldFmt(m, m.barH) + ".", "clock");
        return m.after(1.4, () => fldNext(m));
      }
    }
  } else {
    while (true) {
      if (m.turnN >= m.order.length) { m.turnN = 0; m.round++; }
      if (m.round > m.rounds) { return fldEnd(m); }
      const o = m.order[m.turnN++];
      if (o.skip) { o.skip = 0; m.say(m.names[o.team] + " " + o.num + " sits this attempt out for the earlier foul.", "penalty"); continue; }
      a = o; break;
    }
  }
  m.cur = a; const G = fldGeo(m);
  m.order.forEach(o => { if (o !== a) { o.tx = o.hx; o.ty = o.hy; o.z = 0; o.rot = 0; } });
  a.x = a.tx = G.sx; a.y = a.ty = G.sy; a.z = 0; a.rot = 0; a.face = 1; a.act = 0.8; a.actPose = m.mode === "lift" ? "stand" : "reach";
  if (m.hasObj && m.mode === "throw") { m.ball.vis = true; m.give(a); m.carryLook = m.carry === "onetouch" ? "notravel" : "free"; }
  if (m.mode === "lift") m.fv.kg = a.kgNext;
  const H = m.humTeam(a.team); if (H) { m.ctl[a.team].cur = a; m.ctl[a.team].taps = []; m.ctl[a.team].edge.a = 0; m.ctl[a.team].edge.b = 0; }
  m.phase = "ready"; m.pt = 0; m.att = { take: null, sp: 0, pow: 0, charging: false, hold: 0 };
  m.say((m.mode === "bar" ? "Attempt " + (a.tries + 1) + " at " + fldFmt(m, m.barH) + "." : m.mode === "lift" ? m.names[a.team] + " " + a.num + " for " + fldFmt(m, a.kgNext) + "." : "Round " + m.round + " of " + m.rounds + ": " + m.names[a.team] + " " + a.num + ".") + (m.g("restart") === "salute" ? " A salute to the officials." : ""), "restart");
}
function fldFoul(m, a, why) {
  const p = m.pen; a.fouls = (a.fouls || 0) + 1;
  if (p === "cards" && a.fouls === 1) { m.say(why + " A warning this time; the attempt stands.", "penalty"); return "warn"; }
  if (p === "freeshot") { m.say(why + " Under these rules the attempt is simply taken again.", "penalty"); return "again"; }
  if (p === "yardage") { m.say(why + " Measured from a metre further back.", "penalty"); return "back"; }
  if (p === "sinbin") { a.skip = 1; m.say(why + " No mark, and the next attempt is lost too.", "penalty"); return "void"; }
  m.say(why + " Foul: no mark.", "penalty"); return "void";
}
function fldLand(m, a, q, foul) {
  // q 0..1 quality of the attempt; foul: a reason string or null
  const G = fldGeo(m), c = m.W / 2;
  let v = m.rng[0] + (m.rng[1] - m.rng[0]) * clamp(q, 0, 1.06), res = foul ? fldFoul(m, a, foul) : "ok";
  if (res === "back") v = Math.max(0, v - (m.mode === "jump" && m.ski ? 10 : 1));
  if (res === "again") { m.turnN = Math.max(0, m.turnN - 1); return m.after(1.8, () => fldNext(m)); }
  if (res === "void") { m.fv.flags.push({ x: a.x, y: a.y, txt: "×", team: a.team, t: m.t }); return m.after(1.8, () => fldNext(m)); }
  v = Math.round(v * 100) / 100;
  const pb = a.best == null || v > a.best; if (pb) a.best = v;
  m.fv.flags = m.fv.flags.filter(f => f.team !== a.team || f.i !== a.i); m.fv.flags.push({ x: m.landX, y: m.landY, txt: fldFmt(m, v), team: a.team, i: a.i, t: m.t });
  fldScore(m); m.flash = { team: a.team, t: m.t };
  m.say(fldFmt(m, v) + (pb && a.best === v ? (m.order.every(o => o === a || o.best == null || o.best < v) ? ". That leads." : ".") : ". Short of their best.") + (m.tiered ? " Worth " + fldPts(m, v) + " points on the table." : ""), "scoring");
  m.after(2.0, () => fldNext(m));
}
FORMS.fld = {
  init(m) {
    const g = m.g; m.W = 44; const c = m.W / 2;
    m.mode = fldMode(m); m.pole = m.mode === "bar" && g("tool") === "stick"; m.ski = g("loco") === "ski";
    m.nShow = Math.min(g("team"), m.mode === "bar" ? 2 : 3); m.figH = 9; m.extraTop = m.pole ? 30 : m.mode === "bar" ? 14 : m.mode === "throw" ? 18 : m.ski ? 16 : 8;
    m.tiered = g("scoring") === "tiered"; m.pen = g("penalty"); m.carry = g("carry"); m.ground = g("ground"); m.hasObj = g("object") !== "none";
    m.runUp = m.mode === "jump" || m.mode === "bar" || (m.mode === "throw" && m.carry === "free");
    const o = g("object");
    m.rng = m.mode === "lift" ? [150, 255] : m.mode === "bar" ? (m.pole ? [4.6, 6.2] : [1.85, 2.42]) : m.mode === "jump" ? (m.ski ? [95, 140] : [6.6, 8.7]) : o === "dart" ? (g("tool") === "bow" ? [60, 95] : [70, 92]) : o === "weight" ? (m.carry === "bounce" ? [58, 82] : [16, 23]) : [40, 75];
    m.ball.vis = false; m.order = []; const all = [[], []];
    for (let t = 0; t < 2; t++) for (let i = 0; i < m.nShow; i++) { const a = m.mk(t, i, 97, c + (t ? 1 : -1) * (12 + i * 4.5)); a.hx = a.x; a.hy = a.y; a.noTool = !m.pole; a.skill = 0.72 + m.R() * 0.28; a.best = null; a.tries = 0; a.kgNext = Math.round((m.rng[0] + m.R() * 18) / 5) * 5; all[t].push(a); }
    for (let i = 0; i < m.nShow; i++) { m.order.push(all[0][i]); m.order.push(all[1][i]); }
    m.judges = []; for (let j = 0; j < (m.mode === "lift" ? 3 : 2); j++) { const of = m.mk(0, 90 + j, m.mode === "lift" ? 40 + j * 8 : 50 + j * 16, m.mode === "lift" ? 4 : 3.5, "official"); of.kit = m.offKit; of.cols = [m.offKit.c1, m.offKit.c2]; of.noTool = true; of.face = 1; m.judges.push(of); }
    m.round = 1; m.rounds = 3; m.turnN = 0; m.heightN = 0; m.fv = { flags: [], bar: null, barDown: 0, kg: null, meter: null, lights: null };
    if (m.mode === "bar") { m.barStep = Math.round((m.rng[1] - m.rng[0]) / 4 * 100) / 100; m.barH = m.rng[0]; m.fv.bar = m.barH; m.order.forEach(a => { a.cleared = false; a.tries = 0; }); }
    if (m.mode === "lift") m.extras.push({ x: 56.2, draw: cx => { const V = m.V, z = m.fv.barZ != null ? m.fv.barZ : 1.6; vLine(cx, V, [56, c - 7, z], [56, c + 7, z], "#3a4048", 2.4); [-6.2, 6.2].forEach(dy => { const p = V.P(56, c + dy, z), r = V.s * (1.1 + (m.fv.kg || 150) / 220); cx.fillStyle = dy < 0 ? "#c8362b" : "#1f4e8c"; cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1.2; cx.beginPath(); cx.ellipse(p[0], p[1], r * 0.45, r, 0, 0, 7); cx.fill(); cx.stroke(); }); } });
    if (m.pole) m.extras.push({ x: 300, draw: cx => { const a = m.cur; if (!a || !["run", "air"].includes(m.phase)) return; const V = m.V, hz = a.z + m.figH * 0.85; if (m.phase === "run") vLine(cx, V, [a.x - 1, a.y, hz], [a.x - 13, a.y + 1.5, hz - 3], "#e2a21f", 2.4); else { const u = Math.min(1, m.pt / 1.1); if (u < 0.55) vLine(cx, V, [49.5, c - 0.5, 0], [a.x, a.y, hz], "#e2a21f", 2.4); } } });
    m.extras.push({ x: 301, draw: cx => {   // landing flags, the power meter and the referees' lights
      const V = m.V; cx.font = uiFont(Math.max(10, V.s * 2.8)); cx.textAlign = "center";
      m.fv.flags.forEach(f => { const p = V.P(f.x, f.y, 0), q = V.P(f.x, f.y, 5); cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(q[0], q[1]); cx.stroke(); cx.fillStyle = m.cols[f.team][0]; cx.fillRect(q[0], q[1], V.s * 3, V.s * 1.8); cx.fillStyle = "#1c2a3a"; cx.fillText(f.txt, q[0] + V.s * 1.5, q[1] - V.s * 0.8); });
      if (m.fv.meter != null && m.cur) { const p = V.P(m.cur.x, m.cur.y, m.figH * 1.5), w = V.s * 12, h = V.s * 1.7, x0 = p[0] - w / 2; cx.fillStyle = "rgba(28,42,58,.75)"; cx.fillRect(x0, p[1], w, h); const lo = m.mode === "lift" ? 0.78 : 0.68, hi = m.mode === "lift" ? 0.92 : 0.86; cx.fillStyle = "rgba(127,224,120,.75)"; cx.fillRect(x0 + w * lo, p[1], w * (hi - lo), h); cx.fillStyle = "#ffcf4a"; cx.fillRect(x0, p[1] + h * 0.2, w * clamp(m.fv.meter, 0, 1), h * 0.6); }
      if (m.fv.lights) m.judges.forEach((o, j) => { const p = V.P(o.x, o.y, m.figH * 1.35); cx.fillStyle = m.fv.lights[j] ? "#fbf8ee" : "#d2452e"; cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(p[0], p[1], V.s * 1.4, 0, 7); cx.fill(); cx.stroke(); });
    } });
    m.after(0.6, () => fldNext(m));
  },
  step(m, dt) {
    const a = m.cur, c = m.W / 2; if (!a || m.phase === "wait") return;
    const t = a.team, H = m.humTeam(t), C = H ? m.ctl[t] : null, G = fldGeo(m);
    if (H) C.cur = a;
    if (!H) m.setPrompt(-1, ""); else m.setPrompt(1 - t, "");
    m.pt += dt;
    m.clockTxt = m.mode === "bar" ? "bar " + fldFmt(m, m.barH) : m.mode === "lift" ? "attempt " + Math.min(m.round, 3) + " of 3" : "round " + Math.min(m.round, m.rounds) + " of " + m.rounds;
    // ---------- a lift: hold A to pull, let go with the bar in the green
    if (m.mode === "lift") {
      if (m.phase === "ready") { a.idle = "squat"; m.fv.barZ = 1.6; if (m.pt > 0.9) { m.phase = "pull"; m.pt = 0; m.fv.meter = H ? 0 : null; } return; }
      if (m.phase === "pull") {
        const hard = (a.kgNext - m.rng[0]) / (m.rng[1] - m.rng[0]);
        let done = false, ok = false;
        if (H) {
          m.setPrompt(t, "Hold A to pull · let go with the bar in the green");
          if (C.held.a) m.att.hold = Math.min(1.15, m.att.hold + dt * (0.9 - hard * 0.35)); else if (m.att.hold > 0.05) { done = true; ok = m.att.hold >= 0.78 && m.att.hold <= 0.92; }
          if (m.att.hold >= 1.12) { done = true; ok = false; }
          if (m.pt > 7 && !done) { done = true; ok = false; }
          m.fv.meter = m.att.hold; m.fv.barZ = 1.6 + m.figH * 1.05 * Math.min(1, m.att.hold);
        } else { const u = Math.min(1, m.pt / 1.3); m.fv.barZ = 1.6 + m.figH * 1.05 * u; if (u >= 1) { done = true; ok = m.R() < clamp(1.15 - hard * 0.95 - (1 - a.skill) * 0.9, 0.08, 0.95); } }
        a.act = 0.1; a.actPose = m.fv.barZ > m.figH * 0.8 ? "reach" : "squat";
        if (!done) return;
        m.phase = "wait"; m.fv.meter = null;
        const lights = [0, 1, 2].map(() => ok ? m.R() > 0.06 : m.R() < 0.15), good = lights.filter(Boolean).length >= 2; m.fv.lights = lights;
        if (!good) { m.fv.barZ = 1.6; a.act = 0.8; a.actPose = "squat"; }
        a.kgNext = good ? a.kgNext + 5 + Math.round(m.R()) * 5 : a.kgNext;
        if (good) { a.best = Math.max(a.best || 0, m.fv.kg); fldScore(m); m.flash = { team: t, t: m.t }; m.say(lights.filter(Boolean).length + " white lights: " + fldFmt(m, m.fv.kg) + " counts.", "officials"); }
        else m.say(ok ? "Up, but two referees saw a press-out. Red lights: no lift." : "Dropped. No lift.", "officials");
        return m.after(2.0, () => { m.fv.barZ = 1.6; fldNext(m); });
      }
      return;
    }
    // ---------- runs, spins, flights
    if (m.phase === "ready") { a.idle = "stand"; if (m.pt > 0.8) { m.phase = m.runUp ? "run" : "spin"; m.pt = 0; m.runT0 = m.t; m.u = 0; } return; }
    if (m.phase === "run") {
      let sp = 0.75 + a.skill * 0.25;
      if (H) { C.taps = C.taps.filter(x => x > m.t - 1); sp = 0.45 + Math.min(1, C.taps.length / 7) * 0.65; m.att.sp = Math.max(m.att.sp * 0.9, sp); m.setPrompt(t, "Tap B to run · A to " + (m.mode === "throw" ? "let go" : "take off") + " at the line"); if (m.press(t, "a") && m.att.take == null) m.att.take = m.u; }
      m.u = Math.min(1.08, m.u + dt * sp / 1.25); a.act = 0.1; a.actPose = "run"; a.phase += dt * 15;
      a.x = a.tx = G.sx + (G.rx - G.sx) * Math.min(1, m.u); a.y = a.ty = G.sy + (G.ry - G.sy) * Math.min(1, m.u);
      const go = H ? (m.att.take != null || m.u >= 1.08) : m.u >= 1;
      if (!go) return;
      // take-off or release
      let q, foul = null;
      if (H) {
        const tk = m.att.take, timing = tk == null ? 0 : tk > 1.03 ? 0 : clamp(1 - Math.abs(1 - tk) / 0.12, 0, 1);
        if (tk == null) foul = "Ran through without " + (m.mode === "throw" ? "letting go." : "taking off.");
        else if (tk > 1.03) foul = "Over the line.";
        q = clamp(0.18 + m.att.sp * 0.5 + timing * 0.35 - (tk != null && tk < 1 ? (1 - tk) * 1.5 : 0), 0, 1.05);
      } else { q = clamp(a.skill * (0.55 + m.R() * 0.5), 0, 1.05); if (m.mode !== "bar" && !m.ski && m.R() < 0.12) foul = m.mode === "throw" ? "A foot over the line on the release." : "A toe over the board."; }
      m.att.q = q; m.att.foul = foul; m.phase = "air"; m.pt = 0; m.x0 = a.x; m.y0 = a.y;
      if (m.mode === "throw") return fldRelease(m, a, q, foul);
      if (m.mode === "bar") { const hard = (m.barH - m.rng[0]) / (m.rng[1] - m.rng[0]); m.att.clear = H ? m.R() < clamp(0.15 + q * 0.95 - hard * 0.55, 0.03, 0.97) : m.R() < clamp(1.08 - hard * 0.85 - (1 - a.skill) * 1.1, 0.06, 0.95); }
      else { const d = m.rng[0] + (m.rng[1] - m.rng[0]) * q; m.landX = G.rx - 2 - (d / (m.rng[1] * 1.08)) * (m.ski ? 46 : 30); m.landY = c + (m.R() - 0.5) * 2; }
      return;
    }
    if (m.phase === "spin") {   // throws from a circle: hold A while the meter swings, let go in the green
      a.act = 0.1; a.actPose = m.carry === "bounce" ? "swing" : "hold"; a.face = Math.sin(m.pt * 9) > 0 ? 1 : -1;
      let done = false, q = 0, foul = null;
      if (H) {
        m.setPrompt(t, "Hold A · let go with the meter in the green");
        if (C.held.a) { m.att.charging = true; m.att.hold += dt; m.att.pow = 0.5 - 0.5 * Math.cos(m.att.hold * 2.4); m.fv.meter = m.att.pow; }
        else if (m.att.charging) { done = true; const p = m.att.pow; q = clamp(1 - Math.abs(p - 0.77) / 0.4, 0, 1.03); if (p > 0.97) foul = "Out of the circle after the throw."; }
        if (m.pt > 9 && !done) { done = true; q = 0.3; }
      } else if (m.pt > 1.3) { done = true; q = clamp(a.skill * (0.55 + m.R() * 0.5), 0, 1.05); if (m.R() < 0.12) foul = "Stepped out of the circle."; }
      if (!done) return;
      a.face = 1; m.fv.meter = null; return fldRelease(m, a, q, foul);
    }
    if (m.phase === "air") {
      if (m.mode === "throw") return;   // the object is flying; its landing does the rest
      const T = m.mode === "bar" ? 1.1 : m.ski ? 1.6 : 0.85, u = Math.min(1, m.pt / T);
      if (m.mode === "bar") {
        const top = m.barH * 5.2 + (m.att.clear ? 1.2 : -0.6);
        a.x = 53 + (42 - 53) * u; a.y = m.y0 + (c - m.y0) * u; a.z = Math.max(0, top * Math.sin(Math.PI * Math.min(1, u * 1.05)) ); a.rot = (m.pole ? -2.6 : -1.9) * Math.sin(Math.PI * u) * (u < 0.5 ? 1 : 1);
        a.act = 0.1; a.actPose = m.pole ? "reach" : "stand";
        if (!m.att.clear && u > 0.5 && !m.fv.barDown) { m.fv.barDown = m.t; }
        if (u >= 1) { a.z = 0; a.rot = 0; a.down = 0.8; m.phase = "wait";
          if (m.att.clear) { a.cleared = true; a.tries = 0; a.best = m.barH; fldScore(m); m.flash = { team: t, t: m.t }; m.say("Clear at " + fldFmt(m, m.barH) + ".", "scoring"); }
          else { a.tries++; a.fails = (a.fails || 0) + 1; if (a.tries >= 3) { a.out = true; a.tag = "OUT"; a.tagT = m.t + 3; } m.say("The bar comes off." + (a.tries >= 3 ? " Three failures: out." : ""), "target"); }
          m.after(1.8, () => { m.fv.barDown = 0; fldNext(m); });
        }
        return;
      }
      // a jump
      a.x = m.x0 + (m.landX - m.x0) * u; a.y = m.y0 + (m.landY - m.y0) * u; a.z = (m.ski ? 10 * (1 - u) + 7 * Math.sin(Math.PI * u) : 6 * 4 * u * (1 - u)); a.act = 0.1; a.actPose = m.ski ? "lunge" : "kick";
      if (u >= 1) { a.z = 0; m.phase = "wait"; a.act = 0.6; a.actPose = "squat"; fldLand(m, a, m.att.q, m.att.foul); }
    }
  },
  back(m, cx) {
    const V = m.V, c = m.W / 2, ln = SURF[m.g("surface")].line, G = fldGeo(m);
    if (m.mode === "jump") {
      if (m.ski) { vPoly(cx, V, [[96, c - 3, 16], [96, c + 3, 16], [60, c + 3, 3], [60, c - 3, 3]], "#e6ecf2", "#2f6f9f", 1.5); vLine(cx, V, [60, c - 3, 3], [60, c + 3, 3], "#d2452e", 2); for (let x = 50; x > 8; x -= 10) vLine(cx, V, [x, c - 8, 0], [x, c + 8, 0], "rgba(47,111,159,.35)", 1); return; }
      vPoly(cx, V, [[96, c - 2.2], [96, c + 2.2], [58, c + 2.2], [58, c - 2.2]], "rgba(190,70,50,.55)"); vLine(cx, V, [58, c - 2.2], [58, c + 2.2], "#fbf8ee", 3);
      vPoly(cx, V, [[55, c - 5], [55, c + 5], [22, c + 5], [22, c - 5]], "#e7d09c", "#c9a86a", 1.5); return;
    }
    if (m.mode === "bar") {
      vPoly(cx, V, [[46, c - 8], [46, c + 8], [34, c + 8], [34, c - 8]], "#2c4f8e", "#1c2a3a", 1.2); vPoly(cx, V, [[46, c - 8, 2], [46, c + 8, 2], [34, c + 8, 2], [34, c - 8, 2]], "#3767b2", "#1c2a3a", 1.2);
      if (m.pole) vPoly(cx, V, [[51, c - 1], [51, c], [49.5, c], [49.5, c - 1]], "#1c2a3a");
      const z = (m.fv.bar || 0) * 5.2;
      [-7, 7].forEach(dy => vLine(cx, V, [47.5, c + dy, 0], [47.5, c + dy, z + 4], "#fbf8ee", 2));
      const bar = (a, b) => { vLine(cx, V, a, b, "#fbf8ee", 3); for (let k = 0; k < 6; k += 2) vLine(cx, V, [a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6, a[2]], [a[0] + (b[0] - a[0]) * (k + 1) / 6, a[1] + (b[1] - a[1]) * (k + 1) / 6, a[2]], "#d2452e", 3); };
      if (m.fv.barDown && m.t - m.fv.barDown > 0.15) bar([44, c - 7, 1.2], [42, c + 7, 1.2]); else bar([47.5, c - 7, z], [47.5, c + 7, z]);
      return;
    }
    if (m.mode === "lift") { vPoly(cx, V, [[62, c - 9], [62, c + 9], [50, c + 9], [50, c - 9]], "#b98a55", "#6b4a2c", 2); return; }
    // throw: a circle or a runway, and the sector the throw must land in
    if (m.runUp) { vPoly(cx, V, [[96, c - 2], [96, c + 2], [70, c + 2], [70, c - 2]], "rgba(190,70,50,.5)"); vLine(cx, V, [70, c - 3], [70, c + 3], "#fbf8ee", 3); }
    else { vCircle(cx, V, G.rx, c, 2.4, "rgba(140,140,140,.55)", "#fbf8ee", 2); if (m.carry === "bounce") { for (let i = -5; i <= 5; i++) { const ang = Math.PI * (0.25 + 0.75 * (i + 5) / 10); vLine(cx, V, [G.rx + Math.sin(ang) * 6, c + Math.cos(ang) * 6, 0], [G.rx + Math.sin(ang) * 6, c + Math.cos(ang) * 6, 9], "rgba(28,42,58,.35)", 1); } } }
    vLine(cx, V, [G.rx - 2, c - 1], [6, c - 14], ln, 1.5); vLine(cx, V, [G.rx - 2, c + 1], [6, c + 14], ln, 1.5);
    for (let k = 1; k <= 4; k++) { const x = G.rx - 2 - k * (G.rx - 10) / 4.5, w = 1 + (G.rx - 2 - x) * 13 / (G.rx - 8); vLine(cx, V, [x, c - w], [x, c + w], "rgba(255,255,255,.45)", 1); }
  },
};
function fldRelease(m, a, q, foul) {
  const G = fldGeo(m), c = m.W / 2, d = m.rng[0] + (m.rng[1] - m.rng[0]) * clamp(q, 0, 1.06);
  m.landX = clamp(G.rx - 3 - (d / (m.rng[1] * 1.08)) * (G.rx - 10), 4, G.rx - 3); m.landY = c + (m.R() - 0.5) * 6;
  a.act = 0.7; a.actPose = "reach"; m.phase = "air";
  m.ball.z = m.figH * 0.9; m.fly({ x: m.landX, y: m.landY, z: 0 }, 1.25, 12 + q * 10, () => {
    let f = foul;
    if (!f && m.ball.type === "dart" && m.ground === "dead" && m.R() < 0.1) f = "Landed flat, not point first.";
    if (!f && m.ground === "required" && m.R() < 0.12) f = "Landed outside the sector.";
    m.phase = "wait"; fldLand(m, a, q, f);
    m.after(1.6, () => { m.ball.vis = false; });
  });
}

// =====================================================================================
// JUDGED
// =====================================================================================
function jdgNext(m) {
  if (m.over) return;
  if (m.turnN >= m.order.length) return m.finish();
  const a = m.order[m.turnN], c = m.W / 2; m.cur = a; m.cards = null;
  m.order.forEach(o => { if (o !== a) { o.tx = o.hx; o.ty = o.hy; o.rot = 0; o.z = 0; } });
  a.x = 86; a.y = c; a.tx = a.x; a.ty = a.y; a.z = m.dive ? 12 : 0; a.rot = 0; a.act = 0.9; a.actPose = "reach"; a.dry = m.dive;
  m.say(m.g("restart") === "salute" ? "A salute to the judges, and the routine begins." : "The signal goes.", "restart");
  m.after(1.0, () => { m.phase = "run"; m.pt = 0; });
}
FORMS.jdg = {
  init(m) {
    const g = m.g, W = m.W, c = W / 2; m.nShow = Math.min(g("team"), 3); m.figH = 10; m.ground = g("ground"); m.tiered = g("scoring") === "tiered"; m.low = g("scoring") === "fewest";
    m.dive = g("loco") === "swim"; m.hasObj = g("object") !== "none"; m.ball.vis = false; m.extraTop = 12; m.phase = "idle";
    m.order = []; const all = [[], []];
    for (let t = 0; t < 2; t++) for (let i = 0; i < m.nShow; i++) { const a = m.mk(t, i, 96, c + (t ? 1 : -1) * (8 + i * 5)); a.hx = a.x; a.hy = a.y; a.noTool = true; a.dry = m.dive; all[t].push(a); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < m.nShow; i++) { m.order.push(all[0][i]); m.order.push(all[1][i]); }
    m.judges = []; for (let j = 0; j < 3; j++) { const o = m.mk(0, 90 + j, 44 + j * 9, 3, "official"); o.kit = m.offKit; o.cols = [m.offKit.c1, m.offKit.c2]; o.idle = "squat"; o.noTool = true; o.face = 1; o.dry = true; m.judges.push(o); }
    m.turnN = 0; m.tot = [0, 0];
    if (m.dive) m.extras.push({ x: 88, draw: cx => { const V = m.V; vLine(cx, V, [90, c, 0], [90, c, 12], "#1c2a3a", 4); vPoly(cx, V, [[92, c - 2.5, 12], [92, c + 2.5, 12], [80, c + 2.5, 12], [80, c - 2.5, 12]], "#fbf8ee", "#1c2a3a", 1.5); } });
    m.extras.push({ x: 30, draw: cx => vCircle(cx, m.V, 34, c, 4, m.dive ? "rgba(255,255,255,.2)" : "rgba(210,69,46,.4)", "#fbf8ee", 1.5) });
    m.extras.push({ x: 300, draw: cx => { if (!m.cards) return; const V = m.V; m.judges.forEach((o, j) => { const p = V.P(o.x, o.y, m.figH * 1.05); cx.fillStyle = "#fbf8ee"; cx.strokeStyle = "#1c2a3a"; cx.lineWidth = 1.5; cx.beginPath(); const R = RETRO.on, bw = R ? 26 : 28, bh = R ? 11 : 20; cx.lineWidth = R ? 1 : 1.5; cx.beginPath(); cx.rect(Math.round(p[0] - bw / 2), Math.round(p[1] - bh - 2), bw, bh); cx.fill(); cx.stroke(); cx.fillStyle = "#1c2a3a"; cx.font = R ? uiFont(8) : "800 13px 'Avenir Next Condensed','Arial Narrow',sans-serif"; cx.textAlign = "center"; cx.fillText(m.cards[j], Math.round(p[0]), Math.round(p[1] - (R ? 4 : 7))); }); if (m.hasObj && m.cur && m.phase !== "idle") { const a = m.cur, r = OBJ_R[m.ball.type] * V.s, p = V.P(a.x, a.y + 1.5, (a.z || 0) + m.figH * (0.6 + (m.phase === "air" ? Math.sin(m.pt / m.airT * Math.PI) * 1.2 : 0))); drawObject(cx, p[0], p[1], r, m.ball.type, m.t * 6); } } });
    m.after(0.6, () => jdgNext(m));
  },
  step(m, dt) {
    const a = m.cur, c = m.W / 2; if (!a) return;
    const H = m.isHum(a) || (m.humTeam(a.team) && (m.ctl[a.team].cur = a)), C = H ? m.ctl[a.team] : null;
    if (!H) m.setPrompt(-1, "");
    if (H && m.phase === "run") m.setPrompt(a.team, "A to take off at the end of the run-up · B for each twist · A to land");
    if (m.phase === "run") { m.pt += dt; a.act = 0.1; a.actPose = "run"; a.phase += dt * 14; a.x = 86 - Math.min(1, m.pt / 0.9) * (m.dive ? 5 : 26); a.tx = a.x; if (m.pt >= 0.9) { m.phase = "air"; m.pt = 0; m.x0 = a.x; m.airT = 1.25; m.flips = 1 + Math.floor(m.R() * 3); m.qual = m.R();
      if (H) { const e = C.aT > m.t - 1.4 ? Math.abs(C.aT - m.t) : 1; m.take = clamp(1 - e / 0.4, 0, 1); m.flips = 0; m.qual = 0; C.edge.a = 0; C.edge.b = 0; } } }
    else if (m.phase === "air") {
      m.pt += dt; const u = Math.min(1, m.pt / m.airT);
      if (H) { if (m.press(a.team, "b") && m.flips < 4) m.flips++; if (m.press(a.team, "a") && !m.landT) m.landT = u; if (u >= 1) { const l = m.landT ? clamp(1 - Math.abs(m.landT - 0.88) / 0.16, 0, 1) : 0; m.qual = clamp(m.take * 0.45 + l * 0.55 - Math.max(0, m.flips - 2) * 0.12, 0, 1); if (!m.flips) m.flips = 1; m.landT = 0; m.setPrompt(a.team, ""); } } a.x = m.x0 + (34 - m.x0) * u; a.tx = a.x; a.z = (m.dive ? 12 * (1 - u) : 0) + 15 * 4 * u * (1 - u) * (m.dive ? 0.5 : 1); a.rot = -u * Math.PI * 2 * m.flips; a.act = 0.1; a.actPose = "squat";
      if (u >= 1) {
        a.z = 0; a.rot = 0; a.dry = false; m.phase = "land"; let ded = 0, note = "Stuck the landing.";
        if (m.qual < 0.1) { a.down = 1.0; ded = m.ground === "dead" ? 99 : m.ground === "once" ? 1.5 : 1; note = m.ground === "dead" ? "A fall. In this sport that is a zero." : "A fall: a heavy deduction."; }
        else if (m.qual < 0.3) { ded = 0.4; note = "A step on landing: marks off."; a.x -= 2; a.tx = a.x; }
        else { a.act = 1.0; a.actPose = "reach"; }
        const D = 2 + m.flips * 1.2, E = Math.max(0, 8.6 + m.R() * 1.2 - ded * 2), tot = ded >= 99 ? 0 : (m.tiered ? D + E : Math.max(0, 9.6 - ded * 2 + m.R() * 0.4));
        m.cards = m.judges.map(() => m.low ? String(Math.round(ded * 2 + m.R())) : (Math.max(0, tot / (m.tiered ? 1.6 : 1) + (m.R() - 0.5) * 0.4)).toFixed(1));
        m.judges.forEach(o => { o.act = 1.6; o.actPose = "reach"; });
        const sc = m.low ? Math.round(ded * 2 + m.R()) : Math.round(tot * 10) / 10;
        m.tot[a.team] = Math.round((m.tot[a.team] + sc) * 10) / 10; m.score[a.team] = m.tot[a.team];
        m.say(note + " " + (m.low ? "Faults: " + sc + "." : m.tiered ? "Difficulty " + D.toFixed(1) + " plus execution " + (tot - D > 0 ? (tot - D).toFixed(1) : "0.0") + "." : "Mark: " + sc + "."), m.qual < 0.1 ? "ground" : "scoring");
        m.turnN++; m.after(2.4, () => { m.phase = "idle"; jdgNext(m); });
      }
    }
    m.clockTxt = "routine " + Math.min(m.turnN + 1, m.order.length) + " of " + m.order.length;
  },
  back(m, c) { const V = m.V; vPoly(c, V, [[40, 0.5], [40, 7], [68, 7], [68, 0.5]], "rgba(28,42,58,.25)"); },
};
