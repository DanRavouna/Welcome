"""The music tray (pulled down from the clock), against a stand-in for the app's music (tests/mussource.js). Sampled over real time where it moves."""
import pathlib
from sc import Game, check, done
SRC = (pathlib.Path(__file__).parent / 'mussource.js').read_text()
M = lambda g: g.js('window.__musDebug()')
C = lambda g: g.js('window.__calDebug()')
def pull(g, dy=360, el='#clock .bezel'):
    b = g.js(f"(() => {{ const r = document.querySelector('{el}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }})()")
    g.pg.mouse.move(*b); g.pg.mouse.down()
    for k in range(1, 11): g.pg.mouse.move(b[0], b[1] + dy * k / 10); g.wait(16)
    g.pg.mouse.up(); g.wait(700)
def tap(g, sel): g.pg.click(sel, force=True)
with Game(init=SRC) as g:
    g.fresh(); g.wait(1500)
    check('closed and nothing playing: no tray shows', M(g)['height'] < 1 and not M(g)['open'], M(g))
    tap(g, '#clock'); g.wait(1800)
    check('a tap on the clock still opens the calendar, not the tray', C(g)['holo'] == 'calendar' and not M(g)['open'], (C(g)['holo'], M(g)['open']))
    base = g.js("(() => { const f = document.getElementById('rFrame').getBoundingClientRect(); return [Math.round(f.top), Math.round(f.bottom), Math.round(document.getElementById('console').getBoundingClientRect().top)]; })()")   # where the calendar sits with no music: the place it must keep
    tap(g, '#clock'); g.wait(1800)
    pull(g)
    check('pulling the clock down opens the tray, not the calendar', M(g)['open'] and M(g)['height'] > 200 and C(g)['holo'] is None, (M(g)['open'], M(g)['height'], C(g)['holo']))
    check('nothing playing: it opens on the albums', M(g)['view'] == 'mAlbums' and g.js("document.querySelectorAll('#mGrid .mAlb').length") == 3)
    g.wait(400); check("covers: the album's own art where it has one, one at a time", 'data:image/png' in g.js("document.querySelector('#mGrid .mCov').style.background") and g.js('window.__musState.art') == 3)
    tb = g.js("(() => { const t = document.getElementById('mTray').getBoundingClientRect(), c = document.getElementById('console').getBoundingClientRect(), p = document.getElementById('drivePedal').getBoundingClientRect(); return [t.bottom, c.top, p.top]; })()")
    check('the tray stays above the console and the drive buttons', tb[0] <= min(tb[1], tb[2]), tb)
    # an album: its cover springs into place, then its songs
    tap(g, '#mGrid .mAlb >> nth=1'); g.wait(40)
    xs = []
    for k in range(12): xs.append(round(g.js("document.getElementById('mHCov').getBoundingClientRect().left"))); g.wait(60)
    check('an album: its songs; its cover travels from the grid, and settles (no jump at the end)', M(g)['view'] == 'mSongs' and xs[0] - xs[-1] > 20 and abs(xs[-1] - xs[-2]) <= 1, xs)
    tap(g, '#mHead'); g.wait(300); tap(g, '#mGrid .mAlb >> nth=0'); g.wait(900)
    lst = g.js("document.getElementById('mSList').innerText")
    check('a title made of markup shows as text and never runs', '<img' in lst and g.js('window.__pwned') is None, lst[:80])
    check('a tap inside the tray never opens the calendar', C(g)['holo'] is None)
    # a song: the disc loads from the edge, the album plays from there
    tap(g, '#mSList .mRow >> nth=1'); g.wait(320)
    ys = []
    for k in range(24): ys.append(round(g.js("document.getElementById('mSlot').getBoundingClientRect().top - document.querySelector('.mWell').getBoundingClientRect().top"))); g.wait(70)
    check('a song: the album plays from it', g.js('window.__musState.played') == [['11', 1]], g.js('window.__musState.played'))
    check('...the disc comes up from the edge, settles, and stays (no jump)', ys[0] > 150 and abs(ys[-1] - ys[-2]) <= 1 and min(ys) < ys[-1], ys)
    check('...the player shows the song', M(g)['view'] == 'mPlayer' and '<img' in g.js("document.getElementById('mN').textContent"))
    tap(g, '#mPP'); g.wait(300); check('pause', not g.js('window.__musState.playing'))
    tap(g, '#mPP'); g.wait(300); check('play', g.js('window.__musState.playing'))
    tap(g, '#mNext'); g.wait(300); check('next', g.js('window.__musState.index') == 2)
    # closing while playing: the edge stays out under the clock; the window clears it
    pull(g, -400, '#mLip'); g.wait(300)
    h = M(g)['height']; lip = g.js("(() => [document.getElementById('mLip').getBoundingClientRect().top, document.querySelector('#clock .bezel').getBoundingClientRect().bottom])()")
    check('pushed back up while playing: only the edge stays out, all of it below the clock', not M(g)['open'] and 40 < h < 80 and lip[0] >= lip[1] - 1, (h, lip))
    tap(g, '#clock'); g.wait(1800)
    fr = g.js("(() => { const f = document.getElementById('rFrame').getBoundingClientRect(); return [Math.round(f.top), Math.round(f.bottom), Math.round(document.getElementById('console').getBoundingClientRect().top)]; })()")
    check('the calendar opens: the music edge folds away and the calendar sits where it does with no music', M(g)['height'] < 1 and all(abs(a - b) <= 2 for a, b in zip(fr, base)), (M(g)['height'], fr, base))
    tap(g, '#clock'); g.wait(2500)
    check('...and the edge comes back once the calendar has closed', 40 < M(g)['height'] < 80, M(g)['height'])
    tap(g, '#clock'); g.wait(1800)
    pull(g); g.wait(1600)
    check('opening the tray folds the calendar away (one at a time)', M(g)['open'] and C(g)['holo'] is None, (M(g)['open'], C(g)['holo']))
    g.js('window.handleBack()'); g.wait(600); check('Back closes the tray', not M(g)['open'])
    # the tray open, then a tap on the clock: the tray folds up and the calendar opens where it should (Dan's screenshot, screen 69)
    pull(g); g.wait(300); tap(g, '#clock'); g.wait(2200)
    fr = g.js("(() => { const f = document.getElementById('rFrame').getBoundingClientRect(); return [Math.round(f.top), Math.round(f.bottom), Math.round(document.getElementById('console').getBoundingClientRect().top)]; })()")
    check('tray open, tap the clock: the tray folds all the way up and the calendar opens where it does with no music, not squeezed down to the console', C(g)['holo'] == 'calendar' and not M(g)['open'] and M(g)['height'] < 1 and all(abs(a - b) <= 2 for a, b in zip(fr, base)) and fr[1] < fr[2], (M(g)['height'], fr, base))
    tap(g, '#clock'); g.wait(1800)
    # the disc ejects into the edge, the albums come back
    pull(g); tap(g, '#mDisc'); g.wait(1400); check('tap the disc: the albums', M(g)['view'] == 'mAlbums')
    # an album played to its end: it stops, and the edge goes back
    tap(g, '#mGrid .mAlb >> nth=2'); g.wait(900); tap(g, '#mSList .mRow >> nth=0'); g.wait(2000)
    pull(g, -400, '#mLip'); g.wait(3500)
    check('the album ends: it stops, and the edge goes back up', not g.js('window.__musState.playing') and M(g)['height'] < 1, M(g))
    g.reload(); g.wait(1500)
    g.js("window.__musSource.musPlay('22', 0)"); g.wait(6000)
    check('playing after a reload (or from the lock screen): the edge comes out by itself', 40 < M(g)['height'] < 80, M(g)['height'])
with Game(init='window.__musNoAccess = true;\n' + SRC) as g:
    g.fresh(); g.wait(1500); pull(g)
    check('no access to the music: it says so and offers ALLOW', 'access' in g.js("document.getElementById('mNoteText').textContent") and g.js("!document.getElementById('mAllow').hidden"))
    tap(g, '#mAllow'); g.wait(400); check('ALLOW asks the phone, then the albums', g.js('window.__musState.asked') == 1 and M(g)['view'] == 'mAlbums')
with Game() as g:
    g.fresh(); g.wait(1500); pull(g)
    check('no music here: it says where it plays', 'on the phone' in g.js("document.getElementById('mNoteText').textContent"))
done()
