"""Offline regression checks for automatic selection. No browser or cloud writes."""
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import select_tests as s


def plan(*paths):
    return s.Plan().select((path, "", "") for path in paths)


def app(before, after):
    return s.Plan().select([("src/world/app.js", before, after)])


class Selection(unittest.TestCase):
    def test_ivalice(self):
        self.assertEqual(set(plan("games/ivalice/app.js", "games/ivalice/tpub/0.bin").tests), {"hubtest"})

    def test_targets_exist(self):
        p = s.Plan()
        for spec in [*s.FEATURES.values(), *s.DIRECT.values(), *s.WORLD.values(), s.WHEEL]:
            for target in spec.split():
                p.add(target, "registry")
                name, sep, case = target.partition(":")
                if sep:
                    self.assertIn("if scenario('" + case + "'):", (s.ROOT / "src" / (name + ".py")).read_text())
        list(p.commands())
        for name in s.REGISTERED:
            self.assertTrue((s.ROOT / "src" / (name + ".py")).is_file(), name)
        self.assertFalse({"supatest", "shelfcloudtest", "wtest"} & s.REGISTERED)

    def test_actual_wheel(self):
        old = (s.ROOT / "src/world/app.js").read_text()
        new = old.replace("const dx = shift('x'", "const dx = shift('x' /* test */", 1)
        p = app(old, new)
        self.assertFalse(p.review)
        self.assertEqual(set(p.tests), {"acttest:wheel", "acttest:touch", "controlstest:wheel", "reviewtest:wheel"})

    def test_both_sides(self):
        p = app("  function stick() {\n    old();\n  }",
                "  function showConflict(c) {\n    changed();\n  }")
        self.assertEqual(set(p.tests), {"controlstest:stick", "ctest:conflicts"})
        self.assertTrue(app("  function stick() {\n  }\n  unrelated();", "  function stick() {\n  }").review)

    def test_shared(self):
        p = app("  function fernMilestones() {\n    old();", "  function fernMilestones() {\n    newValue();")
        self.assertEqual(set(p.tests), {"reworktest:milestones", "titletest"})
        self.assertEqual(set(app("", "    $('bk-reset').addEventListener('click', () => {").tests), {"resettest"})
        self.assertEqual(set(app("  function pocketClick(e) {\n    if (gh) ACT.sendHome(old);",
                                 "  function pocketClick(e) {\n    if (gh) ACT.sendHome(k);").tests),
                         {"menureview:send_home", "reviewtest:send_home"})

    def test_edited_assertion(self):
        old = "setup()\nif scenario('stick'):\n    assert x\nif scenario('wheel'):\n    assert y\n"
        self.assertEqual(s.changed_test("controlstest", old, old.replace("assert y", "assert z")), "controlstest:wheel")
        self.assertEqual(s.changed_test("controlstest", old, old.replace("setup", "fixture")), "controlstest")

    def test_stormwalker_walk_sheet(self):
        self.assertEqual(set(plan("games/stormwalker/walk32/Walk-01.png").tests), {"mobile"})

    def test_mixed(self):
        p = plan("games/stormwalker/defaults.json", "studio/pixels.js", "games/index.js",
                 "src/stormwalker/mobile.py", "studio/sound.js")
        self.assertEqual(set(p.tests), {"mobile", "publish", "pixeltest", "hubtest", "soundtest"})
        self.assertEqual(set(plan("games/stormwalker/touch.js").tests), {"mobile"})
        self.assertEqual(set(plan("src/stormwalker/publish.cjs").tests), {"publish"})

    def test_unknown(self):
        for path in ("src/world/new.js", "games/critter-roll/index.html", "src/supatest.py",
                     "supabase/migration.sql", "src/shelfcloudtest.py"):
            self.assertTrue(plan(path).review)
        self.assertTrue(s.Plan().select([("src/controlstest.py", None, None)]).review)
        self.assertFalse(list(plan("AGENTS.md").commands()))
        self.assertFalse(list(plan().commands()))

    def test_whole_script_wins(self):
        p = s.Plan().select([("src/world/shell.html", "", "#wheel .slot{width:64px}"),
                             ("src/acttest.py", "", ""), ("games/critter-roll/index.html", "", "")])
        self.assertFalse(p.review)
        self.assertEqual(set(p.tests), {"acttest", "controlstest:wheel", "reviewtest:wheel"})

    def test_groups(self):
        p = plan("src/world/mapedits.json")
        self.assertEqual(set(p.tests), set(s.GROUPS["places"] + s.GROUPS["gates"]))
        self.assertFalse(set(p.tests) & s.OTHER)
        workflow = (s.ROOT / ".github/workflows/mapedits.yml").read_text()
        self.assertIn("bash src/run-tests.sh @places @gates", workflow)
        self.assertNotIn("@smoke", workflow)
        self.assertTrue({"compattest", "roundtriptest"} <= set(plan("src/world/base.js").tests))
        self.assertEqual(set(plan("src/world/music.js").tests), set(s.GROUPS["music"]))
        self.assertEqual(set(plan("src/build2.py").tests), s.REGISTERED - s.OTHER)

    def test_launcher(self):
        self.assertEqual(set(plan(s.CUBE + "src/catalogue.js").tests), {"cube:saves", "cube:space"})
        self.assertEqual(set(plan(s.CUBE + "tests/sc.py").tests), {"cube:all"})
        self.assertEqual(s.cube("src/game/260-calendar.js", "", "calendar.open()"), "cube:window")
        self.assertEqual(s.cube("src/game/000-shared.js", "", "unknown()"), "")

    def test_git(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(s, "ROOT", Path(tmp)):
            def git(*args):
                subprocess.run(["git", *args], cwd=tmp, check=True, capture_output=True)
            git("init", "-b", "main")
            (s.ROOT / "src/world").mkdir(parents=True)
            file = s.ROOT / "src/world/app.js"
            file.write_text("  function stick() {\n    original();\n  }\n")
            git("add", ".")
            def commit():
                git("-c", "user.email=test@example.invalid", "-c", "user.name=Test", "commit", "-m", "fixture")
            commit()
            self.assertFalse(list(s.changes(None)))
            git("switch", "-c", "feature")
            file.write_text(file.read_text().replace("original", "updated"))
            git("add", ".")
            commit()
            (s.ROOT / "index.html").touch()
            git("add", "index.html")
            file.write_text(file.read_text() + "  function showConflict(c) {\n    change();\n  }\n")
            (s.ROOT / "src/controlstest.py").touch()
            p = s.Plan().select(s.changes(None))
            self.assertFalse(p.review)
            self.assertEqual(set(p.tests), {"controlstest", "hubtest", "ctest:conflicts"})
            self.assertEqual(len(list(s.changes("HEAD"))), 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
