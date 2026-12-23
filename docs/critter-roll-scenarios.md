# Critter Roll test scenarios

Use a whole script for regression checks. Use a named case for a focused investigation after the usual test setup.

```bash
bash src/run-tests.sh controlstest.py
bash src/run-tests.sh --case controlstest.py stick
bash src/run-tests.sh --case ctest.py conflicts
```

The last example uses the fake cloud. It runs sync and offline first to create the conflict. The case command accepts one script and one case. The full command and existing groups keep their order, default profiles and complete output comparisons. The default runner selects mapped cases from the diff. Use `--plan` to inspect the selection.

## How to read a result

- A focused run checks the requested block, its declared prerequisites and shared setup. Look for the names in the log. Some scripts also verify common preconditions and page errors.
- A partial log cannot be compared with the complete script baseline. The runner marks it `snap=partial` and separates its logs under `cases/<script>/<case>`. Run the complete script before accepting a snapshot change. Never regenerate a baseline from partial output.
- A failed first attempt is retained as `<script>.first.log` when retried. A successful retry is still flagged as flaky.
- Fixtures and state transitions matter. The normal run executes all blocks in source order in the original browser session. A selected case starts with a fresh process. Put any earlier blocks it needs in the dependency tuple at the top of the script. Keep the names in source order.
- Performance samples verify valid measurements without hardware-specific budgets. Real play is needed to assess feel, speed, motion and sound.

## Available cases

| Script | Names |
| --- | --- |
| [a11ytest.py](../src/a11ytest.py) | `text`, `contrast` |
| [acttest.py](../src/acttest.py) | `hit`, `wheel`, `moves`, `recovery`, `zones`, `save`, `touch` |
| [aggrotest.py](../src/aggrotest.py) | `rowan`, `arena`, `rematch` |
| [ctest.py](../src/ctest.py) | `sync`, `offline`, `conflicts`, `signed_out`, `backup`, `no_viewer` |
| [devtest.py](../src/devtest.py) | `gate`, `safety`, `teleport`, `player`, `progress`, `hide` |
| [duelflowtest.py](../src/duelflowtest.py) | `duel`, `tower` |
| [fishtest.py](../src/fishtest.py) | `follower`, `catch`, `lava`, `preference` |
| [guidetest.py](../src/guidetest.py) | `guidance`, `discovery` |
| [hometest.py](../src/hometest.py) | `interiors`, `furniture` |
| [maptest.py](../src/maptest.py) | `layout`, `discovery`, `appearance`, `travel`, `persistence` |
| [p17.py](../src/p17.py) | `starter`, `hints`, `reload`, `returning` |
| [perf.py](../src/perf.py) | `startup`, `render`, `update`, `frames` |
| [scaffoldtest.py](../src/scaffoldtest.py) | `dialogue`, `hints` |
| [statstest.py](../src/statstest.py) | `daily`, `retention`, `export` |
| [transitiontest.py](../src/transitiontest.py) | `edge`, `lock`, `travel`, `door`, `calm` |
| [menureview.py](../src/menureview.py) | `hud`, `duel`, `pocket`, `walker`, `settings`, `send_home`, `release`, `book`, `basket`, `growth`, `chest`, `memory` |
| [reviewtest.py](../src/reviewtest.py) | `palette`, `wild`, `watch`, `wheel`, `send_home`, `energy`, `moss`, `ember`, `frost`, `tide`, `slots`, `successor`, `rooms` |
| [reworktest.py](../src/reworktest.py) | `milestones`, `gift`, `board`, `charm`, `loot`, `menu`, `style` |
| [p14.py](../src/p14.py) | `gates`, `clock`, `encounters`, `backup` |
| [p15.py](../src/p15.py) | `party`, `shop`, `items` |
| [controlstest.py](../src/controlstest.py) | `hud`, `context`, `stick`, `wheel`, `duel` |
| [keeptest.py](../src/keeptest.py) | `home`, `posts`, `shore` |
| [keptwalktest.py](../src/keptwalktest.py) | `trail`, `calm`, `crossing`, `marks` |
| [lanterntest.py](../src/lanterntest.py) | `flame`, `pose`, `readout`, `watch` |
| [shoptest.py](../src/shoptest.py) | `prices`, `supplies`, `late`, `shelf`, `layout` |
| [slipstest.py](../src/slipstest.py) | `sign`, `notice`, `rewards` |
| [telltest.py](../src/telltest.py) | `words`, `menu` |
| [acttest4.py](../src/acttest4.py) | `keep`, `glow`, `migration` |

## Migration checks

When extending automatic selection, compare the full scripts and focused runs with the same fixtures. Check fresh, existing and migrated saves. Confirm the original expected output lines still match, investigate retries and replay controlled failures in a disposable copy. Keep normal group selection for unknown changes. No benchmark thresholds or automatic exclusions have been approved by this change.
