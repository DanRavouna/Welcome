"""Plan first. Never interpret an empty or unknown selection as all tests."""
import argparse
import ast
import difflib
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
RUN = "src/run-tests.sh"
GROUPS = {k: v.split() for k, v in re.findall(
    r'^GROUP_(\w+)="([^"]+)"', (ROOT / RUN).read_text(), re.M)}
REGISTERED = set().union(*GROUPS.values())
TEST_PATHS = {"src/" + name + ".py" for name in REGISTERED}
OTHER = set(GROUPS["engine"] + GROUPS["shelf"])
WORLD = {
    "world.js": "@places @draw @motion @gates @weather",
    "game.js": "@keeping @trainers @critters @savegame @action",
    "base.js": "@savegame @critters @trainers @keeping",
    "data.js": "@gates @trainers @keeping @critters",
    "action.js": "@action @trainers @keeping",
    "vfx.js": "@action",
    "adventure.js": "@adventure @gyms @places @draw",
    "pxworld.js": "@draw @weather @places",
    "landmarks.js": "@draw",
    "pixel.js": "@critters @motion",
    "weather.js": "@weather",
    "ambient.js": "@weather",
    "music.js": "@music",
    "cloud.js": "@savegame",
    "flavor.js": "@words @weather",
    "runtime.js": "@hud @critters @savegame",
    "screen.html": "@hud @critters @savegame",
    "mapedits.json": "@places @gates",
}
WHEEL = "acttest:wheel acttest:touch controlstest:wheel reviewtest:wheel"
SAVE = "compattest roundtriptest"
FEATURES = {}
for names, tests in [
    ("layoutWheel openWheel wheelHover closeWheel", WHEEL),
    ("stick", "controlstest:stick"),
    ("fernMilestones", "reworktest:milestones titletest"),
    ("showConflict", "ctest:conflicts"),
    ("applyA11y", "a11ytest menureview:settings"),
    ("cloudStatus renderAccount acctRun acctFields wireAccount", "ctest"),
    ("exportCode readCode checksum summarize", "ctest:backup p14:backup statstest:export " + SAVE),
    ("openBackup closeBackup", "ctest:backup p14:backup resettest"),
    ("mapSelect renderMap knownMaps layoutInfo renderLayout mapPick openMap closeMap", "maptest guidetest:discovery"),
    ("travel", "maptest:travel transitiontest:travel"),
    ("openStarter starterImg starterUse chooseStarter", "openingtest p17:starter p17:reload resettest"),
    ("showTitle titleArt intro", "@opening titletest"),
    ("hint pumpHints checkHints", "p17:hints scaffoldtest:hints guidetest:guidance"),
    ("renderMenu openMenu closeMenu pocketClick", "menureview menutest controlstest:hud reviewtest:send_home reworktest:menu telltest:menu"),
    ("renderParty basketClick setParty trailSwap", "baskettest menureview p15:party reviewtest:send_home keptwalktest " + SAVE),
    ("buy shopTalk shelfReady shelfUse shelfTick", "shoptest p15:shop itemtest"),
    ("useItem", "itemtest p15:items"),
    ("drawLantern", "lanterntest reviewtest:watch"),
    ("renderWeather weatherText weatherAt", "@weather"),
    ("startTrainer towerFloorStart towerLobby towerAfterClose duelDone", "@trainers duelflowtest controlstest:duel"),
    ("gateKeyOf gatesMigrate gatePass gateOpened gateLampState gateFx", "@gates " + SAVE),
    ("devSave devAdv devClear openDev closeDev renderDev devAction", "devtest"),
    ("fish waterCatch cast", "fishtest"),
    ("musicTrack musicLoop", "musictest"),
    ("boardUse", "reworktest:board slipstest"),
    ("giftUse helpGifts giveNeed", "reworktest:gift questtest"),
    ("showDialog typeLine finishLine advance endDialog", "telltest scaffoldtest:dialogue"),
    ("advSave", "@adventure " + SAVE),
    ("gymOpen gymWrenOpen applyGym gymDone", "@gyms"),
]:
    FEATURES.update(dict.fromkeys(names.split(), tests))

DIRECT = {
    "index.html": "@shelf", "games/index.js": "@shelf", "shelf.js": "@shelf",
    "studio/events.js": "eventtest", "studio/pixels.js": "pixeltest",
    "studio/sound.js": "soundtest", "studio/index.html": "@engine",
    "studio/studio.js": "@engine", "engine/engine.js": "@engine",
    "play/index.html": "@engine", "src/mkdemo.py": "@engine",
    "src/stormwalker/test.cjs": "publish", "src/stormwalker/publish.cjs": "publish",
    "games/stormwalker/defaults.json": "mobile publish",
    "games/stormwalker/settings.js": "mobile publish",
    ".github/workflows/mapedits.yml": "selector",
    RUN: "selector", "src/test_selection.py": "selector",
    "src/select_tests.py": "selector", "src/snap-build.sh": "selector",
}
CUBE = "space-cube-launcher/"
BUILT = {"games/critter-roll/index.html": "cr", "games/stormwalker/index.html": "storm",
         CUBE + "app/src/main/assets/index.html": "cube"}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def changes(base):
    if not base:
        base = "HEAD"
        for main in ("origin/main", "main"):
            if subprocess.run(["git", "rev-parse", "--verify", "--quiet", main],
                              cwd=ROOT, stdout=subprocess.DEVNULL).returncode == 0:
                base = git("merge-base", main, "HEAD").decode().strip()
                break
    rev = git("rev-parse", "--verify", "--end-of-options", base + "^{commit}").decode().strip()
    print("Comparison base", rev)
    tracked = git("diff", "--no-renames", "--name-only", "-z", rev, "--")
    new = git("ls-files", "--others", "--exclude-standard", "-z")
    paths = sorted(set((tracked + new).decode().split("\0")) - {""})
    for path in paths:
        file = ROOT / path
        if not file.is_file() or file.is_symlink():
            yield path, None, None
        elif path in ("src/world/app.js", "src/world/shell.html") or path.startswith(CUBE + "src/") or path in TEST_PATHS:
            old = git("show", rev + ":" + path).decode() if path.encode() in tracked.split(b"\0") else ""
            yield path, old, file.read_text(encoding="utf-8")
        else:
            yield path, "", ""


def edits(before, after):
    a, b = before.splitlines(), after.splitlines()
    for op, i, j, k, m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op != "equal":
            for lines, start, end in ((a, i, j), (b, k, m)):
                for n in range(start, end):
                    if lines[n].strip():
                        yield lines, n


def feature(lines, n, html):
    line = lines[n]
    if html:
        if line.lstrip().startswith("#wheel") and all(
                s.strip().startswith("#wheel") for s in line.split("}") if s.strip()):
            return "wheel", WHEEL
        if re.match(r'^\s*<div id="wheel"', line):
            return "wheel", WHEEL
        return "shared UI", "@hud @opening"
    # Only attribute a body while inside its indented function. Stop at
    # siblings and closing braces. Inspect both revisions, including deletions.
    indent = len(line) - len(line.lstrip())
    closing = line.strip() in ("}", "};", "});")
    for i in range(n, -1, -1):
        if i == n and closing:
            indent += 1
            continue
        s = lines[i]
        if not s.strip():
            continue
        depth = len(s) - len(s.lstrip())
        if i != n and depth >= indent:
            continue
        indent = depth
        if "$('bk-reset').addEventListener" in s:
            return "reset", "resettest"
        match = re.match(r"\s*(?:async )?function (\w+)\(", s)
        if match:
            name = match[1]
            if name == "pocketClick" and "if (gh)" in line and "sendHome" in line:
                return "send home", "menureview:send_home reviewtest:send_home"
            if name in FEATURES:
                return name, FEATURES[name]
        if not depth:
            break
    if "bk-reset" in line:
        return "reset", "resettest"
    if re.search(r"\b(wheelOn|layoutWheel|wheelHover|closeWheel|openWheel)\b", line):
        return "wheel events", WHEEL + (" acttest:hit acttest:recovery" if "atk." in line else "")
    return "unmapped line " + str(n + 1), ""


def changed_test(name, before, after):
    """Narrow only edits inside existing scenario bodies. Keep shared setup whole."""
    if "if scenario('" not in before or "if scenario('" not in after:
        return name
    def blocks(source):
        result = {}
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.If) and not node.orelse:
                match = re.fullmatch(r"scenario\('([a-z_][a-z0-9_]*)'\)", ast.unparse(node.test))
                if match:
                    for line in range(node.lineno, node.end_lineno):
                        result[line] = match[1]
        return result
    a, b = before.splitlines(), after.splitlines()
    old, new = blocks(before), blocks(after)
    cases = set()
    for op, i, j, k, m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op != "equal":
            cases.update(old.get(x) for x in range(i, j))
            cases.update(new.get(x) for x in range(k, m))
    if not cases or None in cases or not cases <= set(new.values()):
        return name
    return " ".join(name + ":" + case for case in sorted(cases))


def cube(path, before, after):
    if path in ("tests/sc.py", "tools/build.py"):
        return "cube:all"
    if re.fullmatch(r"tests/test_\w+\.py", path):
        return "cube:" + Path(path).name
    if path in ("tools/catalog.json", "tools/catalog-hand.json", "tools/nasa-snapshot.json", "src/catalogue.js"):
        return "cube:space cube:saves"
    if not path.startswith("src/"):
        return ""
    selected = set()
    for lines, n in edits(before, after):
        line = lines[n]
        if path.endswith("340-settings-panel.js") and re.fullmatch(
                r"\s*tag.textContent\s*=\s*['\"]SCREEN \d{4}-\d\d-\d\d · \d+['\"];?\s*", line):
            selected.add("cube:core")
            continue
        hits = set()
        for group, pattern in [
            ("space", "planet|travel|warp|star-map|drive|flight|orbit|deep-sky|catalogue"),
            ("window", "calendar|routine|messages|battery|weather"),
            ("music", "music|cd-tray"), ("app", "restart"),
            ("home", "recent-app|home-screen|app-list|search-app"),
            ("saves", "saveState|loadState|localStorage|spaceCube.state|saved-state"),
        ]:
            if re.search(pattern, path + " " + line, re.I):
                hits.add("cube:" + group)
        if not hits:
            return ""
        selected.update(hits)
    return " ".join(sorted(selected))


class Plan:
    def __init__(self):
        self.tests = {}
        self.review = set()
        self.notes = set()

    def add(self, spec, why):
        if not spec:
            self.review.add(why)
        for test in spec.split():
            if test.startswith("@"):
                self.add(" ".join(GROUPS[test[1:]]), why + " " + test)
            else:
                self.tests.setdefault(test, set()).add(why)

    def select(self, files):
        sources, outputs = set(), {}
        for path, before, after in files:
            if path.endswith(".md"):
                self.notes.add(path + " (documentation)")
                continue
            if after is None:
                self.review.add(path + " (deleted, renamed or unsupported)")
                continue
            if path in BUILT:
                outputs[BUILT[path]] = path
                continue
            name = Path(path).stem
            if path in DIRECT:
                self.add(DIRECT[path], path)
            elif path.startswith("src/world/"):
                sources.add("cr")
                if path in ("src/world/app.js", "src/world/shell.html"):
                    found = False
                    for lines, n in edits(before, after):
                        found = True
                        label, spec = feature(lines, n, path.endswith(".html"))
                        self.add(spec, path + " " + label)
                    if not found:
                        self.review.add(path + " (no mapped lines)")
                else:
                    self.add(WORLD.get(path[10:], ""), path)
            elif path == "src/build2.py":
                sources.add("cr")
                self.add(" ".join(sorted(REGISTERED - OTHER)), path)
            elif path.startswith("games/ivalice/"):
                self.add("@shelf", "games/ivalice/")
            elif path.startswith(("vendor/", "games/critter-roll/vendor/")):
                self.add("@shelf @savegame", path)
            elif re.fullmatch(r"games/[^/]+/game.json", path):
                self.add("@engine", path)
            elif path.startswith(("src/stormwalker/", "games/stormwalker/")):
                if path in ("src/stormwalker/v52.html", "src/stormwalker/extras.html", "src/stormwalker/build.cjs"):
                    sources.add("storm")
                walk_sheet = path.startswith("games/stormwalker/walk32/") and path.endswith(".png")
                self.add("mobile" if walk_sheet or path.endswith((".html", ".js", ".css", "/mobile.py", "/build.cjs")) else "", path)
            elif path.startswith(CUBE):
                relative = path[len(CUBE):]
                if relative.startswith(("src/", "tools/")):
                    sources.add("cube")
                self.add(cube(relative, before, after), path)
            elif name in REGISTERED and (path == "src/" + name + ".py" or path.startswith("src/snap/")):
                self.add(changed_test(name, before, after), path)
            elif path == "src/cr_scenarios.py":
                self.add(" ".join(sorted(t for t in REGISTERED if "if scenario('" in
                                        (ROOT / "src" / (t + ".py")).read_text())), path)
            else:
                self.review.add(path)
        for project, output in outputs.items():
            if project not in sources:
                self.review.add(output + " (missing source change)")
            else:
                self.notes.add(output + " (covered by source selection)")
        for key in list(self.tests):
            script, sep, case = key.partition(":")
            if script == "cube":
                if "cube:all" in self.tests and case != "all":
                    self.tests["cube:all"].update(self.tests.pop(key))
            elif sep and script in self.tests:
                self.tests[script].update(self.tests.pop(key))
        return self

    def commands(self):
        if "selector" in self.tests:
            yield [sys.executable, "-B", "src/test_selection.py"]
        whole = sorted(k + ".py" for k in self.tests if k in REGISTERED)
        if whole:
            yield ["bash", RUN, *whole]
        for k in sorted(self.tests):
            script, sep, case = k.partition(":")
            if script in REGISTERED and sep:
                yield ["bash", RUN, "--case", script + ".py", case]
            elif script not in REGISTERED | {"selector", "cube", "mobile", "publish"}:
                raise ValueError("Unknown selector target " + k)
        groups = sorted(k[5:] for k in self.tests if k.startswith("cube:"))
        if groups:
            yield ["bash", CUBE + "tests/run.sh", *groups]
        if "publish" in self.tests:
            yield ["node", "src/stormwalker/test.cjs"]
        if "mobile" in self.tests:
            yield ["node", "src/stormwalker/build.cjs"]
            yield [sys.executable, "src/stormwalker/mobile.py"]


def run(command):
    if command[-1] != "src/stormwalker/mobile.py":
        return subprocess.call(command, cwd=ROOT)
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 8773), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            return subprocess.call(command, cwd=ROOT)
        finally:
            server.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", help="compare this commit to the working tree")
    parser.add_argument("--plan", action="store_true", help="explain without running")
    args = parser.parse_args()
    plan = Plan().select(changes(args.base))
    for note in sorted(plan.notes):
        print("Skip", note)
    for test, reasons in sorted(plan.tests.items()):
        print(test, "<-", ", ".join(sorted(reasons)))
    for why in sorted(plan.review):
        print("Review required:", why)
    if plan.review:
        print("Selection incomplete. Review the diff and choose explicit checks before merging.")
        return 2
    commands = list(plan.commands())
    if not commands:
        print("No tests selected. For committed changes on main use --base <previous-commit>.")
    for cmd in commands:
        print("+", " ".join(cmd), flush=True)
        if not args.plan and run(cmd):
            return 1
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, SyntaxError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit("Selection failed: " + str(error))
