#!/usr/bin/env bash
# Space Cube: build, then run tests. From anywhere:  bash space-cube-launcher/tests/run.sh <group or test>...
# Run the group of what you changed (Dan, 2026-12-10): core always comes along. "all" only when the build or sc.py changed;
# a line added to shared code (the frame loop, the window, Settings) runs only the groups it is for.
#   core    bridge                      the page and the app agree on every method   (under a second)
#   saves   saves                       old saves keep loading: run it whenever saving or the saved state changes
#   space   time, travel, map, drive    real planet positions, warps, flights, the star map, driving
#   window  routines, calendar, messages, battery, weather   the shared hologram window and what shows in it
#   music   music                       the CD tray (it also checks the calendar opening over it)
#   app     restarts                    Settings > Restarts: when and why the app restarted
#   home    home                        the home screen: recent apps, search, the wells, the phone's app list (and the browser's)
#   all     every test
# One test: bash space-cube-launcher/tests/run.sh test_travel.py      Needs: pip install playwright==1.63.0, node (the build's syntax check)
# and npm (the name check's parser, installed once into /tmp/acorn).
cd "$(dirname "$0")" || exit 1
declare -A G=(
  [core]="test_bridge.py"
  [saves]="test_saves.py"
  [space]="test_time.py test_travel.py test_map.py test_drive.py"
  [window]="test_routines.py test_calendar.py test_messages.py test_battery.py test_weather.py"
  [music]="test_music.py"
  [app]="test_restarts.py"
  [home]="test_home.py"
)
G[all]="${G[core]} ${G[saves]} ${G[space]} ${G[window]} ${G[music]} ${G[app]} ${G[home]}"
[ $# -eq 0 ] && { echo "Say what to run: core, saves, space, window, music, app, home, all, or a test file (see the top of this file)."; exit 2; }
list=""
for a in "$@"; do
  if [ -n "${G[$a]}" ]; then list+=" ${G[$a]}"
  elif [ -f "$a" ]; then list+=" $a"
  else echo "Unknown group or test: $a"; exit 2; fi
done
[[ " $* " == *" all "* ]] || list="${G[core]} $list"           # core comes with every group
list=$(echo $list | tr ' ' '\n' | awk '!s[$0]++' | tr '\n' ' ')  # each test once
missing=$(comm -23 <(ls test_*.py | sort) <(echo ${G[all]} | tr ' ' '\n' | sort))
[ -n "$missing" ] && { echo "Tests in no group (add them to one): $missing"; exit 2; }
# the name check first (tools/check_names.js: names, and each file's sharing lines); its parser is installed once, outside the repo
N=/tmp/acorn/node_modules
[ -d $N/acorn ] && [ -d $N/eslint-scope ] || npm --prefix /tmp/acorn install --no-audit --no-fund --silent acorn@8.12.1 eslint-scope@8.0.2 >/dev/null 2>&1
if [ -d $N/eslint-scope ]; then NODE_PATH=$N node ../tools/check_names.js || { echo "NAME CHECK FAILED"; exit 1; }
else echo "NOTE: name check skipped (could not install acorn and eslint-scope into /tmp/acorn)"; fi
python3 ../tools/build.py || { echo "BUILD FAILED"; exit 1; }
echo "Running: $list"
fail=0
for t in $list; do
  echo "=== $t"; python3 "$t" > "/tmp/sc-$t.log" 2>&1; rc=$?
  grep -E "^(FAIL|FAILED|all ok|Traceback)" "/tmp/sc-$t.log" || tail -3 "/tmp/sc-$t.log"
  [ $rc -ne 0 ] && { fail=1; echo "    full log: /tmp/sc-$t.log"; }
done
git -C .. diff --quiet -- app/src/main/assets/index.html || echo "NOTE: the built page differs from the committed one (commit it with the sources)"
[ $fail -eq 0 ] && echo "SUMMARY: all passed" || { echo "SUMMARY: FAILURES"; exit 1; }
