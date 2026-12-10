"""Settings > Restarts (app 1.12+): when Space Cube started from scratch and why Android ended it, against tests/exitsource.js."""
import pathlib
from sc import Game, check, done
SRC = (pathlib.Path(__file__).parent / 'exitsource.js').read_text()
card = lambda g: g.js("(document.getElementById('exitCard') || {}).innerText || ''")
with Game(init=SRC) as g:
    g.fresh(); g.js("document.getElementById('cfgBtn').click()"); g.wait(600)
    t = card(g)
    check('Settings has the restarts card', 'RESTARTS' in t, t)
    lines = g.js("[...document.querySelectorAll('#exitCard .exitRow')].map(r => r.innerText)")
    check('newest first: the last start, then why Android ended it just before (memory), then the rebuilt screen',
          len(lines) == 6 and 'started from scratch' in lines[0] and 'Android needed the memory' in lines[1] and 'drawing part' in lines[2], lines)
    check('a slow return shows with its time', any('slow coming back: 2.4 s' in l for l in lines), lines)
    check('a reason code the page does not know still shows', any('reason 99' in l for l in lines), lines)
    # coming back to the home screen: a slow first frame is written down, a quick one is not
    g.js("window.handleBack()"); g.wait(500)
    g.js("window.setPaused(true)"); g.wait(300); g.js("window.setPaused(false)"); g.wait(800)
    check('a quick return writes nothing', not g.js('window.__appNotes'), g.js('window.__appNotes'))
    g.js("window.setPaused(true)"); g.wait(300); g.js("(() => { window.setPaused(false); const t = performance.now(); while (performance.now() - t < 700) {} })()"); g.wait(800)
    n = g.js('window.__appNotes') or []
    check('a slow return (0.7 s to the first frame) is written down with its time', len(n) == 1 and n[0][0] == 'slow-resume' and 650 < n[0][1] < 1500, n)
with Game() as g:
    g.fresh(); g.js("document.getElementById('cfgBtn').click()"); g.wait(600)
    check('no record here: it says where it shows', 'on the phone' in card(g), card(g))
done()
