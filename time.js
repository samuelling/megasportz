// MEGAsportz time: when each sport existed, and how its own rules and kit changed.
// A real sport is not one thing. Wind the clock back and basketball loses its dribble,
// soccer loses its forward pass, and the referee gets his bow tie back.
"use strict";

const NOW = 2026;

// When each sport was being played, if not simply "from its year in data.js onward".
const EXIST = {
  sprint: [[-776, 393], [1800, 9999]],        // the stadion race until the Games ended; then pedestrianism and the modern revival
  boxing: [[-688, 393], [1681, 9999]],        // Olympic boxing; then English prize-fighting (first newspaper report 1681)
  cuju: [[-200, 1700], [2004, 9999]],         // faded under the Ming and Qing; revived as a heritage display
  lacrosse: [[1100, 9999]],                   // played by Haudenosaunee and other nations centuries before Beers' rules
  takraw: [[1450, 9999]],                     // sepak raga is described in 15th-century Malacca
  handball: [[1898, 9999]],                   // Danish rules of 1898
  longjump: [[-708, 393], [1850, 9999]],      // the pentathlon's jump; then 19th-century school and university sports
  discus: [[-708, 393], [1870, 9999]],        // the pentathlon's throw; revived in Greece and Germany before 1896
  javelin: [[-708, 393], [1870, 9999]],       // the pentathlon's throw; revived by Swedes and Finns
};
function existsAt(id, Y) { const iv = EXIST[id] || [[SPORT[id].year, 9999]]; return iv.some(r => Y >= r[0] && Y <= r[1]); }
function startOf(id) { return (EXIST[id] || [[SPORT[id].year]])[0][0]; }

// Changes that hit many sports at once: [gene, modern value, in force from, earlier value, note]
const HIST_GENERIC = [
  ["offkit", "stripes", 1921, "bowtie", "The striped shirt only appeared in 1921. Before that, officials usually wore a white shirt, dark trousers and a black bow tie, and were regularly mistaken for players."],
  ["penalty", "cards", 1970, "dq", "Yellow and red cards arrived at the 1970 World Cup. Before that a referee cautioned or sent a player off by word of mouth, and nobody in the crowd could be sure which."],
  ["officials", "tech", 1960, "judges", "Before electronic timing and scoring spread in the mid-20th century, judges with stopwatches and their own eyes decided."],
];

// Sport by sport: [in force from, gene, earlier value, note]. The earlier value applies before that year.
const HIST = {
  highjump: [
    [1965, "surface", "sand", "Until foam landing pits spread in the 1960s, high jumpers came down on sawdust, sand or wood chips, so everyone had to land on their feet or hands. The back-first flop was possible but unsurvivable."],
  ],
  pentathlon: [
    [2025, "loco", "horse", "Until Paris 2024 the third event was show jumping on a horse drawn by lot, with twenty minutes to get acquainted. It was replaced by an obstacle course."],
  ],
  soccer: [
    [1866, "offside", "backward", "The first Football Association laws (1863) put out of play any attacker ahead of the ball, exactly as in rugby: the ball went forward by dribbling or kicking, never by passing. The three-defender rule of 1866 changed that."],
    [1871, "keeper", "n", "The laws did not name a goalkeeper until 1871."],
    [1874, "armor", "none", "No shin guards until Sam Widdowson strapped cut-down cricket pads over his stockings in 1874."],
    [1891, "officials", "umpire", "Until 1891 each side brought its own umpire, and the referee stood off the pitch to settle their arguments."],
  ],
  rugbyu: [
    [1877, "team", 20, "Rugby was twenty a side until the late 1870s; the first fifteen-a-side international was played in 1877."],
    [1886, "scoring", "flat", "In early rugby a try was worth nothing in itself. It earned a try at goal, and matches were decided on goals."],
  ],
  rugbyl: [
    [1906, "team", 15, "The Northern Union played fifteen a side until 1906, when it cut to thirteen and invented the play-the-ball."],
    [1966, "tempo", "cont", "Until the four-tackle rule of 1966, a side could keep the ball indefinitely as long as it did not lose it."],
  ],
  gridiron: [
    [1882, "tempo", "cont", "For its first two seasons the scrimmage had no downs, and teams learned they could keep the ball for an entire half."],
    [1893, "head", "none", "Heads were bare until the first leather harnesses in the 1890s."],
    [1906, "offside", "backward", "Until 1906 the forward pass was illegal, as in rugby."],
    [1940, "head", "soft", "Leather helmets until the first plastic shells around 1940, and not compulsory in the NFL until 1943."],
    [1955, "head", "helmet", "Plastic helmets with no face mask until the mid-1950s, when the NFL began recommending one."],
  ],
  aussie: [[1899, "team", 20, "Twenty a side until the VFL cut it to eighteen in 1899."]],
  basketball: [
    [1897, "team", 9, "Naismith's rules never fixed a number. His first game was nine a side because he had eighteen students; five became standard around 1897."],
    [1901, "carry", "notravel", "Naismith's 1891 rules had no dribble at all: you threw the ball from where you caught it. Bouncing it to yourself appeared around 1897 and was written into the rules in 1901."],
    [1937, "restart", "faceoff", "Until 1937 every basket was followed by a jump ball at centre court."],
    [1979, "scoring", "flat", "Every basket counted two until the NBA adopted the three-point line in 1979."],
  ],
  netball: [[1901, "carry", "notravel", ""]],
  volleyball: [[1999, "tempo", "innings", "Until 1999 only the serving side could score. Win a rally as the receivers and all you won was the serve."]],
  icehockey: [
    [1885, "team", 9, "The first indoor game, in 1875, was nine a side."],
    [1911, "team", 7, "Seven a side, including a roaming 'rover', until the NHA dropped the rover in 1911."],
    [1979, "head", "none", "The NHL made helmets compulsory for new players only in 1979."],
  ],
  cricket: [[1978, "head", "cap", "Batters faced fast bowling in caps until helmets appeared in the late 1970s."]],
  baseball: [
    [1865, "ground", "once", "Until 1864, a fair ball caught on its first bounce was an out."],
    [1875, "hands", "bare", "Fielders played bare-handed until the mid-1870s. The first gloves were flesh-coloured so the crowd would not notice."],
  ],
  boxing: [
    [393, "hands", "tape", "Greek boxers wrapped their hands and forearms in leather thongs."],
    [393, "top", "bare", "Greek athletes competed naked."],
    [393, "clock", "first", "There were no rounds: a bout went on until one man gave up or could not continue."],
    [393, "offkit", "robes", "The Olympic judges, the Hellanodikai, wore purple robes."],
    [393, "feet", "barefoot", ""],
    [1867, "hands", "bare", "Prize-fighting was bare-knuckle until the Queensberry rules of 1867 made gloves standard."],
    [1867, "clock", "first", "A round ended when a man went down, and the fight went on until one could no longer come up to scratch."],
  ],
  sprint: [
    [393, "top", "bare", "Greek athletes ran naked."],
    [393, "feet", "barefoot", ""],
    [393, "arena", "strip", "The stadion was a single straight length of the stadium."],
    [393, "officials", "judges", ""],
    [393, "offkit", "robes", "The judges wore purple robes."],
  ],
  wrestling: [
    [393, "offkit", "robes", "The Olympic judges wore purple robes."],
    [1896, "top", "bare", "Before the modern Olympic codes, wrestling was mostly bare-chested and barefoot."],
    [1896, "feet", "barefoot", ""],
    [1896, "head", "none", ""],
  ],
  judo: [[1997, "colors", "whites", "Both judoka wore white until the blue judogi was introduced at the top level in the 1990s."]],
  fencing: [[1936, "officials", "judges", "Before the electric épée of 1936, a president and four judges watched for hits."]],
  tennis: [[1933, "bottom", "trousers", "Men played in long flannel trousers until Bunny Austin turned up in shorts in the early 1930s."]],
  waterpolo: [[1885, "target", "zone", "Early water polo was scored by planting the ball on the opponents' end of the pool. Goals came later."]],
  lacrosse: [
    [1867, "team", 18, "Before W. G. Beers' 1867 rules, sides could run to a hundred or more."],
    [1867, "arena", "course", "Goals could be hundreds of yards, or miles, apart, on open ground between villages."],
    [1867, "officials", "self", ""],
    [1867, "head", "none", "Players went without protective equipment."],
    [1867, "armor", "none", ""],
    [1867, "hands", "bare", ""],
    [1867, "feet", "barefoot", ""],
  ],
  takraw: [
    [1945, "form", "jdg", "Before players in Penang strung a badminton net across it in the 1940s, sepak raga was a circle keeping the ball in the air."],
    [1945, "target", "spot", ""], [1945, "officials", "self", ""], [1945, "clock", "decision", ""], [1945, "tempo", "cont", ""],
  ],
  handball: [
    [1960, "team", 11, "Handball was mostly an eleven-a-side outdoor game on soccer pitches until the 1960s."],
    [1960, "surface", "grass", ""],
  ],
  cycling: [[2003, "head", "cap", "Professionals raced in cotton caps until helmets became compulsory in 2003."]],
  hurling: [[2010, "head", "none", "Faceguards only became compulsory in 2010."]],
};

const ERA_CACHE = new Map();
// The genes of a real sport as it stood in year Y, with a note for anything that differs from today.
function eraOf(id, Y) {
  const key = id + "|" + Y; let r = ERA_CACHE.get(key); if (r) return r;
  if (ERA_CACHE.size > 20000) ERA_CACHE.clear();
  const s = SPORT[id], g = Object.assign({}, s.g), notes = {}, H = HIST[id] || [], own = new Set(H.map(h => h[1]));
  // the generic changes only bite once the sport had its modern form (and so had officials to dress)
  if (Y >= s.year) HIST_GENERIC.forEach(([k, modern, from, v, note]) => { if (!own.has(k) && s.g[k] === modern && Y < from) { g[k] = v; notes[k] = note; } });
  const pick = {};
  H.forEach(h => { if (Y < h[0] && (!pick[h[1]] || h[0] < pick[h[1]][0])) pick[h[1]] = h; });
  for (const k in pick) { g[k] = pick[k][2]; notes[k] = pick[k][3] || "As played before " + yearText(pick[k][0]) + "."; }
  r = { g, notes }; ERA_CACHE.set(key, r); return r;
}

function yearText(Y) { return Y < 0 ? (-Y) + " BCE" : Y < 1000 ? Y + " CE" : String(Y); }

// The time slider is uneven: most of the action is recent.
const YEAR_STOPS = [[0, -1500], [180, 0], [380, 1500], [520, 1800], [1000, NOW]];
function sliderToYear(v) {
  for (let i = 1; i < YEAR_STOPS.length; i++) { const [a, ya] = YEAR_STOPS[i - 1], [b, yb] = YEAR_STOPS[i]; if (v <= b) { const y = ya + (yb - ya) * (v - a) / (b - a); const step = y < 0 ? 50 : y < 1500 ? 25 : y < 1800 ? 10 : 1; let r = Math.round(y / step) * step; if (r === 0) r = 1; return Math.min(NOW, r); } }
  return NOW;
}
function yearToSlider(Y) {
  for (let i = 1; i < YEAR_STOPS.length; i++) { const [a, ya] = YEAR_STOPS[i - 1], [b, yb] = YEAR_STOPS[i]; if (Y <= yb) return a + (b - a) * (Y - ya) / (yb - ya); }
  return 1000;
}
const ERAS = [[-1400, "Olmec ballcourts"], [-500, "Classical"], [1300, "Medieval"], [1750, "Before the codes"], [1880, "Victorian burst"], [1925, "Interwar"], [1970, "TV age"], [NOW, "Today"]];
