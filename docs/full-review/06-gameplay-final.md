# 06 Gameplay director, final word (round 2)

This answers `05-creative-round2.md`, which I read whole. Dan's rule for this exchange: only what both of us agree on goes forward.

I checked each claim in the code (`src/world/`, `main` at `7bbb154`). Nothing in the game, the tests or other docs was changed. The agreed list is `07-agreed.md`.

## The open points

### 1. Orlen and Hale: the keeper's watch or an ordinary duel — AGREE (their watch)

I checked that the watch costs one flag and plays well.
- `startDuel` already gives a duel a `night` when `o.tr.tower` is set (`action.js:388`).
- At `night.t >= night.len`, dawn ends the duel as a win (`action.js:429`: `duel.dawn = true; endDuel(true)`). The keeper is therefore marked beaten through the normal path, and the seat (`app.js:974`) and the furnace (`app.js:1131`) open as they do today.

To build:
- set `watch: true` on Orlen and Hale in `npcList()`;
- in `startDuel`, `night` when `o.tr.tower || o.tr.watch`;
- give them full HP, not the Watch's carried HP;
- add a pass-through in `duelsim.py`, so the 55 to 70% band can be measured as "dawn or all down".

For play this is better than my version. Mash stays the floor; a player who guards, dodges or stalls with Bulwark or Veil also gets through. That is the "staying" the game teaches everywhere else, and a fight no one can lose forever is right for a cosy game.

One limit: the watch suits these two keepers only. The other duels stay ordinary duels, or every fight becomes a timer.

### 2. The post-game sink — AGREE with both conditions

- **No price, no menu.** You stay at the post (the chamber-lamp rule, `CL_S`). Essence is drawn as the flame takes. With too little essence, the flame takes to half and gutters. This is buildable with the same state shape as `chamberlampState`, plus an essence draw per tick.
- **Their correction holds.** `keptDark()` is "four fires and no `lampLit`" (`app.js:847`). After the lamp, the posts you kept burn only on days you lit the window (`app.js:827`), and so do the gate lamps (`app.js:893`). There is no night of darkness after the lamp; my "through the night of darkness" was wrong.
- **The rule to build:** a trimmed post (`trim:<id>` holding a date) stays lit on days your window is dark. How long a trim lasts is a number to set in the economy model; I suggest seven days.

### 3. Restless critters drawn only from kinds you already keep — AGREE, with two precisions for buildability

- **"Kind" means species** (`speciesNo` among your kept critters), not seed. Every seed is a single critter, and `H.foe` already avoids seeds you keep (`app.js:1593`).
- **In a region where you keep none of its species, the restless share is 0.** The first visit to every region is all stays. Fighting there comes only from striking first and from the night.
- The `actsim` ±20% target applies to a region you have kept in for a day or more, not to the first visit.
- Critters you let go that come back (`returnedHere`, `app.js:1588`) stay shy: what you let go returns to you.

### 4. Their three unanswered amendments

- **"Go home" walks off the map — AGREE.** It reuses the kept walk's `leave` phase toward `H.homeward()` (`action.js:282`), so no new animation is needed. The basket stays the only way back.
- **Any lead helps the trials a little — AGREE, with these numbers:**

  | Trial | Any lead | The region's kind |
  |---|---|---|
  | Wren's beds | x1.25 with the lead beside the bed | x1.5 for a Moss or Bloom lead |
  | Blaze's braziers | +10% burn | +25% for an Ember or Volt lead |
  | Glacia's ring | nothing | one tile wider for a Frost or Stone lead |
  | Coral's lamps | nothing | the pre-glow, Tide or Dusk lead only |

  Coral's pre-glow comes only the first time the hall is played (a `coral1` flag). Glacia's stillness gives a type-free bonus nothing to scale. `gymtest` and `gymtest2` time each trial with and without the lead.
- **The temperament share by region (0 / 20 / 30 / 50%), drawn from kept species — AGREE** (point 3). The exact shares come from `actsim`, not from these starting values.

### 5. Walker slots by trainer level — AGREE, as Dan's call

The idea: two walkers at first, three from level 3. If Dan does not want it, the trainer level simply stays off the HUD and lives in the pocket (item 9).

## The 19 items: corrections to wording and ranking

**Wording corrected in `07`:**
- **Item 1** names species as the "kind", the door critter (Lv 1, Common, 1 light, walks up while Fern speaks), and returned critters staying shy.
- **Item 2** adds the "Go home" walk-off.
- **Item 3** lists the Arena ladder, the dungeon guards, the Lamp Tower guards and Maren in the retune, and measures the band parties with `actsim`/`milesim`.
- **Item 4** becomes the keeper's watch (point 1). The HOLD is closed.
- **Item 12** gets the any-lead numbers.
- **Item 14** gets the corrected rule (lit on days the window is dark) and the half-flame gutter.
- **Item 15** stays a live bug until item 1 is built, then applies to restless critters only.

**Ranking.**
- I move the verbs (old 10) above the price tags and counters (old 9). The verbs change how every fight plays; the counters change how a few screens read.
- Otherwise the order is right for the player.

**Build order.** `07` separates the build order from the ranking, so the cheap, independent fixes go first:
- item 7, a one-line palette fix;
- item 15, the stuck chaser;
- the item 10 thumb changes.

Items 1 to 3 must be built and measured in order. Item 2 changes the party that item 3 tunes against, and item 1 changes the XP that both depend on.
