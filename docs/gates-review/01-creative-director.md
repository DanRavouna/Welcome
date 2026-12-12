# Critter Roll: the shut gates, read for meaning (creative director)

Written Dec 12 2026 against Dan's note: "blocked path should have some quest to unlock them instead of just blocking the way until we reach a level". Read against `data.js`, `game.js` `gateOpen`, `app.js` (`exitLocked`, the trials, `chamberlampState`, `lampState`) and `world.js` (`gateLamp`, `barricadeAt`). Nothing in the game was changed. I cannot judge from here whether a lamp that starts and then gutters reads as "not yet" or as a bug, how many stays a thumb will put up with, or how the walks back feel. Dan has to play all of it.

The sentence: **home is something someone keeps lit for you, and the journey ends when you become the one who keeps it.**

---

## 1. What a gate means

Today a shut gate is a gap with an invisible wall (`barricadeAt`, no drawing since review item 6) and an unlit post. It opens on a count of seals that the player never sees connected to it. Dan is right: it plays as "wait for a number". The review gave it a meaning ("a keeper lets you go further once you have kept a fire") and then nobody acted it out.

**The way is shut** should mean: *this road is kept, but no light has been brought to it for you yet.* **Opening it** should mean: *you bring the fire you were trusted with, and the road takes it the way the place beyond is kept.* Each open gate is then a lamp you lit yourself. By the end every road home is lit by your hand, and that is already the rule after the beacon: `gateLamp`'s `day` getter burns only on days you light the window. The gates become the long rehearsal of the ending.

The one shape for every gate (uniform, one path):

- **A shut gate has as many cold lamps as the fires it needs** (the number already in `ROUTE_GATES`). The count is seen in the world, not written.
- **A lamp takes only for a fire you hold**, in that leader's colour (`LEADERS[i].color`, in the order of your seals).
- **It takes by the verb of the place behind it.** So the gate is the hint of the next trial: you meet Glacia's stillness at the Highland gate before you play it in her pool.
- **Without the fire the verb still starts, then gutters** (`chamberlampState` already plays `gutter` when a stay that passed 0.3 is lost). That is the first, quiet "not yet".
- **When every lamp has taken, the gate swings open and stays open.** It is saved as `adv.flags['gate:<route>']`, one flag for both ends of a route.

New and shared: a closed gate leaf drawn per region (timber, stone, iron, rope), so a shut gate looks like a gate and not like roadworks or a bug; it swings open and stays open.

---

## 2. Gate by gate

**West gate, Sproutvale to Moss Forest (`GATES.moss` 0).** Unchanged.
- Meaning: the first road is kept for you before you have done anything.
- Hint: the title's one window. Play: none; you walk through. At the gate: its lamp, lit by day (`gate-lamp`, `day: true`); Fern points at it.
- It is the introduction to every other gate: a lit lamp means open.

**Highland Pass (`route-mf`, Mossbrook's north road; 1 lamp; verb: be still).**
- Meaning: the first road you open is opened beside the one who tended you, and then she lets you go.
- Hint: Wren's beds (stay) and the snow falling straight in Frost Peaks. Before Wren's fire, standing still by the lamp rimes its glass with frost, and then it gutters.
- Do: stand still beside the lamp (the `STILL_S` rule, 1.2 s, taken out of the gym map) with Wren's fire held. Frost forms and the green flame takes inside it.
- At the gate: Elder Wren, the one time a keeper comes out to stand with you. She says nothing. When the lamp takes she walks back to her garden. New: an NPC placed by a flag (`gym:wren` set, `gate:route-mf` not set).
- Change: the wind drops to 0 in the gap (the pass's stillness reaches you first), then the `light` sound; the leaf opens. From then on her garden's beds "want someone" (her seal line), and you are no longer the one she stands beside.

**Ashwood Trail (`route-cm`, Mossbrook south and Cinderport west; 2 lamps; verb: feed).**
- Meaning: the road to the fire that has to be fed is opened by feeding, and the wood was stacked by someone you never meet.
- Hint: a woodpile beside the gate, stacked again every morning. The Ember hearth with fresh logs is already in place.
- Do: carry one log at a time (`woodUse`/`brazierUse`) to two braziers and have both alight together (`BURN_S` 18 s). A brazier with no fire behind it takes the log, smokes and goes out.
- At the gate: nobody. The restacked pile is the person.
- Change: both braziers burn low from then on and never go out (someone feeds them), smoke drifts through the gap, and the road plays `ember`'s drum line for one bar. Blaze's later "Someone will stack it again tonight. It is never me" is then already known.

**Glacier Coast (`route-fc`, Frosthold east) and Reef Causeway (`route-cc`, Cinderport east); 3 lamps each; verb: answer.**
- Meaning: the road to what comes back opens when you answer what calls you.
- Hint: the three lamps blink a short call by themselves, each with its own note (`sfx('lamp', n)`), whether or not you can answer yet. Joss's lighthouse and the wave posts of the causeway already call.
- Do: one round of Coral's game (`coralCall`, a 3-lamp sequence like `CORAL_SEQ[0]`): the lamps call, you touch them in that order. A wrong answer brings the call back, slower, as in her hall. A lamp whose fire you lack answers with a cold click.
- At the gate: nobody. Wet footprints lead out to the gate and back.
- Change: the three lamps stay lit, gulls and surf come through the gap, and Coral's hall later plays the same three notes as its first call.

**The Cinder Descent (`descent`, Cinderport; 3 lamps; verb: carry fire).**
- Meaning: the road down to where the fire began opens when you carry fire to it.
- Hint: three cold braziers at the crater road, visible from your first night in Cinderport.
- Do: take a burning brand from a fire in Cinderport and carry it to each brazier. New: `carry` resets on every map change (`onMap`), so the source must be a city hearth object in Cinderport, not Blaze's hall.
- At the gate: nobody. Hale's hammer, at the bottom, is where it leads.
- Change: heat shimmer in the gap, and the crater's posts (`own`, already built) begin to wait for you.

**The Cold Ascent (`ascent`, Frosthold; 4 lamps; verb: stay).**
- Meaning: the four fires you were trusted with, kept side by side, are what light the way up to the light.
- Hint: the four lamps stand at the foot of the climb from your first arrival in Frosthold. With Wren's fire you can already light one, and the other three wait dark. This is the whole journey drawn as one row, the best "you are here" the game could have, and it has no numbers.
- Do: stay beside each lamp until it takes (`CL_S` 2.4 s, the Lamp Tower's own verb), one for each fire you hold. Light them as you come back, or all at the end.
- At the gate: nobody. Far up the climb, Maren's light.
- Change: the gate opens on the fourth, and the climb's first `own` post lights by itself, once. The tower then plays the same verb as the main event.

**Sproutvale's north, south and east gates (`frost`, `ember`, `tide`): the homecoming.**
- Meaning: the way home is opened from the far side, by the one coming home.
- Hint: from the first minute the three gates are shut from the inside, with their lamps dark.
- Do: come home through it once. As I read `exitLocked`, the lock only applies when leaving Sproutvale. That would mean a player with Wren's fire can already walk Frosthold, then Frost Peaks, then home through the "shut" north gate. I have not run this. Make it the rule: arriving through the gate lifts its bar, and its town-side lamp lights as you pass (the `own:` post mechanic in `lampState`, `sfx('post')`). No seal count is needed, because every city is behind a route gate.
- At the gate: nobody. Home's roofs are in view through the gap.
- Change: the lamp is lit by day from then on, the same lamp as the west gate. The town's gates end up all lit like its first one, but by you.

**Vigil Peak (`peak`, Sproutvale's second north gate; 4 fires; verb: last).**
- Meaning: the long watch is let in by waiting at its door, the way someone comes to a door every night.
- Hint: "Lashed shut." from day one, Olaf's "Every night up on the Peak, someone comes to the door", and the lit lobby lamps.
- Do: with four fires, stand at the lashed gate. A light comes down the trail from the Watch, visibly, over about 10 s. New: a walking light. You last it; if you leave, it goes back up. It unties the rope and climbs again, and you follow.
- At the gate: the watcher, seen only as a light.
- Change: the rope falls, and one bar of `watch` (72 bpm, held) is heard. Then the Watch's nights are you lasting at that same door.

---

## 3. The ladder

| Fires held | Gates you can light |
|---|---|
| 0 | West, open for you |
| 1 (Wren) | Highland Pass; one of the Ascent's four; north home gate from outside |
| 2 (Glacia) | Ashwood; a second Ascent lamp |
| 3 (Blaze) | Glacier Coast, Reef Causeway, the Descent; south home gate from outside |
| 4 (Coral) | the Ascent, the Peak; east home gate from outside |

Nothing skips a fire: a lamp takes only for a fire you hold, every city sits behind a route gate, and the home gates only open from the far side. The fire counts are today's `ROUTE_GATES` numbers, now drawn as lamps. The trials stay the only source of fire (`gymDone`).

Who stands at the gate withdraws along the ladder, and this is the theme played by staging:
1. lit for you (west);
2. opened with you (Wren);
3. opened alone, beside people you never meet (the routes);
4. opened from the far side by you (home);
5. let in by the watcher (Peak).

---

## 4. Old saves

Nobody loses a road:
1. **A one-time migration on load.** Every gate that today's `gateOpen` calls open (seals, the `lvGates` level rule, the visited ascent) gets its `gate:` flag and all its lamps lit, before the new rule is read. `adv.flags` already defaults to `{}`, so no new field is needed beyond a marker that the migration ran.
2. **`gateOpen` keeps its alternatives.** The flag, or `lvGates` with `GATES_LV`/`ROUTE_GATES_LV` for older saves, or any map in `visited` that lies behind the gate. That last one extends the existing ascent rule to every gate, uniformly.
3. **Lamps already kept draw lit.**

Tests that change by intent: `p14` (gates by seals), `openingtest`, `walktest`, and the ones that travel on seals (`balancetest`, `p15`, `slagtest`). `telltest` must still pass: no new line names a fire, a count or a rule.

---

## 5. Recommendation, and what I would not do

**Build the uniform lamp gate** (lamps = fires, the verb of the place beyond, gutter without the fire, one flag per route) **in two passes.** First the Highland Pass and the Cold Ascent: the first and the last, the one opened beside Wren and the row of four. Dan plays those. Then the routes, the home gates and the Peak. The four verbs exist as code today, but each is tied to its own gym map, so moving them out is the real cost; the walking light and the gate leaves are new art.

What I would not do:
- **No favours, no essence, no dailies as keys.** `CITY_QUESTS` rotate, pay, and reset each day. A gate opened by "keep a Moss critter" is a counter with a person in front of it.
- **No one who says what opens it.** No sign, no toast, no "bring me two fires". "Lashed shut." stays the only line, and Wren says nothing.
- **No gate that closes again, needs the real clock's night, or answers to the trainer level.** `timeOfDay()` is the device clock, so "come back at night" is a block in another coat. The level rule lives on only for old saves.

Not judgeable here: whether guttering reads as "not yet", whether nine extra deeds are a journey or a chore under a thumb, and the tempo of the walking light. Each needs Dan's play.
