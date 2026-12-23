#!/usr/bin/env bash
# Runs the browser test suites one by one and prints a pass/fail line per test.
# Usage: bash src/run-tests.sh [test.py ... | @group ...]   (default: Git diff; --plan previews; --base REF sets the baseline)
# One named block with its prerequisites: bash src/run-tests.sh --case controlstest.py stick
# It builds the game first (only replaces the built page when the sources changed; NOBUILD=1 skips). An unknown @group or test name stops it with an error.
# A test "fails" here if it exits non-zero, times out, or prints a Traceback / page error.
# Most suites also print numbers to read by eye; see the handoff for what each checks.
SRC="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in
  ""|--plan|--base|--base=*|-h|--help) exec python3 -B "$SRC/select_tests.py" "$@" ;;
  --all) [ "$#" -eq 1 ] || { echo "--all must be used alone" >&2; exit 2; }; shift ;;
esac
LOG="${LOG_DIR:-/tmp/cr-test-logs}"; mkdir -p "$LOG"
# Tests that are also in the full run (historical name: the seed hook is chosen in run_one, not here)
HOOKED="hudcheck wplay p14 p15 p18r ctest ntest ptest ztest jitter perf peaktest citytest towertest shinytest titletest musictest statstest questtest itemtest hometest interiors aggrotest twisttest fishtest guidetest cities"
# Groups: bash src/run-tests.sh @world  (several allowed; --all = registered scripts). The broad old groups: @world @battle @saves @ui
GROUP_world="reviewtest gatetest forgetest slagtest wildtest maptest jittertest scaffoldtest letgotest lanternroadtest signaturetest zonespottest citiesclimbtest windtest gymtest gymtest2 housetest hallstest drifttest raregrasstest telltest archtest balancetest winddrifttest windrhythmtest acttest acttest2 acttest3 acttest4 keptwalktest acttest5 leadtest duelflowtest descenttest walktest wicktest devtest lamptest ascenttest secrettest adventuretest transitiontest flavortest ambienttest landmarkstest wplay ztest jitter perf peaktest citytest cities interiors hometest guidetest fishtest weathertest"
GROUP_battle="arenatest abilitytest verbtest nighttest ntest ptest aggrotest towertest twisttest itemtest shinytest"
GROUP_saves="reworktest resettest compattest roundtriptest keeptest menutest dextest p14 p15 p18r ctest statstest titletest questtest p17"
# @smoke spans projects. Use only if that coverage is intended.
GROUP_smoke="gatetest reworktest hubtest engtest studiotest pixeltest soundtest eventtest arenatest balancetest archtest housetest hallstest resettest compattest roundtriptest telltest keeptest nighttest verbtest openingtest facingtest critterfacingtest jittertest maptest guidetest citytest hometest windtest gymtest zonespottest statstest flavortest landmarkstest evotest"
GROUP_ui="controlstest lanterntest slipstest shoptest baskettest hubtest engtest studiotest pixeltest soundtest eventtest evotest openingtest facingtest critterfacingtest a11ytest hudcheck musictest vfxtest"
# Feature groups (docs/test-map.md): run the group of what you worked on, e.g. bash src/run-tests.sh @gates @hud
GROUP_gates="gatetest balancetest p14 ptest wildtest ascenttest descenttest peaktest devtest maptest keeptest"
GROUP_places="citytest cities interiors housetest hometest hallstest wildtest walktest ztest ascenttest descenttest peaktest towertest maptest transitiontest archtest posttest"
GROUP_draw="archtest landmarkstest zonespottest signaturetest citiesclimbtest lanternroadtest letgotest jittertest jitter perf housetest interiors guidetest windtest drifttest"
GROUP_weather="windtest windrhythmtest winddrifttest drifttest weathertest ambienttest flavortest lanternroadtest signaturetest p14"
GROUP_action="acttest acttest2 acttest3 acttest4 acttest5 verbtest duelflowtest leadtest raregrasstest vfxtest nighttest keptwalktest wandertest reviewtest controlstest balancetest"
GROUP_trainers="ntest aggrotest ptest arenatest towertest twisttest nighttest abilitytest acttest5 duelflowtest balancetest hallstest questtest devtest"
GROUP_critters="menureview evotest critterfacingtest abilitytest dextest p15 shinytest secrettest wicktest slagtest roundtriptest arenatest baskettest reviewtest"
GROUP_keeping="p18r ztest wplay acttest4 keptwalktest reviewtest lanterntest shinytest reworktest titletest questtest itemtest shoptest raregrasstest acttest2 statstest balancetest"
GROUP_savegame="compattest roundtriptest resettest ctest p14 p15 p17 statstest titletest reworktest gatetest keeptest"
GROUP_music="musictest cities interiors peaktest forgetest lamptest keeptest ascenttest descenttest"
GROUP_adventure="adventuretest forgetest lamptest walktest secrettest wicktest slagtest keeptest letgotest scaffoldtest citiesclimbtest"
GROUP_gyms="gymtest gymtest2 citytest ptest balancetest telltest"
GROUP_words="telltest scaffoldtest flavortest housetest hallstest guidetest baskettest shoptest reworktest openingtest"
GROUP_hud="menureview controlstest slipstest lanterntest menutest hudcheck a11ytest dextest shoptest baskettest guidetest maptest devtest keptwalktest"
GROUP_opening="openingtest p17 resettest transitiontest hubtest"
GROUP_motion="facingtest critterfacingtest fishtest leadtest jittertest jitter transitiontest perf"
GROUP_engine="engtest eventtest studiotest pixeltest soundtest"
GROUP_shelf="hubtest"
expand() { for a in "$@"; do case "$a" in
  @*) v="GROUP_${a#@}"; if [ -z "${!v}" ]; then echo "run-tests: no group $a (groups: $(compgen -v GROUP_ | sed 's/GROUP_/@/' | tr '\n' ' '))" >&2; return 1; fi; for t in ${!v}; do echo $t.py; done;;
  *) t="${a%.py}.py"; if [ ! -f "$SRC/$t" ]; then echo "run-tests: no test src/$t" >&2; return 1; fi; echo "$t";;
  esac; done; }
# --all = every registered test once (the default list plus all groups, duplicates removed; before, the default list and the groups overlapped and half of a "full run" was repeats). Six tests run side by side by default (JOBS): the suite is mostly sleeping (about 480 s of fixed waits in 1100 s of test time), so 6 jobs on 4 cores still leave the CPU half idle.
SERIAL="${SERIAL:- }"   # tests to run alone first, e.g. SERIAL=" perf.py " (none by default: the real-time tests held up under 6 parallel jobs)
dedupe() { awk '!seen[$0]++'; }
CASE_NAME=""
if [ "${1:-}" = "--case" ]; then
  if [ "$#" -ne 3 ] || ! [[ "$2" =~ ^[a-zA-Z0-9_]+(\.py)?$ && "$3" =~ ^[a-z_][a-z0-9_]*$ ]]; then
    echo "Usage: bash src/run-tests.sh --case script.py name" >&2
    exit 2
  fi
  CASE_NAME="$3"
  set -- "$2"
  if ! grep -Fq "if scenario('$CASE_NAME'):" "$SRC/${1%.py}.py"; then
    echo "Unknown scenario $1 / $CASE_NAME" >&2
    exit 2
  fi
  LOG="$LOG/cases/${1%.py}/$CASE_NAME"
  mkdir -p "$LOG" || exit 2
fi
export CASE_NAME
if [ $# -gt 0 ]; then TESTS="$(expand "$@")" || exit 2; else TESTS="$( (for t in $HOOKED weathertest p17; do echo $t.py; done; for g in $(compgen -v GROUP_); do expand "@${g#GROUP_}"; done) )" || exit 2; fi
TESTS="$(echo "$TESTS" | dedupe)"
# build first, so a group never tests an old page; the built page is only replaced (atomically) when it differs
if [ -z "$NOBUILD" ]; then
  OUT="$SRC/../games/critter-roll/index.html"; TMPB="$(mktemp "$OUT.XXXX")"
  python3 "$SRC/build2.py" "$TMPB" > /dev/null || { rm -f "$TMPB"; echo "run-tests: the build failed" >&2; exit 2; }
  if cmp -s "$TMPB" "$OUT"; then rm -f "$TMPB"; else chmod 644 "$TMPB"; mv "$TMPB" "$OUT"; echo "built the game (sources had changed)"; fi
fi
cd /tmp
run_one() {
  t="$1"; n="${t%.py}"
  if [ "$n" = p17 ] || [ "$n" = hubtest ] || [ "$n" = engtest ] || [ "$n" = studiotest ] || [ "$n" = pixeltest ] || [ "$n" = soundtest ] || [ "$n" = eventtest ] || [ "$n" = openingtest ] || [ "$n" = resettest ] || [ "$n" = menutest ] || [ "$n" = transitiontest ] || [ "$n" = devtest ] || [ "$n" = compattest ]; then PP=""; else PP="$SRC/pwhook"; fi  # these run WITHOUT the seed hook (real defaults)
  start=$(date +%s); flaky=""
  rm -f "$LOG/$n.first.log"
  local -a args=()
  if [ -n "$CASE_NAME" ]; then args=(--case "$CASE_NAME"); fi
  for attempt in 1 2; do
    PYTHONPATH="$PP" timeout 600 python3 "$SRC/$n.py" "${args[@]}" > "$LOG/$n.log" 2>&1; rc=$?
    bad=$(grep -ciE "traceback|pageerror|uncaught|errors: \[['\"]|^FAIL " "$LOG/$n.log")
    if [ -n "$CASE_NAME" ]; then
      snap="snap=partial case=$CASE_NAME"
      grep -Fxq "Completed case $CASE_NAME" "$LOG/$n.log" || rc=1
    else
      snap=$(python3 "$SRC/snapcmp.py" compare "$n" "$LOG/$n.log") || rc=1
    fi
    # a run that is not clean is repeated once (tests that watch live timing sometimes miss under load); if the repeat is clean it is reported as flaky, never hidden
    clean=0; if [ "$rc" = 0 ] && [ "$bad" = 0 ]; then case "$snap" in snap=CHANGED*) ;; *) clean=1;; esac; fi
    if [ $clean = 1 ]; then if [ $attempt = 2 ]; then flaky=" FLAKY(passed on the second try)"; fi; break; fi
    if [ "$attempt" = 1 ]; then
      cp "$LOG/$n.log" "$LOG/$n.first.log"
    fi
  done
  echo "$n rc=$rc flagged_lines=$bad time=$(( $(date +%s)-start ))s $snap$flaky"
}
export -f run_one; export SRC LOG
SER=""; PAR=""
for t in $TESTS; do case "$SERIAL" in *" $t "*) SER="$SER $t";; *) PAR="$PAR $t";; esac; done
rm -f "$LOG"/*.snapdiff; RES="$LOG/.results"; : > "$RES"
for t in $SER; do run_one "$t" | tee -a "$RES"; done
[ -n "$PAR" ] && echo $PAR | tr ' ' '\n' | xargs -P "${JOBS:-6}" -I{} bash -c 'run_one {}' | tee -a "$RES"
N=$(grep -c "rc=" "$RES"); F=$(grep "rc=" "$RES" | grep -vc "rc=0 flagged_lines=0"); C=$(grep -c "snap=CHANGED" "$RES")
for c in $(grep "snap=CHANGED" "$RES" | cut -d' ' -f1); do echo "  $c: these lines are no longer printed (accept an intended change with: bash src/snap-build.sh $c):"; head -6 "$LOG/$c.snapdiff" | cut -c1-200 | sed 's/^/    /'; done
K=$(grep -c "FLAKY" "$RES"); echo "SUMMARY: $N tests | $F failed | $C changed since the snapshot | $K flaky (passed only on retry)"
[ "$F" = 0 ] && [ "$C" = 0 ]
