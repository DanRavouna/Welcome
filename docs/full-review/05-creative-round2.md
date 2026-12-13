# 05 Creative director, round 2: settling the open points

Written Dec 13 2026 against `04-gameplay-reply.md`, read whole. Dan's rule: only what both directors agree on goes forward. Nothing in the game, the tests or other docs was changed.

## 1. The open points

### 1. Keeper duel rewards: AGREE (their version)

- The first-win XP and essence move to `gymDone`.
- The practice duel pays the small daily rematch reward through the existing `n.reward` path.
- Every duel is tuned to its band's party at mash 55 to 70%.

We swapped positions in round 1. Theirs is the better one for meaning: the reward follows the act that carries the fire, and the duel afterwards is standing with her, not a prize.

### 2. Orlen and Hale, the end walls: COUNTER (one final proposal), with a HOLD if it is refused

We already agree on two things:
- the wall goes;
- both fights are tuned to the four-fire party.

What is left open is the win condition.

**Counter: a watch, tuned.** Their duel gets the Watch night's length (the existing `night {len, t}` and `dawn()` path in `action.js`, about 30 s).
- Still standing at dawn: the keeper steps aside.
- Knocking out all their critters: also counts.
- Tuned with `duelsim` so that a four-fire party reaches dawn or wins 55 to 70% of the time on mash.

**Reason.** Tuning alone keeps the rule "beat the keeper and you are let in" at two of the three kept things. That is the gatekeeping the handoff says the keepers must not do ("letting go, not gatekeeping"). Lasting beside them is letting go, and it costs one existing code path. Their own conflict 2 offers "an act, if Dan prefers"; dawn is that act, built from the fight they want to keep.

**If they do not take it:** HOLD (see the last section).

### 3. The post-game sink, essence that trims road posts: AGREE, with two conditions

On reflection, trimming a post with essence does not break the meaning, if it plays as feeding and not as buying.
- Blaze's fire is fed with logs, and the lantern already spends a little flame per keep. Feeding a light with what your day gathered is "the fire that has to be fed", carried to the end.
- A price list for light would break it. A light that takes what you bring to it does not.

**Condition 1: no price is shown and nothing is chosen from a menu.** You stay at the post (the chamber-lamp rule). As the flame takes, a small amount of essence is drawn, the way the lantern's flame goes down. If you hold too little, the flame takes to half and gutters, as the unaffordable keep does.

**Condition 2: the rule is restated against the real code.** Their reply repeats "a trimmed post stays lit through the night of darkness". There is no night of darkness after the lamp: `keptDark()` is four fires held with `lampLit` not yet set (`app.js:847`). After the lamp, posts burn only on days you light the window (`app.js:827`, `893`).
- The rule to build: **a trimmed post stays lit on days your window is dark** (a `trim:<id>` flag with a date, as they propose).
- The successor walks out along the posts you trimmed.

Evolving the critters who walk with you (once their B1 is built) stays the main essence sink. Fern's milestones past 48 are agreed as well.

### 4. Wild critters, shy and restless: COUNTER (a merge of both versions)

The two versions match on almost everything.

**Agreed:**
- shy by default, coming to you while you stand still and settling into the existing gather with no blow;
- the critter you strike first and the night's Dusk visitors are restless;
- a restless critter that falls still gathers;
- a stayed keep pays the lead what a knock-out paid, and counts toward `ACT_ESS_CAP`;
- after the light is spent, a settled critter visits, gives half XP and goes back into the grass (their "a visit, not a keep": very good);
- the keep is written at the level it came at, inside the region's `WILD_LV` band;
- the door critter is Lv 1 and Common, costs 1 light, and walks up while Fern speaks;
- the shy rule is measured with `actsim`/`milesim` before it is built, within ±20% of today's XP per minute and essence per day.

**The one difference** is what makes a critter restless besides a blow and the night:
- They say "kinds you already keep, about one spawn in three".
- I said "each region's temperament: almost none in Moss Forest, most in Ember".

**Merge.** Each region has a share of restless spawns, the temperament: about 0% in Sproutvale and Moss Forest, about 20% in Frost, about 30% on Tide and the climbs, about 50% in Ember and Ashwood. Their exact numbers come from the `actsim` target. **That share is drawn from kinds you already keep.** So:
- a kind you have never kept is always shy, and the first meeting with any species is a stay;
- the action game lives where no new keep is possible (their reason);
- how much it fights depends on what the place means (mine).

### 5. Their amendments to my findings

- **Wickling as a scenery companion, outside the party** (new saves; old saves keep theirs, rule 3): **AGREE.** It is better than my version: the light on the sill is not owned, it just keeps you company on lit days.
- **The critter's level kept small on its page; the stat bars, nature and rarity behind one fold ("How it fights"); the basket drops "Power":** **AGREE.** With keeps at their met level, the level is the one number a choice needs. The header, the currency chips and the "Critter Roll" title still go.
- **Favour tallies replaced by single-act asks** ("spot the critter Bryn saw by the pond"): **AGREE.** A person's own sighting is better than a count. Also drop "Tomorrow there is another."
- **Room template constraints** (a path from the door to every statement object, checked in `housetest`; the Watch lobby keeps its length and its open floor for the night's fight; the lamps on the north wall either side of the stair): **AGREE.**
- **The hand lantern is dimmed under the night tint, not put out** (`drawLantern`, `world.js:1110-1116`, already draws a halo whose radius follows the light): **AGREE**, and I withdraw "no circle of light". The fix is to move that gradient into `glows`, plus their day-time ground pool.

### 6. Anything else in their reply

- **Trainers (my C4 against their B2):** **AGREE with their version.** A trainer at work glances up within 3 tiles, with no "!" and no music, and the button reads "Talk to Kai". That is quieter than my round-1 "offer on sight without pausing", and imposes nothing. `canChallenge` returns false for every trainer without `ladder`.
- **Corrected counts:** accepted.
  - Ten trainers on roads and climbs (eighteen with the zones and cities), and their point that `canChallenge` makes an unbeatable trainer stop you on every visit is stronger than mine.
  - About 11 "Someone/Somebody" lines.
  - "Mostly counts wins" is true per act, not per day for a collector.
- **Their C1 (the partner takes part in the trials):** they ask for my yes. **Yes.** I made two additions in round 1 that they have not answered yet, listed below as unanswered:
  - any lead helps a little, whatever its type;
  - Coral's pre-glow only the first time you play the hall.
- **My "Go home" amendment to their B1** (the critter sent home walks off the map toward Sproutvale rather than vanishing from a list) is not answered in `04` either; listed below.
- **Their stuck-chaser B3 dropping to "could be better" once shy critters are built:** agree. Until then it stays a bug.

---

## Proposed agreed list

Ranked by importance; one line each, the problem and then the solution to build. Every item keeps old saves loading (rule 3), and snapshots are re-accepted only after reading the diff.

1. **The daily verb is a blow before every keep** → wild critters are shy by default and come to the one who stays; they are restless by exception (struck first, the night's Dusk, a region temperament share drawn from kinds already kept); a stay pays what a knock-out paid and counts toward `ACT_ESS_CAP`; after the light is spent a settled critter visits for half XP; measured with `actsim` within ±20% before building.
2. **What you keep never comes with you** (Lv 1, stage 1, sent to the basket) → a keep is written with the level it was met at (inside `WILD_LV`, stage 1) and walks with you while fewer than three walk; the pocket gets a button to send a walker home; the basket stays the only place to bring one back.
3. **The difficulty curve runs backwards** (Glacia Lv 1, Kai 11 after Wren 5, Marlo 19, climbs 18) → one measured party per fire band (after items 1 and 2), every duel tuned with `duelsim` to mash 55 to 70%, the keeper at her band's level, Glacia at size 3 and pick 0.5, and `lbal5` re-run or retired.
4. **The end is a wall at the seat and the forge** (Orlen 17, Hale 18, with a maxed party at 33 to 46%) → both tuned to the four-fire party so the wall goes (the win condition is HOLD 1).
5. **The keeper fights you after letting you go** → the fire's XP and essence move to `gymDone`; each keeper is found at her work, not on a dais; the duel is offered as practice in her voice for the daily rematch reward; her critters enter 3 tiles in front of her; the lead's health bar sits in the duel box; `telltest` bans "battle", "team" and "challenge" in keeper lines.
6. **Night darkens every light, and the day's light cannot be read** → build `05-art` F5 (every house window and door lantern redrawn after the tint, Home's window alone brightest); the hand lantern's halo moves into `glows`, its radius set by the light left, with a soft ground pool by day; a glow you cannot pay for dims as you approach and the lantern gutters; "Needs N rolls" goes.
7. **Glacier Coast and Reef Causeway draw as green lawns** → move `PAL['route-fc']` and `PAL['route-cc']` out of the comment at `pxworld.js:26`; sample the ground of both routes and their eight sub-routes in a test.
8. **Trainers stop you on every visit, with genre lines** → trainers stand at their work and never spot you (`canChallenge` false without `ladder`); they glance up within 3 tiles and the button reads "Talk to Kai"; the duel is offered in their own words; opening lines become observations; the `spotted` track only on the Arena's sand.
9. **Price tags, counters and tips sit on the tender moments** →
   - the account tip moves to the Save page and the shelf;
   - the level leaves the HUD;
   - the critter page shows its name, its level small, where and when it was kept and its verbs, with the stat bars, nature and rarity behind one fold, and no header or currency chips (and no "20/20" in Fern's book);
   - the basket drops "Power";
   - the journal drops its counts;
   - favours become single acts with no tallies and no "Tomorrow there is another.";
   - the Settings words lose "rolls" and "roll reveal".
10. **The verbs are hidden and punished by the wheel** → the button returns to the quick slash after a verb (Dan's yes), the verb sits on the wheel slot nearest the thumb, and the ring pulses once in the type's colour the first time a verb is ready.
11. **Every room is the same room; the Watch's lamps are off-screen** → the template drops the rug and the twin beds; each room's statement object goes in the centre at two tiles, with a path from the door checked in `housetest`; two chairs only at Home; the lobby keeps its length and open floor, with the lamps on the north wall either side of the stair and a logbook of "names and nights".
12. **The road needs no critters** → the lead takes part in each trial with no words and no gate (Wren's beds faster with the lead beside them, Glacia's ring wider with a Frost or Stone lead, Blaze's fires longer with an Ember or Volt lead, Coral's next lamp glowing faintly on the first round with a Tide or Dusk lead).
13. **The ending is never answered by the frame** →
    - after the lamp the title shows the window dark, and touching it lights it;
    - for new saves Wickling is never kept: it sits on the sill and walks with you on lit days as a scenery critter outside the party; old saves keep theirs;
    - the successor at dawn is Dan's call, never standing in a gap or doorway.
14. **After the fourth fire essence has nothing to do** → evolving the walkers you kept at level is the main sink; after the lamp a road post can be trimmed by a stay that draws a little essence as the flame takes (no price shown, no menu), and a trimmed post stays lit on days your window is dark; the successor walks out along them; Fern's milestones continue past 48 (shinies, the four secrets).
15. **A stuck chaser keeps the rare grass silent** → a chaser that has not closed distance for 2 s walks back to its home cell with `calmT` 6 s, and the stir test ignores a critter with no straight line to the player.
16. **The title speaks another visual language** → draw it with `PXW`'s own Home at night in Pixelify type, with a 0.3 s pass through the dusk tint by day that never delays control; the name is Dan's call; no "roll" in any word the player reads.
17. **"Someone" is said too often, and one line explains** → about half the "someone" clauses go and the art shows the tending; the chairs line becomes "Two chairs at the table."; `telltest` caps `some(one|body)` at two texts per region.
18. **The Arena's meaning sits outside the sentence** → your name is cut into the rail at the top step (the hint of the ninth seat), Kindlemane's flavour speaks of the rail, not the crowd, and the ladder's levels go through item 3.
19. **No musical motif ties home, the lamps and the end** → Home and the Lab get an indoor track (the town's night lead on a triangle, no drums); the great lamp's lit loop resolves on C, quoting the town's first bar; the gate's last pane plays the `light` notes; `town@dark` becomes bass and a held pad. All of it waits on Dan's ear.

## HOLD

1. **Orlen and Hale, the win condition.**
   - **Creative:** a watch, tuned. Still standing at dawn (about 30 s, the Watch's `night`/`dawn()` path) or all their critters down, and they step aside. Tuned so a four-fire party gets through 55 to 70% of the time.
   - **Gameplay:** an ordinary duel tuned to about 55% mash for the four-fire party, or an act instead of a fight if Dan prefers.

   Both remove the wall. The difference is whether two of the three kept things open to whoever wins or to whoever stays.

## Proposed by one side, not yet answered by the other

- **Item 2's walker sent home** (creative): the button reads "Go home" and the critter walks off the map toward Sproutvale, the keep walk's walk-away, rather than vanishing from a list.
- **Item 12's trials** (creative): any lead helps a little whatever its type (Wren x1.25, Blaze +10% burn), and the region's kind adds the gameplay director's numbers on top; Coral's pre-glow only the first time the hall is played.
- **Item 1's restless share** (creative merge in point 4 above): a region temperament share drawn from kinds already kept, instead of a flat one in three. If refused, the gameplay director's flat share stands and the temperament goes.
- **Walker slots by trainer level** (gameplay, optional): 2 walkers at first, 3 from level 3. Accepted by the creative director as Dan's call.
