# MEGAsportz

A map of how sports are built. Tap the gaps between real sports to generate one nobody plays: its rulebook, its kit, and a match.

Live at https://linglab.org/megasportz/

- **Pooling window.** A second slider on Step 1 sets how far the blend reaches: from the single nearest sports, through a neighbourhood or a circle of land hundreds or thousands of km wide, out to the whole rules map or every bit of land on Earth.

- **Jumps, throws and lifts.** A ninth game engine, the measured attempt (`FORMS.fld` in `sim.js`): run-ups with a take-off line, throws from a circle with a power meter, a bar that rises each round with countback, and lifts judged by three lights. New traits: the heavy weight, skis and snow, boats, and "the best mark" as a target.
- **16-bit and 8-bit looks.** 16-bit is on by default; the button under the match cycles 16-bit → 8-bit → Smooth and is remembered. 8-bit draws chunkier and moves every colour to the nearest entry of the 8-bit console's fixed palette, at most 16 at once. The match and the kit are drawn at about the Super NES's 256 × 224, every pixel snapped to the few dozen 15-bit colours actually on screen, then enlarged with square pixels; the jumbotron uses Press Start 2P (SIL Open Font License, `fonts/`).
- **Watch or play.** Step 4 is watched, played against the computer, or played online by two people. Keyboard (arrows/WASD, A = Space/J/Z, B = Shift/K/X), a touch stick and buttons on phones, or a gamepad. Online rooms run on the shared relay (`wss://crush-commando-mp.samuelling.workers.dev/room/megasportz-CODE`); the host's browser runs `Sim`, sends `snap()` about 15 times a second, and the guest sends only inputs. `?room=CODE` joins; `?server=` points at another relay for testing.
- **Anthem (part of the match).** The victory music: played at full time with its words on the jumbotron, a short sting after each score, and an anthem section under the match with the piano roll and where each habit came from. 50 traditions, from Pindar's odes and sumo's tower drums to the stadium organ, the goal horn, NFL Films brass and Wimbledon's silence, each written as eleven musical habits with a place, a year and a reason. A sport inherits the music of the places its pieces came from; each habit is spliced from one tradition, a bandleader fixes what cannot be played, and the piece plays on The Mutt's 16-bit sampler (`audio/spc.js`) with a synthesized crowd. Turn on Sound in the match for a sting at every score and the piece at the end.
- **The match** is drawn as the main event: full width, floodlit stands of fans in both colours, a scoreboard, and a full-screen button.

## How it works

- **82 real sports**, each scored on **27 traits**: 19 of play (kind of game, object, how it is moved, carrying, offside, what the ground does, contact, scoring target, rhythm, clock, officials and so on) and 8 of kit.
- **The map** is multidimensional scaling of trait distances (classical MDS refined with SMACOF), so nearness means built alike. Lines show documented borrowing between sports.
- **The world map** (toggle on Step 1) puts each sport where it was invented or first written down. Tapping a place blends what is played there now, from a hand-built model of regional hotspots (strength 0 to 10) rather than survey data.
- **The year slider** (1500 BCE to today) works on both maps. Sports enter when first played and some fade; each place's mix changes as sports arrive (dated where known, otherwise spreading from their origin at the speed of the era); and real sports use their rules and kit as they stood that year (about sixty dated changes, from soccer's 1863 offside law to the 1921 striped shirt).
- **A pin** blends the nearest sports, weighted by distance and popularity. The kind of game is decided by vote; every other trait is inherited from one neighbour. A "committee" amends combinations that cannot physically work and lists each change.
- **The rulebook** is written from those traits. Each rule names its donor sport, the reason the rule exists (practical, safety, accident of history, class and custom, money and media) and the history behind it.
- **The match** is played by one of eight small simulators (invasion, net, wall, striking and fielding, target, combat, race, judged) reading the same traits, with the generated kit drawn on the players.

The Workshop tab has the full controls: map weights, blend sharpness, and a hand splice for every trait.

## Files

| File | What it holds |
| --- | --- |
| `data.js` | Trait definitions with their history notes, the 82 sports, sources |
| `world.js` | Country outlines (Natural Earth 1:110m, public domain, via the `world-atlas` package) |
| `geo.js` | Origin coordinates, the regional popularity model, projection and country lookup |
| `time.js` | When each sport existed, dated rule and kit changes, the year slider scale |
| `gen.js` | Distances, map layout, blending, the committee, the rulebook writer |
| `draw.js` | Projection, playing surfaces, figures in kit, objects |
| `sim.js` | The match engine |
| `music.js` | victory-music traditions, the splicer and bandleader, the composer, and the crowd synthesis |
| `audio/spc.js`, `audio/spc/` | The Mutt's 16-bit sampler and its sample bank |
| `app.js` | Map interaction, the four steps, workshop, notes |

No build step and no dependencies. Open `index.html`.

## Caveats

Trait scores are a simplified reading of each sport's rules, one value per trait. History notes come from the sources listed in the Notes tab; stories flagged as stories are stories. Matches are cartoons that obey the generated rules, not predictions of how the sport would really play.
