# Critter Roll: standing rules

These rules apply to every task in this repository.

## Meaning comes first (Dan, Nov 2026: "humans function in metaphors and symbolics")
The game has a greater meaning, the quest sits inside it, and every place sits inside the quest. Nothing is built, changed or reviewed as a map with props: it is built as a statement of its piece of the meaning. The rule is **hint and play the metaphor, don't tell it** (Dan, Nov 2026):
- **Play**: the meaning is something the player does. The mechanic itself carries it (Wren's fire is tended by staying beside it; the rare thing comes to the one who stays), not a text or a prop that rhymes with it. This applies to the whole game, the daily loop included, not only to places and the quest.
- **Every element plays it together**: a game is a whole, and playing it is experiencing all of its elements at once. The mechanic, the level layout, what you can see and what is hidden, the colours, the sounds and music, the words and the pacing of a place must all convey the same intent. An element that says something else, or nothing, is a bug of meaning.
- **Hint first, as the introduction**: every metaphor is introduced before it is played. A hint is the first, smaller, quieter encounter with a concept (the lit window in Sproutvale before you ever keep a light; the title screen as the introduction to the whole experience; an ambiance shift before a key moment), so that when the player meets the metaphor in play they have somewhat met it already. A hint on its own, with nothing to play afterwards, is the weak form.
- **Don't tell**: no text explains the meaning or recites a rule a sign already states. `telltest` lints the world for this.
- Before building or changing any level, zone, route, NPC line, quest or reward, write ONE sentence in the handoff's "Meaning" section saying what it means inside the quest. If you cannot, do not build it yet.
- Every review of existing content starts with "what does this mean?" before layout, balance or polish.
- The working theme, quest and the draft meaning of each place are the first section of `critter-roll-handoff.md`. Dan confirmed the theme; the per-place meanings are drafts to refine with him.

1. **Read the handoff before changing anything.** Read `critter-roll-handoff.md` first (short: meaning, architecture, key numbers, what the revamp built, how tests work, watch items). The full per-phase history is `docs/handoff-archive.md`: never read it whole, search it by section title when a task touches that system. When you add a new system, put 3 to 5 lines in the core and the long notes in the archive.
2. **Test every change within its scope.** Dan's “full suite” means all tests relevant to the change, including affected dependencies. This applies before pushing or merging to `main` too. Review the diff, identify affected projects and behaviors, and select their cases, scripts or groups once. Preview `bash src/run-tests.sh --plan`, then run `bash src/run-tests.sh` with the same base. Check the plan against `docs/test-map.md` and `docs/critter-roll-scenarios.md`. Include shared consumers and integration checks where behavior crosses boundaries. If the mapping is uncertain, broaden within the affected feature or project and disclose gaps. Never add unrelated groups by default. Only run every repository test when Dan explicitly requests that scope. Report which tests ran and why. Never push to `main` when the summary reports failures or unexpected changes. Accept an intended snapshot change with `bash src/snap-build.sh <test>` only after reading the diff.

   **Carry fixes forward.** Identify the root cause and preserve the lesson in the shared project where future agents will find it. For recurring workflow mistakes, correct conflicting instructions at their source. For reproducible defects, add regression coverage where feasible. Prefer an enforceable safeguard when authorized. Explain what was verified and any remaining manual steps. Seek approval before expanding scope.
3. **Keep old saves loading and never break existing progress.** Save keys such as `critter-roll:v2`, `critter-roll:world` and `critter-roll:id` must keep loading. New fields need safe defaults, and no change may drop existing fields.
4. **Never commit secrets.** The only Supabase values allowed in code are the Project URL and the publishable key below. Never add a secret or `service_role` key, a database password, or any personal access token.
5. **Commit and push tested changes directly to `main`** so GitHub Pages updates the site.
6. **Report in plain words** what changed, what is verified and what is not.

## Space Cube Launcher (`space-cube-launcher/`)
A separate project in this repository: an Android home screen whose 3D page is also a small space game. The Critter Roll rules above about meaning, `critter-roll-handoff.md` and `src/run-tests.sh` are for Critter Roll; rules 3 to 6 (old saves, no secrets, push tested changes to `main`, report in plain words) apply here too.
1. **Read `space-cube-launcher/HANDOFF.md` first** (short). It points to `docs/rules.md` (what Dan has decided), `docs/architecture.md` (where things are, test hooks) and `docs/data.md` (data shapes, sources, the saved state): search those, do not read them whole.
2. **Uniformity is the main rule**: one path for every place, planet, tag, save and rule. Extend the existing path; never add a second one or a check on a name.
3. **Never edit `app/src/main/assets/index.html` by hand.** Edit `space-cube-launcher/src/` (or `tools/catalog-hand.json`), bump the build tag in `src/game/340-settings-panel.js`, then `bash space-cube-launcher/tests/run.sh <group>` (builds, then runs that group's tests; groups below). Commit the sources and the built page together.
4. The phone loads the page from GitHub Pages: after pushing, check the "Deploy to GitHub Pages" run; if it failed start a fresh run, do not re-run it.
5. Say plainly in every report that feel, speed and motion on the phone cannot be judged from here.
6. **Test lean, docs lean** (Dan, 2026-11-24). Tests are grouped by area (Dan, 2026-12-10): `core` (bridge, comes with every group), `saves`, `space` (time, travel, map, drive), `window` (routines, calendar, messages, battery, weather), `music`, `app` (restarts), `home` (recent apps, search, the wells, the phone's app list). While working, run only the test of what you touched (`bash space-cube-launcher/tests/run.sh test_travel.py`); before pushing, run the group(s) of the area you changed (`run.sh window music`), `saves` whenever saving or the saved state changed, and `all` only when the build or the test helper (`sc.py`) changed. A change in shared code (the frame loop, the window, Settings) runs only the groups of what it is for, not `all` (Dan, 2026-12-10). Say in the report which groups ran. Update `HANDOFF.md` every time; `docs/rules.md` only when Dan decides something; `docs/architecture.md` and `docs/data.md` only when the code's structure or the data's shape changes.

## Supabase (public values, safe in client code)
- Project URL: `https://xuawpknnmozcfzgnflel.supabase.co`
- Publishable key: `sb_publishable_iLcZK_HKfm1inXYG5MPxnQ_3ut-Hq7Z`
- **Cloud saves are live** (email + password accounts). Schema and security rules: `supabase/001_saves.sql` (table `saves`, one row per player, row level security owner-only; `save_leases` + `acquire_save_lease()` = one writer at a time). Any schema change goes in a new numbered `.sql` file, applied through the Supabase Management API.
- The Supabase JS library is vendored at `games/critter-roll/vendor/supabase-2.118.0.js` (from npm, pinned) and loaded next to the built game. If it fails to load, the game falls back to local saves.
- Admin/secret keys are only ever fetched into memory for tests (`SB_SECRET`), never printed, never written to a file, never committed.

## Layout
- `index.html` at the root is the shelf: the page that lists the games as cartridges from `games/index.js` (hand-written, static, tested by `hubtest`; `shelf.js` is the one account for the shelf and the cloud saves of engine games; the last slot opens the studio on five taps). `games/critter-roll/index.html` is the built Critter Roll (plus `games/critter-roll/vendor/`): never edit it by hand. GitHub Pages serves the root page, `shelf.js`, `games/`, `engine/`, `play/`, `studio/` and `vendor/`.
- **The engine** (`engine/engine.js`, fresh code, one shared file) plays games that are data: `games/<id>/game.json` in format v1 (`docs/engine-format.md`), through `play/index.html?g=<id>`. **The studio** (`studio/`: `studio.js` shell, road, maps, save, play, check, publish; `pixels.js`; `sound.js`; `events.js`) is where the games are made, on the site behind the owner's sign-in (one email; drafts in `studio_games`, owner-only rules in `supabase/002_studio.sql`). Publish goes through the Edge Function `supabase/functions/publish/index.ts` (the GitHub token is the server secret `GITHUB_TOKEN`; the function checks the caller is the owner, then commits `games/<id>/game.json` and `games/index.js` to main). `games/demo/game.json` (from `src/mkdemo.py`) proves the tools and means nothing; it is not on the shelf. Decisions: `docs/engine-brief.md`; plan: `docs/engine-plan.md`; the process the engine serves: `docs/process.md`.
- Engine and studio tests (`engtest`, `studiotest`, `pixeltest`, `soundtest`, `eventtest`, all in `@smoke` and `@ui`, unhooked) serve the repo over a local http server and drive bots and editors through `ENGINE` and `STUDIO`; `shelfcloudtest.py` hits the live project with throwaway accounts (run by hand, like `supatest.py`). The studio's sign-in is replaced in tests by `window.__studioTest`, which only unlocks local drafts.
- `src/world/` holds the source pieces (`shell.html`, `screen.html`, `runtime.js`, `pixel.js`, `pxworld.js`, `landmarks.js` (reusable props), `adventure.js` (clues, dungeon layouts, object art), `world.js`, `weather.js`, `ambient.js` (scenery critters), `vfx.js` (attack visual effects), `action.js` (action mode), `cloud.js`, `music.js`, `flavor.js` (townsfolk remarks), then `base.js` (Base + Component), `data.js` (constants), `game.js` (Game class) and `app.js` (APP: HUD, menus, screens)). `logic.js`, `critter.html`, `helmet.html`, `build.py` and `reassemble.py` are older leftovers that the current build does not use.
- `src/*.py` and `src/*.js` are the tests and balance sims from the handoff.
- Developer tools: touch the portrait, open Save, tap the ID 5 times; Dev tools then sit in the pocket (teleport, ignore level requirements, adventure shortcuts). See the handoff.
- Choose focused cases with `--case`, named scripts or relevant groups. `@smoke` spans multiple projects. The `--all` option runs every registered script and requires explicit authorization for that scope. The runner builds first unless `NOBUILD=1` is set. `JOBS=3` reduces parallel load and `SERIAL=" name.py "` runs a script alone first.

## Build
```bash
python3 src/build2.py            # writes games/critter-roll/index.html
```

## Tests
```bash
pip install playwright==1.63.0   # matches the preinstalled Chromium; never run "playwright install"
bash src/test-setup.sh           # links the paths the tests expect (/mnt/user-data/outputs, /tmp/cr, /tmp/walk.js, axe-core)
bash src/run-tests.sh --case acttest.py touch   # example for attack-wheel touch behavior
bash src/run-tests.sh wplay.py   # one test
```
- `p17`, `menutest`, `transitiontest`, `devtest`, `openingtest`, `resettest`, `compattest`, `hubtest` and the engine and studio tests run without the `pwhook` seed hook (real defaults); every other suite runs with it. `run-tests.sh` handles both.
- Most suites only print numbers, so each has a snapshot in `src/snap/` (the lines a clean run always prints); the runner reports CHANGED when one goes missing and exits non-zero (dates, real-clock weather and the daily quest are normalised; numbers are masked in the comparison except for the tests in `src/snap/exact.txt`; a non-clean test is retried once and shown as FLAKY if the retry passes). New tests should assert with `from chk import check, done`.
- `peaktest` and `towertest` compare against an old build (`live-before-endgame.html`) that is missing, so `test-setup.sh` uses the current build as a stand-in. Their "tiles changed" line proves nothing until a real old build is supplied.
- `supatest.py` tests real cloud saves against the live Supabase project (two throwaway accounts, created and deleted by the test). It is not part of `run-tests.sh`. Run it whenever `cloud.js`, the account panel or the schema changes:
  ```bash
  python3 -m http.server 8766 --bind 127.0.0.1 -d . &   # from the repo root
  SB_SECRET="$(curl -s 'https://api.supabase.com/v1/projects/xuawpknnmozcfzgnflel/api-keys?reveal=true' | python3 -c "import json,sys; print([k['api_key'] for k in json.load(sys.stdin) if k.get('type')=='secret'][0])")" python3 src/supatest.py
  ```
- Anything animated is also tested OVER REAL TIME (log the frame or pose number against the clock, as `windrhythmtest.py` does): still screenshots and per-frame checks hide rhythm bugs (speed-ups, jumps, stalls). Say plainly in the report that feel, tempo and video cannot be judged from here.
- `wplay` uses real randomness, so repeat a flaky result before calling it a regression. Perf numbers vary between machines.

## Saves on the published site
- On GitHub Pages `cloud.js` runs in Supabase mode: signed out = local save only (status `signin`); signed in = same sync logic as the claude.ai version (local-first, debounced push, lease, conflict dialog). On claude.ai it still uses the Claude account and the sign-in form is hidden.
- Sign in / create account / forgot password / sign out live in the pocket (touch the portrait) → Save. Signing out first makes sure the progress is online, then clears this device's save (the account keeps it).
- Saves from the claude.ai artifact live on a different site and do not carry over by themselves. Move them with the pocket's Save page (copy the code there, restore it here).
