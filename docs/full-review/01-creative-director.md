# Critter Roll: the whole game, read for meaning (creative director)

Written Dec 13 2026 for Dan's request: "a full review of the game using the directors ... see what they think could be bettered ... have them discuss their finding and they find solutions". Read against `CLAUDE.md` ("Meaning comes first"), the handoff's first sections, `src/world/` (`data.js`, `app.js`, `action.js`, `world.js`, `pxworld.js`, `music.js`, `flavor.js`, `base.js`, `shell.html`) and the earlier reviews (`docs/review/05-art.md`, `docs/ui-review/`, `docs/gates-review/07-agreed.md`). I played the built `games/critter-roll/index.html` at 390x844 with real defaults for the opening, then with seeded saves and `WORLD.enter` for every map by day, eight maps by night, the keep, a leader duel, the pocket, the critter page, Home's objects and two after-the-lamp states. Screenshots are in `/tmp/claude-0/s/031466073274/scratchpad/full-review/creative/` (names below; the contact sheets `m1.png` to `m7.png`, `n1.png`, `e1.png`, `k1.png`, `rooms.png`, `win2.png` are one folder up). Nothing in the game, the tests or the other docs was changed.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it (you no longer need someone to keep it for you).**

---

## 1. What the game means today, as played

You touch a lit window in the dark, step out of the door of the house it belongs to, and the first thing the game asks of you, two tiles from that door, is to hit a wild creature until it falls (`08-first-wild.png`). Then its light gathers itself while you wait, and you walk into it: the keep. That order is the game. Between the places that do mean something (four trials that are each one act of keeping, gates that light by staying, a Lamp Tower you light by standing beside it, a Mom who slowly stops lighting the window), the minutes are spent in fights: wild critters charge you from five tiles away, about thirty people on the roads stop you with a "!" and a chase track, the four keepers fight you again after they have let you go, the Arena and the Watch are ladders of fights, and the one number always on screen, your level, mostly counts wins (a win is 10 XP, a keep is 3). The world is drawn as a land where lights are kept, but at night every house goes dark and so does the lantern in your hand; only Home's window is warm. As played, the game says: *a cosy land of keepers that you cross by fighting, with a few beautiful places where you are asked to stay.* The sentence is true in the set pieces and false in the daily minutes. The ending is played (the window you light each day), but the frame never notices it: the title still shows a light someone else keeps, and the deep places end by giving you a legendary critter.

---

## 2. Findings, most important first

### Broken or contradicting

#### B1. The game's most frequent verb is the blow, and it starts at Home's door

**What I saw.** In Sproutvale ("where you are kept") the first play after Fern is a fight: the wild critter placed by the door shows an HP bar and the attack button appears (`08-first-wild.png`). Every idle wild critter within five tiles switches to chase (`action.js:453`: `if ((near < 5 * e.TS || m.duel) ...) m.mode = 'chase'`). A keep happens only after its HP reaches 0 (`kill()`, `action.js:202`), so every kept critter was first beaten down (`10-wild-before.png` to `13-keep-ready.png`). The rare grass, the game's purest "the rare thing comes to the one who stays", stirs only with no wild critter within 4 tiles, so staying is gated by clearing the area by force (handoff, "Encounters"; the watch item about a chaser stuck behind a tree that keeps a patch from going quiet). The trainer level, the only number on the HUD, pays a win 10 XP and a keep 3 (`base.js:602`).

**Evidence that the game already knows the answer.** Sola in Frost Peaks: "They do not come when called. They come when you stop." (`app.js:608`). The rare grass, Wren's beds, Glacia's ice, the gate panes and the chamber lamps all run on one rule (`!WORLD.moving()` beside a thing). A critter "that woke for you keeps at the Common price" (`data.js`, `KEEP_COST` comment).

**Why it matters.** CLAUDE.md: "the meaning is something the player does ... This applies to the whole game, the daily loop included." The keep is the loop's verb and the theme's verb, and it is preceded by its opposite twenty times a day. The keep's own gather (200 particles coming home over 5 s) is tender; the blow before it contradicts it. This is the largest bug of meaning in the game because it is the most repeated moment.

**Proposal: the one who stays (LARGE; numbers are the gameplay director's).**
1. Wild critters are shy by default. An idle critter does not chase; it drifts away when you walk at it and comes toward you while you stand still within 4 tiles (the same `WORLD.moving()` test as the trials). One that reaches you settles beside you and the existing gather plays with no blow (`kill()` without damage: a new `settle(m)` that enters `ph: 'gather'`), kept at the usual price, or the Common price as "woke for you".
2. The fight stays where it means something: trainers who ask, the Watch, the Arena, the leaders' practice (B2), and critters that are restless (struck first, or the night's Dusk visitors). A struck critter still drops into the same gather, so nobody loses the action game.
3. The first critter at the door walks up to you while Fern speaks; the first keep of the game is played by standing still at home. That is the hint of every stay that follows.
4. XP for a stayed keep at least equals a win, so the visible number grows with the verb the game is about.
Verify: `openingtest` (first keep with no attack pressed), `raregrasstest` (no stuck chaser can block a patch), `acttest4` over real time.

#### B2. The keepers fight you after they let you go

**What I saw.** The seal is granted at the end of the trial (`gymDone`, `app.js:1027-1031`), and then talking to the leader starts a duel: "the trial was the door; the duel is for XP" (`app.js:1259`). The duel is introduced in the old genre voice: Glacia "My critters were born in the snow. They do not melt easily." (`app.js:603`), Blaze "My team burns at full power. Ready?" (`612`), Coral "Five critters, every one of them came back from a storm." (`629`), and when they beat you: "My flames need to rekindle. Come back tomorrow!", "My fleet is in the harbor. Challenge me again tomorrow." After a knockout Wren says "Four in bloom. I did not see you hurry.", a line about the trial, so the words and the act disagree. All four halls stage the leader the same way: on a pale dais between two braziers at the top of the room (`30-wren-open.png`, `map-day-gym-glacia.png`, `map-day-gym-blaze.png`, `map-day-gym-coral.png`): a boss room.

**Why it matters.** The handoff: "the keepers held it for you until you could, so their 'prove you can carry it' is letting go, not gatekeeping." The trial plays letting go; the duel straight after it plays the gym badge again, and pays 100 XP for it, the largest single award in the game.

**Proposal (SMALL for the words, MEDIUM for the hall).**
- Each leader is found at her work, not enthroned: Wren kneeling at the far bed, Glacia at the pool's far edge, Blaze at the woodpile, Coral beside the fifth lamp. The pale dais tile goes.
- After the seal the duel stays as an offer in the keeper's own voice, framed as practice, not a challenge (Wren: "Walk the beds with me a while." Glacia: "Stand with me. Do not move first."). Rewrite the four intros and four "come back tomorrow" lines in the trial's voice; one sentence each; `telltest` gets a rule that no leader line contains "battle", "team" or "challenge".
- Move the leader's first XP and essence to `gymDone`, so the reward follows the act that means something.

#### B3. At night every light goes out except Home's, including the one in your hand

**What I saw.** By day Cinderport's forge windows are bright orange; at night they are dull brown (`win2.png`, from `map-day-cinderport.png` / `map-night-cinderport.png`). Frosthold's longhouses, Coralbay's shell houses (with "a lamp left on beside" the door) and Sproutvale's cottages are all dark at night (`n1.png`). The night pass skips every place with a `kind` (`world.js:1418`, `if (p.kind || p.id === 'home') return;`), so only the Lab's right window glows. The lantern you carry, "the day's light is something you carry", draws its halo inside `drawPlayer` (`world.js:1113-1116`), before the night wash, so the 0.42 tint dims it (`pl4.png`: the player at night, no circle of light), while kept lamps are drawn after the tint (`world.js:1323`).

**Why it matters.** The sentence is a night image: a window lit for someone in the dark. A land of keepers whose houses all go dark at night says nobody is home. The art review found this exact bug and specified the fix ("warm inside everywhere; one light kept for you", `docs/review/05-art.md` F5); it was never built.

**Proposal (SMALL to MEDIUM).**
- Build 05-art F5 as written: after the tint, redraw every house's and gym hall's window rects in a dim `#E0B860` and the door lanterns with a 9 px halo; Home's window alone keeps `#FFD86B` and the 38 px halo.
- Move the hand lantern's halo into the post-tint `glows` list, its radius set by the flame (the day's light). At night the circle you walk in shrinks as you spend the day: the day's lamp, played in the dark, with no number.
Verify: a night pixel sample at a Frosthold window (warmer than the wall) and at the lantern (brighter than the ground at 20 rolls, smaller at 2).

#### B4. Two roads lost their place: a palette swallowed by a comment

**What I saw.** The Glacier Coast, the cold coast where a rowing boat comes in at dawn, is a green lawn with round deciduous trees (`map-day-route-fc.png`); it reads as Sproutvale. The Reef Causeway is the same green (`map-day-route-cc.png`). The cause is one line: `pxworld.js:26` ends the `PAL.peak` assignment with a `//` comment, and the `PAL['route-fc']` (frost ground, sea water) and `PAL['route-cc']` (tide sand, palms) assignments sit inside that comment, so they never run.

**Why it matters.** "The colours ... of a place must all convey the same intent." These are two of the three roads home. The Glacier Coast's whole meaning (waiting preserved, the row at dawn) is carried by cold; it is drawn warm.

**Proposal (SMALL, the cheapest fix in this review).** Put the two assignments on their own line. Then look at the eight sub-routes that inherit them (Frozen Shelf, Rime Strand, Gull Landing, The Skerry, Pier Road, Low Shoals, Steamvent Flats, Drowned Orchard). Add one check to `wildtest` or `ztest`: the ground pixel on `route-fc` is not the town's green.

#### B5. The tender moments still carry price tags, counters and an account tip

**What I saw.**
- While a kept critter's light gathers, an unaffordable keep floats "Needs 2 rolls" over it (`action.js:257`).
- The sign-in tip ("Tip: sign in (touch your portrait, then Save) so your progress is saved online ...") fires when you hold three critters, that is, right after a keep, and stays over the world on every map until tapped (`app.js:411`; `14-keep-after.png`, `map-day-mossbrook.png`, `map-day-frosthold.png`, `map-day-ascent.png`). It is the one tip the seals never retire (`app.js:395`).
- The critter page is headed "Critter Roll" with a lightning bolt "20/20" and a diamond "30", then a rarity tag, "Steady nature: balanced stats", "Level 12 · 0/130 XP", four stat bars (`22-critter-page.png`). The build plan's sentence for this page was "shows what it does as you play it, not as numbers"; only "Kept in Moss Forest." at the very bottom is that.
- The pocket's first word is "Level" with a big number (`20-pocket.png`), and "Lv" is the only number on the HUD. Since the gates, a level opens nothing (`gatetest`: "after the migration a level opens nothing new").
- The journal: "Clues about the Sealed Arch: 0 of 4." and "2 of the four fires kept." (`23-home-journal.png`). The favour givers: "Today it is this: beat Forager Sorrel." then "0 of 1 so far." (`app.js:1239`), and "That is today's. Tomorrow there is another."
- Settings still describe a slot machine: "Chimes for rolls, battles and level-ups." and "Skip the roll reveal and hit shakes." (`base.js:970`, `972`).

**Why it matters.** Each of these is small, but they sit on the moments that carry the meaning (the keep, the critter you kept, home's journal, a person asking for help). The UI review settled this direction with Dan ("the kept page: written in ink on paper, not lit on glass; gold is only for kept light"); these are the parts it did not reach.

**Proposal (SMALL each).**
- The keep you cannot afford: no words; the glow gathers only to half and fades, and the lantern in your hand gutters once (the same `gutter` the chamber lamps use).
- The account tip lives on the Save page and the shelf, never over the world.
- The critter page: its name, its picture, where and when it was kept, what it does in one line per verb. Header, currency chips, rarity, nature and stat bars go (or behind one fold for the gameplay director, never at the top).
- The level leaves the HUD and the top of the pocket (the portrait is enough); if the gameplay director needs it, it lives under the portrait as Fern's page count, not a level.
- The journal in sentences without counts (the per-road lines already do this; the "0 of 4" and "2 of the four fires" lines go). Favour givers say what they need, not a tally ("Forager Sorrel will not give up the clearing. Talk to her for me?"), and no "Tomorrow there is another."
- Settings: "Chimes for the world's sounds." / "Fewer shakes and flashes."

#### B6. Every room is the same room, so the statements are props on a rug

**What I saw.** All twelve city rooms, Pip's and Mira's houses, the Arena houses and Home share one template: three windows evenly spaced, a pair of beds side by side, the same two stools, a large coloured rug in the middle (`rooms.png`; `ROOM_STYLE` and `ROOM_LAYOUTS`, `world.js:744-746`). The statement objects the handoff describes (Clover's kettle, the hundred winters tallied, Bryn's small bed) are one-tile props beside the rug. Every house has two stools, so Home's "two chairs" (the hint of the ninth seat) is not singular. The Long Watch's lobby is 16 tiles wide; at phone width the view is 14, so its two wall lamps (`world.js:820`, x=1 and x=14), the room's whole meaning ("a lamp that does not go out"), sit at the screen edges while a gold rug fills the centre (`map-day-in-tower.png`). Its logbook still says "names and floors".

**Why it matters.** "Every element of a place ... must convey the same intent." In these rooms the largest element, the rug, says nothing, and the template repeats the one object (two seats) that Home uses to hint the arch.

**Proposal (MEDIUM).** The template drops the rug and the twin beds; each room's statement object goes in the centre and is drawn at two tiles (the kettle on a lit stove, the tally wall, the anvil, the net). Beds only where the room says so (Bryn's small one, Fennel's empty one). Two chairs only at Home. The Watch's lobby: the two lamps on the north wall either side of the stair, in view, the bench and blanket in front, no rug; the logbook says "names and nights".

### Could be better

#### C1. The ending is played but never answered by the frame, and the game's last gift is another gift

**What I saw.** After the great lamp ("The glass is warm."), you wake at Home with the window dark and light it each day by staying (`homeLitNow`, `app.js:848`); Mom: "The window was dark when I came down. I left it." This is the best writing in the game. But the title screen is unchanged: a window lit by someone else (`01-title.png`), so the first image of every later session still says "kept for you". The three deep places end by giving you a legendary critter: Veilcrown "looks at the empty seat, and then it chooses you instead" (`SAY.seat`, `app.js:363`), Slagback "settles against your boots" (`furnaceLit`), and on the first morning you light your own window, Wickling is on the sill (`SAY.window`, `app.js:364`; `objectUse` grants it). And nothing the player keeps is ever kept for someone else: the window, the posts and the gates all light the player's own way.

**Why it matters.** Dan's refinement is independence: you no longer need it kept for you. That is played. But "becoming the one who keeps it" has no one to keep it for, and the very morning that should prove you need nothing ends with something given.

**Proposal.**
- (SMALL) After `lampLit` the title shows the window dark; "Touch the light" becomes touching the dark glass, which lights with the same `light` sound before the game opens. Every session begins with your act.
- (MEDIUM, for Dan) The successor, no words: Remy already says "Professor Fern is usually just outside, greeting new trainers." (`app.js:760`). After the lamp, on a day you have lit the window, a small new trainer stands by Fern at dawn and later walks out of the west gate under the lamp you lit. Nothing is said or paid. You see your light used by someone who has not arrived yet, which is what every keeper in the game was doing for you.
- (Dan's call) Wickling stays on the sill as the window's own light (it can follow you on days the window is lit), so the first lit morning is not a reward.

#### C2. The title speaks another visual language, and the name speaks of a machine the game removed

**What I saw.** The title is a flat SVG house with a pointed gable roof in the UI font, Nunito (`shell.html:376-388`, `72`). Home in play is a round red shingle dome in pixel art with Pixelify type (`03-fern.png`). Touching the light at night drops you into full daylight (`03-fern.png` after `01-title.png`). "Critter Roll" names the Roll Shrine and the roll reveal, both gone; "roll" survives in the price of a keep, the Roll Ticket and Settings (B5).

**Why it matters.** "The title screen as the introduction to the whole experience." Its idea is right (one light, silence, the first sound is yours); its look introduces a different game.

**Proposal.** (SMALL) Draw the title with `PXW`'s own Home exterior (the cottage dome, the chimney's puff), scaled up, Pixelify type, the same night tint as the world; the cross-fade passes through the dusk tint for 0.3 s when the real hour is day. (Dan's call) The name: at least no "roll" in any word the player reads; a rename is his.

#### C3. The music has no motif that ties home, the lamps and the end

**What I saw (from `music.js`, unheard).** Sproutvale's theme is C G Am F, the stock pop progression, square wave with drums at 104 bpm (`music.js:5`), and it also plays inside Home and the Lab, because interiors take their parent's theme (`musicTrack`, `app.js:1555-1561`). The places of being kept have no music of their own. The end (`dg-lamp@lit`) is in E minor, the key the Watch, the night battles and Frost share: a good link between cold, waiting and the light, but not to home. There is a motif hiding in plain sight: the `light` sound is a C major arpeggio, C5 G5 C6 (`base.js:374`), and the town lead opens E5 G5 C6 (the same chord). `town@dark` keeps the drums and bass with no tune (`music.js:62-63`).

**Proposal (SMALL to MEDIUM, Dan's ear).**
- Home and the Lab get one indoor track: the town's night lead on a triangle, no drums, by day too (the inside of being kept).
- The great lamp's lit loop ends its eighth bar on C instead of B (Em to C), quoting the town's first bar, so the end resolves into home's key; the gate lamp's last pane plays the same three notes as `light`.
- `town@dark`: bass and a held pad only, no drums. A drum loop with no tune risks reading as a broken track ("withdrawn support must be felt, not look like a bug").

#### C4. The roads are full of people who stop you

**What I saw.** About eighteen route trainers stand on the roads with sight lines: when one sees you, the world pauses, an "!" appears and the 160 bpm `spotted` track plays (`world.js:1061`, `app.js:1549`). Their lines are the genre's stock: "The pass is steep, and so is my challenge!", "Race me, in a battle!", "Shh, you will scare the fish. Unless you want a battle?" (`app.js:682-690`), with the shared "That was a good battle. Come back tomorrow for another." The zone trainers too: Kiki "That was electric!", Marlo "Ahoy!".

**Why it matters.** The routes mean "the roads between the fires, kept walkable by people you mostly never meet". What you mostly meet are people who block them.

**Proposal (MEDIUM).** Route trainers become people at their work (Elm cutting, Signe at her ice hole, Brec with the wagon) who do not spot you; talk to one and a duel is offered in their own words, never imposed. Their opening lines become observations (the `telltest` rule for townsfolk, extended to trainers: no "battle" or "challenge" in a first line). The Arena stays the place where you go to be challenged. The `spotted` track then belongs only to the Arena's sand.

#### C5. "Someone" is said too often; one line explains

**What I saw.** The tending motif is spoken in the same sentence shape again and again: "Someone has oiled the hinges.", "Someone straightened them.", "A lamp on the wall. Somebody trims it." (twice), "Somebody sleeps here between watches.", "Someone sat here a long time.", "Nobody has moved it.", and more (16 object and NPC texts in `world.js`, `adventure.js`, `landmarks.js`, `app.js`). Home's chairs explain the hint outright: "Two chairs at the table. One of them has always been yours." (`world.js:809`).

**Why it matters.** Once is a hint; sixteen times in one sentence shape is a lesson, and a lesson is telling.

**Proposal (SMALL).** Half of these lose the "someone" clause and the art carries it instead (a fresh gleam of oil, a cup that steams, footprints in snow that are new each morning). Keep the ones where the absent person is the point (Fennel's cushion, the second cup). The chairs: "Two chairs at the table." and nothing else. A `telltest` cap: at most two `some(one|body)` texts per region.

#### C6. The Arena's meaning sits outside the sentence

**What I saw.** Its stated meaning is "a road of its own; five named rivals climbed one a day, in front of others" (handoff); its prize, Kindlemane, "has heard every crowd there is" (`data.js:78-80`). The art is a ring with a crowd (`map-day-arena.png`). Everything else in the game sits inside "keeping"; this place is about standing out.

**Proposal (SMALL).** Turn it toward "who is counted", which the place already holds: the names on the rail, "none crossed out". Your name is cut into the rail at the top step, and that is the hint of the ninth seat, met before the arch for most players (the Arena opens with the Ashwood Trail; the arch needs four clues from four roads). Kindlemane's flavour speaks of the rail, not the crowd.

---

## 3. What works and must not be lost

- The title's idea: one light, silence, the first sound is the one you cause (`showTitle`; `musicTrack` returns null on the title).
- The four trials: each is one act that means its fire (Wren's stay, Glacia's stillness, Blaze's feeding, Coral's answer), with no sign stating a rule.
- The keep's gather: 200 motes coming home over 5 s, the glow walked into (`k1.png`). Keep it exactly; B1 only changes what comes before it.
- The gates with one pane per fire, and Wren standing silent at the first lamp.
- The help that leaves, in words that withdraw without explaining: Pip "You know all of this already. I just like standing here."; Mom's arc to "I did not light it tonight." and "The window was dark when I came down. I left it."; Joss "I trimmed mine anyway."
- The Lamp Tower's music as the fourth lamp (a layer per lamp kept), and the silence before the great lamp's sound.
- The night of darkness: help leaves once, and it hurts, and it sends you up.
- Region architecture outside (cottage, grove, longhouse, forge, shell), no words over buildings, the cold with no wind, flavour lines as things the speaker can see.

## 4. What I could not judge

- Any sound: every music judgement above is read from `music.js` and `base.js`, not heard.
- Feel and tempo: the 5 s gather, the 1.2 s pane, the 6 s great lamp, whether "stand still and it comes" would read without words on a thumb.
- Legibility on a real phone: the 6 px lantern, the pane marks, the night tint's strength on an OLED screen.
- A real play-through: I teleported with seeded saves, so the order, the walks and how often trainers actually stop a player in a session are inferred from the code. Some states in my screenshots are artefacts of the seeds (Wren's beds unbloomed with her trial flag set). The sign-in tip's repetition across maps is from my seeded tour; in real play it may show once until tapped.
- Whether B1 is worth its cost against the action game Dan built: that trade is for the gameplay director and Dan.
- Side note for the handoff (not changed): its "contradictions" list still marks the weather lines OPEN ("Volt critters love this weather"); `flavor.js` already speaks in observations, so that item is done.
