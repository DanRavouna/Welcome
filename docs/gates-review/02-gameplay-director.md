# 02 Gameplay director: the shut gates, opened by something the player does (Dec 2026)

Dan: "blocked path should have some quest to unlock them instead of just blocking the way until we reach a level."

Scope: every exit that `exitLocked` (`app.js`) can shut. Read: `data.js` (`GATES`, `ROUTE_GATES`, their `_LV` twins, `LEADERS`, `CITY_QUESTS`), `game.js` `gateOpen`, `base.js` (`lvGates`), `app.js` (`exitLocked`, `onLocked`, `gymOpen`, `gymDone`, `lampState`, `CL_S`), `world.js` (`gateLamp`, `barricadeAt`, the `NETS` links), `pxworld.js` (the gym emblem). Nothing was changed and nothing was played: the distances come from the maps, not from a thumb, and how long a person stands at a cold lamp before giving up cannot be judged from here.

## 1. The problem in play terms

**What the code does.** The gates already open through quests. A seal is granted the moment a trial is done (`gymDone`, not the duel), and `gateOpen` counts seals. But nothing in play makes that link:

- **A shut gate is an invisible wall.** There are no barricades any more (`world.js` 1273). There is only an unlit `postlamp` beside the gap (`gateLamp`). Walking into it says nothing (`onLocked` speaks only at the Peak: "Lashed shut."). Touching the lamp says "A lantern on a post. Cold." Nothing says what lights it.
- **The opening happens where you are not.** Glacia's seal opens three gates: Sproutvale north, Sproutvale south and Mossbrook south. None of them is in Frosthold, where you stand. Coral's seal opens the Ascent in Frosthold and the Peak in Sproutvale, both a long way from Coralbay. A lamp lights off-screen, and the player finds it later by chance. The cause is never seen.
- **Seals come in floods.** Seal 2 opens three roads and seal 3 opens four, all unseen.
- **What the player knows at each point:**

| Where | Cold lamps in view | Next goal | Risk of wandering |
|---|---|---|---|
| Sproutvale, day one | north, south, east, plaza | the lit west gate | low (Fern points) |
| Mossbrook, before Wren | north, south | Wren's garden | low |
| Frosthold, after Glacia | east, north; nothing lights here | walk home through Frost Peaks, then go south | **high** |
| Cinderport, after Blaze | east and south light here | the Tide gate, at home | medium |
| Coralbay, after Coral | none (both of its gates already open) | the Peak and the Ascent, both far away | **high** |

**Does level still gate anything?** For a new save, no. `lvGates` is false, so trainer level opens nothing. The Arena sits behind Ashwood (2 seals); the handoff's "level 6" is stale. But `base.js` sets `lvGates` true for any save that already had critters before the fires build. On such a save, levelling up still opens gates, silently, whichever comes first. Dan's own save almost certainly has `lvGates` set (his three days before the fires build: level 6, two seals). If so, "blocked until we reach a level" is literally the rule he is playing. It should stop: level is a counter, and the fires are the meaning. Section 4 says how without closing any road.

## 2. The proposal: the gate wants the fire you were trusted with

**One rule, learned once in Mossbrook and used everywhere. No list of separate errands.**

- **What the player sees.** Each gate lamp has glass panes, as many as its seal count in `GATES` and `ROUTE_GATES`. Each cold pane carries the colour and mark of the fire that usually goes there: Wren green with a leaf, Glacia pale blue with a flake, Blaze orange with a flame, Coral blue with a shell. The gyms get the same mark in the white centre of their emblem. Today that emblem is colour only, and pale blue and blue are too close to tell apart.
- **What the player carries.** The fires you hold are your seals, so no new state is needed for them. They show as small flames at your shoulder only within about 4 tiles of a gate lamp. A carried thing appears where it is used (the UI rework's rule). Near a lamp that can take them, the flames lean toward it.
- **What the player does.** Stand beside the lamp. Each pane takes one of your fires in turn, 1.2 s each. This reuses the chamber-lamp stay (`CL_S` logic, which fades if you leave). The `light` sound plays per pane. Once every pane is lit, the gap opens. Lit panes are saved, so a lamp can be half lit, and the rest of it waits for you.
- **Passing through a gate from its far side** lights all its panes (the `own` rule for posts), so nobody is shut in behind a gate they walked through.
- **The hint comes first.** On day one the west lamp is lit by someone else (Fern says so), and four cold lamps with 2, 2, 3 and 4 panes are in view.

Meaning (the rule): a road opens when you bring it a fire you were trusted with. Only the first one is lit for you.

### Gate by gate

1. **Sproutvale west to Moss Forest (0).** No change: lit for you.
   - Meaning: the first road is lit for you before you can light one.
   - Cost: none.
2. **Mossbrook north to the Highland Pass (1 pane, Wren).**
   - The quest: Wren's trial (four beds, 20 s of staying at minimum), then the walk of about 15 tiles to the gate and a 1.2 s stay.
   - The hint: the cold green-leaf pane is in view when you enter the city, next to the green-leaf emblem.
   - The flame rises out of the last bloom as the vines draw back: the moment the seal is granted (`gymDone`) becomes something seen.
   - Fits inside one day, and costs no rolls.
   - Reward: the road. The Pass's lantern road starts at the lamp you lit.
   - Meaning: the first fire you were trusted with is the first road you light yourself.
   - Cost: S (`gymDone` with one particle burst from `vfx.js`).
3. **Cinderport east (Reef Causeway) and south (the Descent) (3 panes, Blaze).**
   - The quest: Blaze's trial, then two lamps in the same city.
   - The hint: both are cold on arrival, with an orange-flame pane.
   - Reward: the two roads. The player picks the order, so the flood of four roads becomes two acts.
   - Meaning: the fire that has to be fed opens the road to the sea and the road down to where fire began.
   - Cost: S.
4. **The far gates: Mossbrook south (Ashwood, 2), Sproutvale north (Frost Peaks, 2), Sproutvale south (Ember Fields, 2), Sproutvale east (Tide Shore, 3) and Frosthold east (Glacier Coast, 3).**
   - The quest: carry the fire home.
   - After Glacia, Frosthold's east lamp takes two of its three panes. The player gets an answer ("you brought what you have"), and the third pane names the fire still missing. Then Frost Peaks runs down to Sproutvale's north lamp, which lights fully, and the south lamp next to it does too.
   - Meaning: what you bring back opens the way from the inside; home is where the fires you carry are spent.
   - Cost: S (the same object).
5. **Frosthold west, Cinderport west, Coralbay north and Coralbay south.** A player always arrives here already holding enough fires, so these lamps light as you come through them. No act is needed.
   - Meaning: a road you have already walked stays yours.
   - Cost: S.
6. **The two four-pane lamps: the Cold Ascent (Frosthold north) and Vigil Peak (the Sproutvale plaza).**
   - The plaza lamp is in view from the first minute and replaces "Lashed shut.": the whole quest drawn in glass, lit pane by pane as you come home over the days.
   - Four panes take 4.8 s, the hint for the great lamp's 6 s stay.
   - After Coral nothing lights in Coralbay; both four-pane lamps have been cold since day one, and the night of darkness already sends you up (item 20).
   - Meaning: the last road is lit with everything you were given; the lamp at home counts your fires so no one has to.
   - Cost: S (remove the `onLocked` line).

**The night of darkness.** Today every gate lamp goes dark in it. Propose instead: only the west lamp goes out, the one someone else kept. The panes you lit stay lit. What was kept for you goes out; what you kept does not. Cost: S, in `gateLampWant` and `gateLamp`'s `day` getter.

**Rewards.** No essence or toast for lighting a gate, the same rule as "the ending unasked, ungiven". The rewards are the road, a lamp you lit yourself, and, after the beacon, a lamp that burns on the days you light the window (already in the `day` getter).

## 3. Ordering: on top of the seals, not instead of them

**Recommend: on top.** The seal stays the key, and the gate act is turning it.

- `GATES` and `ROUTE_GATES` keep their numbers as pane counts.
- The fires stay in order, because the only way to a fire runs through the lamps lit by the fires before it.
- The seal count becomes something you see (cold panes) and do (a stay), instead of a number you are never shown.

**Trade-off.** The player stands at about ten lamps across the whole game, roughly 25 s in all, and walks home once more than they do today (after Glacia, which the zone layout already intends).

**Replacing the seals with separate gate quests** would let players skip trials the leaders were tuned against (`docs/review/16-balance.md`), empty the seal count, and mean ten bespoke errands that mostly rhyme with the trials.

**A pane takes any fire you carry.** The mark shows the fire that usually goes there, and for seal-only saves the order is strict, so the two always agree. Old `lvGates` saves can hold seals out of order and are not blocked by a mark.

## 4. Old saves and tests

**What is stored.**

- `adv.flags['gate:<to>']` holds the number of panes lit, keyed by the exit's `to`. The exit ids are unique: `frost`, `route-mf-gate`, `descent` and so on. Missing means 0.
- `adv.flags.gates = 1` marks a one-time migration. On the first load that does not have it, every gate the old rule opens is written as fully lit. The old rule is `gateOpen`: seals, plus `lvGates` level, plus `visited` holding `ascent`. Every gate whose far side is in `visited` is written as lit too. New saves set the marker at creation.
- `adv.flags` is saved whole, so no field is dropped; an older cached build ignores the keys.
- **After the migration, level opens nothing new.** Every road a save had stays open, and roads it has not reached yet go by fires. This is Dan's decision to sign: keeping `lvGates` live keeps his "until a level".

**What changes in the code.**

- `gateOpen` keeps its meaning, "you hold enough fires".
- A new `gateLit(id)` answers whether the gate is open in play. `exitLocked` and `placeCard` read it instead of `gateOpen`.
- `noGates` still bypasses everything.

**Tests** (`grep -l gateOpen src/*.py` gives `balancetest`, `p14`, `roundtriptest` and `wildtest`):

- `balancetest` and `p14`: unchanged, because `gateOpen` and the tables are unchanged.
- `wildtest`: unchanged (it checks the `ROUTE_GATES` keys).
- `roundtriptest`: add the flags and the migration of an old `lvGates` fixture at level 9 (Tide stays open).
- `maptest`: the shut-zone card now reads `gateLit`. The words stay "The gate is shut"; re-snap only if the snapshot moves.
- `openingtest`: the west lamp checks stand. Add: the cold lamps show 2, 2, 3 and 4 panes.
- `keeptest` (night of darkness): the west lamp still goes out. Add: the lit panes stay lit.
- `devtest`: the Ascent is still shut with requirements on. Its "Ignore level requirements" label is stale wording.
- Hooked suites run with `noGates` and are unaffected.
- New `gatetest.py`, over real time: a pane's stay against the clock (and its fade), a half-lit lamp across a reload, lighting by passing through, the flame at `gymDone`, no words on any lamp (`telltest`).

## 5. Recommendation, build order and cuts

Build the one rule. It answers Dan's sentence the way the game already speaks: the trial is the quest, and the gate is where you see you have done it.

**Build order:**

1. `gateLit`, the flags and the migration, with `roundtriptest`.
2. Pane art and marks on the lamp and the gym emblem.
3. The stay, reusing the chamber rule.
4. The flame at `gymDone`, and the shoulder flames near lamps.
5. Light on passing through from the far side.
6. The plaza and Ascent four-pane lamps, with "Lashed shut." removed.
7. The night-of-darkness change.
8. `gatetest`, then the full suite.

Total M: about one session, most of it pixel work.

**Cut:**

- bespoke errands at each gate;
- any essence for gates;
- quest-log or journal lines;
- marks that differ by colour alone.

Also cut the shoulder flames if the art crowds the follower. The leaning flame is the cheaper cue.

**Not judgeable from here:**

- whether a 3 px mark reads on a phone;
- whether a half-lit lamp reads as "one more" rather than "broken";
- the feel of a 1.2 s pane;
- how long the walk home after Glacia feels.

The first person to play it should be watched at Frosthold.
