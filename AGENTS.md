# Start here (for any AI agent working in this repository)

This file is the way in for an agent that is not Claude Code (Codex, ChatGPT, or anything else). It does not repeat the rules: it tells you where they are and which parts were written for Claude's own environment, so you can tell those apart from the parts that apply to you.

## 1. The owner and how to work with him
- The repository belongs to Dan (`DanRavouna/Welcome`). He decides; you build, measure, and say plainly what you could not check.
- Report in plain words: what changed, what is verified, what is not. Never present a guess as a fact. If you could not test something, say so.
- Anything about feel, speed, tempo, motion or sound cannot be judged by a headless test. Say that every time it applies.

### Carry fixes forward

When fixing a recurring problem, identify why it happened. Preserve the fix where the next agent will encounter it. Update the relevant shared rule or handoff for a workflow issue and add a regression check for a reproducible defect when in scope. Reconcile conflicting guidance. State what now prevents recurrence, what remains manual and what needs approval. Do not rely on chat history.

Dan's **“full suite” means every test relevant to the change**, including affected dependencies. Follow CLAUDE.md rule 2 before a push or merge too. Running every repository test requires an explicit request for that scope.

## 2. Read these, in this order
1. **`CLAUDE.md`**: the standing rules. Despite the name, they apply to you too. They win over this file if the two ever disagree.
2. The short handoff of the project you are working on (section 3 below).
3. Only then the code. The long docs (`docs/handoff-archive.md`, `space-cube-launcher/docs/*.md`) are meant to be **searched by section title, never read whole**.

## 3. What is in the repository
One repository, one website (GitHub Pages: https://danravouna.github.io/Welcome/), several projects:

| Project | Where | Read first | Build / test |
|---|---|---|---|
| **The shelf** (the site's front page, lists the games as cartridges) | `index.html`, `shelf.js`, `games/index.js` | `README.md` | `bash src/run-tests.sh hubtest.py` |
| **Critter Roll** (creature-collector web game, the biggest project) | sources `src/world/`, built page `games/critter-roll/index.html` | `critter-roll-handoff.md` (start with its "Meaning" section) | `python3 src/build2.py`, then select cases using `docs/test-map.md` and `docs/critter-roll-scenarios.md` |
| **The engine and the studio** (games made as data, a browser editor behind Dan's sign-in) | `engine/`, `play/`, `studio/`, `games/<id>/game.json` | `docs/engine-brief.md`, `docs/engine-format.md`, `docs/process.md` | `bash src/run-tests.sh @engine` |
| **Stormwalker** (movement and combat sandbox) | `src/stormwalker/`, `games/stormwalker/` | `src/stormwalker/HANDOFF.md` | `bash src/run-tests.sh` |
| **Pendulum** (a single-page three.js toy, second cartridge) | `games/pendulum/index.html` (hand-written, no build) | its git log: `git log --oneline -- games/pendulum` | only `hubtest` covers it (the shelf lists it); no tests of its own |
| **Space Cube Launcher** (Android home screen whose 3D page is a small space game) | `space-cube-launcher/` | `space-cube-launcher/HANDOFF.md` | `bash space-cube-launcher/tests/run.sh <group>` |

Never edit a built file by hand: `games/critter-roll/index.html` (from `src/build2.py`) and `space-cube-launcher/app/src/main/assets/index.html` (from `space-cube-launcher/tools/build.py`). Edit the sources, rebuild, commit both.

## 4. The two ideas that matter most
- **Critter Roll and the engine: meaning comes first.** Every place, mechanic, line and reward plays one piece of the game's meaning; the player *does* the meaning, nothing explains it. Before building or changing content, write one sentence in the handoff's "Meaning" section saying what it means. If you cannot, do not build it yet. Details: the top of `CLAUDE.md`.
- **Space Cube: uniformity.** One path for every place, planet, tag, save and rule. Extend the existing path; never add a second one or a check on a name.

## 5. Setting up a machine
Linux or macOS, Python 3 (3.13 is what the tests run on), Node 22, git, and Chromium for Playwright.
```bash
pip install playwright==1.63.0
python3 -m playwright install chromium   # needed on YOUR machine; Claude's cloud machine has Chromium preinstalled, which is why CLAUDE.md says never to run this
bash src/test-setup.sh                   # creates /mnt/user-data/outputs and /tmp/cr links the old tests expect (may need sudo for /mnt)
python3 src/build2.py                    # build Critter Roll
bash src/run-tests.sh --case controlstest.py stick  # example for a joystick change
```
- Tests mostly print numbers; each has a snapshot in `src/snap/`. A run reports CHANGED when a snapshot line goes missing. Read the diff before accepting an intended change with `bash src/snap-build.sh <test>`.
- Which test group covers which source file: `docs/test-map.md`.
- Preview with `bash src/run-tests.sh --plan`, then run `bash src/run-tests.sh`. Use `--base REF` for an explicit comparison. Review gaps and add missing dependencies. Reserve `--all` for explicit requests for all registered scripts.

## 6. Parts of CLAUDE.md written for Claude's environment
These describe Claude's cloud machine, not rules you break by lacking them:
- **Paths** like `/mnt/user-data/outputs`, `/tmp/cr`, `/opt/pw-browsers`: made by `src/test-setup.sh` or preinstalled there. Run the setup script; install Chromium yourself.
- **The Supabase secret key** (`SB_SECRET`) for `src/supatest.py`: in Claude's environment a proxy adds the credential to the Management API call shown in `CLAUDE.md`. On your machine that call needs a Supabase personal access token from Dan in an environment variable. Keep it in memory only; never print it, write it to a file or commit it.
- **claude.ai artifact links** in the handoffs (for example the review page or the keep tuner) are pages in Dan's Claude account. You cannot open them; ask Dan if you need what is in one.
- **Git branches named `claude/...`**: Claude's working branches. Use your own branch names.

## 7. Rules that apply to every project, every time
1. Keep old saves loading. Save keys (`critter-roll:v2`, `critter-roll:world`, `critter-roll:id`, `spaceCube.state.v1`) must keep loading; new fields need safe defaults; never drop a field.
2. Never commit secrets. The only Supabase values allowed in code are the Project URL and the publishable key listed in `CLAUDE.md`.
3. Test the changed behavior and its dependencies. Keep the same scope before merging to `main` (CLAUDE.md rule 2).
4. Commit tested work to `main` so GitHub Pages updates. Never push to `main` when the test summary says something failed or changed unexpectedly. If the "Deploy to GitHub Pages" run fails, start a fresh run; do not re-run the failed one.
5. Update the handoff of the project you changed (3 to 5 lines in the short handoff, long notes in the archive).
