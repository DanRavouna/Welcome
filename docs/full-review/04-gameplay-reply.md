# 04 Gameplay director: reply to the creative director's full review (round 1)

This answers `01-creative-director.md` point by point. My own review is `02-gameplay-director.md`.

Dan's rule for this exchange: only what both of us agree on goes forward.

I checked each piece of evidence in the code (`src/world/`, `main` at `7bbb154`) and looked at `rooms.png`. Where a claim does not hold as written, I say so.

Nothing in the game, the tests or other docs was changed.

## 1. Verdicts, finding by finding

### B1. The most frequent verb is the blow, and it starts at Home's door: AMEND

**Evidence holds.**
- `action.js:453`: an idle critter within 5 tiles switches to `chase`.
- `kill()` at `action.js:202`: a keep happens only after 0 HP.
- The rare grass needs no wild critter within 4 tiles (`action.js:468-469`).
- Trainer XP is keep 3 and win 10 (`base.js:602`). The same table also pays a new species 25 and a favour 40, so "mostly counts wins" is true per act but not per day for a collector.

**I accept the problem.** The keep is the theme's verb, and it is preceded twenty times a day by its opposite. My B3 (a stuck chaser blocks the patch) is a symptom of the same rule.

**What I amend.** Their proposal, built as written, removes three things the rest of the game runs on:
- wild knock-outs are the only steady source of critter XP (about 124 knock-outs to take one critter from Lv 1 to Lv 20, from `game.js:300-301`, `data.js:150`);
- the first 18 knock-outs a day are a main source of essence (`ACT_ESS_CAP`, `data.js:154`);
- the knock-outs are the practice that the duels, the Watch and the Arena test.

Remove the blow and the party never grows, which makes my B1 and B2 worse, not better.

My amended solution is the combined one in §2, conflict 1: shy by default, restless by exception, and the stay pays what the blow paid.

### B2. The keepers fight you after they let you go: ACCEPT, with one change

**Evidence holds.**
- `app.js:1259` carries the comment "the trial was the door; the duel is for XP".
- The leader pays 100 XP (`base.js:602`) and the first win pays 20 to 35 essence (`app.js:1299`).
- The intros and "come back tomorrow" lines are as quoted.

**I accept:**
- each keeper is found at her work, not on a dais;
- the duel is offered as practice in the keeper's voice;
- the first-win XP and essence move to `gymDone`, so the reward follows the trial;
- `telltest` bans "battle", "team" and "challenge" in keeper lines.

**My change.** The practice duel must still be worth taking and winnable (my B2). Once the first-win reward moves away, give it the rematch's small daily reward (10 essence, the existing `n.reward` path), and tune it to its band's party, not below it (§2, conflict 2).

Moving the leader off the dais also fixes my C6 (the critters, the leader and two health bars stacked on one spot), provided her critters enter about 3 tiles in front of her.

### B3. At night every light goes out except Home's, including the one in your hand: ACCEPT, with one correction to the evidence

**Evidence mostly holds.**
- The night window pass skips every place with a `kind` and Home (`world.js:1418`).
- The kept lamps' halos are drawn after the tint (`world.js:1320`, `glows`).

**Correction.** The hand lantern is dimmed at night, not put out:
- `drawLantern` (`world.js:1110-1116`) already draws a halo at dusk and night;
- its radius already follows the day's light (`10 + 16 * k` px, alpha up to 0.32);
- it is drawn inside the player, before the night wash, so the wash dims it.

The fix is therefore smaller than it looks: move that gradient into `glows`, and keep the radius by the light left.

This is my C7 (the light cannot be read while playing). I merge C7 into this finding and add one part for play: by day, the same light shows as a soft pool on the ground, so the twenty keeps can be planned without opening the pocket.

Verify:
- a night pixel sample at a Frosthold window;
- the lantern pool at 20 lights and at 2, logged over real time (CLAUDE.md, animated things).

### B4. Two roads lost their place, a palette swallowed by a comment: ACCEPT

**Evidence holds.**
- `pxworld.js:26` ends `PAL.peak = ...;` with a `//` comment.
- `PAL['route-fc'] = ...; PAL['route-cc'] = ...;` sit inside that comment and never run.
- `THEMES['route-fc'] = THEMES.frost` (`world.js:29`) does run, but the tiles are drawn from `PAL`.

This is the cheapest fix in either review. I add one check to their test idea: the eight sub-routes that inherit these palettes are sampled too, not only the two named ones.

### B5. The tender moments still carry price tags, counters and an account tip: ACCEPT most of it; AMEND two parts

**Evidence holds.**
- `action.js:257` floats "Needs N rolls".
- `app.js:411` fires the sign-in tip at three critters, and `app.js:395` exempts it (and the basket line) from the seal rule.
- `base.js:970` and `972` say "Chimes for rolls ..." and "Skip the roll reveal ...".
- `app.js:1239` prints "Today it is this: ..." and "N of M so far.".
- I saw "20/20" and "25" at the top of Fern's book and the page myself (`gameplay/21-fern-book.png`, `26-page.png`).

**ACCEPT:**
- the unaffordable keep says no words: its glow gathers to half and fades, and the lantern gutters (this merges with B3 and my C7);
- the account tip lives on the Save page and the shelf;
- the Settings wording changes;
- the journal drops "0 of 4" and "2 of the four fires" and keeps its per-road lines, which I listed as working, so nothing is lost for direction;
- the level leaves the HUD. This is my C4, and the same solution.

**AMEND, the critter page.** Once my B1 is built (a keep keeps the level it was met at), level is the one number a player needs to choose walkers.
- The page keeps "Lv 12" small under the name. It is the critter's level, not the trainer's.
- The stat bars, nature and rarity go behind one fold ("How it fights").
- The currency chips and the "Critter Roll" header go.
- The basket panel keeps the level per critter and drops "Power", because level and type are enough to choose by.

**AMEND, the favour tallies.**
- Drop the count for one-step asks ("0 of 1" for beating Sorrel says nothing) and drop "Tomorrow there is another."
- For the "spot 5" favours, the progress is real information. Either keep it in the giver's own voice ("Three, you say? Two more.") or, better, change the ask to a single act so no count is needed. `CITY_QUESTS` `k: 'see'` would become "spot the critter Bryn saw by the pond", one sighting of a named species on that map.

### B6. Every room is the same room: ACCEPT

**Evidence holds.**
- There are three `ROOM_LAYOUTS` (`world.js:745-748`), and every one has twin beds and a rug.
- `rooms.png` shows six rooms that differ only in colour.
- The lobby is 16 tiles wide with its lamps at x 1 and 14 (`world.js:820`).
- The logbook says "names and floors" (`app.js:1160`).

**Play constraints for the build.**
- A two-tile statement object must not block a doorway or the walk to the exit; `housetest` should check a path from the door to every object.
- The lobby is the duel hall. Keep its length (each visitor crosses the whole room, `03-F19`) and an open floor for the night's fight. Lamps on the north wall either side of the stair are fine for play.

### C1. The ending is played but never answered by the frame: ACCEPT, AMEND Wickling for buildability

**Evidence holds.**
- `showTitle` (`app.js:421-427`) has no branch for `lampLit`.
- `SAY.window` (`app.js:364`) grants Wickling.

**ACCEPT:**
- the dark title after the lamp;
- the successor at dawn, as Dan's call, with one play rule: the new trainer never stands in a gap or a doorway.

**AMEND, Wickling.**
- "It can follow you on days the window is lit" would make party membership conditional. That is a new state that touches the party, the duels and the Watch.
- Buildable version: for a new save, Wickling is never kept. It sits on the sill and, on lit days, walks with you as a scenery critter (`ambient.js` already draws scenery critters), outside the party.
- Saves that already hold Wickling keep it (rule 3).

**One addition from my C8.** "Nothing the player keeps is ever kept for someone else" is also my post-game problem: essence has nothing left to buy. The combination is in §2, conflict 4.

### C2. The title speaks another visual language; the name speaks of a removed machine: ACCEPT

**Evidence holds:** an SVG house in Nunito (`shell.html`) against the pixel cottage in play.

**No play cost.** The 0.3 s pass through the dusk tint must not delay control. Today control comes about 5 s after the touch (`play1.py`), and that must not grow. The name is Dan's call.

### C3. The music has no motif that ties home, the lamps and the end: ACCEPT, as Dan's ear

**Evidence holds:**
- `town` is `C G Am F` on a square wave with drums (`music.js:5`);
- `light` is C5 G5 C6 (`base.js:374`).

No play effect. I cannot hear any of it either.

### C4. The roads are full of people who stop you: ACCEPT, and it fixes a play problem I underrated

**Evidence: corrected count, stronger point.**
- Ten trainers stand on roads and climbs (Kai, Elm, Signe, Mako, three on the Ascent, three on the Descent). Eighteen counts the zones and cities too.
- The point is stronger than they wrote. `canChallenge` (`app.js:1710`) lets every trainer not yet beaten spot you, once per visit, until you beat them.
- With today's levels (my B2: Kai 11 on the first route after Wren 5, Marlo 19, the climbs 18), an unbeatable trainer pauses the world and plays the chase track every single time you walk that road, for days.

**ACCEPT as written:** trainers at their work who do not spot you, a duel offered in their own words when you talk to them, and the `spotted` track only on the Arena's sand.

**Buildability.** `canChallenge` returns false for every trainer without `ladder`. The facing and position changes are data in `npcList()`.

### C5. "Someone" is said too often: ACCEPT

**Evidence holds roughly.** By my count, about 11 lines in `world.js`, `adventure.js` and `app.js` match "Someone" or "Somebody", plus lowercase uses. That is in the range they give.

No play effect. The `telltest` cap is a good guard.

### C6. The Arena's meaning sits outside the sentence: ACCEPT

**No play cost.** Your name on the rail at the top step is a reward that costs nothing to build. Kindlemane stays the prize.

The ladder's levels (8, 10, 12, 14, 16) go through the same band tuning as my B2.

## 2. Where our findings pull against each other, and one solution for each

### Conflict 1: their B1 (no blow, critters come to the one who stays) against my B1, C3, C5 and B3 (keeps that grow the party, regions with levels, a gentle first fight, the stuck chaser)

**The pull.** They want the keep to come from staying, not from a blow. I need the keep to make the party stronger and the wild to have a place and a level. Without knock-outs, critter XP and the daily essence vanish.

**One combined solution.**
1. **Shy by default.**
   - An idle wild critter you do not keep yet does not chase. It drifts off when you walk at it.
   - It comes toward you while you stand still within 4 tiles (`!WORLD.moving()`, the trials' test). When it reaches you it enters the existing gather with no blow (a new `settle(m)` into `ph: 'gather'`). It is kept at the usual price.
   - The keep's 200 motes and the 5 s gather stay exactly as they are.
2. **Restless by exception.** These still fight:
   - a critter you strike first;
   - the night's Dusk visitors;
   - kinds you already keep, about one spawn in three (today's `returnedHere` share), which keeps the action game alive where it carries no keep.

   A restless critter that falls still gathers, so a player who likes to fight loses nothing.
3. **The stay pays what the blow paid.**
   - A stayed keep gives the lead the critter XP a knock-out would have (`8 + 2·lv + 5·stage`, x`ACT_XP`).
   - It counts toward the day's 18 paid meetings: `ACT_ESS_CAP` counts keeps and knock-outs together.
   - After the light is spent, a critter that settles beside you sits a moment, gives the lead half that XP and goes back into the grass. That is a visit, not a keep, and it is the job `ACT_TXP_CAP` does today.
4. **What you keep is what came to you.** The keep is written with the level it came at (my B1). That level is the region's, by `WILD_LV` floors and ceilings (my C3), and the stage is 1.
5. **The first critter at the door walks up to you while Fern speaks** (their B1 point 3 and my C5). It is always Lv 1 and Common, costs 1 light, and is the first stay of the game.
6. **The stuck chaser** (my B3) can then only happen with restless critters, and the 2 s give-up rule still applies to them.

**Measured before building:** `actsim`/`milesim` with the shy rule. The target is critter XP per minute and essence per day within ±20% of today's for a player who stays.

**What neither of us can judge from here:** whether "stand still and it comes" reads on a thumb without words. Dan should play one build.

### Conflict 2: their B2 (the duel after the trial as practice, its reward moved to the trial) against my B2 (the keepers as the band's capstone fights, tuned)

**The pull.** They take the reward and the challenge out of the keeper's duel. I wanted it to be the band's hardest fight.

**One combined solution.**
- The fire's reward moves to `gymDone` (theirs).
- The practice duel is offered in the keeper's voice, from where she works (theirs), and pays the small daily rematch reward.
- Every duel in a band is tuned with `duelsim` to the band's party, the party the game really produces once conflict 1 is built, to mash 55 to 70% (`16-balance.md`'s band). The keeper sits at the band's level, never far below everyone around her as Glacia (1) and Coral (8) do today.
- I drop "the keeper is the band's hardest fight". With the trial carrying the fire, the duel does not need to be a capstone. It only needs to be fair and worth a try.
- Orlen and Hale, whose fights gate the ninth seat and the forge (`app.js:974`, `1131`), are tuned to the four-fire party at about 55% mash, not the 33 to 46% a maxed party gets today. Alternatively, Dan decides that these two also let go through an act rather than a fight, like the keepers. That is a meaning question for him; either way the wall goes.

### Conflict 3: their C4 (trainers who do not stop you) against my B2 (where fights are the place party growth shows)

**The pull.** If no one spots you, fewer fights happen, and growth shows less.

**One combined solution.** Accept C4, plus a quiet hint that someone would fight. A trainer at work who has not been beaten glances up when you pass within 3 tiles, with no "!" and no music, and the action button reads "Talk to Kai".
- Fights become a choice made at the moment you feel ready.
- That fits my B2 (band-tuned, winnable) and removes the repeated stop by an unbeatable trainer that `canChallenge` causes today.

### Conflict 4: their C1 (nothing is ever kept for someone else) and my C8 (after the fourth fire, essence has nothing to buy)

These are not opposed. They are one solution.
- After the great lamp, a road post can be trimmed: a stay at the post plus a little essence. A trimmed post stays lit through the night of darkness.
- The successor of their C1 walks out at dawn along the posts you trimmed.
- The post-game economy becomes keeping the road lit for someone who has not arrived yet. No new screen is needed, and nothing is said.
- Buildable on the existing `own:` flags (`adv.flags`) plus a `trim:` flag with a date.

### Conflict 5: their B5 (strip numbers from the critter page) against my B1 and B4 (level matters for choosing walkers)

Settled in §1 B5: the critter's level stays, small; everything else numeric goes behind one fold or goes entirely.

## 3. Does their review change my own findings?

- **Merged:**
  - My C7 (the light cannot be read) goes into their B3 and B5: one finding, the lantern's light as a pool and halo, with an unaffordable glow that fades.
  - My C4 (the level chip) goes into their B5: same solution.
  - My C5 (the door critter) goes into conflict 1, point 5.
  - My C6 (the stacked duel) goes into their B2: the leader at her work, her critters entering in front.
  - My C8 (the post-game economy) goes into their C1: conflict 4.
- **Reranked:**
  - My B2 (the difficulty curve) stays second but gains weight, because `canChallenge` turns every untuned trainer into a stop on every visit.
  - My B3 (the stuck chaser) drops to "could be better" if conflict 1 is built, since it then affects only restless critters. It stays a bug until then.
- **Unchanged:**
  - My B1 (keeps grow the party) and B4 (the party chosen only at the Lab) stand. Conflict 1 depends on B1.
  - My C1 (the partner takes part in the trials) stands. It adds no words and no gate, but its meaning ("grow together") needs the creative director's yes before it goes forward.
  - My C2 (the verbs behind the wheel) and C3 (regions with levels; now part of conflict 1) stand.

## 4. What I could not judge (in addition to `02` §4)

- Any sound.
- Whether "stand still and it comes" reads on a thumb.
- Whether trainers who only glance up still get fought enough to show the party's growth.
- The pace of a stayed keep against a fight. Conflict 1 must be measured with `actsim` before it is built.
