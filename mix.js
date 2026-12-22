// MEGAsportz mixer: how a new sport gets made.
// Real sports are rarely stitched together rule by rule. Somebody takes one game they know, changes one or two things about it
// (moves it onto ice, hangs up a basket, swaps the ball), and the rest of the rules shift until it works. This does the same:
//   1. one nearby sport is the PARENT and supplies everything to begin with
//   2. one or two whole IDEAS (the goal, the ball and how it moves, the ground...) are borrowed from other nearby sports
//   3. rules that clash with a borrowed idea ADJUST, towards what real sports with that idea do
"use strict";

// ---------- what goes with what, counted from the real sports ----------
const CORE = GENES.filter(G => G.group === "core");
const teamBand = n => n <= 1 ? "1" : n === 2 ? "2" : n <= 5 ? "3-5" : n <= 8 ? "6-8" : n <= 12 ? "9-12" : "13+";
const traitOf = (g, k) => GENE[k].num ? teamBand(g[k]) : g[k];
let PAIRS = null;
function pairs() {
  if (PAIRS) return PAIRS; const one = {}, two = {};
  SPORTS.forEach(s => CORE.forEach(A => {
    const a = A.k + ":" + traitOf(s.g, A.k); one[a] = (one[a] || 0) + 1;
    CORE.forEach(B => { if (A !== B) { const q = a + "|" + B.k + ":" + traitOf(s.g, B.k); two[q] = (two[q] || 0) + 1; } });
  }));
  return PAIRS = { one, two };
}
// How well value v of trait k sits with value u of trait j: the log of how much likelier real sports with u are to have v. 0 = no relation.
function goesWith(k, v, j, u) {
  const P = pairs(), a = k + ":" + v, b = j + ":" + u, na = P.one[a] || 0, nb = P.one[b] || 0, n = P.two[a + "|" + b] || 0, pa = (na + 0.5) / (SPORTS.length + 5);
  return Math.log((n + 2 * pa) / (nb + 2) / pa);
}
function fits(g, k, v, boost) {
  let s = 0, d = 0;
  CORE.forEach(G => { if (G.k === k) return; const w = G.w * (boost && boost[G.k] || 1); s += w * goesWith(k, v, G.k, traitOf(g, G.k)); d += w; });
  return s / d;
}
// How well a whole set of rules hangs together, over the rules that matter in this kind of game.
function harmony(g, E) { let s = 0, d = 0; CORE.forEach(G => { if (E && !E.has(G.k)) return; s += G.w * fits(g, G.k, traitOf(g, G.k)); d += G.w; }); return d ? s / d : 0; }
const plain = genes => { const g = {}; for (const k in genes) g[k] = genes[k].v; return g; };
// In how many of the real sports with trait j=u does trait k take value v? Rules that mean different things in different kinds
// of game (where a ball lands, where a long jumper lands) are only counted among sports of the same kind.
function howMany(k, v, j, u, f) { let n = 0, d = 0; SPORTS.forEach(s => { if (traitOf(s.g, j) !== u || (f && !sameKind(s.g.form, f))) return; d++; if (norm(s.g.form, k, traitOf(s.g, k)) === v) n++; }); return [n, d]; }

// Some options come to the same rule in some kinds of game (every race is won by finishing first). Fold those together,
// so nothing is said to have been borrowed or changed that a player would not notice.
const all = v => new Proxy({}, { get: () => v });
const SAME = {
  clock: { net: { fixed: "toN", first: "toN", decision: "toN" }, wall: { fixed: "toN", first: "toN", decision: "toN" }, inv: { fixed: "timed" }, str: { first: "fixed", decision: "fixed" }, tgt: { decision: "fixed" }, race: all("first"), jdg: { toN: "fixed", first: "fixed" } },
  tempo: { inv: { turns: "innings", bouts: "innings" }, net: { bouts: "cont" }, wall: { bouts: "cont" }, str: { cont: "innings", rally: "innings", turns: "innings", bouts: "innings" } },
  carry: { net: { ground: "onetouch" }, wall: { ground: "onetouch" } },
  ground: { cmb: { required: "live" }, jdg: { required: "live" }, race: { required: "live" } },
  restart: { race: all("gun"), fld: { kickoff: "gun", faceoff: "gun", serve: "gun", scrum: "gun", throwin: "gun" }, jdg: { kickoff: "gun", faceoff: "gun", serve: "gun", scrum: "gun", throwin: "gun" } },
  offside: { race: { offside: "none", backward: "none" }, net: { offside: "none", backward: "none" }, wall: { offside: "none", backward: "none" } },
  contact: { jdg: all("none"), fld: all("none"), tgt: { limited: "full", incidental: "none" } },
};
const norm = (f, k, v) => (SAME[k] && SAME[k][f] && SAME[k][f][v]) || v;

// ---------- ideas a sport can lend ----------
const COURTGAMES = ["net", "wall"], sameKind = (a, b) => a === b || (COURTGAMES.includes(a) && COURTGAMES.includes(b));
const GOALS = { inv: ["frame", "posts", "zone", "hoop", "hole", "pins", "spot", "body"], net: ["frame", "hoop", "pins", "hole", "body"], wall: [], str: ["pins", "body", "frame", "hoop", "hole"], tgt: ["hole", "spot", "pins", "hoop", "frame", "posts", "zone", "body"], cmb: ["line", "spot", "body"], race: ["pins", "hoop"], fld: ["pins", "mark"], jdg: [] };
const IDEAS = {
  ground: { n: "where it is played", pull: 3, keys: (f, a, b, pf) => {
    if (f === "race" && a.loco !== "foot") return [];                                  // a swim that is not in water is not much of a swim
    if (pf === "race" && b.loco === "foot" && b.surface === "court" && f !== "race") return []; // that is a road, not a gym
    if ((b.surface === "table") !== (a.surface === "table") && !(["net", "tgt"].includes(f) && a.team <= 2)) return [];
    const ks = ["surface", "loco"], odd = { diamond: f !== "str", course: !["race", "tgt", "fld"].includes(f), box: !["inv", "net", "wall"].includes(f), oval: ["net", "wall", "tgt", "fld", "jdg"].includes(f), ring: !["inv", "cmb", "fld"].includes(f), strip: ["inv", "str"].includes(f) || (f === "net"), rect: f === "str" || f === "race" }[b.arena];
    if (!odd && f !== "wall") ks.push("arena");
    return ks;
  } },
  gear: { n: "what you play with", pull: 3, keys: (f, a, b, pf) => {
    if (b.object === "none") return f === "cmb" && pf === "cmb" ? ["tool"] : [];
    if (f === "cmb" || (f === "jdg" && b.object === "dart")) return [];
    const ks = a.object === "none" && !["race", "jdg", "fld"].includes(f) ? [] : ["object", "tool"]; if (sameKind(f, pf) || (["race", "jdg"].includes(f) && pf === "inv")) ks.push("carry");
    return ks;
  } },
  goal: { n: "how you score", pull: 2.6, keys: (f, a, b, pf) => (GOALS[f].includes(b.target) && (f === pf || !["zone", "line", "mark", "floor", "posts"].includes(b.target)) ? ["target"] : []).concat(sameKind(f, pf) ? ["scoring"] : []) },
  space: { n: "where the play may go", pull: 1.4, keys: (f, a, b, pf) => sameKind(f, pf) ? ["offside", "ground"] : [] },
  rhythm: { n: "the rhythm of play", pull: 1.2, keys: (f, a, b, pf) => sameKind(f, pf) ? ["tempo", "restart"] : [] },
  manners: { n: "what counts as rough", pull: 1.2, keys: (f, a, b, pf) => sameKind(f, pf) ? ["contact", "penalty"] : [] },
};
// Rules whose meaning depends on the kind of game only ever come from a sport of the same kind.
const KINDNAME = { inv: "invasion games", net: "net and wall games", wall: "net and wall games", str: "bat-and-ball games", tgt: "target games", cmb: "fighting sports", race: "races", jdg: "judged sports", fld: "jumps and throws" };
const LOCAL = ["contact", "carry", "offside", "ground", "tempo", "clock", "scoring", "keeper", "restart"];

// ---------- the sentence that says what it is ----------
const FRAG = {
  loco: { foot: "put everyone back on their feet", skate: "put everyone on skates", horse: "put everyone on horseback", swim: "put it in the water", wheel: "put everyone on wheels", ski: "put everyone on skis", boat: "put everyone in boats" },
  surface: { grass: "move it out onto grass", court: "move it indoors, onto a hard floor", ice: "move it onto ice", water: "put it in the water", sand: "move it onto sand", dirt: "move it onto bare earth", mat: "move it onto a mat", table: "shrink it onto a table", snow: "move it onto snow" },
  arena: { rect: "square off the ground", oval: "play it on an oval", diamond: "lay the ground out as a diamond", ring: "play it inside a ring", strip: "squeeze it onto a narrow strip", box: "wall it in", course: "let it wander over an open course", table: "shrink it onto a table" },
  object: { big: "swap in a large inflated ball", oval: "swap in an oval ball", hard: "swap in a small hard ball", hollow: "swap in a light hollow ball", shut: "swap in a shuttlecock", puck: "swap in a puck", disc: "swap in a flying disc", stone: "swap in a heavy stone", dart: "swap in a dart", weight: "swap in a heavy weight", none: "take the ball away" },
  tool: { hand: "play it with the hands", palm: "strike it with the fist", foot: "play it with the feet", stick: "give everyone a stick", racket: "give everyone a racket", bat: "give them a bat", body: "play it off the hips", blade: "give everyone a blade", bow: "give everyone a bow" },
  carry: { free: "let players run with it", bounce: "make them bounce it as they run", notravel: "make them stand still while they hold it", onetouch: "ban holding it", ground: "keep it along the ground" },
  offside: { none: "let it be passed anywhere", offside: "bring in offside", backward: "ban the forward pass", zones: "pen the players into zones" },
  ground: { dead: "stop play when it lands", once: "allow it one bounce", live: "play on when it lands", required: "make it bounce or roll" },
  contact: { none: "ban contact", incidental: "allow bumps but no holding", limited: "allow shoulder charges", full: "allow tackling" },
  scoring: { flat: "make every score worth one", tiered: "make harder scores worth more", fewest: "let the lowest total win" },
  tempo: { cont: "let it run without stopping", rally: "restart with a serve every time", innings: "have the sides take turns to attack", downs: "stop it at every tackle, with four goes to score", turns: "make them take strict turns", bouts: "break it into short bouts" },
  clock: { timed: "put it on a clock", toN: "play to a target score", fixed: "fix the number of turns", first: "let the first to finish win", decision: "leave the result to judges" },
  keeper: { y: "add a keeper", n: "do away with the keeper" },
  restart: { kickoff: "restart from the centre", faceoff: "restart with a face-off", serve: "restart with a serve", scrum: "restart with a scrum", throwin: "restart from the side", gun: "start on a signal", salute: "start with a salute" },
  penalty: { freeshot: "punish fouls with a free shot", sinbin: "add a penalty box", cards: "bring in yellow and red cards", point: "give away a point for a foul", yardage: "punish fouls in lost ground", dq: "throw out anyone who fouls" },
  officials: { referee: "hire a referee", umpire: "let umpires rule only on appeal", self: "let the players call their own fouls", judges: "sit a panel of judges at the side", tech: "let electronics decide" },
};
const GOALFRAG = {
  inv: { frame: "put a netted goal at each end", posts: "put tall posts at each end", zone: "make the end line the target", hoop: "hang a hoop at each end", hole: "dig a hole at each end", pins: "stand three pins at each end to guard", spot: "mark a spot at each end to touch down on", body: "make one player at each end the target" },
  net: { frame: "stand a netted goal behind each court", hoop: "hang a hoop behind each court", pins: "stand pins behind each court", hole: "dig a hole behind each court", body: "let a hit on the opponent count triple" },
  str: { pins: "give the striker a set of pins to guard", body: "put runners out by hitting them with the ball", frame: "give the striker a goal to guard", hoop: "give the striker a hoop to guard", hole: "give the striker a hole to guard" },
  tgt: { hole: "aim for a hole", spot: "aim to finish nearest a mark", pins: "aim at a set of pins", hoop: "send it through hoops", frame: "aim at a goal with a keeper in it", posts: "aim between tall posts", zone: "aim at a scoring zone", body: "aim at a player, who may dodge" },
  cmb: { line: "make it about forcing the other one out", spot: "make it about putting the other one on their back", body: "make it about clean hits" },
  race: { pins: "put barriers in the way", hoop: "set gates to pass through" },
  fld: { pins: "make it a bar to clear", mark: "measure it with a tape" },
};
const COURTFRAG = {
  carry: { free: "let players catch it and take three steps", bounce: "let players hold it for a moment", notravel: "let players catch it and throw it back", onetouch: "ban catching it" },
  offside: { zones: "mark off a zone where nobody may volley", none: "do away with the no-volley zone" },
  ground: { dead: "ban the bounce", once: "allow one bounce", live: "allow two bounces", required: "make everyone wait for the bounce" },
  tempo: { rally: "make every rally worth a point", innings: "let only the serving side score", turns: "pass the serve across after every point", downs: "give each side four serves in a row", cont: "let the winner of a rally serve next" },
};
const FORMFRAG = {
  inv: { ground: { dead: "hand it over whenever it touches the ground", once: "allow it one bounce", live: "play on when it hits the ground", required: "keep it on the ground at all times" }, tempo: { innings: "have the sides take turns to attack" } },
  net: COURTFRAG, wall: COURTFRAG,
  str: { ground: { dead: "make a clean catch an out", once: "make a catch after one bounce an out", live: "let a catch count for nothing", required: "make every hit bounce first" }, contact: { none: "ban contact", incidental: "ban blocking the runners", limited: "allow a shoulder on the runners", full: "let fielders block the runners" }, tempo: { downs: "give each striker four deliveries", innings: "let each striker bat until out" } },
  tgt: { ground: { dead: "make it arrive through the air", once: "allow it one bounce on the way", live: "play it from wherever it stops", required: "keep it rolling along the ground" }, contact: { none: "leave the other side's shots alone", full: "let players knock each other's shots away" }, scoring: { flat: "make every one count the same", tiered: "score more for getting closer", fewest: "let the fewest attempts win" }, restart: {}, carry: {} },
  cmb: { ground: { dead: "make touching the ground a loss", once: "give a fallen fighter a count of ten", live: "carry on after a fall" }, contact: { none: "allow touches only", incidental: "make fighters pull their blows", limited: "allow throws but not blows", full: "make it full contact" }, tool: { hand: "allow open-hand touches only", palm: "allow punches", foot: "allow kicks", stick: "hand each fighter a stick", body: "allow only grips and throws", blade: "hand each fighter a blade" }, carry: {} },
  race: { surface: { court: "take it onto the road" }, ground: { dead: "end the race of anyone who falls", once: "forgive one fall", live: "let anyone who falls get up and carry on" }, contact: { none: "ban contact", incidental: "allow a little jostling", limited: "allow shouldering for position", full: "allow blocking and bumping" }, offside: { zones: "give everyone a lane", none: "take away the lanes" }, scoring: { flat: "", tiered: "give points for places over several heats", fewest: "add up several heats and let the lowest total win" }, carry: { free: "make them carry it", bounce: "make them bounce it as they go", notravel: "make them balance it", onetouch: "make them keep it up in the air", ground: "make them dribble it along the ground" }, restart: {}, clock: {} },
  jdg: { ground: { dead: "end the routine at the first fall", once: "forgive one fall", live: "let a fall pass" }, contact: {}, carry: { free: "make them carry it", bounce: "make them keep bouncing it", notravel: "make them balance it", onetouch: "make them keep it up in the air", ground: "make them keep it rolling" } },
  fld: { ground: { dead: "measure to the first mark", once: "measure to the first mark, bounce or no bounce", live: "measure to where it stops", required: "make it land inside a marked sector" }, contact: {}, carry: { free: "allow a run-up", bounce: "make them spin before letting go", notravel: "make them do it from a standstill", onetouch: "make them push it instead of throwing it", ground: "make them roll it instead of throwing it" } },
};
const NUMS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
function frag(S, k, was) {
  const g = S.genes, v = g[k].v, f = g.form.v;
  if (k === "team") return (was > v ? "cut the sides to " : "raise the sides to ") + NUMS[v];
  if (k === "target") return (GOALFRAG[f] || {})[v] || "";
  if (k === "loco" && v === "skate") return g.surface.v === "court" ? "put everyone on roller skates" : "put everyone on ice skates";
  if (k === "scoring" && f === "tgt" && v === "tiered") { const t = g.target.v; return t === "pins" ? "give a bonus for clearing them all at once" : ["hole", "hoop", "frame", "posts", "body"].includes(t) ? "count every one that goes in" : "score more for getting closer"; }
  const F = (FORMFRAG[f] || {})[k];
  if (k === "object" && v !== "none" && ["race", "jdg", "fld"].includes(f)) return "give everyone " + WORDS.objLong[v];
  if (k === "tool" && f === "fld") return { bow: "shoot it from a launcher", stick: "sling it from a stick", hand: "throw it by hand" }[v] || "";
  if (F) return F[v] != null ? F[v] : k in { surface: 1, tempo: 1, contact: 1, scoring: 1, offside: 1 } ? (FRAG[k][v] || "") : "";
  return (FRAG[k] || {})[v] || "";
}
const joinAnd = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
// What a borrowed idea amounts to, in a few words: only the parts that differ from the parent.
function ideaText(S, add) {
  const ch = add.changed, g = k => S.genes[k].v;
  if (add.idea === "ground") {
    if (ch.includes("loco") && !(g("loco") === "foot")) { const t = [frag(S, "loco")]; if (ch.includes("arena") && ["box", "ring", "strip"].includes(g("arena"))) t.push(FRAG.arena[g("arena")]); return joinAnd(t); }
    const t = []; if (ch.includes("surface")) t.push(frag(S, "surface")); if (ch.includes("arena") && (!t.length || ["box", "ring"].includes(g("arena")))) t.push(FRAG.arena[g("arena")]);
    return joinAnd(t) || frag(S, "loco");
  }
  if (add.idea === "gear") { const t = []; if (ch.includes("object")) t.push(frag(S, "object")); if (ch.includes("tool") && !(t.length && ["race", "jdg", "fld"].includes(g("form")))) t.push(frag(S, "tool")); if (t.length < 2 && (ch.includes("carry") || (ch.includes("object") && ["race", "jdg"].includes(g("form"))))) t.push(frag(S, "carry")); return joinAnd(t.filter(Boolean).slice(0, 2)); }
  return joinAnd(ch.map(k => frag(S, k)).filter(Boolean).slice(0, 2));
}

const spoken = id => { const n = SPORT[id].name.toLowerCase().replace(/^(american|australian|mesoamerican|basque|gaelic)/, w => cap1(w)); return (/^(Mesoamerican|discus|hurdles|javelin|shot put|marathon|decathlon|high jump|long jump|triple jump|pole vault|hammer throw|caber toss|modern pentathlon)/.test(n) ? "the " : "") + n; };

// ---------- names ----------
// Real sports are named for the thing that sets them apart (ice hockey, netball, table tennis), for a place (rugby, badminton),
// for a number (fives), for what you do (curling, hurling) or for the noise (squash).
const SHORT = { folk: "football", soccer: "soccer", rugbyu: "rugby", rugbyl: "rugby", gridiron: "gridiron", aussie: "footy", gaelic: "football", waterpolo: "polo", icehockey: "hockey", fieldhockey: "hockey", beachvolley: "volleyball", realtennis: "tennis", tabletennis: "tennis", takraw: "takraw", pelota: "pelota", tenpin: "bowling", hammer: "hammer", marathon: "marathon", racewalk: "walking", crosscountry: "harriers", decathlon: "decathlon", caber: "caber", weightlifting: "lifting", alpine: "slalom", xcski: "skiing", skijump: "ski flying", biathlon: "biathlon", pentathlon: "pentathlon", sprint: "sprint", hurdles: "hurdles", horseracing: "derby", cycling: "cycling", speedskating: "skating", figureskating: "dancing", gymnastics: "gymnastics", rhythmic: "ribbons", ulama: "ulama", swimming: "swimming", rowing: "regatta", archery: "archery" };
const shortName = id => SHORT[id] || SPORT[id].name.toLowerCase();
const REALNAMES = new Set(("soccer football rugby hockey ice hockey|field hockey|roller hockey|street hockey|water polo|beach volleyball|beach soccer|beach handball|beach tennis|beach rugby|snow volleyball|table tennis|handball|netball|basketball|volleyball|kickball|stickball|dodgeball|paddleball|racquetball|softball|hardball|baseball|wiffleball|wallball|goalball|footgolf|disc golf|bossaball|pickleball|wheelball|tagball|touch rugby|tag rugby|rugby sevens|lawn tennis|lawn bowls|lawn bowling|wheelchair rugby|wheelchair tennis|wheelchair basketball|cycle polo|bike polo|cycle ball|water volleyball|water basketball|ski racing|ice racing|cyclo-cross|roller derby|box lacrosse|indoor cricket|indoor hockey|indoor soccer|table football|table hockey|ski slalom|snow rugby|snow polo|horse polo|water skiing|sand boxing|fistball|tchoukball|korfball|cornhole|skittles|skeleton|curling|hurling|bowling|fencing|rowing|swimming|cage soccer|street soccer|beach polo|snow golf|ski joring|water skiing|wheelchair curling|table curling|shuffleboard|air hockey|ringball|pushball|punchball|corkball|speedball|slamball|streetball|broomball|floorball|paintball|teqball|footvolley|footbag|swingball|rollerball|mini golf|roller skating|ice skating|field archery|horseback archery|mounted archery|ice cross|ice cricket|ice golf|bat and trap|hand tennis|paddle tennis|platform tennis|soft tennis|road tennis|court tennis|jai alai|box cricket|field lacrosse|field handball|court handball|gym hockey|fast pitch|target archery|field target").split("|").concat(SPORTS.map(s => s.name.toLowerCase())));
const MODS = {
  loco: { skate: ["Ice", "Skate", "Rink"], horse: ["Horseback", "Saddle", "Mounted"], swim: ["Water", "Pool", "Splash"], wheel: ["Wheel", "Cycle", "Spoke"], ski: ["Ski", "Snow", "Nordic"], boat: ["Boat", "River", "Oar"], foot: ["Dry-land", "Barefoot"] },
  surface: { grass: ["Lawn", "Meadow", "Field"], court: ["Gym", "Court", "Parlour"], ice: ["Ice", "Rink"], water: ["Water", "Pool"], sand: ["Beach", "Dune", "Sand"], dirt: ["Clay", "Dust", "Yard"], mat: ["Mat"], table: ["Table", "Tavern", "Parlour"], snow: ["Snow", "Winter"] },
  arena: { box: ["Wall", "Cage"], ring: ["Ring", "Circle"], strip: ["Alley", "Lane"], oval: ["Oval"], course: ["Open"], rect: ["Square"], diamond: ["Diamond"], table: ["Table"] },
  tool: { hand: ["Toss", "Hand"], palm: ["Fist", "Slap", "Palm"], foot: ["Boot", "Kick", "Toe"], stick: ["Stick", "Hook", "Mallet"], racket: ["Paddle", "Racket"], bat: ["Bat", "Club"], body: ["Hip", "Bump"], blade: ["Blade"], bow: ["Bow"] },
  object: { big: ["Bladder", "Big-ball"], oval: ["Egg", "Oval"], hard: ["Hard", "Cork"], hollow: ["Bounce", "Light"], shut: ["Shuttle", "Feather"], puck: ["Puck"], disc: ["Disc", "Saucer"], stone: ["Stone", "Boulder"], dart: ["Dart", "Arrow"], weight: ["Iron", "Heavy"], none: ["Empty-hand"] },
  target: { hoop: ["Hoop", "Ring", "Basket"], posts: ["Post", "Upright"], pins: ["Skittle", "Pin", "Wicket"], hole: ["Cup", "Pocket", "Hole"], frame: ["Goal", "Net"], spot: ["Mark", "Jack"], zone: ["Line", "Touch-line"], body: ["Tag", "Target"], floor: ["Floor"], line: ["Ring-out"], mark: ["Distance"] },
  contact: { full: ["Tackle", "Rough", "Scrum"], none: ["Gentle", "Parlour"], limited: ["Shoulder", "Barge"], incidental: ["Polite"] },
  offside: { backward: ["Backpass"], zones: ["Zone", "Pen"], offside: ["Offside"], none: ["Free"] }, carry: { free: ["Carry", "Running"], bounce: ["Bounce", "Dribble"], notravel: ["Statue", "Standing"], onetouch: ["Volley", "One-touch"], ground: ["Rolling", "Low"] },
  tempo: { downs: ["Four-down"], innings: ["Innings"], rally: ["Service"], cont: ["Flowing"], turns: ["Turnabout"], bouts: ["Quick"] }, ground: { dead: ["Airborne"], once: ["One-bounce"], live: ["Rolling"], required: ["Bounce"] },
};
const DOING = { hand: ["Slinging", "Lobbing", "Heaving", "Chucking", "Flinging", "Hoying"], palm: ["Slapping", "Cuffing", "Batting", "Paddling"], foot: ["Booting", "Toeing", "Punting", "Hoofing"], stick: ["Clouting", "Clacking", "Sweeping", "Scooping"], racket: ["Plocking", "Swatting", "Flicking"], bat: ["Clubbing", "Slogging", "Walloping"], body: ["Hipping", "Bumping", "Barging", "Shunting"], blade: ["Pinking", "Prodding", "Poking"], bow: ["Loosing", "Twanging"] };
const GOING = { skate: "Gliding", swim: "Plunging", horse: "Galloping", wheel: "Spinning", ski: "Schussing", boat: "Pulling" };
const NOISE = { big: ["Whump", "Boomph", "Thud"], oval: ["Whump", "Flump"], hard: ["Thwock", "Clack", "Skelp"], hollow: ["Plonk", "Pock", "Boink"], shut: ["Flit", "Whisk"], puck: ["Skirr", "Clack"], disc: ["Whirr", "Swish"], stone: ["Rumble", "Skirl"], dart: ["Thock", "Zip"], weight: ["Clang", "Thump"], none: ["Oof", "Huff", "Scuffle"] };
const PLURAL = { 3: "Threes", 4: "Fours", 5: "Fives", 6: "Sixes", 7: "Sevens", 8: "Eights", 9: "Nines", 10: "Tens", 12: "Twelves", 13: "Thirteens" };
const NOTATOWN = /everywhere|Europe|United States|Soviet|Marathon to|country|England|Scotland|Ireland|Wales|France|Spain|Finland|Sweden|Norway|Canada|Japan|China|India|Persia|Greece|Germany|Mexico|America|Asia|Hawaii|River|Highlands/i;
const homeTown = id => { const p = SPORT[id].place.split(/[;,]/)[0].trim(); return p.length > 11 || NOTATOWN.test(p) ? null : p.replace(/ School$/, ""); };
function nameIt(S, R) {
  const g = k => S.genes[k].v, one = a => a[Math.floor(R() * a.length)], base = shortName(S.base);
  // the traits that set it apart, the biggest idea first
  const keyOf = add => { const c = add.changed, pick = ks => ks.find(k => c.includes(k) && MODS[k] && MODS[k][g(k)] && !(k === "loco" && g(k) === "foot")); return pick(["loco", "surface", "arena", "target", "tool", "object", "contact", "offside", "carry", "tempo", "ground"]) || null; };
  const marks = S.adds.map(keyOf).filter(Boolean), mod = k => k === "offside" && g("form") === "race" ? (g(k) === "zones" ? "Lane" : "Pack") : one(MODS[k][g(k)]);
  const objW = { puck: "puck", disc: "disc", shut: "shuttle", stone: "stone", dart: "dart", weight: "weight", none: "" }[g("object")]; const thing = objW == null ? "ball" : objW;
  const glue = (a, b) => { const j = a.includes("-") || a.length > 7 || b.length > 6 ? cap1(a) + " " + b : cap1(a) + b; return REALNAMES.has(j.toLowerCase()) ? null : j; };
  for (let i = 0; i < 30; i++) {
    const r = R(), k0 = marks.length ? marks[0] : null, k1 = marks[1]; let n = null;
    if (r < 0.4 && k0) n = mod(k0) + " " + base;
    else if (r < 0.62 && thing && k0) { const kk = ["target", "tool", "contact", "arena", "loco"].find(k => marks.includes(k)) || k0; n = kk === "object" ? null : glue(mod(kk), thing); if (n && k1 && k0 !== kk && R() < 0.4) n = mod(k0) + " " + n.toLowerCase(); }
    else if (r < 0.72 && PLURAL[g("team")]) n = (k0 ? mod(k0) : "Old") + " " + PLURAL[g("team")].toLowerCase();
    else if (r < 0.84) n = GOING[g("loco")] && marks.includes("loco") && R() < 0.5 ? GOING[g("loco")] : g("object") !== "none" || g("form") === "cmb" ? one(DOING[g("tool")] || ["Playing"]) : k0 ? mod(k0) + " " + base : null;
    else if (r < 0.94 && g("form") !== "race") { const t = homeTown(R() < 0.6 || !S.adds.length ? S.base : S.adds[0].from); const gl = thing && k0 && k0 !== "object" && R() < 0.5 ? glue(mod(k0), thing) : null; if (t) n = t + " " + (gl ? gl.toLowerCase() : base); }
    else n = one(NOISE[g("object")]);
    if (!n) continue; const l = n.toLowerCase(), w = l.split(/[ -]/);
    if (REALNAMES.has(l) || w.some((x, q) => w.indexOf(x) !== q) || (w.length > 1 && w[1].startsWith(w[0].slice(0, 4)))) continue;
    return n;
  }
  return (marks[0] ? mod(marks[0]) : "New") + " " + base;
}

// ---------- making one ----------
// ordered round the colour wheel, so two picks several steps apart never look alike
const PALETTE = [["#c8362b", "#f4efe2"], ["#d9622b", "#1c2a3a"], ["#8c1f3f", "#9fd0e8"], ["#e2a21f", "#1c2a3a"], ["#f4efe2", "#c8362b"], ["#3c4b2a", "#d9622b"], ["#1d7a4c", "#f2d24b"], ["#0f7d86", "#f4efe2"], ["#6fb3d9", "#1c2a3a"], ["#1f4e8c", "#f4efe2"], ["#5a3b8c", "#f4efe2"], ["#111418", "#e2a21f"]];
const PATTERNS = ["plain", "hoops", "stripes", "sash", "plain", "halves"];
// Which pieces of kit come along with an idea.
const KITWITH = { ground: ["feet"], gear: ["hands"], goal: [], space: [], rhythm: [], manners: ["armor", "head"] };

// Ideas already used by the versions before this one at the same spot (in runs of twelve), so "another version" is another idea.
const MEMO = new Map();
const sigOf = (genes, a) => a.idea + ":" + a.changed.filter(k => k !== "arena" || a.changed.length === 1).map(k => genes[k].v).join("/");
function usedBefore(reroll, args) {
  if (!(reroll % 12)) return [];
  const [px, py, pos, cfg, rec, era] = args, key = [px, py, reroll, cfg.pool, cfg.k, cfg.pull, cfg.sharp, cfg.kit, cfg.lineage, era && era.year, rec && rec.map(t => t.id + t.w.toFixed(3)).join()].join("|");
  if (!MEMO.has(key)) { const S = generate(px, py, reroll - 1, pos, cfg, null, rec, era); if (MEMO.size > 400) MEMO.clear(); MEMO.set(key, S.used.concat(S.adds.map(a => a.sig))); }
  return MEMO.get(key);
}

// era (optional): { year, genes(id) -> that sport's genes in that year, note(id, gene) -> why it differed, pop(id) -> weight }
function generate(px, py, reroll, pos, cfg, overrides, recipeIn, era) {
  const GG = era ? era.genes : (id => SPORT[id].g), NOTE = era ? era.note : (() => null);
  // each further version at the same spot may look a little further afield
  const reach = reroll % 12 ? Object.assign({}, cfg, { k: cfg.k + Math.min(6, reroll % 12) }) : cfg;
  let recipe = recipeIn || blendAt(px, py, pos, reach, era && era.pop), pin = null;
  const seed = hashStr(px.toFixed(3) + "," + py.toFixed(3) + "," + reroll), R = mulberry32(seed);
  let pure = recipe.length === 1 || recipe[0].w > 0.93;
  // standing on a real sport, the first thing you get is that sport; ask for another version and it starts borrowing
  if (pure && reroll > 0) {
    pin = recipe[0].id; const q = pos[pin], nb = blendAt(q[0], q[1], pos, Object.assign({}, reach, { k: reach.k + 4, pool: Math.max(cfg.pool == null ? POOL0 : cfg.pool, 0.35) }), id => id === pin ? 0 : era ? era.pop(id) : SPORT[id].pop);
    if (nb.length) { pure = false; recipe = [{ id: pin, w: 0.6 }].concat(nb.map(t => ({ id: t.id, w: t.w * 0.4 }))); }
  }
  const votes = formVotes(recipe, GG);
  const draw = arr => { const t = arr.reduce((a, o) => a + o.p, 0); let r = R() * t; for (const o of arr) { r -= o.p; if (r <= 0) return o; } return arr[arr.length - 1]; };

  function attempt() {
    const form = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
    const base = pure || pin ? recipe[0].id : draw(recipe.filter(t => GG(t.id).form === form).map(t => ({ id: t.id, p: t.w }))).id;
    const B = GG(base), f = B.form, genes = {}, adds = [], fixed = {};
    GENES.forEach(G => genes[G.k] = { v: norm(f, G.k, B[G.k]), donor: base, role: "base", hist: NOTE(base, G.k) });
    const from = (P, k) => norm(f, k, P[k]);
    const live = () => expressed({ genes });
    if (!pure) {
      const count = R() < (recipe.length > 8 ? 0.7 : 0.4) ? 2 : 1;
      for (let n = 0; n < count; n++) {
        const opts = [], E = live();
        recipe.forEach(t => { if (t.id === base) return; const P = GG(t.id); for (const id in IDEAS) {
          if (adds.some(a => a.idea === id)) continue;
          const ks = IDEAS[id].keys(f, plain(genes), P, P.form).filter(k => !fixed[k] && from(P, k) !== genes[k].v && (E.has(k) || (k === "carry" && !E.has("tool")))); if (!ks.length) continue;
          // the parts people would notice count for most
          const big = ks.some(k => ["loco", "object", "target", "tool"].includes(k)) || (ks.includes("surface") && ["ice", "water", "sand", "snow", "table"].includes(P.surface)) || (ks.includes("arena") && ["box", "ring"].includes(P.arena)) || (ks.includes("contact") && [P.contact, genes.contact.v].includes("full"));
          opts.push({ idea: id, from: t.id, ks, big, p: Math.pow(t.w, 0.8) * IDEAS[id].pull * (big ? 1 : 0.12) * (n ? (id === "ground" || id === "gear" ? 0.7 : 1.4) : 1) });
        } });
        if (!opts.length) break;
        const o = draw(opts), P = GG(o.from);
        o.ks.forEach(k => { genes[k] = { v: from(P, k), donor: o.from, role: "borrow", hist: NOTE(o.from, k) }; fixed[k] = 1; });
        KITWITH[o.idea].concat(o.idea === "ground" && P.loco !== "foot" && P.loco !== "wheel" ? ["bottom"] : [], o.idea === "ground" && ["ski", "swim"].includes(P.loco) ? ["top"] : [], o.idea === "ground" && ["horse", "wheel", "swim"].includes(P.loco) ? ["head"] : []).forEach(k => { if (genes[k].v !== P[k]) genes[k] = { v: P[k], donor: o.from, role: "borrow", hist: NOTE(o.from, k) }; });
        adds.push({ idea: o.idea, from: o.from, keys: o.ks, big: o.big });
      }
    }
    // the rest adjusts: at most two rules move, and only where most real sports with the borrowed idea do it that way
    const follows = [], was = {};
    if (adds.length) {
      const bk = Object.keys(fixed), E0 = live();
      if (E0.has("team")) {
        const n = genes.team.v, s = genes.surface.v, l = genes.loco.v, sm = fixed.loco || fixed.surface; let m = n;
        if (sm && n > 5) { if (l === "horse") m = Math.min(n, 5); else if (l === "swim" || l === "skate" || l === "wheel" || l === "ski") m = Math.min(n, 7); else if (s === "sand") m = Math.max(4, Math.round(n * 0.5)); else if (s === "court" && n > 7) m = 6; }
        if (fixed.arena && genes.arena.v === "box" && f === "inv") m = Math.min(m, 6);
        if (m !== n) { was.team = n; genes.team = { v: m, donor: base, role: "follow", why: s === "sand" ? "Sand is hard work, so the sides shrank." : l === "horse" ? "Horses need room, so the sides shrank." : l === "swim" ? "Swimmers tire quickly, so the sides shrank." : s === "court" ? "A hall is smaller than a field, so the sides shrank." : "At that speed there is less room, so the sides shrank." }; follows.push("team"); }
      }
      const boost = {}; bk.forEach(k => boost[k] = 4);
      const moves = [];
      CORE.forEach(G => {
        const k = G.k; if (G.num || k === "form" || fixed[k] || ["surface", "loco", "arena", "object", "tool", "target"].includes(k) || !E0.has(k)) return;
        const g = plain(genes), now = fits(g, k, g[k], boost), seen = {};
        recipe.concat(adds.map(a => ({ id: a.from }))).forEach(t => {
          const P = GG(t.id), v = from(P, k); if (v === g[k] || seen[v] || (LOCAL.includes(k) && !sameKind(P.form, f)) || (k === "keeper" && v === "n" && g.target === "frame")) return; seen[v] = 1;
          const gain = fits(g, k, v, boost) - now; if (gain < 0.12) return;
          const by = bk.filter(j => !["penalty", "restart"].includes(j) && !(j === "scoring" && f === "race")).map(j => ({ j, d: goesWith(k, v, j, traitOf(g, j)) - goesWith(k, g[k], j, traitOf(g, j)), n: howMany(k, v, j, traitOf(g, j), LOCAL.includes(k) ? f : null) })).filter(o => o.d > 0 && o.n[0] >= 2 && o.n[0] / o.n[1] >= 0.6).sort((a, b) => b.d - a.d)[0];
          if (by && frag({ genes: Object.assign({}, genes, { [k]: { v } }) }, k, g[k])) moves.push({ k, v, id: t.id, gain: gain * G.w, by });
        });
      });
      moves.sort((a, b) => b.gain - a.gain); const did = {};
      for (const m of moves) { if (did[m.k] || Object.keys(did).length >= 2) continue; did[m.k] = 1; was[m.k] = genes[m.k].v;
        genes[m.k] = { v: m.v, donor: m.id, role: "follow", because: m.by.j, why: `${m.by.n[1] === 2 ? "Both" : m.by.n[0] === m.by.n[1] ? "All " + (NUMS[m.by.n[1]] || m.by.n[1]) : cap1(NUMS[m.by.n[0]] || String(m.by.n[0])) + " of the " + (NUMS[m.by.n[1]] || m.by.n[1])} real ${LOCAL.includes(m.k) ? KINDNAME[f] : "sports"} ${WITH[m.by.j] ? WITH[m.by.j](genes[m.by.j].v, f) : "like this"} do it this way.`, hist: NOTE(m.id, m.k) }; follows.push(m.k); }
    }
    let patches = amend(genes, [{ id: base, w: 1 }].concat(recipe.filter(t => t.id !== base)), GG);
    if (pure) { patches.forEach(p => genes[p.k] = { v: genes[p.k].v, donor: base, role: "base", hist: NOTE(base, p.k) }); patches = []; }
    const E = live();
    adds.forEach(a => { a.changed = a.keys.filter(k => genes[k].role === "borrow" && genes[k].v !== norm(f, k, B[k]) && E.has(k)); a.text = a.changed.length ? ideaText({ genes }, a) : ""; });
    return { base, f, genes, adds, follows: follows.filter(k => genes[k].role === "follow" && genes[k].v !== norm(f, k, B[k]) && E.has(k)), was, patches, E, B };
  }

  const used = usedBefore(reroll, [px, py, pos, cfg, recipeIn, era]);
  // Keep the first draw that hangs together about as well as real sports do and is not simply one of them.
  let best = null;
  for (let i = 0; i < (pure ? 1 : recipe.length > 20 ? 12 : 24); i++) {
    const c = attempt(), g = plain(c.genes); c.harm = harmony(g, c.E); { const n = c.adds.length; c.adds = c.adds.filter(a => a.text); c.lost = n - c.adds.length; c.adds.forEach(a => a.sig = sigOf(c.genes, a)); }
    c.near = Math.min(...SPORTS.filter(s => s.g.form === c.f).map(s => CORE.reduce((a, G) => a + (c.E.has(G.k) && !G.num && s.g[G.k] !== g[G.k] ? 1 : 0), 0)));
    c.score = c.harm - (c.adds.length ? 0 : 1) - (c.near < 2 ? 0.5 : 0) - 0.06 * c.patches.length - 0.3 * c.lost - (c.adds.some(a => a.big) ? 0 : 0.3) - (c.adds.length ? 0.7 * c.adds.filter(a => used.includes(a.sig)).length / c.adds.length : 0);
    if (!best || c.score > best.score) best = c;
    if (c.score > 0.42) break;
  }
  const { base, genes, adds, follows, patches, was } = best;
  const S = { px, py, reroll, seed, used, recipe, base, adds, follows, was, pure, genes, patches, votes, year: era ? era.year : null };
  S.name = adds.length ? nameIt(S, R) : pure ? SPORT[base].name : "Nearly " + SPORT[base].name.toLowerCase();
  // the pitch: take this, do that
  S.spoken = spoken(base);
  if (!adds.length) S.pitch = "";
  else {
    const bits = []; adds.forEach(a => { const t = a.text; const b = bits.find(b => b.from === a.from); if (b) { b.t = b.t.split(" and ").slice(0, 2).join(" and ") + ", and " + t.split(" and ")[0]; } else bits.push({ t, from: a.from }); });
    S.bits = bits;
    S.pitch = `Take ${spoken(base)}. ` + bits.map(b => cap1(b.t) + ", like " + spoken(b.from) + ".").join(" ");
    // changes forced by physics count too, such as mallets for riders who cannot reach the ground
    const forced = patches.filter(p => GENE[p.k].group === "core" && best.E.has(p.k)), f2 = [...new Set(forced.map(p => frag(S, p.k, p.from)).concat(follows.map(k => frag(S, k, was[k]))))].filter(Boolean).slice(0, 3); S.then = joinAnd(f2); if (f2.length) S.pitch += " Then, to make it work, " + joinAnd(f2) + ".";
  }
  // rules set by hand go on last, so changing one never swaps the sport underneath it
  S.mine = [];
  if (overrides) {
    for (const k in overrides) if (genes[k]) { const v = GENE[k].num ? +overrides[k] : overrides[k]; if (genes[k].v !== v) S.mine.push(k); genes[k] = { v, donor: "you", role: "you" }; }
    // a reason that no longer holds is dropped with the rule that gave it
    if (S.mine.length) { for (const k in genes) if (genes[k].role === "follow" && S.mine.includes(genes[k].because)) genes[k].why = ""; S.patches = patches.concat(amend(genes, [{ id: base, w: 1 }].concat(recipe.filter(t => t.id !== base)), GG)); if (pure) S.name = "House-rules " + SPORT[base].name.toLowerCase(); }
  }
  const ci = Math.floor(R() * PALETTE.length), cj = (ci + 3 + Math.floor(R() * 6)) % PALETTE.length;
  const look = S.look = { home: PALETTE[ci], away: PALETTE[cj], pat: [PATTERNS[Math.floor(R() * PATTERNS.length)], PATTERNS[Math.floor(R() * PATTERNS.length)]], skin: ["#f0c9a4", "#c98f62", "#8d5a3b", "#e6b48a", "#6d4630", "#f3d6bb"] };
  const cg = genes.colors.v;
  if (cg === "whites") { look.home = ["#f4f1e6", look.home[0]]; look.away = ["#f4f1e6", look.away[0]]; look.pat = ["plain", "plain"]; }
  if (cg === "corners") { look.home = ["#c8362b", "#f4efe2"]; look.away = ["#1f4e8c", "#f4efe2"]; look.pat = ["plain", "plain"]; }
  if (cg === "silks") look.pat = ["diamonds", "hoops"];
  return S;
}
// "Five of the seven real sports ___ do it this way."
const WITH = {
  surface: v => ({ grass: "on grass", court: "on a hard floor", ice: "on ice", water: "in water", sand: "on sand", dirt: "on bare earth", mat: "on mats", table: "on tables", snow: "on snow" }[v]),
  loco: v => ({ foot: "on foot", skate: "on skates", horse: "on horseback", swim: "in water", wheel: "on wheels", ski: "on skis", boat: "in boats" }[v]),
  arena: v => ({ rect: "on a rectangle", oval: "on an oval", diamond: "on a diamond", ring: "in a ring", strip: "on a strip", box: "with walls in play", course: "on an open course", table: "on tables" }[v]),
  object: v => "with " + ({ big: "a big inflated ball", oval: "an oval ball", hard: "a small hard ball", hollow: "a light hollow ball", shut: "a shuttlecock", puck: "a puck", disc: "a disc", stone: "a heavy stone", dart: "a dart or arrow", weight: "a heavy weight", none: "no ball" }[v]),
  tool: v => ({ hand: "played with the hands", palm: "played with the fist or palm", foot: "played with the feet", stick: "played with a stick", racket: "played with a racket", bat: "played with a bat", body: "played off the hips and body", blade: "played with a blade", bow: "played with a bow" }[v]),
  target: v => "scored " + ({ frame: "in a netted goal", posts: "between posts", zone: "over a line", hoop: "through a hoop", hole: "in a hole", pins: "against pins or barriers", spot: "on a mark", floor: "on the opponent's floor", body: "on the opponent's body", line: "at a line", mark: "by distance or height" }[v]),
  carry: v => ({ free: "where you may run with it", bounce: "where you bounce it as you run", notravel: "where you may not run with it", onetouch: "where you may not hold it", ground: "where it stays on the ground" }[v]),
  contact: v => ({ none: "without contact", incidental: "with only incidental contact", limited: "with shoulder charges", full: "with tackling" }[v]),
  offside: (v, f) => f === "race" ? (v === "zones" ? "run in lanes" : "without lanes") : ({ none: "where you may pass anywhere", offside: "with offside", backward: "with no forward pass", zones: "with zones" }[v]),
  ground: v => ({ dead: "where a landed ball is dead", once: "that allow one bounce", live: "that play on when it lands", required: "where it must bounce or roll" }[v]),
  tempo: v => ({ cont: "that run without stopping", rally: "played in rallies", innings: "played in innings", downs: "played in downs", turns: "played in turns", bouts: "played in bouts" }[v]),
  scoring: v => ({ flat: "where every score is one", tiered: "where scores vary in worth", fewest: "where the lowest total wins" }[v]),
  restart: v => "with that restart", penalty: v => "with that punishment",
};
