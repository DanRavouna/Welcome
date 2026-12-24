# Test map (Critter Roll, engine, studio, shelf)

What each test in `src/` really checks, which source files it would catch, and feature groups so that a change runs only the tests that matter. Written Dec 13, 2026 from reading every test file. The times come from the latest full run (`merge-full.log`: 101 tests, 6 jobs side by side, so each time is inflated by load; a test run alone is faster). Space Cube Launcher is left out.

How to read it:
- **Hook**: H = runs with the `pwhook` seed hook (an existing player in test mode, instant map changes); N = runs without it (real defaults). The no-hook list is the `if` chain in `run_one` in `run-tests.sh` (13 tests). The `HOOKED=` variable at the top of the runner is NOT that list: it is only part of the default "run everything" list.
- **Now**: the groups the test is in today (`@world @battle @saves @ui @smoke`). Every test the runner runs is in at least one group.
- **Sources**: the files a change in which this test would most likely catch. Short names: `world` = `src/world/world.js`, `app`, `game`, `base`, `data`, `action`, `adventure`, `pxworld`, `pixel`, `landmarks`, `weather`, `ambient`, `vfx`, `music`, `cloud`, `flavor`, `runtime`, `shell` = `shell.html`, `screen` = `screen.html`. Every Critter Roll test loads the BUILT game (`/mnt/user-data/outputs/critter-roll-world.html`, a link to `games/critter-roll/index.html`), so it catches nothing until you run `python3 src/build2.py`: the runner does not build.
- Nearly every Critter Roll test goes through `world.js` and `app.js`, and most through `game.js`, `base.js` and `data.js`. Those are listed only where the test is really about them.

## Proposed groups

Times: "sum" is the total test time; "about" is a rough wall time with 6 jobs (the larger of the longest test and sum/6). A test may sit in several groups. All group names are new, so the four old groups (which the full run is built from) stay as they are.

| Group | What you are working on | Tests | n | Sum | About |
|---|---|---|---|---|---|
| @smoke (keep) | explicit cross-project smoke coverage | (unchanged, 35 tests, see below) | 35 | 352 s | 60 s |
| @gates | shut gates, seals, level gates, roads opening, travel by map | gatetest balancetest p14 ptest wildtest ascenttest descenttest peaktest devtest maptest keeptest | 11 | 147 s | 35 s |
| @places | map layout, reachability, cities, routes, houses, rooms, overview, map changes | citytest cities interiors housetest hometest hallstest wildtest walktest ztest ascenttest descenttest peaktest towertest maptest transitiontest archtest posttest | 16 | 123 s | 25 s |
| @draw | how the world is drawn: architecture, props, signature things, lamps, camera steadiness, frame cost | archtest landmarkstest zonespottest signaturetest citiesclimbtest lanternroadtest letgotest jittertest jitter perf housetest interiors guidetest windtest drifttest | 15 | 168 s | 30 s |
| @weather | wind, weather, ambient critters, time of day, townsfolk remarks | windtest windrhythmtest winddrifttest drifttest weathertest ambienttest flavortest lanternroadtest signaturetest p14 | 10 | 261 s | 52 s |
| @action | action mode on the map: enemies, attacks, verbs, orbs, duels, effects, rare grass | acttest acttest2 acttest3 acttest4 acttest5 verbtest duelflowtest leadtest raregrasstest vfxtest nighttest keptwalktest wandertest controlstest balancetest | 14 | 329 s | 55 s |
| @trainers | trainers and sight, leaders, the Arena ladder, the Watch / Tower, battle math | ntest aggrotest ptest arenatest towertest twisttest nighttest abilitytest acttest5 duelflowtest balancetest hallstest questtest devtest | 14 | 174 s | 55 s |
| @critters | critter generation, sprites, evolution, abilities, Dex, party, shinies, the secret critters | menureview evotest critterfacingtest abilitytest dextest p15 shinytest secrettest wicktest slagtest roundtriptest arenatest baskettest | 12 | 105 s | 18 s |
| @keeping | the daily loop: sightings, rolls, keeping, the day's light, income, shops, quests, stats | p18r ztest wplay acttest4 keptwalktest lanterntest shinytest reworktest titletest questtest itemtest shoptest raregrasstest acttest2 statstest balancetest | 16 | 221 s | 47 s |
| @savegame | the save format, old saves, reset, cloud sync, save codes | compattest roundtriptest resettest ctest p14 p15 p17 statstest titletest reworktest gatetest keeptest | 12 | 183 s | 64 s |
| @music | music and track choice per place | musictest cities interiors peaktest forgetest lamptest keeptest ascenttest descenttest | 9 | 205 s | 92 s |
| @adventure | the quest's dungeons and kept lights: Arch, Forge, Lamp Tower, the window, the secrets | adventuretest forgetest lamptest walktest secrettest wicktest slagtest keeptest letgotest scaffoldtest citiesclimbtest | 11 | 213 s | 46 s |
| @gyms | the four trials | gymtest gymtest2 citytest ptest balancetest telltest | 6 | 132 s | 73 s |
| @words | what people and signs say: hint, never tell | telltest scaffoldtest flavortest housetest hallstest guidetest baskettest shoptest reworktest openingtest | 10 | 109 s | 42 s |
| @hud | HUD, controls, the pocket, pages, slips, accessibility, dev tools | menureview controlstest slipstest lanterntest menutest hudcheck a11ytest dextest shoptest baskettest guidetest maptest devtest keptwalktest | 13 | 246 s | 47 s |
| @opening | title screen, new game, first run, start over, the map-change transition | openingtest p17 resettest transitiontest hubtest | 5 | 79 s | 42 s |
| @motion | moving: facings, walk cycle, follower, critter lead, camera, transition | facingtest critterfacingtest fishtest leadtest jittertest jitter transitiontest perf | 8 | 54 s | 10 s |
| @engine | the engine, the player page and the studio (all five load `engine.js`) | engtest eventtest studiotest pixeltest soundtest | 5 | 46 s | 26 s |
| @shelf | the root shelf page | hubtest | 1 | 5 s | 5 s |

Not a runnable group: **balance sims** (`duelsim.py`, `econsim.py`, `milesim.py`, `actsim.py`, `actsim2.py`, `dgsim.py`, `itemsim.py`, `secretsim.py`, `towersim.py`, `src/sims/lbal*.py`). They take arguments, print tables to read by eye and assert nothing, so the runner cannot run them. Run them by hand when balance constants change (see the source map).

Engine and studio are one group because all five tests load `engine/engine.js` (the studio plays its drafts with it). For a change to one studio file, run its own test (see the source map).

### @smoke: is it a good set?
Mostly yes. It covers saves (compat, round trip, reset, rework), gates, the opening with real defaults, words (`telltest`), drawing (arch, landmarks, jitter, wind), the shelf and all five engine/studio tests, and each member is fast except four. Points to know:
- It is about 60 s with 6 jobs, not the 30 s the docs say: the sum is 352 s, so the CPU sets the time, not one long test. The heaviest members are `verbtest` 51 s, `openingtest` 42 s, `gymtest` 35 s, `engtest` 26 s, `keeptest` 21 s and `gatetest` 20 s.
- `openingtest` is in it and is one of the flakiest tests (4 retries in the saved runs). A flaky test in this group costs a retry now and then.
- The mapedits workflow (`.github/workflows/mapedits.yml`) runs `@places @gates` in CI.
- Gaps: no trainer test (`ntest`, 15 s), no weather or ambient test (`weathertest`, 19 s), no dungeon (`adventuretest`, 26 s), no cloud test (`ctest` 64 s, too slow; right to leave out). Action mode is only `verbtest`.
- If you want it faster with the same breadth: swap `verbtest` (51 s) for `acttest` (21 s, the basics of action mode) and keep `verbtest` in @action. That saves about 30 s of the sum. I would not drop the engine/studio tests: they are 46 s together, and the shelf, engine and studio have no other quick set.

## Per test

The runner runs 101 tests (the docs say about 78).

| Test | What it really checks | Sources | Time | Hook | Now | Proposed |
|---|---|---|---|---|---|---|
| a11ytest | big text and high contrast settings, no overflow at phone widths, axe on the pages | app, shell, base (settings) | 29 s | H | ui | hud |
| abilitytest | every type has an ability; the effect ratios in simulated fights; the Dex card text | base (hit), data (ABILITIES), game | 3 s | H | battle | critters, trainers |
| acttest | action mode basics: attack button, tap slash, hold for the wheel, cooldowns, enemies, damage both ways, knock-out, no grass encounters, button hidden in cities and dungeons, no fight fields in the save | action, world, app, shell | 21 s | H | world | action |
| acttest2 | XP and essence from kills with the daily cap, level-up, party swap from the wheel, auto-swap on knock-out, whole party down, `act` counter saved, old save loads | action, game (actKill, awardXp), base | 33 s | H | world | action, keeping |
| acttest3 | one enemy behaviour per element (dash, shoot, thorns, blink, slam, healer), telegraphs, projectiles, guard | action | 21 s | H | world | action |
| acttest4 | defeated critters drop orbs, the pouch, the critter card from the pouch, keep / let go, price, full pouch, orbs cleared on map change, pouch saved, old save | action, game (actPouchAdd, actKeep, actKeepCost), app, data (KEEP_COST) | 29 s | H | world | action, keeping |
| acttest5 | trainers, leaders, dungeon bosses and Tower nights fought live; rewards through the settle code; give up; a lost night keeps the run; no fight fields saved | action, game (settleBattle, actDuelEnd, tower*), app | 55 s | H | world | action, trainers |
| adventuretest | clues, the Sealed Arch, the dungeon hall, chests, Journal, darkness, the rubble rite in order, the Keeper, the crown, reload | adventure, world, app, pxworld (light), music | 26 s | H | world | adventure |
| aggrotest | trainer sight: dialog on first sighting, no instant re-spot after a fight, re-spot after re-entry, beaten trainer, next day | world (inSight), app | 9 s | H | battle | trainers |
| ambienttest | scenery critters per map, none indoors, birds flee, crabs only on sand, day / rain / night rules | ambient, world | 39 s | H | world | weather |
| archtest | five regional architectures all differ, the gyms differ, door tiles unchanged | pxworld (drawHouse, gymRoof), world (PAL) | 2 s | H | world, smoke | places, draw |
| arenatest | the Arena ladder: order, one fight a day, rematch, Kindlemane at the top, no titles | game (ladder*), app, data, world | 3 s | H | battle, smoke | trainers, critters |
| ascenttest | the Cold Ascent: the gate from Frosthold, the climb is reachable, trainers by the trail, music, travel map, door label | world (buildAscent), app (gates), music | 5 s | H | world | gates, places, music |
| balancetest | pinned constants: duel multipliers, boss corrections, action rewards, zone and route gates, gates by seals, `lvGates` for old saves, leader levels, seal wording, Tower names | data, game, app, world | 2 s | H | world, smoke | gates, action, trainers, keeping, gyms |
| baskettest | Fern says once where a second critter sleeps; the kept critter does not join by itself; old save | app, game | 13 s | H | ui | critters, words, hud |
| cities | per city: doors reachable, people on walkable ground, zone link, leader home, music | world, music | 4 s | H | world | places, music |
| citiesclimbtest | city signature things (growth post notches...), the climbs' own lamps lit as you pass and still lit after reload | world (addSpot, own posts), pxworld, adventure | 22 s | H | world | draw, adventure |
| citytest | Mossbrook doors and people reachable, zone links, next-hop routing, the gym door leads inside, house and herb hut labels, Wren's dialog | world, app | 5 s | H | world, smoke | places, gyms |
| compattest | unknown save fields survive writes; old saves get defaults; a corrupt value is replaced | base (load), game (update), app | 4 s | N | saves, smoke | savegame |
| controlstest | HUD layout (place sign, portrait, level chip, no essence), action button only when near, floating joystick fading over real time, wheel marks, duel slip | app, shell, action, world | 18 s | H | ui | hud, action |
| critterfacingtest | eight facings for every species: eyes, left mirrors right, lead drawn with its facing, icons per facing | pixel, base (geometry), world | 4 s | H | ui, smoke | critters, motion |
| ctest | cloud sync with a fake server: first load, debounced push, rapid changes collapse, new device, offline, conflict dialog (axe), lease, sign out, backup panel, file load | cloud, app, base | 64 s | H | saves | savegame |
| descenttest | the Cinder Descent (the Ascent's twin from Cinderport) | world (buildDescent), app, music | 5 s | H | world | gates, places, music |
| devtest | dev tools: unlock gesture, panel, ignore level (browser only), no challenges, teleport to every map, level, essence, adventure shortcuts, reset, hide | app, data (DEV), world | 34 s | N | world | gates, trainers, hud |
| dextest | Dex screen: counts, filter chips, sorting, shiny filter, species view, filters not saved | app, screen, runtime, game | 5 s | H | saves | critters, hud |
| drifttest | leaves and embers drift with the wind, none in the cold, chimney smoke per architecture, Reduce motion | ambient, world | 26 s | H | world | weather, draw |
| duelflowtest | the real way into a duel (spotted, dialog, accept) and the world playable afterwards; Tower start from a paused dialog | app, action, world | 18 s | H | world | action, trainers |
| engtest | the engine through `play/` with the demo game over http: data round trip, walk over real time, triggers, choice, move/face, stay counter, tile/hide steps, save and restore, `check()` | engine/engine.js, play/index.html, games/demo/game.json | 26 s | N | ui, smoke | engine |
| eventtest | studio event editor: step cards made, moved, edited, removed; the check catches a bad jump; the script runs in play | studio/events.js, studio/studio.js, engine | 5 s | N | ui, smoke | engine |
| evotest | base blob golden fingerprints (20 seeds), evolved forms fit the canvas and differ, type kits complete | base (make, evoKit, shapes), pixel, data (EVO_*) | 3 s | H | ui, smoke | critters |
| facingtest | trainer and follower: eight facings from the joystick angle, three frames, walk cycle over real time, follower turns | world, pxworld | 8 s | H | ui, smoke | motion |
| fishtest | the follower walks behind (indoors too, follow off), fishing label, cast, bite opens an encounter, fish type mix, lava label | world, app, game (encounter) | 8 s | H | world | motion, keeping |
| flavortest | townsfolk weather and time-of-day remarks, new people's placement, settings off | flavor, world, app | 5 s | H | world, smoke | weather, words |
| forgetest | the Forge Below walked with the real collision box: cores, sockets, gate, Forgemaster, furnace, Slagback, chest, journal, music, reload | adventure, world, app, music | 20 s | H | world | adventure, music |
| gatetest | shut gates: old-save migration, one pane per fire, staying lights a pane per 1.2 s (real time), the far side, harbour lamp, the night of darkness, a gate says nothing | app (gates, panes, migration), world (gateLamp), pxworld, data (GATES) | 20 s | H | world, smoke | gates, savegame |
| guidetest | no goal pill, arrow or directions from Pip; the travel map card fits; visits persist | app, world | 6 s | H | world, smoke | hud, words, draw |
| gymtest | Wren's hall: seedlings grow only while you stay (about 2.5 s a stage, real time), leaving keeps growth, vines open, wording, reload, old saves | app (tending, gymOpen), adventure (wrenHall), world | 35 s | H | world, smoke | gyms |
| gymtest2 | Glacia (ice while still), Blaze (carry and feed logs, the burn), Coral (the call), all over real time; wording; reload | app, adventure (halls), world | 73 s | H | world | gyms |
| hallstest | the Arena ring and camp, Sproutvale's cottage rooms, the Long Watch lobby behind four seals, the stair; no line is a tip | world (buildArena, CITY_ROOMS), adventure (ART), app | 6 s | H | world, smoke | places, trainers, words |
| hometest | Home and the Lab: door labels, residents, the journal and basket open, exit | world, app | 6 s | H | world, smoke | places |
| housetest | the twelve city rooms: things present and reachable, no tips, door texts agree, Wil's hours | world (CITY_ROOMS), app (applyHours), adventure (ART) | 10 s | H | world, smoke | places, draw, words |
| hubtest | the shelf page: grid at several sizes, no sideways scroll, record from the local save, keyboard, axe, Enter opens Critter Roll on its title (lit window), the vendored Supabase loads | index.html, shelf.js, games/index.js, vendor; the game's title in shell/app | 5 s | N | ui, smoke | shelf, opening |
| hudcheck | no HUD element overlaps another at 6 phone widths x 3 value sizes | shell (CSS), app (HUD) | 35 s | H | ui | hud |
| interiors | all 12 houses: enter, resident, exit; music inside | world (buildInterior), pxworld (interior), music | 6 s | H | world | places, draw, music |
| itemtest | the lure sets and brings an encounter; Coralbay / Cinderport keep-quest progress | game (cityQuest, questTick, itemUsable), app | 6 s | H | battle | keeping |
| jitter | player and camera screen positions steady at pixel ratios 1-3 and 60-120 Hz (prints only, exact snapshot) | world (camera) | 9 s | H | world | motion, draw |
| jittertest | scenery moves exactly 1 px per camera px | world, pxworld | 4 s | H | world, smoke | motion, draw |
| keeptest | keeping a light: Home's window, road posts lit as you pass after the beacon, dark after four seals, the west gate lamp out, `town@dark` music, the daily reset | app (lampState), world, music | 21 s | H | saves, smoke | adventure, gates, music, savegame |
| keptwalktest | a kept critter walks beside you about 3 s then goes home (every frame against the clock), no page, no pause, Reduce motion, the Dex "new" mark | action, app, world | 47 s | H | world | keeping, action, hud |
| wandertest | wild critters as the map spawns them wander (logged every frame against the clock): they move, no jumps, a shy one far away never chases | action | 11 s | H | action.js |
| posttest | road signposts are solid where drawn (across the board's width, at the stake's foot); the road past them stays open on every route | places | 12 s | H | world.js |
| lamptest | the Lamp Tower: dark chambers, lamps that take while you stay (real time), gates open, nothing closes, the great lamp, the Warden, reload, music | adventure (lampTower), app, world, music | 46 s | H | world | adventure, music |
| landmarkstest | every landmark def draws, and its footprint matches its size | landmarks | 2 s | H | world, smoke | draw |
| lanternroadtest | Highland Pass lantern posts: by night only the one ahead is lit, by day none, the cliff door lamp | world (addTrail), pxworld, app (lampState) | 21 s | H | world | draw, weather |
| lanterntest | the trainer's lantern flame shrinks with keeps (real time) and never grows back; the HUD lamp chip gone (words kept for screen readers); the portrait shows the light | world, pxworld, app, game | 15 s | H | ui | keeping, hud |
| leadtest | critter-lead mode: the human trails, the camera follows the critter, aiming follows its facing | world, action | 9 s | H | world | motion, action |
| letgotest | the deep layer: Home's window lit by day with seals, the lighthouse beam when its lamp is lit | world, pxworld, app (LETGO) | 12 s | H | world | draw, adventure |
| maptest | the overview map: grey until visited, secrets hidden, links, tap and keyboard travel, visits persist, old saves inferred | app (travel map), data, world | 10 s | H | world, smoke | places, gates, hud |
| menureview | the menu review played: duel lock, Back, the pocket, the page from the pocket and Next walker, Fern's book (newest first, by kind, scroll kept), Settings alone, the 0.4 s guards, letting go pays only for an earlier day, growing over real time, chest lines, memory lines | app, base, game, screen, shell, action | 40 s | H | ui | hud, critters |
| menutest | the pocket: walkers in order, only Save and Settings, First and Page buttons, keyboard, no overflow | app, shell | 8 s | N | saves | hud |
| musictest | bar lengths, the first tap unlocks audio, the track follows place / duel / night / the Watch, hidden tab, setting saved; renders every track offline and prints its loudness (exact numbers) | music, app, world | 92 s | H | ui | music |
| nighttest | a Watch night: duel in the lobby, the visitor at the door, the night runs to dawn and is kept with nobody down | action, game (tower), app | 7 s | H | battle, smoke | trainers, action |
| ntest | people and trainers per map: teams, labels, first lines, challenge with no critters, spotted alert, settle, re-challenge, reload | world (NPCs), app, game (teamFor) | 15 s | H | battle | trainers |
| openingtest | a real new game: the title light, the crossing, three starters at Home's door, choosing a partner, Fern's lines and walk, tall grass within 6 tiles, the lit gate | app, world, action, shell | 42 s | N | ui, smoke | opening, words |
| p14 | map card and fast travel by seal rules, here marker, time-of-day tint, night encounter types, save code export / import (checksum, tamper) | app, game, world, base | 11 s | H | saves | gates, savegame, weather |
| p15 | party: add up to 4, lead, remove, re-add; Mira's shop choices; bag; charm; tickets; reload | game (partySeeds), app, base | 12 s | H | saves | critters, savegame |
| p17 | a new player with real defaults: title, test mode, starter, first hints, reload does not repeat the intro | app, base | 20 s | N | saves | opening, savegame |
| p18r | daily sightings and rolls: free sighting, first-keep hint, roll cost per rarity, the 41st sighting, none left, reload, Mythic in test mode | game (sightingsLeft, encounter), base (energy), data | 20 s | H | saves | keeping |
| peaktest | Vigil Peak: trail stamp, tower door reachable, locked without four seals, peak and alert music | world (buildPeak), app, music | 6 s | H | world | gates, places, music |
| perf | load time, `renderVals` with 150 critters, Dex open, world frame time at 4x CPU throttle (prints only, EMPTY snapshot) | app, runtime, world | 5 s | H | world | draw, motion |
| pixeltest | studio pixel editor: tools, frames and fps, preview over real time, palette, the drawn tile reaches the map and the game | studio/pixels.js, studio/studio.js, engine | 4 s | N | ui, smoke | engine |
| ptest | progression: zone gates, level-up toast, Wren and the seal flow, rematch, Fire-keeper banner, journal, reload | game, app, world | 8 s | H | battle | gates, trainers, gyms |
| questtest | trainer rewards first and rematch, the daily essence cap, city quests progress and claim, reload | base (questDefs), game (cityQuest), app | 6 s | H | saves | keeping, trainers |
| raregrasstest | rare grass: stay about 2.2 s and a rare critter comes out (real time), once per visit, reset on re-entry, step out early | action, world, app | 11 s | H | world | action, keeping |
| resettest | Start over: one tap arms, two taps erase and reload to a new game, keys gone | app, base | 5 s | N | saves, smoke | savegame, opening |
| reworktest | UI rework phase 1: Fern pays species milestones once, Mom's table, the board's notes, no Rare Charm, chest contents, no quests, titles or red dot | app, game, data, world | 7 s | H | saves, smoke | keeping, savegame, words |
| roundtriptest | every top-level save field survives a write and reload; Dex species count; `lvGates` defaults | base, game | 6 s | H | saves, smoke | savegame, critters |
| scaffoldtest | the help lines are recorded with no seal and leave with seals (SCAFFOLD) | app | 6 s | H | world | words, adventure |
| secrettest | Veilcrown: reserved seed, data, not in the 48, the seat stay (about 2.4 s), the crown, no release, Dex bonus entry, reload | data (SECRETS), base, game, app, adventure | 18 s | H | world | critters, adventure |
| shinytest | shiny odds, sparkle and ribbon in the encounter, keep with 0 rolls, reload | game (isShiny), app, pixel | 8 s | H | battle | critters, keeping |
| shoptest | the shop as a conversation: keeper names, choices with prices, purchases, "Nothing today", gives from two fires, only talks from four | app, data | 5 s | H | ui | keeping, words, hud |
| signaturetest | Ashwood camps, Glacier Coast's row at dawn, Reef Causeway lamps that answer at night | world (addShore, addSpot), landmarks, pxworld | 30 s | H | world | draw, weather |
| slagtest | Slagback: data, Slow Burn, the furnace hand-over, Dex bonus list, no release, reload | data, base, game, app | 16 s | H | world | critters, adventure |
| slipstest | sign words float over the sign (timed over real time), walking away ends them, news is a slip under the place sign, paused while a page is open | app, world, shell | 21 s | H | ui | hud |
| soundtest | studio sound editor: grid notes, hold, channels, the synth's step clock over real time, presets, round trip | studio/sound.js, studio/studio.js | 5 s | N | ui, smoke | engine |
| statstest | play stats: today's row, survives reload, 70-day cap, save size, export | game (recordStats, statsExport), app | 5 s | H | saves, smoke | savegame, keeping |
| studiotest | the studio: owner gate, list, new game, road, map editor tools, the check, JSON round trip, play inside, draft after reload | studio/studio.js, studio/index.html, engine | 6 s | N | ui, smoke | engine |
| telltest | words lint over the whole build: nobody recites a sign or gives tips; every spoken field, sign, SCAFFOLD/LETGO, scripted line and prose string; retired words; parentheses; a line said by too many people | every text: app, world, adventure, data, flavor, shell, screen | 9 s | H | world, smoke | words, gyms |
| titletest | titles are gone; Fern pays milestones to old saves once; old title fields still load; the shiny list kept | app, game | 8 s | H | saves | keeping, savegame |
| towertest | the Long Watch on Vigil Peak: door front, locked toast, lobby with seals, runs left, floor 1 settle, reload | world, app, game (tower) | 5 s | H | battle | trainers, places |
| transitiontest | the real map-change transition (no hook): edge walk swaps once, double go, travel, door, calm mode | world (go, transitionFx), app | 7 s | N | world | opening, places, motion |
| twisttest | the weekly Tower twist: rotation over 8 weeks, same all week, surge multiplier | game (towerTwist), data (TWISTS) | 3 s | H | battle | trainers |
| verbtest | the eight type verbs live over real time (Frost ring, Ember charge, Tide wave, Moss roots, Volt, Dusk, Stone, Bloom) | action, game | 51 s | H | battle, smoke | action |
| vfxtest | attack effects per element, caching, hit-stop, shake, particle cap, Reduce motion, a real attack spawns them | vfx, action | 7 s | H | ui | action |
| walktest | a bot walks the climb to the beacon door, the Arch's statue ring and the whole Lamp Tower with the real collision box, there and back | world (collision), adventure | 12 s | H | world | adventure, places |
| weathertest | weather fixed per area and 6-hour block, kinds per climate, none indoors, encounter tilt, setting off, old save default | weather, game (encounter) | 19 s | H | world | weather |
| wicktest | Wickling: data, Afterglow, on the window sill after the great lamp, joins on touch, Dex bonus, no release, reload | data, base, game, app, world | 14 s | H | world | critters, adventure |
| wildtest | all four route networks: doors and clearings reachable, bypass and dead end, doors land right, level gates only at city doors, hermits, things only at some hours, sky, music | world (buildNet, buildWild), app, weather, music | 25 s | H | world | places, gates |
| winddrifttest | rain, snow, ash and fog take their sideways drift from the map's wind; straight in the cold | weather, world (wind) | 52 s | H | world | weather |
| windrhythmtest | the wind pose advances at a steady pace over real time, no jumps, also after entering a place | world (windPh), pxworld (bake) | 47 s | H | world | weather |
| windtest | per-place wind over time, the cold never moves, gusts, Reduce motion, frame counts, only edge pixels move | world (WINDS, windLevel), pxworld (bake, swayStamp) | 11 s | H | world, smoke | weather, draw |
| wplay | a play-through with real randomness: reveal, keep, Dex, reload, no tip in the page | app, game, world | 10 s | H | world | keeping |
| zonespottest | one signature thing per Sproutvale zone: sprouts by seals, hearth logs, the skiff's lamp (pixels) | world (addSpot), adventure (ART), pxworld | 2 s | H | world, smoke | draw, adventure |
| ztest | zone maps: walking trips, grass encounters, no roll button, keep, distribution, out of rolls, species hint, reload | world (buildZone), game (encounter, pickSeed), app | 9 s | H | world | keeping, places |

### Files in `src/` the runner does not run

| File | What it is | Status |
|---|---|---|
| supatest.py | real cloud saves against the live Supabase project (two throwaway accounts): sign in, sync, conflicts, row security attacks, leases, sign out | by hand (CLAUDE.md); run when `cloud.js`, the account panel or the schema changes |
| shelfcloudtest.py | cloud saves for engine games through `shelf.js`, and the publish function refusing non-owners, against the live project | by hand; run when `shelf.js`, `engine.js` saves, `supabase/002_studio.sql` or `supabase/functions/publish` change |
| wtest.py | an early town check: walk to each door, a sign walk; no comment, no `check()`, no snapshot | orphan; covered by `citytest`, `cities` and `wildtest`; looks dead |
| duelsim.py, econsim.py, milesim.py | balance sims on the current game (duels, the daily economy, species milestones) | by hand, with arguments |
| actsim.py, actsim2.py | older action-mode difficulty bots | by hand |
| dgsim.py, itemsim.py, secretsim.py, towersim.py, sims/lbal2-5.py, sims/lbalab.py | sims on `newBattle` / `resolve`, the turn-based battle math; every fight is a duel now, so their numbers no longer describe the game (the handoff says the same about `lbal*`) | stale |
| rollsim.js, rollsim2.js | roll rule sims in node | dead: they `require('./harness.js')`, which does not exist |
| mapsheet.py, vfxsheet.py | write picture sheets (maps, effects) to look at | tools |
| mkdemo.py | writes `games/demo/game.json`, which `engtest` and the studio tests play | generator; re-run it, then @engine, when the demo changes |
| build2.py, snapcmp.py, snap-build.sh, chk.py, walk.js, pwhook/, test-setup.sh | build and test plumbing | changing any of them: run the full suite |

## Source file -> groups to run

Build first with `python3 src/build2.py`. Follow `CLAUDE.md` rule 2. These groups identify candidate tests. Narrow shared files by changed behavior, include affected dependencies and combine selections once. See [named scenarios](critter-roll-scenarios.md). “Full suite” keeps this scope even at merge time. Use `bash src/run-tests.sh --plan` to inspect the reasons and omit `--plan` to execute. The default comparison uses the merge base with origin/main (local main or HEAD as fallback) through the current working tree including untracked files. On clean main explicitly supply `--base HEAD^` for the last commit or the pre-change SHA for a longer range. `--all` means the registered root scripts only, by explicit request.

The selector in `src/select_tests.py` uses the runner's groups, explicit feature rules and indentation for shared app.js edits. Review both dependencies and missing coverage. Unmapped inputs stop before execution with status 2. Choose explicit tests for those changes and extend the mapping and `src/test_selection.py` for repeatable cases. The selector does not run live cloud tests. Stormwalker mobile needs localhost port 8773. Launcher choices go through its own runner, which adds core. Normal browser setup still applies.

| Source | Groups | Notes |
|---|---|---|
| src/world/world.js | @places @draw @motion @gates @weather, plus the feature's group | shared: maps, collision, NPCs, camera, drawing, followers, wind; about 85 tests touch it |
| src/world/app.js | affected cases, including HUD when relevant | shared: HUD, menus, dialogs, gates, gyms, lamps, shops, keep flows; nearly every test |
| src/world/game.js | @keeping @trainers @critters @savegame @action | shared: sightings, encounters, party, Tower, ladder, settle, pouch |
| src/world/base.js | @savegame @critters @trainers @keeping | shared: save loading (componentDidMount), critter generation (make, kit, evoKit), battle math (hit), quests, energy |
| src/world/data.js | @gates @trainers @keeping @critters | shared constants; `balancetest` pins the ones that matter (in @smoke) |
| src/world/action.js | @action @trainers @keeping | duels and Tower nights also live here |
| src/world/vfx.js | @action | only `vfxtest` is about it |
| src/world/adventure.js | @adventure @gyms @places @draw | dungeon and gym hall layouts, clues, `ART` objects used by the city rooms |
| src/world/pxworld.js | @draw @weather @places | houses, interiors, wind sway frames, gate lamp panes (also `gatetest`) |
| src/world/landmarks.js | @draw | `landmarkstest`, `signaturetest`, `citiesclimbtest` |
| src/world/pixel.js | @critters @motion | critter sprites, eight facings |
| src/world/weather.js | @weather | plus `p14` (tint) through @weather |
| src/world/ambient.js | @weather | `ambienttest`, `drifttest` |
| src/world/music.js | @music | `musictest` alone covers the track data; the others check which track a place wants |
| src/world/cloud.js | @savegame | and `supatest.py` by hand (CLAUDE.md) |
| src/world/flavor.js | @words @weather | `flavortest`, `telltest` |
| src/world/runtime.js | @hud @critters @savegame | it renders every page's markup |
| src/world/screen.html | @hud @critters @savegame | page markup (Dex, cards, save page) |
| src/world/shell.html | @hud @opening | page, CSS, HUD, title; `hudcheck` and `a11ytest` |
| src/world/mapedits.json | @places @gates | same groups in CI |
| src/build2.py | full suite | every Critter Roll test |
| engine/engine.js, play/index.html | @engine | and `shelfcloudtest.py` by hand when saves change |
| studio/studio.js, studio/index.html | @engine | |
| studio/pixels.js | pixeltest.py | |
| studio/sound.js | soundtest.py | |
| studio/events.js | eventtest.py | |
| games/demo/game.json, src/mkdemo.py | @engine | |
| index.html (shelf), games/index.js, games/ivalice/ | @shelf | |
| shelf.js | @shelf | and `shelfcloudtest.py` by hand for its cloud part |
| vendor/, games/critter-roll/vendor/ | @shelf @savegame | `hubtest` checks the library loads; `ctest` fakes the server; `supatest.py` uses the real one |
| supabase/*.sql, supabase/functions/publish/ | none in the runner | `supatest.py` and `shelfcloudtest.py` by hand |
| balance constants (DUEL_*, KEEP_COST, gate levels, rewards) | @action @keeping @gates | and the matching sim by hand (`duelsim.py`, `econsim.py`, `milesim.py`) |
| src/run-tests.sh, snapcmp.py, chk.py, pwhook/ | full suite | |

## Problems found

1. **A mistyped group runs nothing and passes.** `expand` turns an unknown `@name` into an empty list, and an empty run prints `SUMMARY: 0 tests | 0 failed ...` and exits 0. With more groups this is easy to hit (`@gate` for `@gates`). Worth a guard in the runner.
2. **The full run is built only from `HOOKED`, `weathertest`, `p17` and the groups `@world @battle @saves @ui`.** A test added only to a new group (or only to `@smoke`) would not be in the full run. Today every test is in one of the four, so nothing is lost, but the new groups must stay additions, or the full-run line should expand every `GROUP_` variable.
3. **`HOOKED` is misnamed.** It does not decide the hook (the `if` chain in `run_one` does), and every name in it is already in one of the four groups, as are `weathertest` and `p17`. It does nothing now. CLAUDE.md's no-hook list matches the runner's 13 names, but the handoff's (Tests section) names only five (`p17`, `menutest`, `transitiontest`, `devtest`, `compattest`).
4. **The docs' numbers are out of date.** There are 101 tests, not about 78; `@smoke` is about 60 s with 6 jobs, not 30 s; the header comment of `run-tests.sh` lists groups without `@smoke`.
5. **The runner does not build.** Every Critter Roll test reads the built file, so running a group after editing `src/world/` without `python3 src/build2.py` tests the old build and passes.
6. **Flaky tests** (count of "passed on the second try" across the 19 full-run summaries kept in the scratchpad, some from development): `openingtest` 4 (it is in @smoke), `musictest` 4, `acttest3` 4, `roundtriptest` 2 (in @smoke), `lamptest` 2, `a11ytest` 2, and `towertest`, `ntest`, `maptest`, `ctest`, `acttest` once each. `facingtest` failed once outright (rc=1, 1 of about 20 runs), without the retry saving it. Most of them time things over real time under 6 parallel jobs.
7. **`musictest` is the slowest test (92 s) and in exact mode.** It renders every track offline and prints its loudness with exact numbers (`src/snap/exact.txt`), so any change to a track's notes shows as CHANGED, which is by design, but it also showed CHANGED(1) in the latest full run on the Frosthold dusk loudness line with no music change I could find. The log now in `/tmp/cr-test-logs/` (a later run) compares ok. Cause not confirmed. It also writes a preview WAV every run, which costs time.
8. **Very slow tests**: `musictest` 92 s, `gymtest2` 73 s, `ctest` 64 s, `acttest5` 55 s, `winddrifttest` 52 s, `verbtest` 51 s, `keptwalktest` 47 s, `windrhythmtest` 47 s, `lamptest` 46 s, `openingtest` 42 s. Together about 570 s, a third of the 1674 s sum. Most are real-time by design; the handoff already names the post-load sleeps as the next saving.
9. **Tests that prove little**: `perf` has an EMPTY snapshot and no `check()`: it fails only on a crash. `jitter` and `hudcheck` print only (their snapshots carry the meaning). 57 of the 101 tests have no `check()` at all and rely on the snapshot, where numbers are masked except for the 33 tests in `exact.txt`, so a numeric drift in those 57 is not caught (the handoff says so too).
10. **Snapshot oddities**: `reworktest` has no snapshot (`snap=none`; fine, it uses `check()`); `src/snap/exact.txt` names `vwalktest`, which does not exist.
11. **Dead code**: `wtest.py` (orphan, covered by others); `rollsim.js` and `rollsim2.js` (missing `harness.js`); the turn-based sims (`dgsim`, `itemsim`, `secretsim`, `towersim`, `sims/lbal*`) model fights that no longer exist. 20 tests branch on `APP.build === 'review'`; their other branch is the pre-review game's checks, which never run now.
12. **Duplicated coverage** (not wrong, but worth knowing when choosing what to run): `cities` and `citytest` (doors, people, music in cities); `interiors` and `housetest` (all twelve houses entered); `peaktest`, `towertest` and `hallstest` (the Watch's door, the lock, the lobby); `jitter` and `jittertest` (camera steadiness); `titletest` and `reworktest` (Fern's milestone payments); `p14`, `maptest`, `gatetest` and `balancetest` (gates by seals, travel by map); `walktest` and `lamptest` (the Lamp Tower walked); `ascenttest` and `descenttest` (twin climbs, same shape of test).
13. **The old groups are uneven.** `@world` holds 56 tests (most of the suite), and `@ui` mixes HUD tests with the engine, studio and shelf tests, which share no code with Critter Roll's HUD.

## Lines to paste into src/run-tests.sh

These go next to the existing `GROUP_` lines. They are additions: the old four groups and `@smoke` stay as they are, so the full run and CI do not change. Run one with `bash src/run-tests.sh @gates` (several are allowed: `@gates @places`).

```bash
# Feature groups (docs/test-map.md): use --plan to preview relevant cases and groups
GROUP_gates="gatetest balancetest p14 ptest wildtest ascenttest descenttest peaktest devtest maptest keeptest"
GROUP_places="citytest cities interiors housetest hometest hallstest wildtest walktest ztest ascenttest descenttest peaktest towertest maptest transitiontest archtest posttest"
GROUP_draw="archtest landmarkstest zonespottest signaturetest citiesclimbtest lanternroadtest letgotest jittertest jitter perf housetest interiors guidetest windtest drifttest"
GROUP_weather="windtest windrhythmtest winddrifttest drifttest weathertest ambienttest flavortest lanternroadtest signaturetest p14"
GROUP_action="acttest acttest2 acttest3 acttest4 acttest5 verbtest duelflowtest leadtest raregrasstest vfxtest nighttest keptwalktest wandertest controlstest balancetest"
GROUP_trainers="ntest aggrotest ptest arenatest towertest twisttest nighttest abilitytest acttest5 duelflowtest balancetest hallstest questtest devtest"
GROUP_critters="evotest critterfacingtest abilitytest dextest p15 shinytest secrettest wicktest slagtest roundtriptest arenatest baskettest"
GROUP_keeping="p18r ztest wplay acttest4 keptwalktest lanterntest shinytest reworktest titletest questtest itemtest shoptest raregrasstest acttest2 statstest balancetest"
GROUP_savegame="compattest roundtriptest resettest ctest p14 p15 p17 statstest titletest reworktest gatetest keeptest"
GROUP_music="musictest cities interiors peaktest forgetest lamptest keeptest ascenttest descenttest"
GROUP_adventure="adventuretest forgetest lamptest walktest secrettest wicktest slagtest keeptest letgotest scaffoldtest citiesclimbtest"
GROUP_gyms="gymtest gymtest2 citytest ptest balancetest telltest"
GROUP_words="telltest scaffoldtest flavortest housetest hallstest guidetest baskettest shoptest reworktest openingtest"
GROUP_hud="controlstest slipstest lanterntest menutest hudcheck a11ytest dextest shoptest baskettest guidetest maptest devtest keptwalktest"
GROUP_opening="openingtest p17 resettest transitiontest hubtest"
GROUP_motion="facingtest critterfacingtest fishtest leadtest jittertest jitter transitiontest perf"
GROUP_engine="engtest eventtest studiotest pixeltest soundtest"
GROUP_shelf="hubtest"
```
