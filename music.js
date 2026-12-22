// MEGAsportz victory music: what a crowd plays and sings when the made-up sport is won.
// Each tradition below is one place's victory music, written as eleven musical habits ("genes").
// A sport inherits the traditions of the places its pieces came from: the donor sports' own crowd music,
// plus the music of the town where each donor was born, plus (on the world map) the music of the place tapped.
// Each gene of the piece is then spliced from one of those traditions, and a bandleader fixes what cannot work.
"use strict";

const MGENES = [
  { k: "lead", label: "Lead instrument", opts: { brass: "brass band", trumpet: "solo trumpet", bugle: "bugle", organ: "organ", shawm: "shawm (double reed)", pipes: "bagpipes", flute: "pipe or whistle", pan: "steel pan", voices: "the crowd's voices", singer: "a solo singer", synth: "synthesizers", guitar: "electric guitar", orchestra: "film orchestra", accordion: "accordion", fiddle: "bowed fiddle", lyre: "lyre", none: "no instruments" } },
  { k: "drum", label: "Drums", opts: { march: "drum line", rock: "rock kit", machine: "drum machine", taiko: "taiko", samba: "samba bateria", bombo: "bombo con platillo", dhol: "dhol", goblet: "goblet drum", davul: "davul", gongs: "gongs and cymbals", samul: "Korean drums and gongs", thai: "klong khaek and ching", frame: "frame drums", afro: "hand drums and bell", conga: "congas and cowbell", timpani: "timpani", waterdrum: "water drum", body: "feet and hands only", none: "no drums" } },
  { k: "meter", label: "Rhythm", opts: { two: "two in a bar (march)", four: "four in a bar", three: "three in a bar (waltz)", six: "six-eight (jig)", nine: "nine-eight, 2+2+2+3", free: "free time" } },
  { k: "tempo", label: "Tempo", num: true },
  { k: "scale", label: "Scale", opts: { major: "major", mixo: "mixolydian (major, flat seventh)", minor: "minor", dorian: "dorian", phrygian: "phrygian", majpent: "major pentatonic", minpent: "minor pentatonic", yo: "Japanese yo", in: "Japanese in", hijaz: "Hijaz", shur: "Persian Shur (quarter tones)", thai: "Thai seven-equal", harmonics: "a bugle's natural notes", monotone: "one note" } },
  { k: "harm", label: "Harmony", opts: { unison: "everyone on the tune", drone: "a drone", triads: "plain chords", hymn: "four-part hymn", power: "power chords", epic: "minor epic chords", none: "none" } },
  { k: "form", label: "Shape", opts: { fanfare: "fanfare", march: "march", chant: "chant", callresp: "call and answer", hymn: "hymn", ode: "ode in three parts", cycle: "speeding cycle", riff: "one riff, over and over", praise: "praise song", hush: "silence" } },
  { k: "crowd", label: "The crowd", opts: { sings: "sings the tune", chants: "chants words", vocal: "sings vowels", calls: "players call out", cant: "one voice, one breath", praise: "listens to a praise singer", respond: "answers a leader", roar: "roars", hush: "keeps quiet" } },
  { k: "clap", label: "Hands and feet", opts: { none: "nothing", stompclap: "stomp, stomp, clap", daehan: "five uneven claps", backbeat: "claps on 2 and 4", onbeat: "claps on every beat", slap: "stamps and slaps", thunder: "slow clap that speeds up", clappers: "wooden clappers", letsgo: "clap clap, clap-clap-clap" } },
  { k: "horn", label: "Noisemaker", opts: { none: "none", vuvuzela: "vuvuzelas", goalhorn: "goal horn", airhorn: "air horn", conch: "conch shell", cowbell: "cowbells", rattle: "wooden rattle", whistle: "whistles", bell: "a hand bell" } },
  { k: "words", label: "Words", opts: { name: "the sport's name", ole: "olé", hey: "hey!", kemari: "ari, ya, ō", uukhai: "uukhai", tenella: "tēnella kallinike", io: "io triumphe", kabaddi: "kabaddi, kabaddi", charge: "charge!", praise: "praise verses", oh: "oh", none: "none" } },
];
const MGENE = {}; MGENES.forEach(g => MGENE[g.k] = g);

// [id, name, place, [lat, lon], from, to, tag, regional, genes "lead drum meter tempo scale harm form crowd clap horn words", note]
const TRAD_RAW = [
  ["epinikion", "Victory ode", "Olympia and the victors' home towns, Greece", [37.64, 21.63], -520, 400, "C", 1, "shawm none six 76 phrygian drone ode sings none none tenella",
    "Winners at the Panhellenic games were sung home by a chorus with pipes and lyre, in odes bought from poets such as Pindar. Pindar mentions a stock refrain, credited to Archilochus and sung three times over, for victors with no ode of their own."],
  ["triumph", "Triumphal procession", "Rome", [41.89, 12.49], -300, 400, "C", 1, "bugle frame two 96 harmonics unison march chants none none io",
    "Romans hailed a victory procession with horns and the shout 'Io triumphe'. Rome stands in here for victory music in the ancient Latin world."],
  ["mesoam", "Drum, flute and conch", "Central Mexico", [19.43, -99.13], -1400, 1550, "A", 1, "flute frame four 92 majpent none cycle roar none conch none",
    "No account survives of the music at the ballcourts themselves. Aztec ceremonies used upright and slit drums, clay flutes and conch trumpets, so this is a guess from the instruments of the time."],
  ["luogu", "Gongs and drums", "Kaifeng, China", [34.8, 114.3], -200, null, "C", 1, "shawm gongs four 132 majpent unison cycle roar none none none",
    "Song-dynasty cuju was public entertainment, staged beside music and theatre. Chinese celebrations still march to a drum, gong and cymbal band led by the suona shawm."],
  ["kemari", "Kemari calls", "Kyoto", [35.01, 135.77], 700, null, "P", 0, "none none free 70 yo none callresp calls none none kemari",
    "Kemari players call out as they kick: 'ari', 'ya' and 'ō', said to be the names of the three monkey spirits of the ball. The game has no winner, so its victory music is the calls."],
  ["taiko", "Sumo drums", "Ryōgoku, Edo (Tokyo)", [35.697, 139.793], 1600, null, "M", 1, "singer taiko four 104 in none cycle roar clappers none none",
    "A sumo day opens and closes with drumming from a tall tower, once a way to advertise the tournament across the city. The yobidashi beat the drum, call the wrestlers and write the sumo jinku songs."],
  ["oendan", "Ōendan cheering", "Waseda, Tokyo", [35.709, 139.719], 1905, null, "A", 1, "trumpet taiko two 150 major unison chant chants onbeat none name",
    "Japanese baseball crowds were quiet until Waseda University's 1905 tour of American colleges brought organized cheering home. Now trumpets and taiko lead a song for every batter."],
  ["daehan", "Dae-han-min-guk", "Seoul", [37.57, 126.98], 1998, null, "C", 1, "voices samul four 120 majpent unison chant chants daehan none name",
    "Korea's 2002 World Cup crowds chanted the country's name, 'Dae-han-min-guk', then clapped five times in an uneven rhythm, over traditional drums."],
  ["sarama", "Sarama", "Bangkok", [13.75, 100.5], 1700, null, "C", 1, "shawm thai four 100 thai drone cycle roar none none none",
    "Muay Thai fights run to a pi chawa oboe, a pair of klong khaek drums and small ching cymbals. The musicians speed up as the fight heats up."],
  ["zurkhaneh", "Zurkhaneh drum and verse", "Tehran", [35.69, 51.39], 1500, null, "C", 1, "singer goblet six 88 shur none praise praise none bell praise",
    "In the zurkhaneh the morshed beats a clay goblet drum, rings a bell and sings verses from the Shahnameh while the athletes train and wrestle in time."],
  ["davulzurna", "Davul and zurna", "Edirne", [41.68, 26.56], 1360, null, "C", 1, "shawm davul nine 132 hijaz drone cycle roar none none praise",
    "Kırkpınar oil wrestling opens to forty davul drums and zurna shawms; the bands play as the wrestlers fight, and the cazgır announcer praises each man in rhyme."],
  ["naadam", "Naadam praise", "Ulaanbaatar", [47.92, 106.92], 1200, null, "C", 1, "fiddle none free 60 majpent drone praise praise none none uukhai",
    "At Naadam a praise singer honours the winning wrestler, child jockeys sing to their horses, and archery judges answer every hit with a long cry of 'uukhai'."],
  ["dacham", "Archery song-dance", "Thimphu", [27.47, 89.64], 1600, null, "C", 1, "voices none three 96 majpent unison callresp respond onbeat none name",
    "At Bhutanese archery every hit gets a song and a shuffling dance. Women on each side sing to lift their own archers and to put the other side's off."],
  ["cant", "Kabaddi cant", "Maharashtra", [18.52, 73.85], -500, null, "P", 0, "none none two 176 monotone none chant cant none none kabaddi",
    "A kabaddi raider must keep chanting 'kabaddi' on one breath for the whole raid. The song is the clock: stop singing and the raid is over."],
  ["dhol", "Dhol", "Punjab", [31.63, 74.87], 1950, null, "C", 1, "shawm dhol four 140 mixo drone chant chants backbeat whistle name",
    "Indian cricket crowds bring dhol drums. The bhangra beat of Punjabi harvest festivals is the sound of a boundary hit."],
  ["calypso", "Calypso and steel pan", "Port of Spain", [10.66, -61.51], 1950, null, "C", 1, "pan conga two 112 major triads chant sings none conch praise",
    "When the West Indies first won a Test in England, at Lord's in 1950, Lord Kitchener led fans out of the ground singing a new calypso about it. Steel bands became a fixture at Caribbean grounds."],
  ["rattle", "Rattles and club songs", "Lancashire", [53.6, -2.4], 1880, 1975, "C", 1, "voices none two 116 major unison chant chants none rattle name",
    "Early British football crowds sang club songs from the music hall and swung wooden rattles. The rattles had gone by the 1970s."],
  ["terrace", "Terrace anthem", "Anfield, Liverpool", [53.43, -2.96], 1963, null, "C", 1, "voices none four 70 major hymn hymn sings none none name",
    "In 1963 the Kop began singing a chart hit, 'You'll Never Walk Alone', and kept on after it left the charts. Whole grounds now sing one slow song together before kick-off."],
  ["ole", "Olé, olé, olé", "Anderlecht, Brussels", [50.84, 4.3], 1985, null, "A", 1, "voices machine four 126 major triads chant vocal onbeat none ole",
    "The 'olé' tune comes from a 1985 Belgian club song, 'Anderlecht Champion', by Grand Jojo, who said he took its beat from the thump of his washing machine. The 1986 World Cup carried it worldwide."],
  ["riff", "The wordless riff", "Bruges and Milan", [51.21, 3.22], 2003, null, "A", 1, "voices body four 124 minpent unison riff vocal onbeat none oh",
    "Club Brugge fans picked up 'Seven Nation Army' in a Milan bar in 2003 and sang its riff without words. Roma fans took it home in 2006, and Italy won the World Cup to it."],
  ["welsh", "Hymn singing", "Cardiff", [51.48, -3.18], 1905, null, "C", 1, "voices none four 76 major hymn hymn sings none none praise",
    "Wales answered the 1905 All Blacks' haka by singing their anthem, the first anthem at an international match. Welsh crowds still sing chapel hymns in harmony."],
  ["haka", "Haka", "Aotearoa New Zealand", [-41.29, 174.78], 1888, null, "C", 1, "none body four 100 monotone none callresp chants slap none name",
    "The 1888 New Zealand Natives were the first rugby team to perform a haka before matches: a leader calls, the team answers with shouts, stamps and slaps. The words here are the sport's own name, not a real haka."],
  ["brassband", "Brass band", "Huddersfield, Yorkshire", [53.65, -1.78], 1850, null, "C", 1, "brass march two 112 major triads march roar none none none",
    "Northern English mill and pit towns formed brass bands in the 1800s that played at matches, galas and prize-givings, often Handel's 'See, the Conquering Hero Comes' (1740s)."],
  ["pipes", "Pipe band", "Highland Scotland", [56.82, -4.2], 1800, null, "C", 1, "pipes march two 96 mixo drone march roar none none none",
    "Highland games open and close with massed pipes and drums. The chanter plays a mixolydian scale over three fixed drones."],
  ["irish", "Whistle and bodhrán", "Ireland", [53.35, -6.26], 1880, null, "C", 1, "flute frame six 112 dorian drone march sings none none ole",
    "Irish dance music runs in 6/8 jigs on whistle and bodhrán. Irish football fans made 'Olé, olé, olé' their own at Italia '90."],
  ["banda", "Banda", "Bayonne and Pamplona", [43.2, -1.5], 1900, null, "C", 1, "brass march two 120 minor triads march sings none none ole",
    "Spanish and southwest French bandas, brass bands that play paso dobles at fiestas, bullfights and rugby grounds. The bullring's '¡olé!' greets a good pass."],
  ["musette", "Accordion musette", "Paris", [48.86, 2.35], 1952, null, "C", 1, "accordion none three 168 major triads march roar none whistle none",
    "Accordionist Yvette Horner played the Tour de France from the roof of a car in the publicity caravan through the 1950s. Musette is still the sound of the Tour."],
  ["oompah", "Oompah and cowbells", "Netherlands, Germany and the Alps", [51.5, 8.0], 1900, null, "C", 1, "brass march two 126 major triads march sings onbeat cowbell name",
    "Dutch, German and Alpine crowds bring brass bands and cowbells: oompah tunes in two with the tuba on the beat."],
  ["thunder", "Thunderclap", "Reykjavík", [64.14, -21.94], 2016, null, "A", 1, "none body free 40 monotone none chant chants thunder none hey",
    "Iceland's fans took a slow, speeding clap with a shout of 'huh' to Euro 2016; it came from the supporters of the Scottish club Motherwell."],
  ["samba", "Samba bateria", "Rio de Janeiro", [-22.91, -43.17], 1942, null, "C", 1, "brass samba two 132 major triads chant chants none whistle name",
    "Brazil's first organized supporters' group, Flamengo's Charanga Rubro-Negra (1942), was a small brass band. Today's torcidas drive whole matches with samba drums."],
  ["murga", "Bombo and murga", "Buenos Aires and Montevideo", [-34.75, -57.3], 1920, null, "C", 1, "voices bombo four 118 minor triads chant sings none none name",
    "Argentine and Uruguayan terraces sing all match to the bombo con platillo, a bass drum with a cymbal on top, taken from carnival murga. They borrow pop and rock tunes with new words; trumpets joined in the 2000s."],
  ["mariachi", "Mariachi", "Guadalajara", [20.67, -103.35], 1900, null, "C", 1, "trumpet none three 152 major triads chant sings none none name",
    "Mexican crowds sing 'Cielito Lindo', and mariachi trumpets and violins carry the tune, punctuated by the shouted grito."],
  ["vuvuzela", "Vuvuzela", "Johannesburg", [-26.2, 28.05], 2001, null, "A", 1, "voices body four 116 majpent unison callresp respond none vuvuzela name",
    "South African football crowds blow vuvuzelas, plastic horns that sound one note near the B-flat below middle C. Supporters trace them to the kudu horn that once called villages together."],
  ["afrobrass", "Supporters' band", "Accra and Lagos", [6.0, 1.5], 1960, null, "C", 1, "trumpet afro six 110 major triads chant sings onbeat none name",
    "West African national teams travel with supporters' bands of drums and trumpets playing highlife and praise songs."],
  ["zaghrouta", "Darbuka and ululation", "Cairo", [30.04, 31.24], 1900, null, "C", 1, "shawm goblet four 112 hijaz drone chant chants onbeat whistle name",
    "Arab crowds and wedding parties celebrate to darbuka rhythms and the zaghrouta, a trilling cry of joy."],
  ["kompang", "Kompang", "Kuala Lumpur", [3.14, 101.69], 1900, null, "C", 1, "voices frame four 120 majpent unison chant chants none none name",
    "Malaysian celebrations and sports crowds play the kompang, a hand frame drum played in interlocking groups."],
  ["aussie", "Aussie, Aussie, Aussie", "Sydney and Melbourne", [-35.5, 148.0], 1960, null, "C", 1, "none none two 120 monotone none callresp respond none none name",
    "Australian crowds answer a leader's 'Aussie, Aussie, Aussie!' with 'Oi! Oi! Oi!', a chant adapted from the British 'oggy oggy oggy'."],
  ["fightsong", "Fight song", "Ann Arbor and Boston", [42.3, -78.0], 1885, null, "C", 1, "brass march two 136 major triads march sings onbeat none name",
    "College football grew its own marching music. Boston College's 1885 song is counted the first; Michigan's 'The Victors', written after an 1898 win over Chicago, is the best known."],
  ["organ", "Stadium organ", "Chicago", [41.95, -87.66], 1929, null, "M", 1, "organ none four 120 major triads fanfare chants letsgo none charge",
    "Chicago Stadium put in the first stadium organ for hockey in 1929. Wrigley Field's, baseball's first in 1941, came out after two games over radio rights. A USC student wrote the six-note 'Charge!' fanfare in 1946."],
  ["goalhorn", "Goal horn and goal song", "Chicago Stadium", [41.88, -87.67], 1973, null, "A", 0, "guitar rock four 140 mixo power riff vocal backbeat goalhorn oh",
    "In 1973 the Blackhawks' owner had his yacht's horn installed in Chicago Stadium to sound after goals. Every NHL arena now pairs a horn with a goal song."],
  ["broadcast", "TV sports theme", "NFL Films, New Jersey", [39.95, -74.92], 1966, null, "M", 0, "orchestra timpani four 104 minor epic fanfare roar none none none",
    "NFL Films set football to film-score brass and timpani from 1966, mostly by Sam Spence. Monday Night Football's 'Heavy Action' was a British library track from 1970; NBC's 'Roundball Rock' (1990) came to John Tesh while he covered the Tour de France."],
  ["stomp", "Stomp, stomp, clap", "London", [51.51, -0.12], 1977, null, "M", 0, "voices body four 81 minor power chant chants stompclap none name",
    "Queen built 'We Will Rock You' (1977) around two stomps and a clap that a whole crowd could do. Released on one single with 'We Are the Champions', the two became the stadium's victory pair."],
  ["synthrock", "Synth anthem", "Hollywood", [34.1, -118.33], 1986, null, "M", 0, "synth machine four 108 mixo power fanfare roar backbeat none none",
    "The 'Top Gun Anthem' (1986): Harold Faltermeyer's synthesizers and a TR-808 drum machine under Steve Stevens's guitar. That sound became the default for highlight reels."],
  ["olympic", "Medal ceremony", "Los Angeles", [34.01, -118.29], 1932, null, "C", 0, "brass timpani four 72 major hymn hymn sings none none praise",
    "Olympic medals were handed out at the closing ceremony until Los Angeles 1932, which brought in the podium, the raised flags and the winner's national anthem."],
  ["bugle", "Call to the post", "Churchill Downs, Louisville", [38.2, -85.77], 1875, null, "P", 0, "bugle none six 100 harmonics none fanfare sings none none none",
    "American racetracks call the horses out with a bugle. At the Kentucky Derby the crowd then sings 'My Old Kentucky Home', a custom on record since the 1920s and 30s."],
  ["barmy", "Barmy Army trumpet", "England's touring cricket fans", [51.53, -0.17], 2004, null, "C", 0, "trumpet none four 112 major unison hymn sings none none name",
    "England's Barmy Army sing through whole Test days, led from 2004 by Billy Cooper's trumpet: 'Jerusalem', the 'Great Escape' theme, and a tune for every umpire review."],
  ["hush", "Silence, then applause", "Wimbledon", [51.43, -0.21], 1877, null, "C", 0, "none none free 60 major none hush hush none none none",
    "Tennis, golf and snooker ask the crowd for silence while the ball is live, and greet a win with polite applause. Their rule is no music at all."],
  ["walkon", "Walk-on song", "Alexandra Palace, London", [51.594, -0.13], 1994, null, "M", 0, "synth machine four 128 minor power riff sings onbeat airhorn name",
    "Darts players walk on to their own pop songs and the crowd sings along. Boxers had walked to the ring to music for decades."],
  ["village", "Pipe and tabor", "Medieval England", [52.6, -1.3], 1200, 1880, "C", 1, "flute frame six 108 dorian drone march roar none none hey",
    "Medieval English festivities, Shrovetide football among them, danced to one player's pipe and tabor: a three-holed pipe in one hand and a small drum under the other."],
  ["waterdrum", "Water drum", "Onondaga", [43.0, -76.15], 1100, null, "C", 1, "none waterdrum two 120 monotone none cycle roar none none none",
    "Lacrosse is the Haudenosaunee Medicine Game. Ceremonial songs are not performed in public, so here only the steady beat of a water drum, a cedar drum with water inside, stands for them."],
  ["drums", "Drums and shouts", "anywhere", null, -10000, null, "P", 0, "none frame two 120 monotone none chant chants onbeat none hey",
    "Where no music is recorded: a drum and a crowd shouting."],
];
const GK = ["lead", "drum", "meter", "tempo", "scale", "harm", "form", "crowd", "clap", "horn", "words"];
const TRADS = TRAD_RAW.map(r => { const g = {}; r[8].split(" ").forEach((v, i) => g[GK[i]] = GK[i] === "tempo" ? +v : v); return { id: r[0], name: r[1], place: r[2], ll: r[3], from: r[4], to: r[5], tag: r[6], reg: !!r[7], g, note: r[9] }; });
const TRAD = {}; TRADS.forEach(t => TRAD[t.id] = t);
TRADS.forEach(t => GK.forEach(k => { if (k !== "tempo" && !MGENE[k].opts[t.g[k]]) throw new Error("music gene " + k + "=" + t.g[k] + " in " + t.id); }));

// Each sport's own crowd music, as [tradition, weight]. Sports left out take the music of their birthplace.
const SPORT_TRAD = {
  folk: [["village", 1]], soccer: [["rattle", 1], ["terrace", 1], ["ole", 1], ["riff", 1]], rugbyu: [["welsh", 2], ["haka", 2], ["banda", 1]],
  rugbyl: [["brassband", 2], ["aussie", 1]], gridiron: [["fightsong", 2], ["broadcast", 2], ["synthrock", 1]], aussie: [["brassband", 1], ["aussie", 1]],
  gaelic: [["irish", 1]], hurling: [["irish", 1]], futsal: [["murga", 1], ["samba", 1]], basketball: [["broadcast", 1], ["fightsong", 1], ["organ", 1]],
  handball: [["thunder", 1], ["oompah", 1]], kabaddi: [["cant", 3], ["dhol", 1]], icehockey: [["goalhorn", 2], ["organ", 1]], lacrosse: [["waterdrum", 1]],
  polo: [["davulzurna", 1], ["zurkhaneh", 1]], beachvolley: [["walkon", 1]], tennis: [["hush", 1]], realtennis: [["hush", 1]], squash: [["hush", 1]],
  golf: [["hush", 1]], snooker: [["hush", 1]], croquet: [["hush", 1]], bowls: [["hush", 1]], tabletennis: [["luogu", 1], ["hush", 1]], badminton: [["hush", 1]],
  curling: [["pipes", 1], ["hush", 1]], baseball: [["organ", 2], ["oendan", 2]], cricket: [["calypso", 2], ["barmy", 1], ["dhol", 2]],
  pelota: [["banda", 1]], darts: [["walkon", 1]], tenpin: [["walkon", 1]], archery: [["dacham", 1], ["naadam", 1], ["hush", 1]], sumo: [["taiko", 1]],
  boxing: [["walkon", 2], ["olympic", 1]], wrestling: [["zurkhaneh", 1], ["davulzurna", 1], ["naadam", 1]], judo: [["olympic", 1]], fencing: [["olympic", 1]],
  sprint: [["epinikion", 2], ["olympic", 2]], hurdles: [["olympic", 1]], swimming: [["olympic", 1]], diving: [["olympic", 1]], gymnastics: [["olympic", 1]],
  rhythmic: [["olympic", 1]], figureskating: [["olympic", 1]], speedskating: [["oompah", 1]], cycling: [["musette", 1]], horseracing: [["bugle", 1]],
  ulama: [["mesoam", 1]], cuju: [["luogu", 1]], kemari: [["kemari", 1]], takraw: [["kompang", 1], ["sarama", 1]],
  longjump: [["epinikion", 1], ["olympic", 1]], triplejump: [["irish", 1], ["olympic", 1]], highjump: [["olympic", 1]], polevault: [["olympic", 1], ["oompah", 1]],
  shotput: [["pipes", 1], ["olympic", 1]], discus: [["epinikion", 1], ["olympic", 1]], javelin: [["epinikion", 1], ["olympic", 1]], hammer: [["pipes", 1], ["irish", 1]],
  marathon: [["olympic", 1], ["epinikion", 1]], racewalk: [["olympic", 1]], crosscountry: [["brassband", 1]], decathlon: [["olympic", 2]], caber: [["pipes", 2]],
  weightlifting: [["olympic", 1], ["zurkhaneh", 1]], rowing: [["brassband", 1], ["olympic", 1]], alpine: [["oompah", 2]], xcski: [["oompah", 1]], skijump: [["oompah", 2]],
  biathlon: [["oompah", 1]], pentathlon: [["olympic", 1]],
};

const MSOURCES = [
  ["Epinikion", "https://en.wikipedia.org/wiki/Epinikion"], ["Pindar, Olympian 9 (the Archilochus refrain)", "https://cts.perseids.org/read/greekLit/tlg0033/tlg001/perseus-eng2/8.80-9.55"],
  ["Sumo: yobidashi and taiko", "https://en.wikipedia.org/wiki/Yobidashi"], ["Sarama (Thai music)", "https://en.wikipedia.org/wiki/Sarama_(Thai_music)"],
  ["UNESCO: Pahlevani and Zoorkhanei rituals", "https://en.unesco.org/silkroad/silk-road-themes/intangible-cultural-heritage/pahlevani-and-zoorkhanei-rituals"],
  ["UNESCO: Kırkpınar oil wrestling festival", "https://ich.unesco.org/en/RL/k-rkp-nar-oil-wrestling-festival-00386"], ["Naadam (UNESCO; AA explainer)", "https://ich.unesco.org/en/RL/naadam-the-mongolian-festival-of-the-three-manly-games-00395"],
  ["Archery in Bhutan", "https://en.wikipedia.org/wiki/Archery_in_Bhutan"], ["Kemari (FIFA Museum)", "https://editorial.fifamuseum.com/en/read/origins-kemari/"],
  ["Ōendan; Japan's cheer squads and the 1905 Waseda tour (MLB.com)", "https://www.mlb.com/news/japan-baseball-cheer-squads-oendan-history"], ["Red Devils (supporters club)", "https://en.wikipedia.org/wiki/Red_Devil_(supporters_club)"],
  ["Cricket, Lovely Cricket (ESPNcricinfo)", "https://www.espncricinfo.com/columns/content/story/251196.html"], ["Billy Cooper (trumpeter)", "https://en.wikipedia.org/wiki/Billy_Cooper_(trumpeter)"],
  ["Why You'll Never Walk Alone is Liverpool FC's anthem", "https://www.liverpoolfc.com/history/why-youll-never-walk-alone-is-liverpool-fcs-anthem"], ["Olé, Olé, Olé", "https://en.wikipedia.org/wiki/Ol%C3%A9,_Ol%C3%A9,_Ol%C3%A9"],
  ["How Seven Nation Army became a sports anthem (NPR)", "https://www.npr.org/2018/07/11/626288758/american-anthem-world-cup-white-stripes-seven-nation-army"], ["Singing Welshness: Sport, Music and the Crowd", "https://oro.open.ac.uk/84837"],
  ["Haka in sports", "https://en.wikipedia.org/wiki/Haka_in_sports"], ["Torcida organizada", "https://en.wikipedia.org/wiki/Torcida"], ["Barra brava; bombos at River Plate", "https://en.wikipedia.org/wiki/Barra_brava"],
  ["Vuvuzela", "https://en.wikipedia.org/wiki/Vuvuzela"], ["The Victors (Michigan fight song)", "https://en.wikipedia.org/wiki/The_Victors"],
  ["Stadium organist", "https://en.wikipedia.org/wiki/Stadium_organist"], ["Charge (fanfare)", "https://en.wikipedia.org/wiki/Charge_(fanfare)"], ["The goal horn (CBC)", "https://www.cbc.ca/news/canada/edmonton/hockey-horns-nhl-edmonton-1.4851991"],
  ["Sam Spence and NFL Films", "https://en.wikipedia.org/wiki/Sam_Spence"], ["Heavy Action", "https://en.wikipedia.org/wiki/Heavy_Action"], ["Roundball Rock", "https://en.wikipedia.org/wiki/Roundball_Rock"],
  ["Top Gun Anthem", "https://en.wikipedia.org/wiki/Top_Gun_Anthem"], ["We Will Rock You", "https://en.wikipedia.org/wiki/We_Will_Rock_You"],
  ["The 1932 Olympic medal ceremony (IOC)", "https://www.olympics.com/ioc/news/new-traditions"], ["My Old Kentucky Home at the Derby", "https://www.kentuckyderby.com/living-traditions/my-old-kentucky-home/"],
  ["Lacrosse, the Medicine Game (Onondaga Nation)", "https://onondaganation.org/culture/sports/lacrosse"], ["Onondaga song and the water drum", "https://www.onondaganation.org/culture/song/"],
];

// ---------- choosing the traditions ----------
const mKm = (a, b) => { const R = Math.PI / 180, x = Math.sin((b[0] - a[0]) * R / 2), y = Math.sin((b[1] - a[1]) * R / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[0] * R) * Math.cos(b[0] * R) * y * y)); };
const liveAt = (t, Y) => t.from <= Y && (t.to == null || t.to >= Y);
// The music of a place in a year: the nearest regional traditions that existed then.
function placeMusic(ll, Y, n) {
  const c = TRADS.filter(t => t.reg && t.ll && liveAt(t, Y)).map(t => ({ t, d: mKm(ll, t.ll) })).sort((a, b) => a.d - b.d).slice(0, n || 1);
  if (!c.length || c[0].d > 4500) return [{ t: TRAD.drums, w: 1 }];
  const ws = c.map(o => 1 / (o.d * o.d + 300 * 300)), s = ws.reduce((a, b) => a + b, 0);
  return c.map((o, i) => ({ t: o.t, w: ws[i] / s })).filter(o => o.w > 0.15);
}
// Which traditions go into this sport's music, and how much of each.
function musicMix(S, ctx) {
  const Y = S.year != null ? S.year : NOW, share = {};
  let n = 0; if (S.base) { const ad = S.adds || []; share[S.base] = ad.length ? 0.6 : 1; ad.forEach(a => share[a.from] = (share[a.from] || 0) + 0.4 / ad.length); n = 1; }
  else for (const k in S.genes) { const d = S.genes[k].donor; if (SPORT[d]) { share[d] = (share[d] || 0) + 1; n++; } }
  if (!n) S.recipe.forEach(r => { share[r.id] = r.w; n += r.w; });
  const acc = {}, add = (t, w, why) => { if (!(w > 0)) return; const a = acc[t.id] || (acc[t.id] = { t, w: 0, via: [] }); a.w += w; if (!a.via.some(v => v.why === why.why && v.id === why.id)) a.via.push(why); };
  const local = ctx && ctx.ll ? 0.3 : 0;
  for (const d in share) {
    const sh = share[d] / n * (1 - local), own = (SPORT_TRAD[d] || []).map(([id, w]) => [TRAD[id], w]).filter(([t]) => liveAt(t, Y));
    const home = placeMusic(ORIGIN[d], Y, 2);
    if (own.length) { const s = own.reduce((a, o) => a + o[1], 0); own.forEach(([t, w]) => add(t, sh * 0.72 * w / s, { id: d, why: "crowd" })); home.forEach(o => add(o.t, sh * 0.28 * o.w, { id: d, why: "home" })); }
    else home.forEach(o => add(o.t, sh * o.w, { id: d, why: "home" }));
  }
  if (local) placeMusic(ctx.ll, Y, 2).forEach(o => add(o.t, local * o.w, { id: null, why: "here" }));
  let list = Object.values(acc).sort((a, b) => b.w - a.w).filter(a => a.w >= 0.035);
  const s = list.reduce((a, b) => a + b.w, 0); list.forEach(a => a.w /= s);
  return list;
}

// ---------- splicing the genes ----------
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  majpent: [0, 2, 4, 7, 9], minpent: [0, 3, 5, 7, 10], yo: [0, 2, 5, 7, 9], in: [0, 1, 5, 7, 8], hijaz: [0, 1, 4, 5, 7, 8, 10], shur: [0, 1.5, 3, 5, 7, 8, 10],
  thai: [0, 1.71, 3.43, 5.14, 6.86, 8.57, 10.29], harmonics: [0, 4, 7], monotone: [0] };
const MICRO = s => s === "shur" || s === "thai";
function spliceMusic(S, mix, seed) {
  const R = mulberry32(seed ^ 0x51a7e), G = {}, fixes = [];
  GK.forEach(k => {
    let r = R() * mix.reduce((a, m) => a + m.w, 0), pick = mix[0];
    for (const m of mix) { r -= m.w; if (r <= 0) { pick = m; break; } }
    G[k] = { v: pick.t.g[k], from: pick.t.id };
  });
  // The bandleader: combinations that cannot be played are changed, and each change is written down.
  const fix = (k, v, why) => { if (G[k].v === v) return; G[k] = { v, from: "band", was: G[k].v }; fixes.push({ k, v, why }); };
  // Only a quiet majority can silence a crowd: if the sports that ask for silence hold less than half the mix, they are outvoted.
  const quiet = mix.filter(m => m.t.g.form === "hush").reduce((a, m) => a + m.w, 0);
  if (quiet < 0.5 && (G.form.v === "hush" || G.crowd.v === "hush")) {
    const loud = mix.filter(m => m.t.g.form !== "hush"), pickL = k => { let r = R() * loud.reduce((a, m) => a + m.w, 0); for (const m of loud) { r -= m.w; if (r <= 0) return m; } return loud[0]; };
    ["form", "crowd"].forEach(k => { if (G[k].v === "hush") { const m = pickL(); G[k] = { v: m.t.g[k], from: m.t.id }; } });
    fixes.push({ k: "crowd", v: G.crowd.v, why: "The sports that ask for silence hold only " + Math.round(quiet * 100) + "% of the mix, so they are outvoted and the crowd makes noise." });
  }
  if (G.form.v === "hush" || G.crowd.v === "hush") {
    if (G.form.v !== "hush") fix("form", "hush", "The crowd keeps quiet, so there is no tune: silence while it is live, then applause.");
    if (G.crowd.v !== "hush") fix("crowd", "hush", "The music is silence, so the crowd keeps quiet until it is over.");
    return { G, fixes };
  }
  if (G.lead.v === "pipes" && G.harm.v !== "drone") fix("harm", "drone", "Bagpipes cannot stop their drones, so the harmony is a drone whatever else was asked.");
  if (G.lead.v === "bugle" && !["harmonics", "monotone"].includes(G.scale.v)) fix("scale", "harmonics", "A bugle has no valves; it can only play the notes of its natural harmonic series.");
  if (MICRO(G.scale.v) && ["organ", "pan", "synth", "accordion", "guitar", "brass", "orchestra"].includes(G.lead.v)) fix("scale", G.scale.v === "shur" ? "phrygian" : "majpent", "A " + MGENE.lead.opts[G.lead.v] + " cannot play between the twelve notes, so the scale is moved to the nearest one that fits.");
  if (MICRO(G.scale.v) && ["triads", "hymn", "power", "epic"].includes(G.harm.v)) fix("harm", "drone", "Chords built for twelve equal notes clash with this tuning, so the harmony becomes a drone.");
  if (G.meter.v === "free" && !["none", "body"].includes(G.drum.v)) fix("meter", "four", "A drum keeps strict time, so free time goes.");
  if (G.meter.v === "free" && G.clap.v !== "none" && G.clap.v !== "thunder") fix("clap", "none", "A crowd cannot clap along to free time.");
  if (G.clap.v === "thunder" && G.meter.v !== "free") fix("meter", "free", "The thunderclap speeds up as it goes, so the rhythm is free until it settles.");
  if (G.clap.v === "daehan" && !["four", "two"].includes(G.meter.v)) fix("clap", "onbeat", "The five-clap rhythm needs an even meter, so the crowd claps on the beat instead.");
  if (G.harm.v === "power" && G.lead.v === "voices" && G.drum.v === "none") fix("harm", "unison", "Power chords without amplifiers are just a crowd shouting, so everyone sings the tune.");
  if (G.crowd.v === "cant" && G.scale.v !== "monotone") fix("scale", "monotone", "A cant is one held note on one breath.");
  if (G.lead.v === "none" && G.crowd.v === "roar" && !["cycle"].includes(G.form.v)) fix("crowd", "sings", "No instrument carries the tune, so the crowd sings it.");
  if (G.horn.v === "vuvuzela") fixes.push({ k: "key", v: "B♭", why: "Vuvuzelas sound a B-flat, so the key is set by a plastic horn." });
  if (G.form.v === "praise" && !["singer", "voices", "fiddle"].includes(G.lead.v) && G.crowd.v !== "praise") fix("crowd", "praise", "A praise song needs someone to sing it, so a solo singer joins.");
  return { G, fixes };
}

// ---------- the composer ----------
const METERS = {
  two: { steps: 8, spb: 4, pulses: [0, 4] }, four: { steps: 16, spb: 4, pulses: [0, 4, 8, 12] }, three: { steps: 12, spb: 4, pulses: [0, 4, 8] },
  six: { steps: 12, spb: 6, pulses: [0, 6] }, nine: { steps: 9, spb: 2, pulses: [0, 2, 4, 6] }, free: { steps: 16, spb: 4, pulses: [0, 4, 8, 12] },
};
// Instruments: the sampler voice for the tune, the chords and the bass under each lead, and the range of the tune.
const BANDS = {
  brass: { lead: "trumpet", comp: "brass", bass: "trombone", lo: 62, hi: 77 }, trumpet: { lead: "trumpet", comp: "brass", bass: "trombone", lo: 62, hi: 79 },
  bugle: { lead: "trumpet", comp: null, bass: null, lo: 60, hi: 79 }, organ: { lead: "organ", comp: "organ", bass: "organ", lo: 62, hi: 79 },
  shawm: { lead: "oboe", comp: null, bass: "drone", lo: 64, hi: 81 }, pipes: { lead: "oboe", comp: null, bass: "drone", lo: 67, hi: 81 },
  flute: { lead: "flute", comp: null, bass: "drone", lo: 72, hi: 88 }, pan: { lead: "steelpan", comp: "steelpan", bass: "bass_finger", lo: 64, hi: 81 },
  voices: { lead: "voice_aah", comp: "voice_aah", bass: "voice_m", lo: 57, hi: 72 }, singer: { lead: "voice_m", comp: null, bass: "drone", lo: 52, hi: 67 },
  synth: { lead: "syn_brass", comp: "syn_pad", bass: "bass_synth", lo: 62, hi: 79 }, guitar: { lead: "gtr_lead", comp: "gtr_dist", bass: "bass_pick", lo: 59, hi: 79 },
  orchestra: { lead: "brass", comp: "strings", bass: "cello", lo: 60, hi: 77 }, accordion: { lead: "reed", comp: "reed", bass: "reed", lo: 62, hi: 79 },
  fiddle: { lead: "cello", comp: null, bass: "drone", lo: 50, hi: 67 }, lyre: { lead: "harp", comp: "harp", bass: null, lo: 60, hi: 77 }, none: { lead: null, comp: null, bass: null, lo: 55, hi: 67 },
};
// Syllables for chanting: vowel groups, with the consonants between them split so that the next syllable
// starts with the longest cluster English can start a syllable with ("Dodg-sket-ball", not "Dod-gsket-ball").
const ONSETS = new Set(["bl", "br", "cl", "cr", "dr", "fl", "fr", "gl", "gr", "pl", "pr", "sc", "sk", "sl", "sm", "sn", "sp", "st", "sw", "tr", "tw", "th", "sh", "ch", "wh", "ph", "qu", "str", "spr", "scr", "squ", "thr", "shr"]);
function syl(word) {
  const w = word.toLowerCase().replace(/[^a-zà-ÿ]/g, ""), V = /[aeiouyàéèêëïîôûü]/;
  if (!w) return [];
  const parts = w.match(/[aeiouyàéèêëïîôûü]+|[^aeiouyàéèêëïîôûü]+/g), out = []; let cur = "";
  parts.forEach((p, i) => {
    if (V.test(p[0])) { cur += p; return; }
    if (i === 0) { cur = p; return; }
    if (i === parts.length - 1) { cur += p; return; }
    let k = p.length; for (let j = 1; j <= p.length; j++) { const tail = p.slice(p.length - j); if (j === 1 || ONSETS.has(tail)) k = p.length - j; }
    out.push(cur + p.slice(0, k)); cur = p.slice(k);
  });
  if (cur) out.push(cur);
  if (out.length > 1 && /^[^aeiouy]*e$/.test(out[out.length - 1]) && out[out.length - 1].length <= 3) out[out.length - 2] += out.pop();
  return out.map((s, i) => i ? s : s[0].toUpperCase() + s.slice(1));
}
const WORDSETS = {
  ole: ["O", "lé,", "o", "lé,", "o", "lé,", "o", "lé!"], hey: ["Hey!"], kemari: ["A", "ri!", "Ya!", "Ō!"], uukhai: ["Uu", "khai!"], tenella: ["Tē", "nel", "la", "kal", "li", "ni", "ke!"],
  io: ["I", "o", "tri", "um", "phe!"], kabaddi: ["ka", "bad", "di"], charge: ["Charge!"], oh: ["Oh", "oh", "oh", "oh", "oh", "oh", "oh"],
};
function praiseLines(name, R) {
  const A = ["Sing of the " + name, "Raise up the " + name, "Here come the winners of " + name, "Tell them of the " + name],
    B = ["who did it the hard way", "who kept to every rule", "who never gave it up", "who won it fair and loud", "whose day it was today"];
  return [A[Math.floor(R() * A.length)], B[Math.floor(R() * B.length)], A[Math.floor(R() * A.length)], B[Math.floor(R() * B.length)]];
}

function composeMusic(M, S, opts) {
  opts = opts || {};
  const G = {}; for (const k in M.G) G[k] = M.G[k].v;
  const R = mulberry32((S.seed || 1) ^ 0x7a11 ^ (opts.sting ? 0x99 : 0)), ri = n => Math.floor(R() * n);
  const met = METERS[G.meter], band = BANDS[G.lead];
  const hush = G.form === "hush";
  // key
  let tonic = 55 + ri(8); if (G.horn === "vuvuzela") tonic = 58; if (G.lead === "bugle") tonic = 60;
  const sc = SCALES[G.scale], nS = sc.length, minorish = sc.includes(3) && !sc.includes(4);
  const P = d => { const o = Math.floor(d / nS), i = ((d % nS) + nS) % nS; return sc[i] + 12 * o; };
  const lo = band.lo, hi = band.hi, base = tonic + 12 * Math.round((((lo + hi) / 2) - tonic - 4) / 12);
  // tempo: forms that are sung slowly keep a sane pace; a speeding cycle accelerates
  let bpm = G.tempo; if (G.form === "hymn") bpm = Math.min(bpm, 84); if (G.form === "march") bpm = Math.max(96, Math.min(bpm, 140)); if (G.form === "fanfare") bpm = Math.max(84, bpm);
  if (G.meter === "six" && bpm > 130) bpm = Math.round(bpm * 2 / 3);
  // the plan: intro, body, ending (a sting is two bars)
  const bodyBars = opts.sting ? 0 : { fanfare: 8, march: 12, chant: 8, callresp: 8, hymn: 8, ode: 12, cycle: 12, riff: 8, praise: 8 }[G.form] || 8;
  const hasIntro = G.clap === "thunder" || G.lead === "bugle" || G.form === "fanfare" || G.words === "charge" || !["none", "body"].includes(G.drum) || ["vuvuzela", "goalhorn", "cowbell"].includes(G.horn);
  const introBars = opts.sting || !hasIntro ? 0 : (G.clap === "thunder" ? 3 : 2), endBars = 2, nb = introBars + bodyBars + endBars;
  // time map with acceleration (cycle, thunderclap) and free-time stretching
  const accel = G.form === "cycle" ? 0.4 : 0;
  const barLen = []; let t = 0; const barT = [];
  for (let b = 0; b < nb; b++) {
    const f = 1 + accel * Math.min(1, b / Math.max(1, nb - 3)), q = 60 / (bpm * f) / met.spb; // seconds per step
    barT.push(t); barLen.push(q * met.steps); t += q * met.steps * (G.meter === "free" ? 1.15 : 1);
  }
  const total = t + 2.5;
  const T = (b, s) => { const st = barLen[b] / met.steps; let x = barT[b] + s * st; if (G.meter === "free" && s > 0) x += (R() - 0.5) * st * 1.2; return x; };
  const stepDur = b => barLen[Math.min(b, nb - 1)] / met.steps;
  const ev = [], lyr = [], fx = [];
  const note = (part, b, s, steps, n, vel) => { const t0 = T(b, s); ev.push({ part, t: t0, d: Math.max(0.06, steps * stepDur(b) * 0.92), n, v: vel || 100 }); return t0; };
  const hit = (kit, b, s, n, vel) => ev.push({ part: "drum", kit, t: T(b, s), d: 0.1, n, v: vel || 100 });
  const sfx = (kind, tt, a) => fx.push(Object.assign({ kind, t: tt }, a || {}));
  // chords
  const Q = minorish ? "m" : "M";
  const PROG = { triads: [[0, Q], [5, Q], [7, "M"], [0, Q]], hymn: minorish ? [[0, "m"], [8, "M"], [3, "M"], [7, "M"]] : [[0, "M"], [5, "M"], [9, "m"], [7, "M"]], power: [[0, "5"], [10, "5"], [5, "5"], [0, "5"]], epic: [[0, "m"], [8, "M"], [3, "M"], [10, "M"]] };
  const prog = PROG[G.harm] || [[0, Q]];
  const chordAt = b => prog[(b - introBars + 64) % prog.length];
  const ctones = c => c[1] === "5" ? [0, 7] : c[1] === "m" ? [0, 3, 7] : [0, 4, 7];
  const snap = p => { let best = p, bd = 99; for (let o = -2; o <= 2; o++) for (const x of sc) { const c = tonic + x + 12 * o + 12 * Math.round((p - tonic) / 12), d = Math.abs(c - p); if (d < bd) { bd = d; best = c; } } return best; };
  const inRange = p => { while (p < lo) p += 12; while (p > hi) p -= 12; return p; };

  // ----- words -----
  const nameSyl = S.name.split(/\s+/).flatMap(syl).slice(0, 5);
  let words = G.words === "name" ? nameSyl.concat([""]) : G.words === "praise" ? null : (WORDSETS[G.words] || []);
  const lines = G.words === "praise" ? praiseLines(S.name, R) : null;

  // ----- the tune (a motif of the form's shape), for the body -----
  const tune = []; // {b, s, len, p, w}
  const bodyStart = introBars, bodyEnd = introBars + bodyBars;
  const deg0 = Math.round(((base - tonic) / 12) * nS);
  const phrase = (b0, nbars, kind, wordsArr) => {
    const out = []; let deg = deg0 + (kind === "fanfare" ? 0 : ri(3)), wi = 0;
    for (let b = b0; b < b0 + nbars; b++) {
      const c = chordAt(b), pulses = met.pulses, S0 = met.steps;
      let rhythm;
      if (kind === "fanfare") rhythm = b % 2 === 0 ? [[0, 1.33], [1.33, 1.33], [2.66, 1.34], [4, 4]].map(([s, l]) => [s * S0 / 8, l * S0 / 8]) : [[0, 3], [3, 1], [4, 4]].map(([s, l]) => [s * S0 / 8, l * S0 / 8]);
      else if (kind === "hymn") rhythm = pulses.map((s, i) => [s, (i === pulses.length - 1 && b % 2 === 1) ? S0 - s : (pulses[i + 1] || S0) - s]);
      else if (kind === "ode") rhythm = pulses.flatMap((s, i) => { const L = (pulses[i + 1] || S0) - s; return [[s, L / 2], [s + L / 2, L / 4], [s + L * 3 / 4, L / 4]]; });
      else if (kind === "riff") rhythm = [[0, 3], [3, 1], [4, 2], [6, 2], [8, 4], [12, 4]].map(([s, l]) => [s * S0 / 16, l * S0 / 16]);
      else if (kind === "cycle") { rhythm = []; for (let s = 0; s < S0; s += Math.max(1, Math.round(met.spb / 2))) rhythm.push([s, Math.max(1, Math.round(met.spb / 2))]); }
      else if (kind === "praise") rhythm = [[0, S0 / 4], [S0 / 4, S0 / 8], [S0 * 3 / 8, S0 / 8], [S0 / 2, S0 / 2]];
      else if (kind === "cant") { rhythm = []; for (let s = 0; s < S0; s += Math.max(1, met.spb / 2)) rhythm.push([s, met.spb / 2]); }
      else { // chant, march, callresp: syllables on eighths, last held
        const n = Math.max(2, Math.min((wordsArr || []).length || 4, S0 / Math.max(1, met.spb / 2)));
        const e = Math.max(1, Math.round(met.spb / 2)); rhythm = [];
        for (let i = 0; i < n; i++) rhythm.push([i * e, i === n - 1 ? S0 - i * e : e]);
        if (kind === "march") rhythm = rhythm.length > 3 ? rhythm : [[0, S0 / 4], [S0 / 4, S0 / 4], [S0 / 2, S0 / 2]];
      }
      rhythm.forEach(([s, l], j) => {
        const strong = met.pulses.includes(Math.round(s));
        if (kind === "cant") deg = deg0;
        else if (kind === "fanfare") { const ct = ctones(c); deg = null; const p = inRange(tonic + c[0] + ct[(j + (b % 2)) % ct.length] + 12 * Math.floor(j / ct.length)); out.push({ b, s, len: l, p, w: null }); return; }
        else if (kind === "cycle") deg += [1, -1, 1, 1, -2, 1, -1, -1][(j + b) % 8] * (R() < 0.8 ? 1 : 2);
        else if (kind === "riff") deg = deg0 + [0, 0, 2, 0, -1, -2][j % 6];
        else deg += strong ? (R() < 0.5 ? 1 : -1) * (1 + ri(2)) : (R() < 0.6 ? 1 : -1);
        let p = inRange(snap(P(deg) + tonic));
        if (strong && G.harm !== "none" && G.harm !== "drone" && G.harm !== "unison" && !MICRO(G.scale)) { const ct = ctones(c).map(x => (tonic + c[0] + x) % 12); if (!ct.includes(((Math.round(p) % 12) + 12) % 12)) { let bp = p, bd = 9; for (const x of ct) for (const o of [-12, 0, 12]) { const cand = Math.round(p) - ((Math.round(p) % 12) + 12) % 12 + x + o; if (Math.abs(cand - p) < bd) { bd = Math.abs(cand - p); bp = cand; } } p = inRange(bp); } }
        const w = wordsArr && wordsArr.length ? wordsArr[wi++ % wordsArr.length] : null;
        out.push({ b, s, len: l, p, w });
      });
      // end of a two-bar phrase on the tonic or fifth
      if ((b - b0) % 2 === 1 && out.length && kind !== "cycle" && kind !== "cant") { const L = out[out.length - 1]; L.p = inRange(snap(tonic + (R() < 0.7 ? 0 : 7))); }
    }
    return out;
  };

  if (!hush && !opts.sting) {
    const F = G.form;
    if (F === "chant" || F === "callresp" || F === "march" || F === "riff") {
      const motif = phrase(bodyStart, 2, F === "riff" ? "riff" : F === "march" ? "march" : (G.crowd === "cant" ? "cant" : "chant"), words);
      for (let r = 0; r < bodyBars / 2; r++) motif.forEach(n => { const up = F === "chant" && r === bodyBars / 2 - 1 && G.scale !== "monotone" ? 0 : 0; tune.push(Object.assign({}, n, { b: n.b + 2 * r, p: n.p + up, resp: F === "callresp" ? r % 2 : 0 })); });
      if (F === "march") { const B = phrase(bodyStart + 8, 4, "march", words); tune.splice(tune.findIndex(n => n.b >= bodyStart + 8)); B.forEach(n => tune.push(Object.assign(n, { p: inRange(snap(n.p + 5)) }))); }
      if (F === "callresp") { const ans = phrase(bodyStart + 1, 1, "chant", G.words === "name" && G.crowd === "respond" ? ["Oi!", "Oi!", "Oi!"] : words); tune.forEach((n, i) => { if (n.resp) { const a = ans[i % ans.length]; if (a) { n.p = a.p; n.w = a.w; n.s = a.s; n.len = a.len; } } }); }
    } else if (F === "hymn" || F === "ode" || F === "praise" || F === "fanfare" || F === "cycle") {
      const k = F === "praise" ? "praise" : F;
      if (F === "ode") { const a = phrase(bodyStart, 4, "ode", words), e = phrase(bodyStart + 8, 4, "ode", words); a.forEach(n => tune.push(n)); a.forEach(n => tune.push(Object.assign({}, n, { b: n.b + 4 }))); e.forEach(n => tune.push(n)); }
      else phrase(bodyStart, bodyBars, k, F === "praise" || F === "hymn" ? null : words).forEach(n => tune.push(n));
      if (lines) { let li = 0; const perLine = Math.max(1, Math.floor(bodyBars / lines.length)); for (let b = bodyStart; b < bodyEnd; b += perLine) { const ws = (lines[li++ % lines.length] || "").split(" "); const ns = tune.filter(n => n.b >= b && n.b < b + perLine); ns.forEach((n, i) => n.w = ws[i] || ""); } }
    }
  }
  // ----- render the tune into parts -----
  const crowdSings = ["sings", "vocal", "respond"].includes(G.crowd) || G.lead === "voices";
  const leadVoice = band.lead;
  tune.forEach(n => {
    const isResp = n.resp === 1;
    const who = G.crowd === "respond" ? (isResp ? "crowd" : "leader") : null;
    if (leadVoice && G.lead !== "voices" && !(who === "crowd")) note("lead", n.b, n.s, n.len, n.p, 104);
    if (crowdSings && (who !== "leader")) note("crowd", n.b, n.s, n.len, n.p - (n.p > 70 ? 12 : 0), 96);
    if (who === "leader") note("solo", n.b, n.s, n.len, n.p - (n.p > 67 ? 12 : 0), 100);
    if (G.crowd === "chants" && n.w) { note("chant", n.b, n.s, Math.min(n.len, met.spb), tonic - 12 + (n.s === 0 ? 0 : 5), 100); sfx("shout", T(n.b, n.s), { v: 0.5 }); }
    if (G.crowd === "praise" || (G.lead === "singer")) note("solo", n.b, n.s, n.len, n.p - (n.p > 67 ? 12 : 0), 100);
    if (G.crowd === "cant") note("solo", n.b, n.s, n.len * 0.8, tonic - 3 + 12 * 0, 90);
    if (n.w) lyr.push({ t: T(n.b, n.s), w: n.w });
  });
  if (G.crowd === "calls") for (let b = bodyStart; b < bodyEnd; b++) { const s = ri(met.steps); const w = (WORDSETS.kemari)[ri(4)]; note("solo", b, s, 2 + ri(4), tonic + [0, 2, 5, 7][ri(4)], 90 + ri(20)); lyr.push({ t: T(b, s), w }); sfx("clapone", T(b, s) + 0.3); }
  // ----- harmony and bass -----
  if (!hush) for (let b = opts.sting ? 0 : introBars; b < nb; b++) {
    const c = chordAt(b), last = b >= nb - endBars, root = tonic + c[0];
    const comp = band.comp, bass = band.bass;
    if (G.harm === "drone" || (bass === "drone" && G.harm !== "none")) { if (b === (opts.sting ? 0 : introBars) || b % 4 === 0) note("drone", b, 0, met.steps * 4, tonic - 12, 70), note("drone", b, 0, met.steps * 4, tonic - 5, 55); continue; }
    if (G.harm === "none" || G.harm === "unison") { if (bass && bass !== "drone" && !last) met.pulses.forEach((s, i) => i % 2 === 0 && note("bass", b, s, met.spb, tonic - 24 + (i ? 7 : 0), 92)); continue; }
    const ct = ctones(c).map(x => root + x);
    if (comp) {
      if (G.harm === "hymn" || last) ct.forEach(p => note("comp", b, 0, last ? met.steps * 2 : met.steps, p, 80));
      else met.pulses.forEach((s, i) => ct.forEach(p => note("comp", b, s, met.spb * (G.form === "march" ? 0.5 : 0.9), p, i ? 72 : 84)));
    }
    if (bass) {
      if (bass === "drone") continue;
      if (last) note("bass", b, 0, met.steps * 2, root - 24, 96);
      else if (G.form === "march" || G.meter === "two") met.pulses.forEach((s, i) => note("bass", b, s, met.spb * 0.7, root - 24 + (i % 2 ? 7 : 0), 96));
      else met.pulses.forEach((s, i) => note("bass", b, s, met.spb * 0.9, root - 24 + (i === 2 ? 7 : 0), 92));
    }
  }
  // ----- the intro: a fanfare figure, a horn call, or drums alone -----
  if (!hush && !opts.sting) {
    if (G.lead === "bugle" || G.form === "fanfare" || G.words === "charge") {
      const arp = [0, 4, 7, 12].map(x => inRange(tonic + x));
      [[0, 1], [1, 1], [2, 1], [3, 2], [6, 1], [7, 4]].forEach(([s, l], i) => note("lead", 0, s * met.steps / 8 * (8 / 8), l * met.steps / 8, arp[Math.min(3, [0, 1, 2, 3, 2, 3][i])], 110));
      if (G.words === "charge") { sfx("shout", T(1, 0), { v: 1.2, vowel: "a" }); lyr.push({ t: T(1, 0), w: "Charge!" }); }
    }
    if (G.clap === "thunder") for (let i = 0; i < 9; i++) { const tt = barT[0] + 4.6 * (1 - Math.pow(0.84, i)) / (1 - 0.84) * 0.36; sfx("clap", tt, { n: 1.4 }); sfx("shout", tt + 0.05, { v: 0.9, vowel: "u" }); if (i < 4) lyr.push({ t: tt, w: "Huh!" }); }
  }
  // ----- drums -----
  const DR = {
    march: { kit: "kit_march", fn: (b, s, beat, sp) => [[36, s % sp === 0 && beat % 2 === 0, 110], [38, s % 2 === 1 || (s % sp === 0 && beat % 2 === 1), s % sp === 0 ? 105 : 70], [49, b % 4 === 0 && s === 0, 90]] },
    rock: { kit: "kit_power", fn: (b, s, beat, sp) => [[36, s % sp === 0 && beat % 2 === 0 || s === sp * 2 + 2, 110], [38, s % sp === 0 && beat % 2 === 1, 110], [42, s % (sp / 2) === 0, 70], [49, b % 4 === 0 && s === 0, 90]] },
    machine: { kit: "kit_e808", fn: (b, s, beat, sp) => [[36, s % sp === 0, 112], [39, s % sp === 0 && beat % 2 === 1, 105], [42, s % sp === sp / 2, 80], [49, b % 8 === 0 && s === 0, 80]] },
    taiko: { kit: "kit_taiko", fn: (b, s, beat, sp) => [[36, s === 0 || (b % 2 && s === sp * 2), 115], [45, s % sp === 0 && beat > 0, 90], [47, s % 2 === 1 && R() < 0.5, 75], [37, s % sp === sp / 2, 70]] },
    samba: { kit: "kit_march", fn: (b, s, beat, sp) => [[45, s === sp, 115], [36, s === 0, 80], [38, true, s % sp === sp - 1 ? 95 : 55], [37, [3, 6, 10, 13].includes(s % 16), 85]] },
    bombo: { kit: "kit_march", fn: (b, s, beat, sp) => [[36, [0, 6, 8, 11, 12].includes(s), 112], [49, [0, 6, 11].includes(s), 70], [38, s % 2 === 1 && R() < 0.3, 50]] },
    timpani: { kit: "kit_march", fn: (b, s, beat, sp) => [[49, b % 4 === 0 && s === 0, 90], [45, s === 0, 100]] },
    davul: { kit: "kit_march", fn: (b, s) => [[36, [0, 4, 6].includes(s), 115], [37, [2, 3, 5, 7, 8].includes(s), 80]] },
    gongs: { kit: "kit_luogu", fn: (b, s, beat, sp) => [[36, s % 2 === 0, s % sp === 0 ? 100 : 70], [49, s % sp === 0 && beat % 2 === 0, 95], [51, s % sp === sp / 2, 80]] },
    samul: { kit: "kit_samul", fn: (b, s, beat, sp) => [[36, s === 0 || s === sp * 2, 110], [38, s % 2 === 0, s % sp === 0 ? 95 : 65], [49, b % 2 === 0 && s === 0, 85], [51, s % sp === 0, 70]] },
    body: { kit: null, fn: () => [] }, none: { kit: null, fn: () => [] },
    dhol: { kit: "perc_tabla", fn: (b, s) => [[36, [0, 4, 8, 12].includes(s % 16), 115], [45, [3, 6, 11, 14].includes(s % 16), 95], [41, [7, 15].includes(s % 16), 80]] },
    goblet: { kit: "perc_hand", fn: (b, s) => [[70, [0, 10].includes(s % 16), 110], [74, [4, 6, 12, 14].includes(s % 16), 90], [72, [7, 15].includes(s % 16), 60]] },
    thai: { kit: "perc_hand", fn: (b, s, beat, sp) => [[79, [0, 6, 10].includes(s % 16), 100], [81, [3, 8, 13].includes(s % 16), 90], [97, s % sp === 0 && beat % 2 === 1, 85], [98, s % sp === 0 && beat % 2 === 0, 80]] },
    frame: { kit: "perc_hand", fn: (b, s, beat, sp) => [[78, s % sp === 0, 105], [80, s % sp === sp / 2 || (sp === 6 && s % sp === 3), 80], [81, R() < 0.12, 60]] },
    afro: { kit: "perc_hand", fn: (b, s, beat, sp) => [[86, [0, 2, 4, 5, 7, 9, 11].includes(s % 12), 85], [82, s % sp === 0, 105], [62, s % sp === 3, 80]] },
    conga: { kit: "perc_hand", fn: (b, s) => [[62, [0, 3, 6].includes(s % 8), 90], [64, [4, 7].includes(s % 8), 95], [84, [0, 2, 4, 6].includes(s % 8), 60], [60, s % 8 === 0, 80]] },
    waterdrum: { kit: "perc_hand", fn: (b, s, beat, sp) => [[79, s % (sp / 2) === 0, s % sp === 0 ? 100 : 85]] },
  };
  const D = DR[G.drum];
  if (!hush && D && D.kit) for (let b = 0; b < nb; b++) {
    const last = b >= nb - endBars;
    if (last) { if (b === nb - endBars) { hit(D.kit, b, 0, D.kit.startsWith("kit") ? 49 : D.fn(b, 0, 0, met.spb)[0][0], 115); if (D.kit.startsWith("kit")) hit(D.kit, b, 0, 36, 115); } continue; }
    if (b === nb - endBars - 1 && D.kit.startsWith("kit")) { for (let s = 0; s < met.steps; s++) hit(D.kit, b, s, s < met.steps / 2 ? 38 : [45, 47, 50][s % 3], 70 + s * 3); continue; }
    for (let s = 0; s < met.steps; s++) { const beat = Math.floor(s / met.spb); D.fn(b, s, beat, met.spb).forEach(([n, on, v]) => { if (on) hit(D.kit, b, s, n, v); }); }
  }
  if (G.drum === "timpani" && !hush) for (let b = 0; b < nb; b++) { if (b >= nb - endBars) { if (b === nb - endBars) for (let i = 0; i < 12; i++) note("timp", b, i * 0.5, 0.5, tonic - 24, 70 + i * 3); continue; } note("timp", b, 0, met.spb, tonic - 24 + (b % 2 ? 7 : 0), 105); }
  // ----- hands and feet -----
  for (let b = 0; b < nb - 1 && !hush; b++) {
    const st = s => T(b, s);
    if (G.clap === "stompclap") for (let s = 0; s < met.steps; s += met.spb * 2) { sfx("stomp", st(s)); sfx("stomp", st(s + met.spb / 2)); sfx("clap", st(s + met.spb), { n: 1.2 }); }
    else if (G.clap === "backbeat") met.pulses.forEach((s, i) => i % 2 && sfx("clap", st(s)));
    else if (G.clap === "onbeat" && b >= introBars) met.pulses.forEach(s => sfx("clap", st(s), { n: 0.8 }));
    else if (G.clap === "daehan" && (b - introBars) % 2 === 1) [0, 2, 6, 8, 12].forEach(s => sfx("clap", st(s * met.steps / 16), { n: 1.3 }));
    else if (G.clap === "slap") met.pulses.forEach((s, i) => { sfx("stomp", st(s)); sfx("slap", st(s + met.spb / 2)); });
    else if (G.clap === "clappers" && b % 4 === 0) [0, 2, 3].forEach(i => sfx("clappers", st(i * met.spb / 2)));
    else if (G.clap === "letsgo" && b >= introBars && (b - introBars) % 2 === 1) [0, 4, 8, 10, 12].forEach(s => sfx("clap", st(s * met.steps / 16), { n: 1.2 }));
  }
  // The Korean chant itself sits on the bar before the claps
  if (G.clap === "daehan" && !hush) for (let b = introBars; b < nb - endBars; b += 2) { const ws = nameSyl.length >= 2 ? nameSyl.slice(0, 4) : ["Dae", "han", "min", "guk"]; ws.forEach((w, i) => { const s = [0, 6, 8, 12][i] * met.steps / 16; note("chant", b, s, i ? 2 : 5, tonic - 12 + (i ? 0 : 3), 100); sfx("shout", T(b, s), { v: 0.5 }); lyr.push({ t: T(b, s), w }); }); }
  if (G.clap === "letsgo" && !hush) for (let b = introBars; b < nb - endBars; b += 2) { ["Let's", "go", ...nameSyl.slice(0, 2)].forEach((w, i) => { const s = [0, 4, 8, 10][i] * met.steps / 16; sfx("shout", T(b, s), { v: 0.6 }); note("chant", b, s, 2, tonic - 12 + (i === 1 ? 5 : 0), 95); lyr.push({ t: T(b, s), w }); }); }
  // ----- noisemakers -----
  const tEnd = barT[nb - endBars];
  if (G.horn === "goalhorn") { [0, 1.15, 2.3].forEach(o => sfx("goalhorn", (opts.sting ? 0 : tEnd) + o, { d: 1.0 })); if (!opts.sting) [0, 1.15].forEach(o => sfx("goalhorn", o, { d: 1.0 })); }
  if (G.horn === "vuvuzela") for (let tt = 0; tt < total - 1; tt += 0.25 + R() * 0.6) sfx("vuvu", tt, { d: 0.4 + R() * 1.4 });
  if (G.horn === "airhorn") for (let b = introBars; b < nb; b += 4) [0, 0.18, 0.36, 0.56].forEach((o, i) => sfx("airhorn", T(b, 0) + o, { d: i === 3 ? 0.6 : 0.12 }));
  if (G.horn === "conch") [0, tEnd].forEach(tt => sfx("conch", tt, { d: 2.2, n: tonic - 12 }));
  if (G.horn === "cowbell") for (let tt = 0; tt < total - 1; tt += 0.09 + R() * 0.12) sfx("cowbell", tt);
  if (G.horn === "rattle") for (let b = introBars; b < nb; b += 2) sfx("rattle", T(b, 0), { d: 1.4 });
  if (G.horn === "whistle") for (let b = introBars; b < nb; b += 2) [0, 0.12, 0.24].forEach(o => sfx("whistle", T(b, 0) + o, { d: 0.09, n: 91 }));
  if (G.horn === "bell") for (let b = 0; b < nb; b += 4) sfx("bell", T(b, 0));
  // ----- the crowd: always there; louder at the end -----
  if (hush) { sfx("hush", 0); sfx("applause", 2.2, { d: 6, v: 0.55 }); return { G, M, bpm, tonic, met, ev: [], fx, lyr: [{ t: 0.2, w: "Quiet, please." }, { t: 2.4, w: "(applause)" }], total: 9, barT, nb, sections: [] }; }
  sfx("roar", 0, { d: total, v: opts.sting ? 0.9 : 0.35 });
  sfx("roar", tEnd - 0.4, { d: 3.2, v: 1.0 });
  if (opts.sting) sfx("roar", 0, { d: 2.6, v: 1.1 });
  ev.sort((a, b) => a.t - b.t); lyr.sort((a, b) => a.t - b.t);
  const sections = opts.sting ? [] : [{ t: 0, name: "intro" }, { t: barT[introBars], name: G.form }, { t: tEnd, name: "ending" }];
  return { G, M, bpm, tonic, met, ev, fx, lyr, total, barT, nb, sections };
}

// The piece's title
function musicTitle(S, G) {
  const F = { fanfare: "Fanfare for", march: "March of", chant: "Chant for", callresp: "Call and Answer for", hymn: "Hymn to", ode: "Victory Ode for", cycle: "Ring Music for", riff: "Riff for", praise: "Praise Song for", hush: "Silence for" }[G.form.v];
  return F + " the " + S.name;
}
const KEYNAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

// Everything in one call: from the sport (and where and when) to a playable piece.
function makeMusic(S, ctx) {
  const mix = musicMix(S, ctx), M = spliceMusic(S, mix, S.seed || 1), piece = composeMusic(M, S), sting = composeMusic(M, S, { sting: true });
  return { mix, M, piece, sting, title: musicTitle(S, M.G), key: KEYNAMES[((piece.tonic % 12) + 12) % 12] };
}

// ================= sound =================
// The band plays through The Mutt's 16-bit sampler (audio/spc.js), one sonic language for every tradition.
// The crowd (roar, claps, stomps, shouts, applause) is synthesized here from noise.
const MUSICAUDIO = (() => {
  let SPC = null, loading = null;
  async function loadSpc() { if (SPC) return SPC; if (!loading) loading = import("./audio/spc.js").then(m => SPC = m.default); return loading; }
  function makeNoise(ctx, sec) { const n = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
  // a crowd's clap: many claps close together, each a short burst of filtered noise
  function makeClap(ctx, people) {
    const sr = ctx.sampleRate, n = Math.round(sr * 0.22), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let p = 0; p < people; p++) { const o = Math.round((Math.random() * 0.05 + (p === 0 ? 0 : Math.random() * 0.02)) * sr), f = 0.25 + Math.random() * 0.35, amp = 0.5 + Math.random() * 0.5; let y = 0, y2 = 0; for (let i = 0; i < 0.03 * sr && o + i < n; i++) { const x = Math.random() * 2 - 1; y += f * (x - y); y2 += 0.5 * (y - y2); d[o + i] += (y - y2) * amp * Math.exp(-i / (0.006 * sr)) * 2.2; } } }
    return b;
  }
  function makeStomp(ctx) {
    const sr = ctx.sampleRate, n = Math.round(sr * 0.35), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let p = 0; p < 40; p++) { const o = Math.round(Math.random() * 0.04 * sr), f0 = 55 + Math.random() * 40; let y = 0; for (let i = 0; o + i < n; i++) { const t = i / sr, x = Math.random() * 2 - 1; y += 0.04 * (x - y); d[o + i] += (Math.sin(2 * Math.PI * f0 * t) * 0.6 + y * 4) * Math.exp(-t / 0.06) * 0.05; } } }
    return b;
  }
  function makeIR(ctx, sec) { const sr = ctx.sampleRate, n = Math.round(sr * sec), b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6) * (i < sr * 0.012 ? i / (sr * 0.012) : 1); } return b; }

  class Band {
    constructor(ctx) { this.ctx = ctx; this.inst = new Map(); this.nodes = []; }
    async init() {
      const ctx = this.ctx, S = await loadSpc(); await S.init(ctx); this.S = S;
      this.out = ctx.createGain(); this.out.gain.value = 0.7;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.out.connect(comp); comp.connect(ctx.destination);
      this.dry = ctx.createGain(); this.dry.connect(this.out);
      this.rev = ctx.createConvolver(); this.rev.buffer = makeIR(ctx, 2.4); const wet = this.wet = ctx.createGain(); wet.gain.value = 0.22; this.rev.connect(wet); wet.connect(this.out);
      this.bus = ctx.createGain(); this.bus.connect(this.dry); this.bus.connect(this.rev);
      this.noise = makeNoise(ctx, 3); this.clapB = [makeClap(ctx, 34), makeClap(ctx, 60)]; this.stompB = makeStomp(ctx);
      return this;
    }
    voice(name, opts) {
      const key = name + "|" + JSON.stringify(opts || {}); if (this.inst.has(key)) return this.inst.get(key);
      const pre = this.S.presets[name]; if (!pre) return null;
      const g = this.ctx.createGain(); g.gain.value = (opts && opts.gain) || 1; g.connect(this.bus);
      const v = this.S.create(this.ctx, g, Object.assign({}, pre, opts && opts.tune ? { tune: opts.tune } : {})); v.gain = g;
      this.inst.set(key, v); return v;
    }
    src(buf, t, gain, rate, off, dur) { const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = gain; s.connect(g); g.connect(this.bus); s.start(t, off || 0, dur); this.nodes.push(s); return { s, g }; }
    roar(t, d, v) {
      const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.6;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18 * v, t + Math.min(0.6, d / 3)); g.gain.setValueAtTime(0.18 * v, t + d * 0.6); g.gain.linearRampToValueAtTime(0, t + d);
      s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(this.bus); s.start(t, Math.random() * 2); s.stop(t + d + 0.1); this.nodes.push(s);
    }
    shout(t, v, vowel) {
      const ctx = this.ctx, F = { e: [600, 1900], a: [800, 1250], u: [350, 800], o: [500, 900] }[vowel || "e"], s = ctx.createBufferSource(); s.buffer = this.noise;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      F.forEach((f, i) => { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = 3.5; const gg = ctx.createGain(); gg.gain.value = i ? 0.6 : 1; s.connect(b); b.connect(gg); gg.connect(g); });
      g.connect(this.bus); s.start(t, Math.random() * 2, 0.4); this.nodes.push(s);
    }
    play(piece, opts) {
      opts = opts || {}; const ctx = this.ctx, t0 = Math.max(ctx.currentTime + 0.12, (this.quietAt || 0) + 0.02), G = piece.G, band = BANDS[G.lead];
      const ok = x => Number.isFinite(x);
      const VO = {
        lead: [band.lead, { gain: 0.8 }], comp: [band.comp, { gain: 0.35 }], bass: [band.bass === "drone" ? "drone" : band.bass, { gain: 0.6 }], drone: ["drone", { gain: 0.45 }],
        solo: [G.crowd === "praise" || G.lead === "singer" ? "voice_m" : "voice_m", { gain: 0.8 }], chant: ["voice_m", { gain: 0.5 }], timp: ["timpani", { gain: 0.8 }],
      };
      piece.ev.forEach(e => {
        if (!ok(e.t) || !ok(e.n) || !ok(e.v)) return;
        const t = t0 + e.t; if (!ok(e.d) || e.d < 0.03) e = Object.assign({}, e, { d: 0.03 });
        if (e.part === "drum") { const k = this.voice(e.kit, { gain: 0.75 }); if (k) k.noteOn(e.n, e.v, t); return; }
        if (e.part === "crowd") { // many people: three voices a little out of tune and time
          [["voice_aah", 0, 0.5], ["voice_m", 0.1, 0.35], ["voice_aah", -0.12, 0.35], ["voice_f", 0.06, 0.22]].forEach(([nm, tu, g], i) => { const v = this.voice(nm, { gain: g, tune: tu }); if (!v) return; const tt = t + i * 0.012, n = nm === "voice_m" && e.n > 62 ? e.n - 12 : e.n; v.noteOn(n, e.v, tt); v.noteOff(n, tt + e.d); });
          return;
        }
        const vo = VO[e.part]; if (!vo || !vo[0]) return; const v = this.voice(vo[0], vo[1]); if (!v) return;
        v.noteOn(e.n, e.v, t); v.noteOff(e.n, t + e.d);
      });
      piece.fx.forEach(f => {
        const t = t0 + f.t;
        switch (f.kind) {
          case "roar": this.roar(t, f.d, f.v); break;
          case "applause": for (let i = 0; i < 70; i++) this.src(this.clapB[i % 2], t + Math.random() * f.d, 0.12 * f.v * (1 - i / 90), 0.85 + Math.random() * 0.3); break;
          case "clap": this.src(this.clapB[1], t, 0.6 * (f.n || 1)); break;
          case "clapone": this.src(this.clapB[0], t, 0.25); break;
          case "stomp": this.src(this.stompB, t, 1.1); break;
          case "slap": this.src(this.clapB[0], t, 0.5, 0.6); break;
          case "clappers": { const k = this.voice("perc_hand", { gain: 0.8 }); if (k) k.noteOn(83, 120, t); break; }
          case "shout": this.shout(t, f.v || 0.6, f.vowel); break;
          case "goalhorn": { const v = this.voice("brass", { gain: 0.9 }); [38, 45, 50, 54].forEach(n => { v.noteOn(n, 127, t); v.noteOff(n, t + f.d); }); const v2 = this.voice("trombone", { gain: 0.7, tune: 0.2 }); [38, 50].forEach(n => { v2.noteOn(n, 127, t); v2.noteOff(n, t + f.d); }); break; }
          case "vuvu": { const v = this.voice("trombone", { gain: 0.16, tune: (Math.round(f.t * 7) % 5 - 2) * 0.16 }); v.noteOn(58, 100, t); v.noteOff(58, t + f.d); break; }
          case "airhorn": { const v = this.voice("syn_brass", { gain: 0.5 }); [74, 79].forEach(n => { v.noteOn(n, 120, t); v.noteOff(n, t + f.d); }); break; }
          case "conch": { const v = this.voice("trombone", { gain: 0.6 }); v.noteOn(f.n, 110, t); v.noteOff(f.n, t + f.d); break; }
          case "cowbell": { const k = this.voice("perc_hand", { gain: 0.25 }); if (k) k.noteOn(84, 60 + Math.random() * 50, t); break; }
          case "rattle": for (let i = 0; i < f.d / 0.035; i++) this.src(this.clapB[0], t + i * 0.035, 0.09, 1.8, 0, 0.03); break;
          case "whistle": { const v = this.voice("flute", { gain: 0.5 }); v.noteOn(f.n || 91, 120, t); v.noteOff(f.n || 91, t + f.d); break; }
          case "bell": { const v = this.voice("bell", { gain: 0.5 }); if (v) { v.noteOn(84, 110, t); v.noteOff(84, t + 1.2); } break; }
          case "hush": break;
        }
      });
      this.t0 = t0; this.piece = piece; return t0;
    }
    // Stopping keeps the instruments: they are made once and reused, so a match full of scores costs nothing extra.
    stop() {
      const ctx = this.ctx, t = ctx.currentTime, g = this.out.gain, q = t + 0.13;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.12);
      this.inst.forEach(v => { try { v.flush ? v.flush(q) : v.allOff(q); } catch (_) { } });   // drops notes still to come, too
      // a fresh reverb, so the old piece's tail does not ring on under the next one
      const old = this.rev; setTimeout(() => { try { old.disconnect(); this.bus.disconnect(old); } catch (_) { } }, 130);
      this.rev = ctx.createConvolver(); this.rev.buffer = old.buffer; this.rev.connect(this.wet); this.bus.connect(this.rev);
      this.nodes.forEach(n => { try { n.stop(q); } catch (_) { } }); this.nodes = [];
      g.setValueAtTime(0.7, q + 0.03); this.quietAt = q + 0.03;
      this.piece = null;
    }
  }
  let live = null;
  async function band() { if (live) return live; const AC = window.AudioContext || window.webkitAudioContext; const ctx = new AC(); live = await new Band(ctx).init(); return live; }
  return { Band, band, loadSpc };
})();
