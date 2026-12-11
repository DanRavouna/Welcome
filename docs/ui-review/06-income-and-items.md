# 06 Income and items: what replaces the removed rewards, and the Rare Charm and Tide Lure (gameplay director, Dec 2026)

Dan handed the directors two decisions in `05-decisions.md`: what replaces the income of the removed daily quests, badges and titles, and what becomes of the Rare Charm and the Tide Lure, which only work while fishing. Both are decided below from the player's seat and checked with simulations of a 20-minute day. No game file was changed. The creative director reads this and signs or objects.

## 1. The two decisions

1. **Income.**
   - The city favours pay 6 essence and 40 trainer XP instead of 4 and 30.
   - The first 18 wild knock-outs of a day pay essence instead of the first 15.
   - Sproutvale's board carries one favour from the start (Mom: one more for the Lab basket), so day one has a daily ask before Mossbrook.
   - The four species milestones (12, 24, 36, 48 species: 10, 15, 20, 40 essence) are paid by Professor Fern in person when you next talk to her, instead of by a title.
   - The 20 essence of Forge Keeper and The Ninth Seat goes with nothing in its place.
   - Badges paid nothing and need nothing.

   Result in the model: essence per day comes back to today's level or slightly above it. Trainer XP per day ends 6% to 19% lower than today, which changes no gate.
2. **Items.**
   - The Rare Charm leaves the shops. Buying rare odds skips the act the game is about (the rare thing comes to the one who stays: Moss Forest's rare grass stirs for the one who stays), and on roaming critters it would burn the day's lamp faster, since rare critters cost 2 to 4 of the 20 rolls.
   - Charms already held keep working on the fishing line, with honest words. The two chests that give one give their value in essence, or a Tide Lure.
   - The Tide Lure stays, and stays at the water by design. It is Coralbay's item ("what the sea gives back"), it is the one thing that makes fishing worth a cast, and its words now say it is for the line.

## 2. What was removed, in numbers (from the code)

| System | Pays | Where |
|---|---|---|
| Daily quests | 3 a day, 2 to 4 essence each (keep 2, win 3, type advantage 3, type 4, evolve 4, species 3) and 30 trainer XP each on claim | `base.js` `questDefs()` (566), claim (892 to 898) |
| Badges | nothing | `base.js` `badgeInfo` (854); no essence or XP anywhere |
| Titles | essence once: Explorer 10 (12 species), Collector 15 (24), Naturalist 20 (36), Every Name 40 (48), Forge Keeper 20, The Ninth Seat 20; the rest 0 | `data.js` `TITLES` (121 to 135), paid in `game.js` (58 to 62) |

What stays, for scale:
- the first 15 knock-outs of a day pay 1 essence, +1 for a Rare, +2 for a Mythic, +1 for a type advantage (`game.js` `actKill` 296, `data.js` `ACT_ESS_CAP` 154);
- a keep is 3 XP and a new species 25 (`base.js` 600);
- the first 15 knock-outs after the lamp is spent are 1 XP each;
- a trainer win is 10 XP plus its reward (3 + 2 per critter + 2 per stage above 1, half on rematches; `app.js` 779, 1226);
- a leader is 100 XP and 10 essence;
- a city favour is 4 essence (`data.js` `CQ_REWARD` 107) and 30 XP (the 'quest' event, `base.js` 600);
- a trainer level is 2 essence (`base.js` 85);
- letting go is 2 essence (Dan: still paid, silently).

Spending: Potion 3, Super Potion 7, Rare Charm 10, city items 4 to 5, Tide Lure 12, Evolve 15 then 60.

## 3. The simulation

Script: `/tmp/claude-0/s/031466073274/scratchpad/ui-gd/econ.py`. It runs in the shipped build's page with the game's own `make()`, `pickSeed()`, `KEEP_COST`, `beats()`, `levelInfo()` and `questDefs()`; 100 players a model, 30 days each. Raw output is in `econ-60.txt` and `econ-30.txt` beside it.

How a day is modelled (20 minutes):
- **Knock-outs.** 60 a day (engaged, 3 a minute) or 30 (casual).
- **Where.** Each knock-out comes from a place the seals have opened: day 1 Moss Forest and the Highland Pass; from day 2 Frost Peaks, Ember Fields and the Ashwood Trail; from day 4 Tide Shore and the two coast routes; from day 6 the Cold Ascent. Half come from the newest places. 10% are on rare grass.
- **Seals.** On days 1, 2, 4 and 6, the same in every scenario (the leaders are at Lv 5, 1, 5 and 8; the economy reaches them only through evolves and potions).
- **Two keepers.**
  - *Keeps all*: keeps every knock-out while the 20 rolls last, like the pacing review's day bot.
  - *Collector*: keeps only species it lacks.
- **Trainer wins.** 2 a day (engaged) or 1 (casual), each about 5 essence and 10 XP.
- **Favours.** One city on day 1, two from day 2, three from day 4, four from day 6. A player does at most 2 a day, each with a probability of 0.8.
- **Spending.** 3 essence a day on potions. The party of three evolves as soon as the essence allows (15 each, then 60 each); each evolve is 40 XP.
- **Daily quests (today only).** Three of the six kinds a day, done when the day did it, always claimed. "Win 2" needs two wins; "type advantage" is 1 − (2/3)^wins; "type" needs the type in the party; "evolve" needs an evolve that day.
- **Gates.**
  - New saves open zones by seals (`data.js` `GATES` 92: Frost and Ember at 2, Tide at 3; `ROUTE_GATES` 108: Ascent 4, Descent 3).
  - Saves from before that build (`lvGates`) also keep the old level gates as an "or": Lv 3, 6, 9, Ascent 11, Descent 13 (`GATES_LV`, `ROUTE_GATES_LV`).
  - The table gives the days to each of those levels. It also gives the days the party can afford its evolves, which is the part of the seal gates the economy touches: Admiral Coral, the fourth seal and the key to the Ascent, is won 3% of the time by a stage 2 Lv 12 party in `duelsim`.

**Scenarios.**
- **Today:** as shipped.
- **Removed:** no daily quests and no title essence, nothing in their place.
- **Replacement:**
  - favours 6 essence and 40 XP;
  - the knock-out cap 18;
  - one Sproutvale favour from day 1;
  - Fern pays the species milestones (same amounts);
  - Forge Keeper's and The Ninth Seat's 20 dropped.

Not modelled: let-go essence (unchanged in all three), the Arena's larger first-win rewards, the Watch, and shiny keeps beyond the cost rule.

### 3.1 Engaged player (60 knock-outs, 2 trainer wins a day)

| Keeper / scenario | Essence a day, days 1 to 7 | Essence a day, days 1 to 30 | XP a day, days 1 to 7 | XP a day, days 1 to 30 | Lv 3 / 6 / 9 / 11 / 13 (median day) | Party stage 2 / lead stage 3 / party stage 3 (day) | Level on day 30 |
|---|---|---|---|---|---|---|---|
| Keeps all, today | 60.3 | 49.6 | 437 | 256 | 1 / 2 / 4 / 6 / 10 | 1 / 2 / 4 | 19 |
| Keeps all, removed | 46.7 (−23%) | 41.1 (−17%) | 363 (−17%) | 192 (−25%) | 1 / 2 / 4 / 8 / 15 | 2 / 3 / 6 | 16 |
| Keeps all, replacement | **61.6 (+2%)** | **51.4 (+4%)** | 385 (−12%) | 208 (−19%) | 1 / 2 / 4 / 7 / 13 | **1 / 2 / 4** | 17 |
| Collector, today | 63.6 | 48.3 | 413 | 178 | 1 / 2 / 3 / 6 / 14 | 1 / 2 / 4 | 15 |
| Collector, removed | 46.6 (−27%) | 41.0 (−15%) | 349 (−16%) | 134 (−25%) | 1 / 2 / 4 / 10 / 24 | 2 / 3 / 6 | 13 |
| Collector, replacement | **65.3 (+3%)** | **51.5 (+7%)** | 369 (−11%) | 151 (−16%) | 1 / 2 / 4 / 8 / 20 | **1 / 2 / 4** | 14 |

Where the week's income came from (keeps all, today, days 1 to 7, a day):
- **Essence:** knock-outs 22.6, trainer wins 10, daily quests 6.6, species milestones 6.4, favours 6.0, leaders 5.7, level-ups 3.0.
- **XP:** new species 147, daily quests 70, leaders 57, keeps 48, favours 45, evolves 34, wins 20, spent-day knock-outs 15.

In the replacement: knock-outs 27.1 and favours 9.6 essence a day; favours 64 XP a day.

### 3.2 Casual player (30 knock-outs, 1 trainer win a day)

| Keeper / scenario | Essence a day, days 1 to 7 | Essence a day, days 1 to 30 | XP a day, days 1 to 7 | XP a day, days 1 to 30 | Lv 3 / 6 / 9 / 11 / 13 | Party stage 2 / lead stage 3 / party stage 3 | Level on day 30 |
|---|---|---|---|---|---|---|---|
| Keeps all, today | 52.3 | 41.4 | 396 | 216 | 1 / 2 / 4 / 7 / 12 | 2 / 3 / 5 | 17 |
| Keeps all, removed | 42.0 (−20%) | 36.1 (−13%) | 352 (−11%) | 180 (−17%) | 1 / 2 / 5 / 8 / 16 | 2 / 3 / 6 | 16 |
| Keeps all, replacement | **56.5 (+8%)** | **46.7 (+13%)** | 372 (−6%) | 196 (−9%) | 1 / 2 / 4 / 7 / 14 | **1 / 2 / 5** | 16 |
| Collector, today | 52.0 | 40.5 | 367 | 141 | 1 / 2 / 4 / 8 / 22 | 1 / 2 / 5 | 14 |
| Collector, removed | 41.5 (−20%) | 35.9 (−11%) | 328 (−11%) | 123 (−12%) | 1 / 2 / 4 / 12 / 29 | 2 / 3 / 6 | 13 |
| Collector, replacement | **56.7 (+9%)** | **46.4 (+15%)** | 350 (−5%) | 140 (0%) | 1 / 2 / 4 / 9 / 22 | **1 / 2 / 4** | 14 |

The casual player gains a little from the replacement, because today's quests often went unfinished on a day with one win. The rise is 8% to 15%, all of it going to potions and evolves; I accept it rather than tune two numbers for two kinds of player.

### 3.3 Species milestones (`milesim.py`, `ACT=1`, 300 runs)

Unchanged by any scenario: rolls and keep costs are untouched.
- Keeps all, 60 knock-outs a day: 12 / 24 / 36 / 48 species on day 1 / 2 / 4 / 13 (10 to 90%: 1-2 / 2-3 / 4-5 / 10-18).
- Collector: 48 species by day 4 or 5.
- The rolls run out at minute 5.7 of a 60-knock-out day and minute 11.3 of a 30-knock-out day; about 16.5 keeps a day.

`milesim` lets every species appear everywhere, so it is faster than the zone-limited model above; the milestone essence lands within the first two weeks either way. Fern's payments therefore come in the first days, while the player still walks past the Lab often.

## 4. Reading the numbers from the player's seat

- **Removing the three systems with nothing in their place costs the player about a fifth of their essence in the first week** (−20% to −27%). That shows up where they feel it: the whole party reaches stage 3 on day 6 instead of day 4, and the lead's stage 3 comes a day later. For Admiral Coral, the fourth seal that opens the Cold Ascent, that is the difference between a party that can win and one that cannot (3% at stage 2 Lv 12 in `duelsim`). So the essence must be replaced.
- **The replacement gives it back through people and the hunt, not a checklist.**
  - The favours are a person asking, in their city. Raising them from 4 to 6 puts the daily reason where the sentence wants it.
  - The three extra paid knock-outs keep the income in the verb the player is already doing.
  - Fern paying the species milestones makes "the page has twelve on it now" a visit home, which fits Dan's house-as-menu (her book is on Home's shelf).
  - Party stage 2 / lead stage 3 / party stage 3 land on the same days as today in every model.
- **Trainer XP is lower and that is fine.** With the replacement, trainer XP per day ends 6% to 19% under today. The level gates bind no one: in every scenario the seals open Frost, Ember, Tide and the Ascent on days 2, 2, 4 and 6, before the matching old level (Lv 3 on day 1, Lv 6 on day 2, Lv 9 on day 4, Lv 11 on day 7 to 9). The old level gates are only an alternative route for old saves, so a slower level locks nothing. What the player sees is the level chip on the HUD (Dan keeps it), at 17 instead of 19 on day 30 for an engaged keep-all player, and 2 essence fewer per missing level (already in the tables). The level now grows from keeping, new species, people's favours, wins and leaders, all things done in the world.
- **Not modelled:** the Arena's first-win rewards (14 essence and up, once each) and the Watch. Both are the same in every scenario.

## 5. The replacement, exactly

| Change | From | To | Code |
|---|---|---|---|
| Favour essence | 4 | 6 | `data.js` 107 `CQ_REWARD` |
| Favour XP (the 'quest' event; only favours fire it once daily quests are gone) | 30 | 40 | `base.js` 600, `XP.quest` |
| Paid knock-outs a day | 15 | 18 | `data.js` 154 `ACT_ESS_CAP` |
| Sproutvale favour | none | one, from Mom, on the board by Home: keep a Moss, Bloom or Frost critter (the kinds of the first two places); pays like a favour | `data.js` `CITY_QUESTS` (101), a `town` entry with giver `mom`; the board's action reads its note (`app.js` `setNear`, the `board` place) |
| Species milestones | paid by the title at the keep | paid by Fern when you next talk to her; her `after` line names the page ("The page has twelve on it now.") | `game.js` 58 to 62 stops paying; Fern's request (`app.js` 563 to 568) checks the four milestones |
| Forge Keeper, The Ninth Seat essence | 20 each | 0 | `data.js` 132, 133 (with the title list gone) |
| Daily quest claims | 3 a day | none | `base.js` 892 to 898; the `quests` field stays in the save, unread |

Rules for saves (CLAUDE.md rule 3):
- **No new field for Fern's milestones.** Fern writes the matching title id into the existing `titles` array when she pays, so a save that already earned Explorer (and its 10 essence) is never paid twice. The field keeps loading and keeps its meaning of "already paid".
- **Old fields stay.** `quests`, `earned`, `titles` and `title` stay in the save and load.
- **Defaults.** The new `town` favour uses the existing `cq` field shape with a default.

Tests to run when this is built:
- `questtest` (it reads today's quests: retire it as the pre-review path, as the handoff does for others), `citytest` (favours), `titletest` (rewritten for Fern), `balancetest`, `statstest`, `roundtriptest` and `compattest` (an old save with earned titles is not paid twice);
- `econ.py` and `milesim.py ACT=1` again, with the numbers compared to the replacement rows above.

## 6. The Rare Charm and the Tide Lure

Today both only act in `encounter()` (`app.js` 32 to 38). Action mode reaches that function only through fishing (`fish()`, `app.js` 1412), so a player who buys a Charm from Mira on day one (10 essence, shown on her first panel) for the hunt sees nothing happen until they cast a line. The Bag's words promise "wild encounters" and "sparkling-grass odds" the hunt never uses.

**The Rare Charm: retired from the shops.**
- Two ways were weighed.
  - (a) Make it work on roaming critters: `ACT` `spawnOne(e, far, elem, rare)` already takes a `rare` flag, so the next three spawns on the map could be rolled as rare grass. SMALL.
  - (b) Retire it.
- From the player's seat, (a) buys with essence the thing the game gives to the one who stays (the stirring rare grass, the rule in CLAUDE.md). It also spends the day faster: rare critters cost 2 to 4 of the 20 rolls (`KEEP_COST`), so three charmed spawns can eat a fifth of the lamp. It is a convenience that works against the verb and the meaning at once.
- Decision (b):
  - Mira's choices are the Potion and the Super Potion (`renderShop` filter, `app.js` 539: leave `charm` out, keep its `ITEMS` entry for old bags).
  - Charms already held (`bag.charm`, `state.charm`) keep working on the fishing line exactly as now; their words say so ("for your next three casts").
  - The two chests that hold one: the Highland Pass chest (`world.js` 556, `{ charm: 1, essence: 8 }`) gives `{ essence: 18 }`, the charm's price in essence. The Glacier Coast chest, "wet inside and out" (`world.js` 600, `{ charm: 1, essence: 7 }`), gives `{ lure: 1, essence: 7 }`, the sea's item on the coast.
  - Removing a 10-essence sink also loosens the economy slightly in the player's favour; the replacement above does not count on it.

**The Tide Lure: stays at the water, by design.**
- Fishing is the one place a single critter is chosen rather than hunted, and the Lure ("your next wild critter is a species you have not kept, if this area has one") is a choice about the one that comes. It is Coralbay's item, and Coralbay's place in the quest is "what the sea gives back; return". Moving it onto roaming spawns would make it one more hunt modifier and leave fishing without a reason.
- Decision:
  - It stays as it is in code (`app.js` 32 to 36).
  - Its words say where it works: "Your next catch from the water is a species you have not kept, if the water has one." The Bag/pocket line reads "set for your next cast".
  - Price 12 unchanged (`ITEMS.lure`); still sold only in Coralbay.
  - With Dan's shop as a conversation, Marina offers it as "A lure, 12 ◆" among her choices.
- Gameplay effect: from Coralbay on, a player chasing the last species has a reason to fish (the Lure picks from `pickSeed(info.types)`, the water's own types). Fishing costs a sighting or a roll as now.

Tests when built: `itemtest` (the Charm's shop row, the Bag's words), `fishtest` (a held Charm and a Lure still apply on a cast), `adventuretest` or the chest checks (the two chest rewards), `itemsim.py` unchanged (it sizes the battle items only).

## 7. What this cannot say

These are models with stated assumptions, not play logs:
- the knock-outs a day, wins a day, favours done and the seal days are chosen, not measured from a person;
- the bot sessions in `02` suggest a keep every 9 to 17 s while critters are near, which fits the 60-a-day model.

Whether 6 essence feels like a fair thanks from Bryn, whether Fern's payment reads as a visit or as an errand, and whether a slower level number on the HUD feels like less progress can only be judged by Dan playing the preview.

## 8. Addendum: Mom's table instead of Mom's favour (Dan, 2026-12-11)

Dan took the creative director's alternative: Mom leaves 6 essence on Home's table each morning, unasked, until the fourth fire; after that the table is empty. Re-run with `src/econsim.py` (150 players a model; the table taken on 80% of mornings, days 1 to 6; no board favour):

| Model | Essence a day, days 1 to 7 | Essence a day, days 1 to 30 | Party stage 2 / lead stage 3 / party stage 3 |
|---|---|---|---|
| Engaged, keeps all: today / replacement / table | 59.8 / 61.8 / 65.1 | 49.2 / 51.6 / 52.6 | 1/2/4, 1/2/4, 1/2/4 |
| Engaged, collector: today / replacement / table | 63.0 / 65.4 / 68.9 | 48.2 / 51.7 / 52.7 | 1/2/4, 1/2/4, 1/2/4 |
| Casual, keeps all: today / replacement / table | 52.1 / 56.3 / 59.6 | 41.6 / 46.0 / 47.1 | 2/3/5, 1/2/5, 1/2/4 |
| Casual, collector: today / replacement / table | 52.0 / 57.2 / 60.0 | 40.5 / 46.9 / 47.4 | 1/2/5, 1/2/4, 1/2/4 |

The table pays a little more than the favour did in the first week (+5% to +6%), because it is not limited to two errands a day; evolves land on the same days for engaged players and up to a day earlier for casual ones. The essence stops after the fourth fire, which is the point of it. Trainer XP is unchanged by the choice (the favour's 40 XP was on top of the city favours, about 1% of the day).
