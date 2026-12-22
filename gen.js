// MEGAsportz: lays the real sports out by similarity, weighs up the ones near a point, checks that a new sport
// can physically be played, and writes its rulebook. The mixing itself is in mix.js.
"use strict";

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const MAPCFG = { core: 1, kit: 1, lineage: 0.25, pull: 0.6, sharp: 1.6, k: 5, pool: 0.21 };

// The pooling window, as one 0-to-1 setting shared by both maps.
// 0.21 is the original behaviour; 1 is everything at once (the whole map, or the whole globe).
const POOL0 = 0.21;
const sstep01 = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// Rules map: the softening radius of the distance kernel, in map widths. Infinite = flat = whole map.
function poolS(u) { return u >= 0.999 ? Infinity : 0.004 * Math.pow(10, 3 * u); }
// World map: radius of the circle of land averaged around the tap, in km. 0 = just that point.
function poolKm(u) { return u >= 0.999 ? Infinity : u <= POOL0 ? 0 : 60 * Math.pow(10, 2.4 * (u - POOL0) / (1 - POOL0)); }
// How many sports may contribute: the workshop's minimum, rising to all of them at the widest setting.
function poolK(u, k) { return Math.round(k + (SPORTS.length - k) * sstep01((u - POOL0) / (0.999 - POOL0))); }
function poolTrim(arr, K) {
  arr.sort((a, b) => b.w - a.w); arr = arr.slice(0, K);
  let sum = arr.reduce((a, t) => a + t.w, 0); arr.forEach(t => t.w /= sum);
  const thr = Math.min(0.04, 0.25 / K);
  arr = arr.filter(t => t.w >= thr); sum = arr.reduce((a, t) => a + t.w, 0); arr.forEach(t => t.w /= sum);
  return arr;
}

function sportDist(a, b, cfg) {
  let num = 0, den = 0;
  for (const G of GENES) {
    const w = G.w * (G.group === "kit" ? cfg.kit : cfg.core);
    if (!w) continue;
    let d;
    if (G.num) d = Math.min(1, Math.abs(Math.log(a.g[G.k]) - Math.log(b.g[G.k])) / Math.log(18));
    else d = a.g[G.k] === b.g[G.k] ? 0 : 1;
    num += w * d; den += w;
  }
  let d = den ? num / den : 0;
  if (cfg.lineage) {
    const rel = (a.parents.includes(b.id) || b.parents.includes(a.id)) ? 0 : (a.parents.some(p => b.parents.includes(p)) ? 0.5 : 1);
    d = (d + cfg.lineage * rel) / (1 + cfg.lineage);
  }
  return d;
}

// Classical MDS, refined with SMACOF, then nudged so no two dots sit on top of each other.
function layoutMap(cfg, list) {
  const L = list || SPORTS, n = L.length, D = [];
  for (let i = 0; i < n; i++) { D[i] = []; for (let j = 0; j < n; j++) D[i][j] = i === j ? 0 : sportDist(L[i], L[j], cfg); }
  const D2 = D.map(r => r.map(v => v * v));
  const rm = D2.map(r => r.reduce((a, b) => a + b, 0) / n), tm = rm.reduce((a, b) => a + b, 0) / n;
  const B = D2.map((r, i) => r.map((v, j) => -0.5 * (v - rm[i] - rm[j] + tm)));
  const vecs = [];
  for (let c = 0; c < 2; c++) {
    let v = Array.from({ length: n }, (_, i) => Math.sin(i * 12.9898 + c * 78.233));
    let lam = 1;
    for (let it = 0; it < 300; it++) {
      const w = new Array(n).fill(0);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) w[i] += B[i][j] * v[j];
      for (const u of vecs) { let dot = 0; for (let i = 0; i < n; i++) dot += w[i] * u.v[i]; for (let i = 0; i < n; i++) w[i] -= dot * u.v[i]; }
      lam = Math.hypot(...w) || 1; v = w.map(x => x / lam);
    }
    vecs.push({ v, lam });
  }
  let X = L.map((_, i) => [vecs[0].v[i] * Math.sqrt(vecs[0].lam), vecs[1].v[i] * Math.sqrt(vecs[1].lam)]);
  for (let it = 0; it < 150; it++) {
    const Y = X.map(() => [0, 0]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
      const dx = X[i][0] - X[j][0], dy = X[i][1] - X[j][1], d = Math.hypot(dx, dy) || 1e-9, r = D[i][j] / d;
      Y[i][0] += r * dx; Y[i][1] += r * dy;
    }
    X = Y.map(p => [p[0] / n, p[1] / n]);
  }
  // orient: soccer to the left, sumo toward the bottom, so the map does not flip between sessions
  const si = L.findIndex(s => s.id === "soccer"), ti = L.findIndex(s => s.id === "sumo");
  const mx = X.reduce((a, p) => a + p[0], 0) / n, my = X.reduce((a, p) => a + p[1], 0) / n;
  if (X[si][0] > mx) X.forEach(p => p[0] = -p[0]);
  if (X[ti][1] < my) X.forEach(p => p[1] = -p[1]);
  const norm = () => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    X.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    X = X.map(p => [0.07 + 0.86 * (p[0] - x0) / (x1 - x0), 0.07 + 0.86 * (p[1] - y0) / (y1 - y0)]);
  };
  norm();
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = X[i][0] - X[j][0], dy = X[i][1] - X[j][1], d = Math.hypot(dx, dy);
      const minD = 0.044 + 0.0035 * (L[i].pop + L[j].pop);
      if (d < minD) {
        if (d < 1e-6) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
        const push = (minD - d) / 2 * 0.6;
        X[i][0] += dx / d * push; X[i][1] += dy / d * push; X[j][0] -= dx / d * push; X[j][1] -= dy / d * push;
      }
    }
  }
  norm();
  const pos = {}; L.forEach((s, i) => pos[s.id] = X[i]);
  return pos;
}
// Rotate, reflect and scale a layout onto a reference so that it does not spin or flip between years.
function alignTo(pos, ref) {
  const ids = Object.keys(pos); let ax = 0, ay = 0, bx = 0, by = 0;
  ids.forEach(id => { ax += pos[id][0]; ay += pos[id][1]; bx += ref[id][0]; by += ref[id][1]; }); const n = ids.length; ax /= n; ay /= n; bx /= n; by /= n;
  let best = null;
  for (const refl of [1, -1]) {
    let sxx = 0, sxy = 0, syx = 0, syy = 0, ss = 0;
    ids.forEach(id => { const x = pos[id][0] - ax, y = (pos[id][1] - ay) * refl, u = ref[id][0] - bx, v = ref[id][1] - by; sxx += x * u; sxy += x * v; syx += y * u; syy += y * v; ss += x * x + y * y; });
    const th = Math.atan2(sxy - syx, sxx + syy), c = Math.cos(th), s = Math.sin(th), k = ((sxx + syy) * c + (sxy - syx) * s) / ss;
    let err = 0; const out = {};
    ids.forEach(id => { const x = pos[id][0] - ax, y = (pos[id][1] - ay) * refl, X = bx + k * (x * c - y * s), Y = by + k * (x * s + y * c); out[id] = [Math.max(0.03, Math.min(0.97, X)), Math.max(0.03, Math.min(0.97, Y))]; err += (X - ref[id][0]) ** 2 + (Y - ref[id][1]) ** 2; });
    if (!best || err < best.err) best = { err, out };
  }
  return best.out;
}

function blendAt(px, py, pos, cfg, popOf) {
  const u = cfg.pool == null ? POOL0 : cfg.pool, s = poolS(u), s2 = s * s, arr = [];
  SPORTS.forEach(sp => { const pp = popOf ? popOf(sp.id) : sp.pop; if (!(pp > 0)) return; const p = pos[sp.id], d = Math.hypot(px - p[0], py - p[1]); arr.push({ id: sp.id, w: Math.pow(pp, cfg.pull) * (s === Infinity ? 1 : 1 / Math.pow(d * d + s2, cfg.sharp)) }); });
  return poolTrim(arr, poolK(u, cfg.k));
}
function formVotes(recipe, GG) { const v = {}; recipe.forEach(t => { const f = (GG ? GG(t.id) : SPORT[t.id].g).form; v[f] = (v[f] || 0) + t.w; }); return v; }

const ON = { big: "ball", oval: "ball", hard: "ball", hollow: "ball", shut: "shuttle", puck: "puck", disc: "disc", stone: "stone", dart: "dart", weight: "weight", none: "body" };
// The committee: make the blend physically possible, and note every change.
function amend(G, recipe, GG) {
  GG = GG || (id => SPORT[id].g);
  const P = [];
  const set = (k, v, why, tag) => { if (G[k].v === v) return; P.push({ k, from: G[k].v, to: v, why, tag: tag || "P" }); G[k] = { v, donor: "committee", role: "fix", why }; };
  const borrow = (k, ok, dflt) => { for (const t of recipe) { const v = GG(t.id)[k]; if (ok(v)) return { v, id: t.id }; } return { v: dflt, id: null }; };
  const f = G.form.v, objForm = ["inv", "net", "wall", "str", "tgt"].includes(f);
  if (G.tool.v === "blade" && f !== "cmb" && f !== "race") set("tool", "stick", "Blades are for combat. Swapped for sticks.", "S");
  if (G.tool.v === "bow" && f !== "race") { if (f !== "tgt") set("tool", "hand", "A bow among other players is a safety problem. Hands instead.", "S"); else set("object", "dart", "A bow needs something to shoot."); }
  if (G.object.v === "none" && objForm) {
    const b = borrow("object", v => v !== "none" && v !== "dart", { inv: "big", net: "big", wall: "hollow", str: "hard", tgt: "hard" }[f]);
    set("object", b.v, "This kind of game needs something to play with" + (b.id ? ": borrowed from " + SPORT[b.id].name.toLowerCase() + "." : "."));
  }
  if (G.object.v === "dart" && ["inv", "net", "wall", "str", "cmb"].includes(f)) {
    const b = f === "cmb" ? { v: "none" } : borrow("object", v => v !== "none" && v !== "dart" && v !== "stone", "hollow");
    set("object", b.v, "Sharp projectiles and opposing players do not mix.", "S");
  }
  if (["stone", "weight"].includes(G.object.v) && ["net", "wall", "str"].includes(f)) {
    const b = borrow("object", v => !["none", "dart", "stone", "weight"].includes(v), "big");
    set("object", b.v, "A " + (G.object.v === "weight" ? "weight" : "stone") + " is too heavy to volley or bat.", "S");
  }
  if (G.object.v === "weight" && f === "inv") set("object", "big", "Nobody passes a 16 lb weight to a teammate twice. A ball instead.", "S");
  if (G.object.v === "dart" && !["hand", "bow"].includes(G.tool.v)) set("tool", "hand", "Darts are thrown.");
  if (["stone", "weight"].includes(G.object.v) && ["racket", "palm", "bat", "foot", "body"].includes(G.tool.v)) set("tool", "hand", "Nobody strikes a " + (G.object.v === "weight" ? "weight" : "stone") + " twice. Hands instead.", "S");
  // the best mark only makes sense where it can be measured
  if (G.target.v === "mark") {
    if (f === "tgt") set("target", "spot", "A target game measures closeness, not distance. Nearest the mark wins.");
    else if (f === "race") set("target", "line", "A race is measured at the finish line.");
    else if (f !== "fld" && f !== "jdg") { const b = borrow("target", v => !["mark", "line"].includes(v), { inv: "frame", net: "floor", wall: "floor", str: "pins", cmb: "spot" }[f]); set("target", b.v, "Nobody can get in the way of a tape measure, and here somebody must. A target borrowed" + (b.id ? " from " + SPORT[b.id].name.toLowerCase() + "." : ".")); }
  }
  if (f === "fld" && !["mark", "pins"].includes(G.target.v)) set("target", "mark", "In a measured event the target is a number: the best mark wins.");
  if (f === "fld" && G.object.v !== "none" && !["hand", "bow", "stick"].includes(G.tool.v)) set("tool", "hand", "Measured throws are thrown. Hands.");
  if (f === "cmb" && ["racket", "bat", "bow"].includes(G.tool.v)) set("tool", "stick", "Fighting with a racket was judged undignified. Sticks.", "C");
  // getting about vs surface
  if (G.loco.v === "swim" || G.loco.v === "boat") set("surface", "water", G.loco.v === "boat" ? "Boats need water." : "Swimmers need water.");
  else if (G.surface.v === "water") set("loco", "swim", "Nobody can run on water.");
  if (G.loco.v === "ski" && G.surface.v !== "snow") set("surface", "snow", "Skis need snow.");
  else if (G.surface.v === "snow" && !["ski", "foot", "horse"].includes(G.loco.v)) set("loco", "ski", "On snow, skis.");
  if (G.loco.v === "boat" && ["inv", "net", "wall", "str", "cmb"].includes(f)) set("loco", "swim", "A crowd of rowing boats chasing one ball capsizes. Swimming instead.", "S");
  if (G.loco.v === "skate" && !["ice", "court"].includes(G.surface.v)) set("surface", "ice", "Skates need ice.");
  if (G.loco.v === "horse" && !["grass", "dirt", "sand"].includes(G.surface.v)) set("surface", "grass", "Horses need turf.");
  if (G.loco.v === "wheel" && !["court", "grass", "dirt"].includes(G.surface.v)) set("surface", "court", "Wheels need a firm surface.");
  if (G.object.v !== "none") {
    if (G.loco.v === "horse" && ["foot", "body", "palm"].includes(G.tool.v)) set("tool", "stick", "A rider cannot reach the ground. Mallets.");
    if (G.loco.v === "swim" && !["hand", "palm"].includes(G.tool.v)) set("tool", "hand", "In the water, hands are all you have.");
    if (G.loco.v === "ski" && ["foot", "body"].includes(G.tool.v)) set("tool", "stick", "Feet are strapped to skis. Sticks.");
    if (G.loco.v === "wheel" && ["foot", "body"].includes(G.tool.v)) set("tool", "stick", "Feet are busy with the pedals. Sticks.");
  }
  // tables
  if (G.surface.v === "table" || G.arena.v === "table") {
    const ok = (f === "net" || f === "tgt") && G.team.v <= 2 && G.loco.v === "foot";
    if (ok) { set("surface", "table", "Table top needs a table."); set("arena", "table", "A table is its own shape."); }
    else { const why = "A table does not fit this game. Moved to the floor."; if (G.surface.v === "table") set("surface", "court", why); if (G.arena.v === "table") set("arena", "rect", why); }
  }
  if (G.surface.v === "mat" && ["inv", "str"].includes(f) && G.team.v > 7) set("surface", "court", "Nobody owns a mat that big.");
  const cap = { wall: 2, net: 6, jdg: 8, race: 8, inv: 18, str: 11, tgt: 4, cmb: 7, fld: 6 }[f];
  if (G.team.v > cap) set("team", cap, f === "wall" ? "Only two a side fit safely inside the walls." : "Trimmed to " + cap + " a side so the game fits its ground.");
  if (G.loco.v === "horse" && G.team.v > 6) set("team", 6, "Six horses a side is already a stampede.", "S");
  if (f === "inv" && G.offside.v === "backward" && ["notravel", "onetouch"].includes(G.carry.v)) set("carry", "free", "Passing only backwards and never running, the ball could not go forward. Running allowed.");
  // rules that would contradict each other in the same rulebook
  const ob = G.object.v, noun = ON[ob], tl = () => G.tool.v, cr = () => G.carry.v;
  if (f === "inv") {
    if (["palm", "racket", "bat", "body"].includes(tl()) && cr() !== "onetouch") set("carry", "onetouch", "It is struck, not held, so nobody can run with it.");
    if (tl() === "foot" && ["free", "notravel"].includes(cr())) set("carry", "ground", "With the feet, running with the " + noun + " means keeping it at your toes.");
    if (tl() === "stick" && cr() === "notravel") set("carry", "ground", "With a stick, the " + noun + " is pushed along rather than held.");
    if (G.loco.v === "swim" && ["ground", "bounce"].includes(cr())) set("carry", "free", "In the water there is no ground to keep it on.");
    if (tl() === "hand" && cr() === "ground") set("carry", ["puck", "stone", "disc"].includes(ob) ? "notravel" : "bounce", "In the hands, it cannot also stay on the ground.");
    if (tl() === "hand" && cr() === "onetouch") set("tool", "palm", "One touch each, so it is struck rather than caught.");
    if (cr() === "bounce" && ["puck", "disc", "stone", "oval", "shut"].includes(ob) && tl() !== "foot") set("carry", ob === "disc" ? "notravel" : tl() === "stick" ? "ground" : "free", "A" + (ob === "oval" ? "n oval ball" : " " + noun) + " does not bounce back.");
    if ((cr() === "ground" || G.ground.v === "required") && ["hoop", "posts"].includes(G.target.v)) { if (cr() === "ground" && ["foot", "stick"].includes(tl()) && G.ground.v !== "required" && !["puck", "stone"].includes(ob)) { /* it can still be lifted for a shot */ } else set("target", "frame", "Something that slides along the ground cannot reach anything raised."); }
    if (cr() === "ground" && G.ground.v === "dead") set("ground", "live", "It travels along the ground, so touching the ground cannot stop play.");
    if (G.offside.v === "backward" && tl() !== "hand") set("offside", "offside", "A ban on forward passes only makes sense with the hands.");
    if (G.team.v < 4 && ["offside", "zones"].includes(G.offside.v)) set("offside", "none", "Too few players for that rule to mean anything.");
  }
  if (["net", "wall"].includes(f) && ["shut", "disc", "dart"].includes(ob) && G.ground.v !== "dead") set("ground", "dead", "A " + noun + " does not bounce.");
  if (G.arena.v === "diamond" && f !== "str") set("arena", "rect", "A diamond is only any use with bases to run round.");
  if (G.arena.v === "course" && !["race", "tgt", "fld"].includes(f) && G.team.v <= 11) set("arena", "rect", "This kind of game needs marked edges.");
  if (f === "inv" && G.target.v === "floor") set("target", "zone", "With no net, the other side's floor is just its end zone.");
  return P;
}

function expressed(S) {
  const f = S.genes.form.v, has = S.genes.object.v !== "none", t = S.genes.target.v;
  const E = new Set(["form", "object", "loco", "surface", "arena", "team", "ground", "contact", "clock", "scoring", "penalty", "officials"]);
  if (has) E.add("tool");
  if (f === "cmb") E.add("tool");
  if (f === "inv") ["target", "carry", "offside", "tempo", "restart"].forEach(k => E.add(k));
  if (f === "net" || f === "wall") { ["carry", "tempo"].forEach(k => E.add(k)); if (S.genes.offside.v === "zones") E.add("offside"); if (f === "net" && !["floor", "zone", "line"].includes(t)) E.add("target"); }
  if (f === "str") ["target", "tempo"].forEach(k => E.add(k));
  if (f === "tgt") E.add("target");
  if (f === "cmb") { E.add("target"); if (has) E.add("carry"); }
  if (f === "race") { E.add("offside"); E.add("restart"); if (["pins", "hoop"].includes(t)) E.add("target"); if (has) E.add("carry"); }
  if (f === "jdg") { E.add("restart"); if (has) E.add("carry"); }
  if (f === "fld") { E.add("target"); E.add("restart"); if (has) { E.add("carry"); E.add("tool"); } }
  if ((f === "inv" || f === "tgt") && ["frame", "posts", "hoop", "pins", "hole", "body"].includes(t)) E.add("keeper");
  if (f === "str") E.add("keeper");
  GENES.filter(g => g.group === "kit").forEach(g => E.add(g.k));
  return E;
}

const WORDS = {
  objLong: { big: "a large inflated ball", oval: "an oval ball", hard: "a small hard ball", hollow: "a light hollow ball", shut: "a feathered shuttlecock", puck: "a flat puck", disc: "a flying disc", stone: "a heavy stone", dart: "a dart", weight: "a heavy weight", none: "" },
  toolHow: { hand: "thrown and caught with the hands", palm: "struck with the open hand or fist, never caught", foot: "played with the feet", stick: "played with a stick", racket: "struck with a racket", bat: "struck with a bat", body: "played off the hips and torso: no hands, no feet", blade: "", bow: "shot from a bow" },
  toolStrike: { hand: "the hand", palm: "the fist", foot: "the foot", stick: "a stick", racket: "a racket", bat: "a bat", body: "the hip", bow: "a bow", blade: "a blade" },
  surf: { grass: "grass", court: "a hard court", ice: "ice", water: "a pool", sand: "sand", dirt: "packed earth", mat: "a padded mat", table: "a table", snow: "snow" },
  arena: { rect: "a rectangle", oval: "an oval", diamond: "a diamond", ring: "a ring", strip: "a long narrow strip", box: "a box whose walls are in play", course: "an open course with no fixed shape", table: "a table top" },
  tgt: { frame: "netted goal", posts: "tall posts", zone: "end zone", hoop: "raised hoop", hole: "hole", pins: "pins", spot: "mark", floor: "floor", body: "target player", line: "end line", mark: "mark" },
  num: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"],
};
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

function buildRulebook(S) {
  const g = k => S.genes[k].v, f = g("form"), o = g("object"), on = f === "fld" && o === "dart" && g("tool") !== "bow" ? "spear" : o === "dart" && g("tool") === "bow" ? "arrow" : ON[o], objLong = on === "spear" ? "a spear" : on === "arrow" ? "an arrow" : WORDS.objLong[o], lift = f === "fld" && o === "weight" && ["mat", "court"].includes(g("surface")) && ["rect", "box"].includes(g("arena")), has = o !== "none", n = g("team"), t = g("target"), W = WORDS;
  const E = expressed(S), secs = [];
  // each rule remembers every trait it speaks for, so the page can say where it came from
  const sec = title => { const s = { title, rules: [] }; secs.push(s); return (k, text, more) => { if (text && E.has(k)) s.rules.push({ k, text, ks: [k].concat((more || []).filter(x => E.has(x))) }); }; };
  const loco = { foot: "on foot", skate: g("surface") === "court" ? "on roller skates" : "on ice skates", horse: "on horseback", swim: "in the water, swimming", wheel: "on wheels", ski: "on skis", boat: "in boats, rowing" }[g("loco")];
  const side = f === "jdg" || f === "race" || f === "fld" ? (n === 1 ? "Competitors enter alone." : "Teams of " + (W.num[n] || n) + ".") : (n === 1 ? "One against one." : cap1(W.num[n] || String(n)) + " a side.");

  // ---- goal
  let goal, eff;
  const T = W.tgt[t];
  if (f === "inv") {
    goal = { frame: `Put the ${on} into the other side's netted goal.`, posts: `Send the ${on} between the other side's tall posts.`, zone: `Carry or catch the ${on} inside the other side's end zone.`, hoop: `Drop the ${on} through the other side's raised hoop.`, hole: `Sink the ${on} in the hole at the other side's end.`, pins: `Knock over the three pins the other side is guarding.`, spot: `Ground the ${on} on the marked spot at the other side's end.`, floor: `Ground the ${on} on the floor of the other side's end zone.`, body: `Hit the other side's target player with the ${on}.`, line: `Get the ${on} across the other side's end line.` }[t];
    eff = `The efficient way to do that is to pick the ${on} up and walk it there. The rules below exist to stop you.`;
  } else if (f === "net") {
    goal = `Land the ${on} on the other side's floor, or make them fail to send it back over the net.`;
    eff = `The efficient way is to hold the ${on} and place it where nobody is standing. The rules below exist to stop you.`;
  } else if (f === "wall") {
    goal = `Play the ${on} off the front wall so that your opponent cannot return it.`;
    eff = `The efficient way is to catch the ${on} and keep it. The rules below exist to stop you.`;
  } else if (f === "str") {
    goal = `Strike the delivered ${on} away from the fielders and run the circuit before they can get it back.`;
    eff = `The efficient way to get round the circuit is to skip the hitting and just run. Not allowed.`;
  } else if (f === "tgt") {
    goal = { hole: g("scoring") === "fewest" ? `Get your ${on} into the hole in fewer attempts than the opposition.` : `Be the first to get your ${on} into the hole, as many times as you can.`, spot: `Finish with your ${on} nearer the mark than any of theirs.`, pins: `Knock down more pins than the opposition.`, hoop: `Send your ${on} through every hoop before they do.`, frame: `Put the ${on} into the goal from the mark.`, posts: `Send the ${on} between the posts from the mark.`, body: `Hit the dodging target player with the ${on}.`, zone: `Land the ${on} in the highest-scoring zone.`, floor: `Land the ${on} in the highest-scoring zone.`, line: `Stop the ${on} as close to the far line as you dare without crossing it.` }[t];
    eff = `The efficient way is to walk over and put the ${on} there by hand. You must do it from a distance instead.`;
  } else if (f === "cmb") {
    const how = { hand: "tags", palm: "punches", foot: "kicks", stick: "stick strikes", body: "holds and throws", blade: "touches with the blade" }[g("tool")] || "holds and throws";
    goal = ["line", "zone", "floor"].includes(t) ? `Force your opponent out of the ring.` : ["spot", "hole"].includes(t) ? `Put your opponent flat on their back.` : `Score clean ${how} on your opponent's body.`;
    if (has) goal = `Take the ${on} off your opponent and keep it.`;
    eff = `The efficient way to beat someone is to bring a weapon and some friends. Everything below is a list of what you may not do.`;
  } else if (f === "race") {
    goal = `Cross the finish line first` + (t === "pins" ? `, clearing every barrier on the way` : t === "hoop" ? `, passing through every gate on the way` : ``) + (has ? `, with the ${on} still under control.` : `.`);
    eff = `The efficient way to reach the finish is to cut straight across. You must take the long way round.`;
  } else if (f === "fld") {
    if (lift) { goal = `Lift the heaviest weight you can from the floor to arm's length overhead, and hold it there.`; eff = `The efficient way to raise a weight is a little at a time. It must go up in one movement, in a style the referees accept.`; }
    else if (t === "pins") { goal = `Clear a bar that goes up after every round` + (g("tool") === "stick" ? `, vaulting on a long pole` : ``) + `. The last one over wins.`; eff = `The efficient way over a bar is to walk round it, or move it. You must go over, and leave it where it is.`; }
    else if (!has) { goal = g("loco") === "ski" ? `Ski off the ramp and fly as far as you can.` : `Jump as far as you can from a take-off line.`; eff = `The efficient way to get far is to keep running. You must take off from behind a line.`; }
    else { goal = (g("tool") === "bow" ? `Shoot the ${on} as far as you can.` : `Throw the ${on} as far as you can.`); eff = `The efficient way to put the ${on} far away is to carry it there. You must let go from behind a line.`; }
  } else {
    goal = `Perform a routine` + (has ? ` with the ${on}` : ``) + `. A panel scores how hard it was and how well you did it.`;
    eff = `There is no efficient way. Here the obstacle is the entire point.`;
  }

  // ---- the ground and the sides
  let add = sec("The ground and the sides");
  add("surface", g("loco") === "swim" ? `Played in the water, swimming.` : g("loco") === "boat" ? `Played on open water, in boats, rowing.` : `Played on ${W.surf[g("surface")]}, ${loco}.`, ["loco"]);
  add("arena", `The ground is ${W.arena[g("arena")]}.`);
  add("team", side);
  if (has) {
    if (f === "str") add("tool", `The ${on} is ${objLong}. The striker hits it with ${W.toolStrike[g("tool")]}; fielders use their hands.`, ["object"]);
    else if (f === "tgt") add("tool", `Each competitor sends ${objLong} with ${W.toolStrike[g("tool")]}.`, ["object"]);
    else if (f === "cmb" || f === "race" || f === "jdg") add("object", `Each side has ${objLong}.`);
    else if (f === "fld") add("tool", `Each competitor uses ${objLong}` + (g("tool") === "bow" ? `, shot from a launcher.` : g("tool") === "stick" ? `, slung from a stick.` : `.`), ["object"]);
    else add("tool", `It uses ${objLong}, ${W.toolHow[g("tool")]}.`, ["object"]);
  } else if (f === "cmb") {
    add("tool", { hand: "Open-hand touches only.", palm: "Strikes with the fist.", foot: "Strikes with the feet.", stick: "Each fighter carries a padded stick.", body: "Grips, holds and throws; no striking.", blade: "Each fighter carries a blunted blade." }[g("tool")] || "Grips, holds and throws; no striking.");
  }

  // ---- obstacles
  add = sec("The unnecessary obstacles");
  const c = g("carry");
  if (f === "inv") add("carry", { free: `A player holding the ${on} may run with it.`, bounce: `A player may run with the ${on} only by bouncing or tapping it every few steps.`, notravel: `A player holding the ${on} may not move. Pass or shoot within three seconds.`, onetouch: `Nobody may hold the ${on}. It is played on with a single touch.`, ground: `The ${on} is moved along the ground under close control. No picking it up.` }[c]);
  else if (f === "net" || f === "wall") add("carry", { free: `A player may catch the ${on} and take three steps before sending it back.`, bounce: `A player may catch the ${on}, but must release it within three seconds.`, notravel: `A player may catch the ${on}, but must release it from where they stand within three seconds.`, onetouch: `The ${on} may not be caught or held: one clean strike.`, ground: `The ${on} may not be caught or held: one clean strike.` }[c]);
  else if (f === "fld" && has) add("carry", { free: `You may run up with the ${on} before letting go, but not past the line.`, bounce: `The ${on} is swung round in turns inside a circle, then let go.`, notravel: `The ${on} goes up from the floor without a step or a pause.`, onetouch: `The ${on} is pushed from against the neck in one movement, never thrown.`, ground: `The ${on} must be rolled or slid, never thrown.` }[c]);
  else if (has) add("carry", { free: `The ${on} is carried in the hand throughout.`, bounce: `The ${on} must be bounced or tapped every few steps.`, notravel: `The ${on} must be balanced, not gripped.`, onetouch: `The ${on} must be kept in the air with single touches.`, ground: `The ${on} must be dribbled along the ground.` }[c]);
  const of = g("offside");
  if (f === "inv") add("offside", { none: `It may be passed in any direction.`, offside: `An attacker ahead of the ${on} needs two opponents between them and the end line, or they are offside.`, backward: `The ${on} may be passed by hand only sideways or backwards. It goes forward by running or kicking.`, zones: `Each player is confined to an assigned zone of the field.` }[of]);
  else if (f === "net" || f === "wall") add("offside", `Nobody may volley from inside the marked zone next to the ${f === "net" ? "net" : "wall"}.`);
  else if (f === "race") add("offside", of === "zones" ? `Each competitor stays in their own lane.` : `No lanes. The pack races together.`);
  const gr = g("ground");
  if (f === "inv") add("ground", { dead: `If the ${on} touches the ground, play stops and the other side takes it.`, once: `The ${on} may bounce once between players. Twice is a turnover.`, live: `The ${on} stays live on the ground.`, required: `The ${on} must travel along the ground. No lifting it.` }[gr]);
  else if (f === "net" || f === "wall") add("ground", { dead: `The ${on} must be returned before it touches the floor.`, once: `The ${on} may bounce once before it is returned.`, live: `The ${on} may bounce twice before it is returned.`, required: `The ${on} must be allowed to bounce once before it is returned. No volleys.` }[gr]);
  else if (f === "str") add("ground", { dead: `A struck ${on} caught before it lands puts the striker out.`, once: `A struck ${on} caught on the full, or after one bounce, puts the striker out.`, live: `A catch does not put the striker out. Only beating the runner to a base does.`, required: `A struck ${on} must bounce inside the field. Anything caught on the full is void and replayed.` }[gr]);
  else if (f === "tgt") add("ground", { dead: `The ${on} must arrive through the air. If it touches the ground first it does not count.`, required: `The ${on} must be rolled or slid along the surface.`, live: `The ${on} may fly, bounce or roll. Play it from where it stops.`, once: `The ${on} may bounce once on the way.` }[gr]);
  else if (lift) add("ground", `The weight may be dropped only after the referees have signalled.`);
  else if (f === "fld" && t === "pins") add("ground", `How you come down is your own business. Only the bar counts.`);
  else if (f === "fld") add("ground", has ? { dead: `It is measured to the first mark it makes on landing` + (o === "dart" ? `, and it must land point first.` : `.`), once: `It may bounce; it is measured to the first mark.`, live: `It is measured to where it comes to rest.`, required: `It must land inside the marked sector, or it does not count.` }[gr] : { dead: `You are measured to the mark nearest the line, so falling back costs you.`, once: `Two hops and a jump are allowed before landing.`, live: `You are measured to where you come to rest.`, required: `You must land inside the marked area.` }[gr]);
  else if (f === "cmb") add("ground", { dead: `Touch the ground with anything but the soles of your feet and you lose.`, once: `A competitor who goes down has a count of ten to get up.`, live: `The contest continues on the ground.`, required: `The contest continues on the ground.` }[gr]);
  else if (["swim", "boat"].includes(g("loco"))) add("ground", { dead: `Touch the bottom or the side and your attempt is over.`, once: `Stopping once is forgiven. A second time ends your attempt.`, live: `Stop if you must. You carry on from where you are.`, required: `Stop if you must. You carry on from where you are.` }[gr]);
  else add("ground", { dead: `A fall ends your attempt.`, once: `One fall is forgiven. A second ends your attempt.`, live: `Fall, get up, carry on.`, required: `Fall, get up, carry on.` }[gr]);
  const ct = g("contact");
  if (f === "cmb") add("contact", { none: `Touch contact only. No force.`, incidental: `Strikes must be controlled. No follow-through.`, limited: g("tool") === "body" ? `Throws and holds are legal. Blows are not.` : `Fighters may close and jostle, but only a clean hit scores.`, full: `Full contact.` }[ct]);
  else if (f === "tgt") add("contact", ct === "limited" || ct === "full" ? `You may knock an opponent's ${on} out of the way with your own.` : `An opponent's ${on} may not be disturbed.`);
  else if (f === "race") add("contact", { none: `No contact between competitors.`, incidental: `Incidental contact is tolerated. Blocking is not.`, limited: `Leaning and shouldering for position are legal.`, full: `Blocking and bumping are legal.` }[ct]);
  else if (f === "jdg") add("contact", `Nobody may touch a competitor during a routine.`);
  else if (f === "fld") add("contact", `Nobody may touch a competitor during an attempt.`);
  else add("contact", { none: `No body contact at all.`, incidental: `Incidental contact only. No holding, pushing or charging.`, limited: `Shoulder-to-shoulder challenges are legal. Tackling is not.`, full: has && f === "inv" ? `The player with the ${on} may be tackled to the ground.` : f === "str" ? `Fielders may physically block a runner's path.` : `Body contact at the ${f === "net" ? "net" : "wall"} is legal.` }[ct]);
  if (E.has("keeper")) add("keeper", g("keeper") === "y" ? (f === "str" ? `One fielder, the keeper, stands behind the striker to gather what is missed.` : `One player a side, the keeper, may use any part of the body to guard the ${T}.`) : (f === "str" ? `Nobody stands behind the striker. A miss simply rolls away.` : `Nobody has special privileges. Every player obeys the same rules.`));

  // ---- keeping score
  add = sec("Keeping score");
  if (f === "net" && E.has("target")) add("target", `Each side also has a ${T} at the back of its court. A winner that ${t === "pins" ? "knocks the pins over" : t === "body" ? "strikes an opponent on the full" : "finds it"} counts triple.`);
  else if (f === "str") add("target", { pins: `The striker defends a set of pins, and scores by running to a second set and back. If a delivery knocks the pins over, the striker is out.`, body: `A runner hit by a thrown ${on} between bases is out.`, frame: `The striker defends a netted goal. If a delivery goes in, the striker is out.`, hoop: `The striker defends a raised hoop. If a delivery passes through, the striker is out.`, hole: `The striker defends a hole in the ground. If a delivery drops in, the striker is out.`, posts: `A delivery that passes between the posts behind the striker is a strike. Three strikes and out.` }[t] || `Three missed deliveries and the striker is out. A runner is out if the ${on} reaches the base first.`);
  else if (lift) add("target", `It counts only when it is held overhead, arms straight, until the referees signal.`);
  else if (f === "fld") add("target", t === "pins" ? `A bar rests loosely on two pegs. Knock it off and the attempt fails.` : `Each attempt is measured with a tape, from the line to the mark.`);
  else if (f === "race" && E.has("target")) add("target", t === "pins" ? `Barriers stand across the course. Knocking one down costs time.` : `Gates mark the course. Miss one and you are disqualified.`);
  const sc = g("scoring");
  const scoreTxt = {
    inv: { flat: `Every score counts one.`, tiered: ["zone", "spot", "floor", "line"].includes(t) ? `Grounding it counts five, and earns a free shot worth two more.` : `A score from long range counts three; from close in, two.`, fewest: `Scores are counted against the side that concedes them. The lowest total wins.` },
    net: { flat: `Every rally won counts one.`, tiered: `A winner landing in the back third of the court counts two.`, fewest: `Rallies lost are counted against you. The lowest total wins.` },
    wall: { flat: `Every rally won counts one.`, tiered: `A winner that dies in the back corners counts two.`, fewest: `Rallies lost are counted against you. The lowest total wins.` },
    str: { flat: `Each completed circuit is one run.`, tiered: `Each completed run is one. Clearing the boundary on the full is six; reaching it along the ground, four.`, fewest: `Outs are counted against you. Fewest outs for a set number of runs wins.` },
    tgt: { flat: `One point for each ${on} that counts.`, tiered: t === "pins" ? `One point a pin, and a bonus for clearing them all at the first attempt.` : ["hole", "hoop", "frame", "posts", "body"].includes(t) ? `One point for each ${on} that counts.` : `The nearer the centre, the more it scores.`, fewest: `Count the attempts. The lowest total wins.` },
    cmb: { flat: `Each clean score is one point.`, tiered: `Bigger techniques score more: one, two or four points.`, fewest: `Penalties are counted against you. The cleaner fighter wins.` },
    race: { flat: ``, tiered: `Points for placings over several heats decide the overall winner.`, fewest: n > 1 ? `Finishing places are added up. The lowest total wins.` : `Times are added over several heats. The lowest total wins.` },
    jdg: { flat: `Each judge gives one mark out of ten.`, tiered: `The score is difficulty plus execution.`, fewest: `Judges count faults. The fewest wins.` },
    fld: { flat: `Only your best attempt counts.`, tiered: `Each mark is turned into points from a printed table, and the points are added up.`, fewest: `Only your best attempt counts. On a tie, fewer failures wins.` },
  }[f][sc];
  add("scoring", scoreTxt);
  const tp = g("tempo");
  if (f === "inv") add("tempo", { cont: `Play is continuous.`, rally: `Every score is followed by a serve from the back line. Otherwise play is continuous.`, innings: `Sides take alternate possessions. Each attack has twenty seconds to score.`, turns: `Sides take alternate possessions. Each attack has twenty seconds to score.`, bouts: `Sides take alternate possessions. Each attack has twenty seconds to score.`, downs: `Play stops each time the carrier is ${g("contact") === "full" ? "tackled" : "touched"}. A side has four plays to score, then hands over.` }[tp]);
  else if (f === "net" || f === "wall") add("tempo", { rally: `Every point starts with a serve. Win the rally and you win the point.`, innings: `Only the serving side can score. Win a rally as receiver and all you win is the serve.`, turns: `The serve changes hands after every point.`, downs: `Each side serves four points in a row.`, cont: `The winner of a rally serves the next.`, bouts: `The winner of a rally serves the next.` }[tp]);
  else if (f === "str") add("tempo", tp === "downs" ? `A striker gets four deliveries. Three outs and the sides swap.` : `Sides bat in turn. Three outs and they swap.`);
  const ck = g("clock");
  const clockTxt = {
    inv: { timed: `Two halves. Most points at the final whistle wins.`, toN: `No clock. First to seven wins.`, fixed: `Two halves. Most points at the final whistle wins.`, first: `Sudden death: the first score wins.`, decision: `Timed. If the scores are level, a panel picks the winner.` },
    net: { timed: `Timed. Whoever leads when the clock runs out wins.`, toN: `First to seven, win by two.`, fixed: `First to seven, win by two.`, first: `First to seven, win by two.`, decision: `First to seven, win by two.` },
    str: { fixed: `Three innings each.`, timed: `Timed. Most runs when the clock stops wins.`, toN: `The first side to ten runs wins.`, first: `Three innings each.`, decision: `Three innings each.` },
    tgt: { fixed: `A fixed number of ends.`, toN: `First to a set score.`, first: `The first to finish the course wins.`, timed: `Timed. Whoever leads when the clock runs out wins.`, decision: `A fixed number of ends.` },
    cmb: { decision: `If nobody wins outright, judges decide.`, toN: `First to five points.`, timed: `Timed periods. Most points wins.`, first: `One fall decides it.`, fixed: `Three rounds. Most points wins.` },
    race: { first: `First across the line.`, timed: `First across the line.`, toN: `First across the line.`, fixed: `First across the line.`, decision: `First across the line; a photograph settles close ones.` },
    fld: { fixed: `Three attempts each.`, toN: t === "pins" ? `The bar goes up after each round. Three failures in a row and you are out.` : `Three attempts each.`, timed: `Each attempt must begin within a minute.`, first: `The first to reach the qualifying mark goes through.`, decision: `Officials may disallow an attempt, and their word stands.` },
    jdg: { fixed: `Each competitor gets a set number of routines.`, decision: `The panel's total decides it.`, timed: `Routines are timed. Over-running costs marks.`, toN: `Each competitor gets a set number of routines.`, first: `Each competitor gets a set number of routines.` },
  };
  add("clock", (clockTxt[f === "wall" ? "net" : f] || clockTxt.inv)[ck]);
  const rs = g("restart");
  if (f === "inv") add("restart", { kickoff: `After a score, the side that conceded restarts from the centre.`, faceoff: `Play restarts with the ${on} dropped between two opposing players.`, serve: `After a score, the side that conceded serves from its own back line.`, scrum: `Play restarts with a shoving contest between packed forwards.`, throwin: `Play restarts with a throw-in from the side line.`, gun: `Play restarts on the referee's signal, from the centre.`, salute: `After a score, both sides bow and restart from the centre.` }[rs]);
  else if (f === "race") add("restart", `The race starts on a signal. Go early and you are out.`);
  else if (f === "fld") add("restart", rs === "salute" ? `An attempt begins when the competitor salutes the officials.` : `An attempt begins on the official's signal, and must begin within a minute.`);
  else if (f === "jdg") add("restart", rs === "salute" ? `A routine begins when the competitor salutes the judges.` : `A routine begins on a signal.`);

  // ---- law and order
  add = sec("Law and order");
  if (f === "fld") add("penalty", { freeshot: `A foul attempt is taken again.`, sinbin: `A foul costs you your next attempt as well.`, cards: `A first foul is a warning; after that, a foul scores nothing.`, point: `A foul attempt scores nothing.`, yardage: `A foul is measured from a line a metre further back.`, dq: lift ? `An unfinished lift scores nothing.` : t === "pins" ? `Knock the bar off and the attempt scores nothing.` : `Overstep the line and the attempt is a foul: it scores nothing.` }[g("penalty")]);
  else add("penalty", { freeshot: f === "inv" ? `A foul gives the other side a free shot.` : `A foul gives the other side a free attempt.`, sinbin: n > 1 ? `A fouling player sits out for two minutes and the side plays short.` : `A foul means sitting out the next turn.`, cards: `A foul earns a yellow card. Two yellows, or one red, and you are off for good.`, point: `A foul gives the other side a point.`, yardage: f === "str" ? `A foul lets every runner move up one base.` : has ? `A foul moves the ${on} ten paces toward the offender's end.` : `A foul costs ten paces of ground.`, dq: `A serious foul loses the contest outright.` }[g("penalty")]);
  add("officials", { referee: `One referee, whose word is final.`, umpire: `Umpires rule only when the players appeal to them.`, self: `No referee. Players call their own fouls.`, judges: `A panel of judges decides anything in doubt.`, tech: `Lines and timing are judged electronically.` }[g("officials")]);

  let i = 1; secs.forEach(s => s.rules.forEach(r => r.n = i++));
  const dormant = GENES.filter(G => G.group === "core" && !E.has(G.k)).map(G => G.k);
  // ledger of reasons
  const ledger = {}; let tot = 0;
  GENES.forEach(G => { if (G.num || !E.has(G.k)) return; const tag = GENE[G.k].opts[g(G.k)][1]; ledger[tag] = (ledger[tag] || 0) + 1; tot++; });
  return { goal, eff, secs, dormant, ledger, total: tot, E, goalKs: ["inv", "tgt", "cmb"].includes(f) ? ["target"] : [] };
}

function describeRecipe(S) { return S.recipe.map(t => Math.round(t.w * 100) + "% " + SPORT[t.id].name.toLowerCase()).join(", "); }
