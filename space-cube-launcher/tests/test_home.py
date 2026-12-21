"""The home screen itself: search on the app's own keyboard, opening an app, the recent apps (a cube per app used, a flick up
sends it away), the two wells' picker, and Back. Run twice: with the browser's
placeholder apps, and on the phone's path against a stand-in for the Android app (tests/phonesource.js): the phone's own app
list sorted by category on the first start, launching (a work-profile app through its own profile), an app installed or
removed, the recent apps from Android's usage history; the screen going off and the unlock (the fly-in waits, then plays),
Home pressed while home, the system bars' sizes."""
import pathlib
from sc import Game, check, done
PHONE = (pathlib.Path(__file__).parent / 'phonesource.js').read_text()
H = lambda g: g.js('window.__homeDebug()')

def tap_cube(g, name, times=2):            # a tap selects a cube, the second opens it (or goes into the group)
    for _ in range(times):
        xy = g.js(f'window.__cubeScr({name!r})')
        if not xy: return False
        g.pg.mouse.click(*xy); g.wait(450)
    return True

def key(g, k):                             # a key of the app's keyboard
    g.pg.evaluate("k => { const b = [...document.querySelectorAll('#kbd button')].find(b => b.dataset.k === k && b.offsetParent);"
                  " b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }", k)

def search(g, text):
    g.pg.click('#searchInput'); g.wait(300)
    for ch in text: key(g, ch); g.wait(60)
    g.wait(900)

def clear_search(g):
    g.js("document.getElementById('searchClear').click()"); g.wait(300); g.js('window.handleBack()'); g.wait(400)

# a quick upward flick on a cube. The page counts it a flick when its last 100 ms moved faster than 900 px/s and the finger
# lifted within 120 ms of its last move; each mouse step waits for the page's frame, and a fresh cube's first frames can be slow
# here, so it is two big steps (it then holds up to frames of about 160 ms). The pointer times are kept for a failure's report.
def flick_up(g, name):
    x, y = g.js(f'window.__cubeScr({name!r})')
    g.js("""(() => { if (!window.__flickLog) { window.__flickLog = [];
      for (const t of ['pointerdown', 'pointermove', 'pointerup'])
        addEventListener(t, e => window.__flickLog.push(t.slice(7) + ' ' + Math.round(performance.now())), true); }
      window.__flickLog.length = 0; })()""")
    g.pg.mouse.move(x, y); g.pg.mouse.down()
    g.pg.mouse.move(x, y - 300, steps=2)          # (no waits: a real flick is over in a few frames)
    g.pg.mouse.up(); g.wait(900)

def long_press_egg(g, i):
    x, y = g.js(f"(() => {{ const r = document.querySelector('.egg[data-egg=\"{i}\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
    g.pg.mouse.move(x, y); g.pg.mouse.down(); g.wait(750); g.pg.mouse.up(); g.wait(400)

# ---------------------------------------------------------------- the browser: placeholder apps
with Game() as g:
    g.fresh(); g.wait(1500)
    h = H(g)
    check('a first start: the home screen of recent apps, with none yet', h['items'] == [] and h['recents'] == [], h)
    app = h['groupApps'][0][0]                    # an app of the saved list (the placeholder apps in a browser)
    # search, open the app it finds
    search(g, app[:3].lower()); h = H(g)
    check(f'search on the app\'s keyboard ("{app[:3].lower()}") finds {app}', h['search'] and app in h['items'] and h['kbd'], h['items'])
    tap_cube(g, app, 2); g.wait(1300); h = H(g)
    check('a tap, a tap: the app opens (the stand-in screen in a browser)', h['appScreen'] and g.js("document.getElementById('appName').textContent") == app, h)
    g.pg.click('#backBtn'); g.wait(1200); clear_search(g); h = H(g)
    check('back home: it is now a recent app, with its own cube', not h['appScreen'] and h['recents'] == [app] and h['items'] == [app], h)
    flick_up(g, app); h = H(g)
    check('a flick up sends it away', h['recents'] == [] and app not in h['items'], (h, g.js('window.__flickLog')))
    # the wells: long press, choose an app
    long_press_egg(g, 0)
    check('a long press on the left well opens the picker', g.js("document.getElementById('favPicker').classList.contains('show')") and 'LEFT' in g.js("document.getElementById('favTitle').textContent"))
    g.js(f"[...document.querySelectorAll('#favList .chip')].find(c => c.textContent === {app!r}).click()"); g.wait(400)
    check('choose an app: the well holds it', H(g)['favs'][0] == app and g.js("document.getElementById('eggName0').textContent") == app.upper()
          and not g.js("document.getElementById('favPicker').classList.contains('show')"), (H(g)['favs'], g.js("document.getElementById('eggName0').textContent")))
    g.reload()
    check('...and still after a restart', H(g)['favs'][0] == app and g.js("document.getElementById('eggName0').textContent") == app.upper(), H(g)['favs'])
    long_press_egg(g, 1)
    check('Back closes the picker', g.js('window.handleBack()') and not g.js("document.getElementById('favPicker').classList.contains('show')"))

# ---------------------------------------------------------------- the phone's path (a stand-in for the Android app)
KEY = lambda pkg: f'{pkg}/{pkg}.Main'
with Game(init=PHONE) as g:
    g.fresh(); g.wait(1500)
    h = H(g); ga = dict(zip(h['groups'], h['groupApps']))
    check('on the phone: its own apps, sorted by their category on the first start',
          ga.get('Social') == [KEY('com.example.chat')] and set(ga.get('Media', [])) == {KEY('com.example.photos'), KEY('com.example.tunes')}
          and ga.get('Games') == [KEY('com.example.quest')] and ga.get('Tools') == [KEY('com.example.maps')], ga)
    check('...a work-profile app has its own key (and "(Work)" in its name)', KEY('com.example.mail') + '@10' in ga.get('Work', []), ga.get('Work'))
    check('...an app with no category waits in Unsorted', h['unsorted'] == [KEY('com.example.clock')], h['unsorted'])
    check('...the wells hold the first two apps', h['favs'] == [KEY('com.example.chat'), KEY('com.example.photos')], h['favs'])
    # launching
    search(g, 'cha'); tap_cube(g, 'Chat', 2); g.wait(1500)
    check('opening an app asks Android to start it', g.js('window.__phone.launched') == [KEY('com.example.chat')], g.js('window.__phone.launched'))
    g.wait(1200); clear_search(g)
    check('...and it becomes a recent app', H(g)['recents'] == [KEY('com.example.chat')], H(g)['recents'])
    search(g, 'mai'); tap_cube(g, 'Mail (Work)', 2); g.wait(1500)
    check('a work-profile app is started in its own profile', g.js('window.__phone.launchedAs') == [KEY('com.example.mail') + '@10'], g.js('window.__phone.launchedAs'))
    g.wait(1200); clear_search(g)
    # an app removed, an app installed
    g.js("window.__phone.apps = window.__phone.apps.filter(a => a.pkg !== 'com.example.quest'); window.__phone.apps.push({ pkg: 'com.example.news', activity: 'com.example.news.Main', name: 'Newsy', icon: window.__phone.apps[0].icon, category: 'news' }); window.onAppsChanged()")
    g.wait(800); h = H(g); allg = [k for a in h['groupApps'] for k in a]
    check('an app removed from the phone leaves its group', KEY('com.example.quest') not in allg and KEY('com.example.quest') not in h['unsorted'], h['groupApps'])
    check('...a new one lands in Unsorted', KEY('com.example.news') in h['unsorted'], h['unsorted'])
    check('...and the arrangement is saved under the phone\'s own key, never the browser\'s',
          g.js("!!localStorage.getItem('spaceCubeGroups.phone.v1') && !localStorage.getItem('spaceCubeGroups.v2')"))
    # Android's usage history: apps opened elsewhere become recent apps
    g.js("window.__phone.usage = true; window.__phone.recent = [{ pkg: 'com.example.maps', t: Date.now() + 1000 }]; window.setPaused(true); window.setPaused(false)")
    g.wait(800)
    check('an app opened outside Space Cube shows up as a recent app (usage history)', KEY('com.example.maps') in H(g)['recents'], H(g)['recents'])
    # the screen goes off, then the phone is unlocked (the app tells the page): the fly-in waits at its first frame, then plays
    g.js('window.onScreenOff()'); h = H(g)
    check('screen off: the fly-in waits at its first frame, and the app gets a picture of it',
          h['arrival'] == 0 and h['held'] and g.js("document.body.classList.contains('arriving')") and g.js('window.__phone.covers') >= 1, h)
    g.wait(700)
    check('...it stays there while the screen is off', H(g)['arrival'] == 0 and H(g)['held'])
    g.js('window.onUnlock()'); g.wait(300); a1 = H(g)['arrival']
    g.pg.wait_for_function('window.__homeDebug().arrival === 1', timeout=8000); g.wait(200); h = H(g)
    check('unlocked: the fly-in plays from where it waited to its end', 0 < a1 < 1 and h['arrival'] == 1 and not h['held']
          and not g.js("document.body.classList.contains('arriving')"), (a1, h['arrival']))
    # Home pressed while already home: everything closes
    search(g, 'map'); before = H(g)
    g.js('window.goHome()'); g.wait(600); h = H(g)
    check('Home closes everything (the search, the keyboard, a selection)', before['search'] and before['kbd']
          and not h['search'] and not h['kbd'] and h['selected'] is None, (before['search'], before['kbd'], h['search'], h['kbd']))
    # the system bars' sizes (the app sends them): the page lays itself out around them
    g.js('window.setInsets(30, 24)')
    check("the system bars' sizes reach the page", g.js("['--inset-top', '--inset-bottom'].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim())") == ['30px', '24px'])
done()
