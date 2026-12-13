# Critter Roll: the whole game, played for what the player does (gameplay director)

Dan: "I want you to do a full review of the game using the directors, report their finding and see what they think could be bettered ... have them discuss their finding and they find solutions"

Scope: the shipped build (`games/critter-roll/index.html`, `APP.build === 'review'`, branch `main` at `7bbb154`), judged from a 390 x 844 phone in portrait. Read: `CLAUDE.md`, the handoff core, `data.js`, `game.js`, `app.js`, `action.js`, `adventure.js`, `world.js`, `docs/review/16-balance.md`, and my earlier reviews (`ui-review/02`, `04`, `06`, `gates-review/02`, `07`). Nothing in the game, the tests, the snapshots or other docs was changed.

How it was measured:
- **Play scripts** (real defaults, no seed hook, day and clear weather pinned, in `/tmp/claude-0/s/031466073274/scratchpad/full-review/gameplay/`):
  - `play1.py` plays a fresh save from the title to Wren's garden.
  - `play2.py` loads a one-seal save (six kept critters, one walker) and visits the house-as-menu, the Lab basket, a critter's page, Wren's duel, the Highland Gate, Glacia's pool, the Sealed Arch and Coralbay.
  - `firstkeep.py` times the first keep with each of the three starters.
  - `wheel.py` opens the attack wheel and the let-go confirmation.
  - `trainers.py` lists every trainer's team from the live page.
- **Screenshots** are in the same folder (`01-title.png` to `41-letgo-armed.png`). I looked at each one.
- **Duels**: `src/duelsim.py` on the shipped build (`PYTHONPATH=src/pwhook SIM_HTML=games/critter-roll/index.html`), 100 to 150 fights a row.
  - Bots: `mash` (walks in, taps the quick slash) and `smart2` (also plays the verbs at their moment). Neither dodges, so they are pessimistic stand-ins.
  - At 150 fights a win rate is good to about ±4 points.

## 1. How the game plays today

You touch a lit window, and five seconds later you stand at your own door with a partner you walked up to. The first wild critter is beside you, and the first keep comes within a minute (`openingtest` 9.8 s; my bots 8.5 to 60 s). Moss Forest, Mossbrook and Wren's door follow within half a minute of walking.

From there the road is four trials, each one a single verb (stay by the beds, stand still on the ice, carry logs, answer the lamps). Each trial gives a fire, the fires open the gates, and the fourth fire opens the climb to the great lamp. None of that needs a strong critter.

Around the road run the collecting loop and the fighting loop:
- the day's twenty lights, spent on keeps;
- wild knock-outs that pay essence and critter XP;
- about 35 trainers and keepers who offer duels.

These two loops barely touch the road. Every critter you keep arrives at level 1, stage 1, and goes home to a basket in Sproutvale. Your party therefore stays "the starter plus whatever you walked back to the Lab for". The duels are placed as if your party grew with the road: a level 11 trainer stands on the first route after Wren (level 5), and Glacia is the second keeper. Against the party the game actually produces, almost every duel between the first and third fire is lost (2 to 14% in the sims).

The day ends quietly when the light is spent. After the fourth fire, the shops stop selling, the gifts stop, and the remaining goals are two keepers (Orlen at the ninth seat, Hale at the forge) who lose more often than they win even against a maxed party.

The opening and the trials are the best-played parts of the game. The middle hour is three loops that do not feed each other. The end is a wall behind a lamp that needed no fight at all.

## 2. Findings, most important first

Costs: SMALL (an evening, a file or two), MEDIUM (a day, several files, snapshots to re-accept), LARGE (days, a new system or art). For every proposal: no save key or field is dropped (rule 3), new fields get defaults, and snapshots are re-accepted only after reading the diff.

### Broken (bugs, walls, dead ends)

#### B1. What you keep never makes you stronger: keeps arrive at level 1, stage 1, and never join the party

**What I saw.**
- **A keep is always level 1, stage 1.** It is written as `{ seed, stage: 1 }` plus where and when (`game.js:292`). There is no `lv`, so it is Lv 1, even though the wild critter you fought was at your lead's level and stage (`app.js:1592-1594`: `lv = lead.lv ± 1`, `game.make(sd, lead.stage, lv)`). What you keep is not what you fought.
- **A keep never joins the walkers.** The only writes to `party` are the starter (`app.js:441`, `party: [s]`) and the panel (`app.js:481` `setParty`). The panel opens only from the basket in the Lab (`app.js:1150`). Away from home the pocket shows only the walkers, Save and Settings (`app.js:61-72`; `09-pocket.png`).
- After the first keep my fresh save read `caught: 2, party: 1`. The kept one had no `lv` (`save-after-mossbrook.json`).
- Fern says once "It'll sleep in the basket at the Lab." (`app.js:410`). That slip is the only pointer to where the party is chosen.

**Evidence: duels against the party the game produces.** `duelsim.py` gives `mash / smart2` win rates. Shape A is the party the code produces: the starter levelled, two keeps that were the lead for a few fights. Shape C is what `16-balance.md` assumed (three critters at the same stage and level).

| Duel | A: `s2:8, 1:3, 1:3` | B: `s2:10, 2:6, 2:6` | C: `2:8, 2:8, 2:8` |
|---|---|---|---|
| Elder Wren (Lv 5) | 49 / 63 | 82 / 85 | 72 / 81 |
| Glacia (Lv 1) | **3 / 7** | 25 / 48 | 10 / 38 |
| Kai, Highland Pass (Lv 11) | 12 / 14 | 56 / 50 | 33 / 47 |
| Pike, Frosthold (Lv 8) | 7 / 13 | 51 / 53 | 33 / 45 |
| Blaze (Lv 5) | 2 / 22 | 27 / 39 | 14 / 46 |

With the starter at Lv 7 and two Lv 2 keeps, Glacia is 0% and Kai 1%. In `play2.py` a party of Lv 6, 3 and 3 (with the type advantage) lost Wren's duel in 29 s (`27-duel-start.png` to `29-duel-end.png`).

**Why it matters.** Collecting is the game's name and its daily verb, and it adds nothing to what the player can do. A player learns in the first hour that the critters they keep are pictures for the book and that only the starter counts. Twenty keeps a day then become a chore with no pull. The duel balance in `16-balance.md` was measured against a party that cannot exist in play.

**Solution (SMALL code, MEDIUM re-balance).**
1. **A keep remembers the level it was met at.**
   - In `actKeep` (`game.js:292`) write `lv: k.lv` (the level `H.foe` rolled). The stage stays 1, so evolving stays the essence sink.
   - Old saves already read a missing `lv` as 1, so nothing breaks.
   - Meaning: what you keep comes with you as it was when you went to it (the keep's own sentence).
2. **A keep walks with you while there is room.** If fewer than three walk, the kept critter joins as the last walker. The kept walk then ends by staying instead of going home ahead of you. With three walking, it goes home as now.
   - The pocket's walker row gets a third button, "Home", which sends a walker to the basket.
   - Choosing who comes back stays at the Lab: the basket keeps its meaning, and you only go to it when you want a critter that sleeps there.
3. **Re-run the duel tables** with `PARTY=` shapes that the new rules produce (B4).

Verify:
- `keeptest` and `keptwalktest`: a keep has `lv`, the third walker joins, and a fourth goes home.
- `compattest`: old saves load.
- `duelsim` with shapes A to C.

#### B2. The difficulty curve is jagged and runs backwards: the keepers are the easiest fights in their regions, and the end is a wall

**What I saw.** Every trainer, from the live page (`trainers.py`), placed by the fires that open its map (`GATES`, `ROUTE_GATES`, `data.js:92`, `108`):

| Fires to reach | Keeper | Everyone else in that band |
|---|---|---|
| 0 | Wren Lv 5 (3, stage 2) | Rowan 1, Sorrel 3, Ivy 4 |
| 1 | Glacia **Lv 1** (4, stage 2, pick 0.75) | **Kai 11** (on the road to Frosthold, sight line across the trail), Pike 8 |
| 2 | Blaze Lv 5 (4, stage 3) | Bram 9, Kiki 10, Elm 11, Tamsin 12, Arena 8 to 16 |
| 3 | Coral Lv 8 (5, stage 3) | Rafe 15, Signe 18, Mako 18, **Marlo 19**, the Descent's three 18s, the Forge smiths 16, the Arch guards 14 |
| 3 to 4 (side) | **Orlen 17** (5, stage 3, HP x1.25), **Hale 18** (5, stage 3) | Lamp Tower guards **20**, Maren 18, the Ascent's three 18s |

- The review lowered the four keepers (Wren 6 to 5, Glacia 5 to 1, Blaze 11 to 5, Coral 12 to 8) and moved no one else. The handoff says the route trainers' sims (`src/sims/lbal*`) "have not been re-run since the action-mode duels".
- Two of the three things that must be kept are behind the hardest fights in the game:
  - the furnace is shut until Hale is beaten (`app.js:1131`);
  - the ninth seat waits behind Orlen (`app.js:974`).
- The great lamp needs no fight (Maren sits beside the stair).

**Evidence (late duels, `mash / smart2`).**

| Duel | `s3:15, 2:8, 2:8` | `3:15` x3 | `3:20` x3 (the cap) |
|---|---|---|---|
| Coral (Lv 8) | 10 / 10 | 28 / 57 | 59 / 71 |
| Orlen, the ninth seat | 2 / 15 | 25 / 51 | 43 / 63 |
| Hale, the forge | 1 / 12 | 17 / 26 | **33 / 46** |
| Maren | 0 / 1 | 5 / 13 | 13 / 27 |

With three critters at the level cap and fully evolved, Hale still wins more often than not. Reaching that party takes about 124 wild knock-outs per critter as the lead (critter XP math from `data.js:150`, `game.js:300-301`) plus 75 essence each. That is roughly a week of the daily loop for a step of the ending.

**Why it matters.** A player who fights in road order meets these results:
- loses to Kai right after Wren;
- loses to Glacia in the hall they just finished;
- beats Coral more easily than the deckhand outside her door.

They learn that duels are losses and stop offering them, which removes the one place where the party's growth shows. At the end, "the fire: the work" and "the seat: who is counted" sit behind a wall the rest of the game never prepared for.

**Solution (MEDIUM; numbers only, the `lv`, `size` and `pick` fields in `npcList()`).**
1. Define one party per band, after B1 is built (keeps at their level, three walkers). Measure the shapes with `actsim`/`milesim` rather than assuming them. Starting guesses:
   - 0 fires: `s1:5, 1:4, 1:3`
   - 1 fire: `s2:8, 1:7, 1:6`
   - 2 fires: `s2:11, 2:9, 1:9`
   - 3 fires: `s3:14, 2:12, 2:11`
   - 4 fires: `s3:17, 3:15, 2:14`
2. Tune each trainer with `duelsim LV=id:n PARTY=<band>` to the band in `16-balance.md` (mash 55 to 70%). The keeper is the band's last and hardest fight, never its easiest.
3. Glacia: size 4 to 3 and pick 0.75 to 0.5 at her measured level. `16-balance.md` measured 66 to 68% for pick 0.5 at Lv 5, and Dan's open decision is listed in the handoff.
4. Orlen and Hale are tuned to the 4-fire party at about 55% mash. The Lamp Tower guards (20) and Maren come down to that band too, or step aside like Maren.
5. Put `src/sims/lbal5.py` back on the shipped build, or retire it and let one `duelsim` table per band replace it, kept in the archive.

Verify: one `duelsim` table per band in the archive; `arenatest`, `towertest`, `descenttest`, `forgetest` for the fights they pin.

#### B3. A chaser stuck behind a tree keeps the rare grass from ever stirring

**What I saw.**
- The sparkling patch stirs only while no wild critter is within 4 tiles (`action.js:467-472`).
- A wild critter that chases you can get stuck behind a tree 2 to 3 tiles away and never give up (handoff, Watch items, Dec 2026; seen in 2 of 4 `openingtest` runs).
- The test's bot now walks out, strikes the stuck chaser and walks back (`openingtest.py`, the "detour" branch). A player has no way to know why the patch stays quiet.

**Why it matters.** The rare grass is Moss Forest's play ("the rare thing comes to the one who stays"), the first introduction of the stay that Wren's trial, Glacia's ice, the gate panes and the chamber lamps all use. When it silently fails, the player who did the right thing learns the wrong rule.

**Solution (SMALL, `action.js` chase step).**
- A chaser that has not closed distance for 2 s gives up: `m.mode = 'idle'`, it walks back toward its home cell (`m.hx`, `m.hy`, already stored) and gets `calmT` 6 s.
- The stir test also ignores a critter that has no straight line to the player: either reuse the sight-line helper NPCs use, or test the tiles between the two for solids.
- This also serves the creative director's B1 (wild critters that come to the one who stays).

Verify: `raregrasstest` with a critter placed behind a tree next to the patch; `openingtest` with the detour branch removed.

#### B4. Choosing who walks with you is a trip home: about ten taps and two walks from anywhere

**What I saw.**
- Since the UI rework the party is chosen only at the Lab basket (`app.js:1150`). Fast travel opens only at a signpost or the wall map at home (`app.js:1447`).
- To add a critter kept in Ember Fields, you walk to a signpost, then tap the action (1), Sproutvale (2), Travel here (3). You walk to the Lab, enter (4), walk to the basket, tap it (5), Add (6), close (7), walk out to a signpost, then tap the action (8), the place (9), Travel here (10).
- Before the rework the same change took 3 taps (`ui-review/02`).
- The panel itself is clear (`24b-basket-party3.png`), and the lead change among walkers ("First" in the pocket) is 2 taps.

**Why it matters.** With B1's level fix, party building becomes the main reason to keep critters. Ten taps and two loading walks for each change mean most players never change their party. A minimal version of this friction exists even without B1: the third walker slot stays empty for the whole first hour unless the player understands Fern's one slip.

**Solution (SMALL).** B1 point 2 (a keep fills an empty walker slot; "Home" sends one back) covers most cases without a trip. The basket stays the only place to bring someone back from home. That is a real journey with a meaning (you go to who you left), and it is rare once the walker slots fill on their own.

Verify: a `baskettest` case where a third keep walks with you and a fourth goes home; the "Home" button writes `party` and the critter appears in the basket.

### Could be better

#### C1. The road needs no critters: the trials and the fights never touch

**What I saw.**
- The seal is granted when the trial is done, never by a duel (`gymDone`, `app.js:1027-1031`).
- The four trials run on the trainer alone:
  - Wren's beds grow while you stand by them (`bedState`, `app.js:1086`);
  - Glacia's ice forms while you stand still;
  - Blaze's logs are carried on your shoulders;
  - Coral's lamps are touched in order.
- Gates count fires; the great lamp needs no fight. A player can light the lamp with a Lv 1 starter.
- Collecting and fighting meet the road only at Orlen and Hale (B2), after it.

**Why it matters.** The game's three loops (the road, keeping, fighting) should pull on each other: you keep to grow, you grow to go further, and going further shows you new critters to keep. Here the road pulls nothing, so the middle hour has no reason to keep or to fight beyond essence.

The fix should not gate the road on levels. Dan removed that, rightly (`gates-review`). The partner should simply matter in the place the meaning already points to: Wren's word is "grow together".

**Solution (MEDIUM, `app.js` trial states; meaning to confirm with the creative director).** Your walkers take part in each trial without being required:
- **Wren:** a bed grows faster (x1.5) while your lead critter also stands beside it (`bedState`: the follower within 1.2 tiles of the bed). A Moss or Bloom walker grows it faster again. "Grow together" becomes something done together.
- **Glacia:** the ice ring is one tile wider while the lead is a Frost or Stone critter. This is the same stillness, and the Deep Freeze verb is its echo.
- **Blaze:** with an Ember or Volt lead, a fed brazier burns 25% longer (`BURN_S`), because the critter keeps the coals.
- **Coral:** with a Tide or Dusk lead, the lamp you touch next glows faintly before you touch it in the listen phase, on the first round only. This is the light answering the one who brought the sea.

None of this is shown in words. A player who brings the region's kind notices the trial going easier and starts keeping the region's critters on purpose. The city favours (`CITY_QUESTS`: "keep a Moss or Bloom critter") already ask for exactly these types, which is the hint before the play.

Verify: `gymtest` / `gymtest2` time each trial with and without the walker, over real time.

#### C2. The verbs, the richest play in the fights, sit behind a hold-drag wheel and do not come back to the quick slash

**What I saw.**
- The attack button taps the chosen slot. A 0.26 s hold opens a wheel of four (quick, heavy, guard, the type's verb), and the verb sits on the slot farthest from the thumb (`40-wheel.png`: quick at 173,595, the verb at 280,472).
- The slot stays where it was left. `ACT.setSel` is the only write (`action.js:582`).
- `16-balance.md` (item 6) measured this:
  - a thumb that leaves the button on the verb plays like the old `smart` bot, 6 to 43 points behind mash at 1.4 to 2.1x the time;
  - a thumb that returns to the quick slash (`smart2`) wins 6 to 27 points more than mash.
- "The attack button returning to the quick slash after a verb" is still in the handoff's list of Dan's decisions.

**Why it matters.**
- Each verb carries its place's meaning in the fight (Deep Freeze is Glacia's stillness, Scorch is Blaze's feeding). These are the moments where the fights say something.
- A player who never finds the wheel never meets them.
- A player who finds it and leaves the button on the verb fights worse than one who mashes. That teaches them not to use the verbs.

**Solution (SMALL, `app.js` attack handler and `action.js` attack).**
1. After a verb fires, the button goes back to the quick slash (built as `smart2` was measured). This needs Dan's yes, as the handoff says.
2. The wheel puts the verb on the slot nearest the thumb's resting point and quick on the far one. A drag from the button reaches the verb first.
3. A hint, not a text: the first time in a fight that the lead's verb is ready, the button's ring pulses in the type's colour for 1.5 s, once per critter. The page already names the verb ("Scorch: Hold to feed the flame", `26-page.png`).

Verify: `controlstest` (slot after a verb), `verbtest`, and `duelsim BOTS=smart2,wheel` unchanged.

#### C3. Wild critters copy your lead's level and stage: there is no geography of danger and no felt growth

**What I saw.** Every wild critter is the lead's level ±1 at the lead's stage, whatever the place (`app.js:1592-1594`). Moss Forest and the Cold Ascent are the same fight. Evolving your lead evolves the whole world. Levelling never makes a wild fight easier, so critter level is only ever felt against trainers, and those are out of tune (B2).

**Why it matters.**
- Progression is felt by coming back to an early place and finding it gentle, and by stepping into a far place and finding it sharp. Neither happens here.
- The regions mean different things (being tended, waiting, work, return). In the fights they all play the same, which is a bug of meaning in the mechanic too.
- With B1 built, keeps take the wild level, so the region also sets what you can keep there.

**Solution (SMALL, one table in `data.js`, one line in `H.foe`).**
- Add `WILD_LV` per region, as a floor and a ceiling. Rough first values, to tune against B2's band parties:
  - Sproutvale and Moss Forest 1 to 6;
  - Highland Pass and Frost 4 to 10;
  - Ember and Ashwood 6 to 12;
  - Tide and the coast roads 9 to 15;
  - the climbs 14 to 20.
- The rolled level becomes `clamp(lead ± 1, floor, ceiling)`, and the stage `min(lead.stage, regionStage)` (1, 2 or 3 by the same bands).
- Night Dusk visitors and weather keep their own rules.
- Old saves are not touched, because this is spawn-time only.

Verify: `wildtest` (levels by map), `actsim2`.

#### C4. The trainer level is the only number on the HUD, and it opens nothing

**What I saw.**
- A "Lv 4" chip sits under the portrait at all times (`05-hud-at-door.png`, `05z-hud-corner.png`, `#c-lv` at 329,75), and a level bar is in the pocket (`09-pocket.png`).
- For a save made since the fires build, the level gates nothing: `gateOpen` reads it only for `lvGates` saves (`game.js:197`), and the signpost reads it and ignores it (`app.js:1443`).
- Its whole effect is +2 essence a level (`base.js:86-89`).
- Trainer XP pays a keep 3, a win 10 and a leader 100 (`base.js:602`). The constant number on screen therefore grows mostly by fighting, the act the creative director (B1) wants the game to lean on less.

**Why it matters.**
- A number the player watches all day and can act on nowhere is noise.
- It also suggests a rule that no longer exists (that a level will open the next gate). That is the exact misunderstanding the gates review removed.

**Solution (SMALL).**
- Take `#c-lv` off the HUD and keep the level in the pocket card only, where it already is.
- Keep `xp` in the save.
- Later, if Dan wants the number to mean something, trainer level can set the walker slots: 2 walkers at first, 3 from level 3. That gives the number one honest job early and ends it. This is optional and needs B1 point 2.

Verify: `hudcheck`, `menutest`, `slipstest`.

#### C5. The first fight at Home's door is an even fight with any critter

**What I saw.**
- The door critter is a normal wild spawn (`action.js:142`, `spawnOne(e, 0, null, false, [6, 10])`): your level ±1, any rarity, any behaviour.
- Its cost varies: my fresh save's first keep cost 2 of the day's 20 lights (`used: 2`, a Rare).
- In `firstkeep.py` it was a Lv 1 to 2 Uncommon of 147 to 206 HP. The first keep came 8.5 s (Moss starter) or 35 s (Ember) after control.
- With the Tide starter, the bot was knocked out before it landed a blow. The door critter fought from range and my bot only struck at melee distance, so this is partly the bot. `openingtest`'s bot, which strikes from the game's own reach, kept in 9.8 s.

**Why it matters.** The first keep at home is the introduction to everything after it ("you begin kept"). It should be the same gentle minute for everyone, whatever starter they walked to. A knock-out or a 35 s scrap in the first minute is the "players lose interest after a minute" problem the opening was rebuilt to solve.

**Solution (SMALL, `action.js` reset).**
- The door critter is always Lv 1, Common and of a melee kind (a `BEH` without projectiles), and it costs 1 light.
- If the creative director's "shy" keep (their B1) is built, it is also the first critter that walks up to you while you stand still. Then the first keep is a stay, not a blow, and that matches everything that follows.

Verify: `openingtest` repeated with all three starters (today it always takes the first of the three).

#### C6. In a keeper's duel, the leader, both critters and both health bars stack on one spot

**What I saw.**
- Wren's duel runs at the top of her garden. Her critter appears at her feet on the dais and fights there (`27-duel-start.png`, `28-duel-mid.png`).
- At phone scale the leader's sprite, her critter, my critter, the trainer and two bars (red with a pink type square, green with status marks) overlap in one 2-tile area (`28z-duel.png`). Which bar is mine cannot be read at a glance.
- The duel box at the top shows the leader's name, three type squares and Leave, but not my critter's health.

**Why it matters.** A real-time fight is played by reading health and position quickly. When the two overlap, the player cannot tell whether to swap, heal or retreat. They mash, which is the play the verbs were built to replace (C2).

**Solution (SMALL to MEDIUM).**
- A keeper's critters enter 3 tiles in front of the dais, not at the leader's feet, and the leader steps back one tile while the duel runs.
- My lead's health is drawn in one fixed place: a bar in the duel box under the leader's squares, in the lead's type colour. The bar over the foe stays.
- Check it at phone size with the same screenshot.

Verify: `duelflowtest` (spawn point at least 2.5 tiles from the leader), a screenshot at 390 x 844.

#### C7. The day's light cannot be read while you play, so the twenty keeps cannot be planned

**What I saw.**
- The light is the lantern at the trainer's hip, 3 to 4 pixels tall at phone scale (`08z-player.png`).
- The exact count appears only in the pocket ("The day's light: 18 left", `09-pocket.png`) and as "20/20" with a lightning mark at the top of Fern's book (`21-fern-book.png`). That second display is a counter the rework said was gone.
- Keeps cost 1, 1, 2 or 4 by rarity (`data.js:89`).
- `16-balance.md`: the light lasts to minute 11 to 13 at 1.5 downs a minute, and minute 6 to 7 at 3 a minute.

**Why it matters.**
- The lamp is the daily loop's one rule ("a day holds what it holds"). A rule you cannot see while playing feels like a bug when it runs out: a ready glow that will not keep, with the toast "The day's light is spent."
- Choosing a Rare over two Commons is the loop's only decision, and the player cannot make it without opening the pocket.

**Solution (SMALL; the meaning holds, the lantern stays the display).**
- The lantern's glow radius grows with the light left: a soft light pool on the ground around the trainer, about 1.5 tiles at 20, shrinking to nothing at 0. It is drawn in the world layer and reads at day as a brighter disc.
- When the light left is less than a glow's price, the glow you walk toward dims as you approach (the keep is refused before the step, not after it).
- The "20/20" pill in Fern's book goes (the UI rework's own rule).

Verify: `lanterntest` (radius against light left), over real time per the CLAUDE.md rule for animated things.

#### C8. After the fourth fire the daily loop thins out to two counters and a wall

**What I saw.**
- From four fires the shopkeepers "only talk" (`shopTalk`, `app.js:528`) and Mom's gift stops (`MOM_GIFT` 6, until the fourth fire).
- Essence then has one sink left, evolving (15, then 60).
- The daily acts left are: lighting the home window, two nights of the Watch, one Arena rival, the favours and the twenty lights.
- The two keepers who finish the ending are B2's wall.

**Why it matters.**
- The withdrawal of help is the theme, and it is played well (the shelf at home, the window).
- But the post-ending day has nothing new to do with what you earn. The 18 paid knock-outs and the favours pay essence into a pocket with nothing to buy after a few evolutions.
- That is the moment players stop: when the reward loop closes before the content does.

**Solution (MEDIUM; meaning to agree with the creative director).**
- After the lamp, essence goes into the roads you keep: the `own:` posts already light as you pass.
- Let essence also trim a road's lamps so they stay lit through the night of darkness. The cost is small, paid at the post with a stay (the chamber-lamp rule).
- That turns the post-game economy into keeping the light for others, which is the ending's sentence, and it costs no new screen.
- A smaller alternative: Fern's species milestones continue past 48 into shinies and the four secrets, paid in person.

Verify: a `keeptest` case for a trimmed post through a dark night; the economy model from `ui-review/06` re-run for days 30 to 60.

## 3. What works and must not be lost

- **The opening.** Five seconds from the light to control, three starters at the door with no choice screen, a critter in the grass two tiles away, the one lit gate. Then 24 s from the first keep to Wren's door (`openingtest`). Nothing in it explains, and nothing is wasted.
- **The trials as play.** Four verbs, each learnable without words, and the seal given for the act, not the knock-out (`gymDone`). This is the strongest design in the game; C1 only adds the partner to it.
- **Keep by staying.** The gather, the glow and walking over it. No orbs or pouch, and the world never stops for a card.
- **Losing costs nothing.** A wiped party is down for 4 s in the wild (`action.js:320`). A lost duel says "No penalty; you can try again" and keeps you on the map. Fixing the balance should keep this softness.
- **Gates by fires, lit by a stay.** One rule, learned at Wren's lamp and used everywhere.
- **The journal tells you where the clues are** ("Something on Ashwood Trail you have not looked at closely"). It is honest direction without an arrow.
- **Let it go asks twice** ("Tap to confirm", `41-letgo-armed.png`), next to Evolve in the thumb zone.
- **The help that leaves** (tips, Pip, Mira, the shops, Mom's gift) is withdrawn in steps that are felt, not hidden.

## 4. What I could not judge

- Touch feel, thumb reach on a real phone, the wheel's 0.26 s hold under a thumb, and whether people find the wheel at all.
- Tempo and feel of anything animated: the gather, the trials' timers, the duel pace. Sound and vibration.
- Whether people dodge. The duel bots never move out of a shot, so every win rate here is a floor, not a forecast. Real players who dodge will do better against ranged teams (Glacia, Coral).
- The real levelling pace of a person. The kill counts are arithmetic from the formulas. How many knock-outs a person makes in a day is still the 30 to 60 range from `ui-review/06`, not a measurement.
- Whether a player finds the Lab basket from Fern's one slip.
- Which of my numbers in B2 and C3 are right. They are starting points for `duelsim`, not results. Every one must be measured before it is built.
- My `firstkeep.py` bot struck only at melee distance from the trainer, while the game strikes from the critter's position with a reach of up to 2.1 tiles. Its 35 s and its knock-out are partly the bot. The 9.8 s from `openingtest` is the better number.
