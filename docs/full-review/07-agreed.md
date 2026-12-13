# 07 The full review: what both directors agree on (Dec 13 2026)

Dan's request: "a full review of the game using the directors, report their finding and see what they think could be bettered ... have them discuss their finding and they find solutions".

The exchange:
- `01` creative director's review;
- `02` gameplay director's review;
- `04` gameplay director's reply;
- `05` creative director's round 2 and draft list;
- `06` gameplay director's final word.

This list holds only what both directors signed. Nothing here is built yet.

For every item:
- old saves keep loading (rule 3), and new fields get defaults;
- snapshots are re-accepted only after reading the diff;
- the item's one-sentence meaning goes into the handoff's Meaning section before it is built (CLAUDE.md).

Sizes:
- **small**: an evening, a file or two;
- **medium**: a day, several files, snapshots to re-accept;
- **large**: days, a new system or art.

## The agreed list, ranked by what matters most to the player

### 1. The daily verb is a blow before every keep

Raised by the creative director (B1), with the gameplay director's C3, C5 and B3. Size: large.

Build:
- **Shy by default.** Wild critters do not chase. A critter drifts away when you walk at it and comes toward you while you stand still within 4 tiles (`!WORLD.moving()`). When it reaches you it settles into the existing gather with no blow, kept at the usual price. The keep's motes, glow and 5 s gather stay exactly as they are.
- **Restless by exception.** These still fight:
  - a critter you strike first;
  - the night's Dusk visitors;
  - a share of spawns set by each region's temperament (starting values: about 0% in Sproutvale and Moss Forest, 20% in Frost, 30% on Tide and the climbs, 50% in Ember and Ashwood).
- **Who can be restless.** That share is drawn only from species you already keep, so the first meeting with any species is always a stay. A region where you keep none of its species has no restless spawns. Critters you let go that come back stay shy.
- **A restless critter that falls still gathers** like any other.
- **The stay pays what a knock-out paid.** A stayed keep gives the lead a knock-out's critter XP and counts toward the day's paid meetings (`ACT_ESS_CAP`).
- **After the light is spent,** a critter that settles beside you visits: half XP, then it goes back into the grass.
- **What you keep is what came to you.** The keep is written at the level it came at, inside the region's `WILD_LV` band (floor and ceiling per region, which replaces "lead ± 1 everywhere"), at stage 1.
- **The door critter** is Lv 1 and Common, costs 1 light, and walks up to you while Fern speaks: the first stay of the game.

Before building: measure with `actsim`/`milesim`. Critter XP per minute and essence per day must stay within ±20% of today's, in a region you have kept in for a day.

### 2. What you keep never comes with you

Today a keep is Lv 1, stage 1, and goes to the basket (`game.js:292`; the party is only ever set at `app.js:441` and `481`).

Raised by the gameplay director (B1, B4), with the creative director's "Go home". Size: medium (small code, re-balance through item 3).

Build:
- A keep is written with the level it was met at (item 1), at stage 1.
- It walks with you while fewer than three walk.
- The pocket's walker row gets "Go home". The critter walks off the map toward Sproutvale, reusing the kept walk's `leave` phase.
- The Lab basket stays the only place to bring a critter back.

### 3. The difficulty curve runs backwards

Glacia is Lv 1, Kai Lv 11 right after Wren's Lv 5, Marlo 19, the climbs 18. In sims, the party the game produces wins 1 to 14% of the duels between the first and third fire.

Raised by the gameplay director (B2). Size: medium.

Build:
- After items 1 and 2, measure one party per fire band with `actsim`/`milesim`.
- Tune every duel with `duelsim LV= PARTY=` to mash 55 to 70%:
  - the route, zone and city trainers;
  - the Arena ladder;
  - the dungeon guards;
  - the Lamp Tower guards and Maren.
- The keeper sits at her band's level, never below it.
- Glacia: size 3, pick 0.5.
- Re-run `src/sims/lbal5.py` on the shipped build or retire it. Keep one `duelsim` table per band in the archive.

### 4. The end is a wall at the seat and the forge

Orlen is Lv 17 and Hale Lv 18. Even a party of three critters at the level cap gets through only 33 to 46% of the time (`app.js:974`, `1131`).

Raised by the gameplay director (B2), with the creative director's watch. Size: small.

Build: **the keeper's watch.**
- Orlen and Hale get `watch: true`, and `startDuel` gives them a `night` (`action.js:388`, today tower-only). The night is about 30 s and starts at full HP.
- Still standing at dawn counts as a win (`action.js:429`), and so does knocking out all their critters. They step aside, and the seat and the furnace open as they do today.
- Tune with `duelsim` (add a pass-through) so a four-fire party gets through 55 to 70% of the time on mash.
- Only these two duels become watches.

### 5. The verbs are hidden, and the wheel punishes using them

Raised by the gameplay director (C2). Size: small.

Build:
- After a verb, the attack button returns to the quick slash. This needs Dan's yes (in the handoff's list of his decisions); it was measured as `smart2`, 6 to 27 points above mash.
- The verb sits on the wheel slot nearest the thumb.
- The first time in a fight that the lead's verb is ready, the ring pulses once in the type's colour (once per critter).

### 6. The keeper fights you after letting you go

Raised by the creative director (B2), with the gameplay director's B2 and C6. Size: medium.

Build:
- The fire's XP and first-win essence move to `gymDone`.
- Each keeper is found at her work (Wren at the far bed, Glacia at the pool's edge, Blaze at the woodpile, Coral by the fifth lamp), not on a dais.
- The duel is offered as practice in her own voice, for the daily rematch reward (`n.reward`).
- Her critters enter 3 tiles in front of her.
- The lead's health bar sits in the duel box.
- `telltest` bans "battle", "team" and "challenge" in keeper lines.

### 7. Night darkens every light, and the day's light cannot be read

Raised by the creative director (B3, B5), with the gameplay director's C7. Size: medium.

Build:
- `05-art` F5: every house window and door lantern is redrawn after the tint in a dim warm colour; Home's window alone is the brightest.
- The hand lantern's halo moves into `glows` (`world.js:1110-1116`, today under the night wash), its radius set by the light left, with a soft ground pool by day so the twenty keeps can be planned.
- A glow you cannot pay for gathers only to half and fades as you approach, and the lantern gutters. "Needs N rolls" (`action.js:257`) goes.
- Verify the lantern over real time.

### 8. Trainers stop you on every visit, with genre lines

`canChallenge` (`app.js:1710`) lets every unbeaten trainer spot you once per visit, forever.

Raised by the creative director (C4), with the gameplay director's `canChallenge` point. Size: medium.

Build:
- Trainers stand at their work and never spot you: `canChallenge` is false without `ladder`.
- An unbeaten trainer glances up when you pass within 3 tiles, with no "!" and no music, and the button reads "Talk to Kai".
- The duel is offered in their own words. Their opening lines become observations.
- The `spotted` track plays only on the Arena's sand.

### 9. Price tags, counters and tips sit on the tender moments

Raised by the creative director (B5), with the gameplay director's C4 and amendments. Size: medium (many small parts).

Build:
- The account tip moves to the Save page and the shelf.
- The trainer level leaves the HUD.
- The critter page shows its name, its level (small), where and when it was kept, and its verbs. The stat bars, nature and rarity go behind one fold ("How it fights"). There is no header and no currency chips, and no "20/20" in Fern's book.
- The basket drops "Power" and keeps the level.
- The journal drops "0 of 4" and "N of the four fires" and keeps its per-road lines.
- Favours become single acts ("spot the critter Bryn saw by the pond") with no tallies and no "Tomorrow there is another."
- The Settings words lose "rolls" and "roll reveal".

### 10. Glacier Coast and Reef Causeway draw as green lawns

`PAL['route-fc']` and `PAL['route-cc']` sit inside a comment at `pxworld.js:26`.

Raised by the creative director (B4). Size: small.

Build:
- Put both assignments on their own line.
- Sample the ground of both routes and their eight sub-routes in a test.

### 11. The road needs no critters

Raised by the gameplay director (C1), with the creative director's any-lead amendment. Size: medium.

Build: the lead takes part in each trial, with no words and no gate.

| Trial | Any lead | The region's kind |
|---|---|---|
| Wren's beds | x1.25 with the lead beside the bed | x1.5 for a Moss or Bloom lead |
| Blaze's braziers | +10% burn | +25% for an Ember or Volt lead |
| Glacia's ring | nothing | one tile wider for a Frost or Stone lead |
| Coral's lamps | nothing | the next lamp glows faintly in the listen phase, first round only, the first time the hall is played, with a Tide or Dusk lead |

Verify with `gymtest`/`gymtest2`, with and without the lead, over real time.

### 12. Every room is the same room; the Watch's lamps are off-screen

Raised by the creative director (B6), with the gameplay director's constraints. Size: medium.

Build:
- The room template drops the rug and the twin beds.
- Each room's statement object goes in the centre at two tiles, with a path from the door to every object checked in `housetest`.
- Two chairs only at Home.
- The Watch's lobby keeps its length and its open floor, with the lamps on the north wall either side of the stair and a logbook of "names and nights".

### 13. The ending is never answered by the frame

Raised by the creative director (C1), with the gameplay director's Wickling amendment. Size: small for the title, medium for Wickling.

Build:
- After the lamp, the title shows the window dark, and touching it lights it.
- For new saves Wickling is never kept. It sits on the sill and walks with you on lit days as a scenery critter (`ambient.js`), outside the party. Old saves keep theirs.
- The successor at dawn is Dan's call; it never stands in a gap or a doorway.

### 14. After the fourth fire, essence has nothing to do

Raised by the gameplay director (C8), with the creative director's conditions and C1. Size: medium.

Build:
- Evolving the walkers you kept at their level is the main sink.
- After the lamp, a road post can be trimmed by a stay that draws essence as the flame takes, with no price shown and no menu. With too little essence, the flame takes to half and gutters.
- A trimmed post (`trim:<id>` with a date, about seven days) stays lit on days your window is dark. There is no night of darkness after the lamp (`app.js:827`, `847`).
- The successor walks out along the posts you trimmed.
- Fern's milestones continue past 48 (shinies, the four secrets), paid in person.

### 15. A stuck chaser keeps the rare grass silent

A live bug until item 1 is built; after that it affects restless critters only.

Raised by the gameplay director (B3). Size: small.

Build:
- A chaser that has not closed distance for 2 s walks back to its home cell with `calmT` 6 s.
- The stir test ignores a critter with no straight line to the player.
- `raregrasstest` places a critter behind a tree next to the patch.

### 16. The title speaks another visual language

Raised by the creative director (C2). Size: small.

Build:
- Draw the title with `PXW`'s own Home at night, in Pixelify type.
- By day, add a 0.3 s pass through the dusk tint that never delays control (about 5 s today).
- No "roll" in any word the player reads. The name is Dan's call.

### 17. "Someone" is said too often, and one line explains

Raised by the creative director (C5). Size: small.

Build:
- About half of the roughly 11 "someone" clauses go, and the art shows the tending.
- The chairs line becomes "Two chairs at the table."
- `telltest` caps `some(one|body)` at two texts per region.

### 18. The Arena's meaning sits outside the sentence

Raised by the creative director (C6). Size: small.

Build:
- Your name is cut into the rail at the top step (the hint of the ninth seat).
- Kindlemane's flavour speaks of the rail, not the crowd.
- The ladder's levels go through item 3.

### 19. No musical motif ties home, the lamps and the end

Raised by the creative director (C3). Size: small to medium, waiting on Dan's ear.

Build:
- Home and the Lab get an indoor track: the town's night lead on a triangle wave, no drums.
- The great lamp's lit loop resolves on C, quoting the town's first bar.
- The gate's last pane plays the `light` notes.
- `town@dark` becomes bass and a held pad.

## Build order (separate from the ranking)

1. Cheap and independent, first: item 10 (one line), item 15, item 5, item 4.
2. Items 1, 2 and 3 in that order, each measured before the next. Item 1 changes the XP; item 2 changes the party that item 3 tunes against.
3. The rest in rank order. Items 6 and 8 should land with item 3, so the fights they reframe are already fair.

## HOLD points

None. The one open point (Orlen and Hale's win condition) is settled as item 4, the keeper's watch.

## Dan's calls (both directors agree they are his)

- The attack button returning to the quick slash after a verb (item 5).
- The successor at dawn (item 13).
- The game's name (item 16).
- Walker slots by trainer level, optional: two walkers at first, three from level 3. Otherwise the level simply stays in the pocket.
- Every music change (item 19).
- Whether old saves made before the fires build still open gates by level (`gates-review/07`, point 13; still open).

## What neither director could judge

- **Touch:** how the joystick, the attack wheel's 0.26 s hold and the stay feel under a thumb; whether players find the wheel; whether "stand still and it comes" reads without words.
- **Tempo:** the 5 s gather, the trials' timers, the watch's 30 s, the duel pace, the lantern's pool shrinking. Anything animated has to be logged over real time, and its feel can only be judged on a phone.
- **Sound:** every music and sound point was read from the code and never heard.
- **Phone readability:** the lantern pool by day, the duel health bars, two-tile room objects and the dimmed windows at night on a real screen and in real light.
- **People:** whether a real player dodges (the duel bots never do, so every win rate is a floor), how many knock-outs or stays a person makes in a day, and whether the Lab basket is found.
