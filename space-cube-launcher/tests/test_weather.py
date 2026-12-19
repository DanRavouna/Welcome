"""The weather in the clock (Dan, 2026-12-18: layout 1, the phone's location, a tap on it opens the week like the calendar, and the two
taps never overlap), against stand-ins for the app's location (tests/wxsource.js, which also answers the page's Open-Meteo call with a
real answer for Paris) and for the calendar and the music. Window moves are sampled over real time."""
import pathlib
from sc import Game, check, done
T = pathlib.Path(__file__).parent
WX, CAL, MUS = [(T / f).read_text() for f in ('wxsource.js', 'calsource.js', 'mussource.js')]
W = lambda g: g.js('window.__wxDebug()')
def lcd(g): return g.js("(() => { const r = document.querySelector('#clock .lcd').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
def tap_at(g, fx):                                 # a tap on the clock's screen, fx = fraction of its width from the left
    l, t, w, h = lcd(g); g.pg.mouse.click(l + w * fx, t + h / 2)
def time_x(g): return g.js("(() => { const r = document.querySelector('#clock .time').getBoundingClientRect(); return r.left + r.width / 2; })()")
def frames(g, ms=2600):                            # what the window shows, sampled over real time
    g.js("window.__wl=[];window.__w0=performance.now();(function f(){window.__wl.push(window.__wxDebug().holo);if(performance.now()-window.__w0<%d)requestAnimationFrame(f)})()" % ms)
    g.wait(ms + 200); return g.js('window.__wl')

with Game(init=WX + CAL + MUS) as g:
    g.wait(500); w = W(g); st = g.js('window.__wxState')
    check('the weather shows in the clock: its icon and the temperature, in place of TIME', w['shown'] and w['label'] == '10°' and g.js("!!document.querySelector('#clock .lbl svg')"), w)
    check('...fetched once, from Open-Meteo, for the place rounded to 2 decimals', st['fetches'] == 1 and 'api.open-meteo.com/v1/forecast?latitude=48.85&longitude=2.35&' in st['lastUrl'], st['lastUrl'])
    x1 = time_x(g)
    # tap the weather's part: the week, never the calendar
    tap_at(g, 0.12); fr = frames(g)
    check('a tap on the weather opens the week, never the calendar', fr[-1] == 'weather' and 'calendar' not in fr, sorted(set(map(str, fr))))
    rows = g.js("[...document.querySelectorAll('#wxDays .wxDay')].map(r => r.innerText.replace(/\\s+/g, ' '))")
    check('...seven days, today first, each with its high, low and chance of rain', len(rows) == 7 and rows[0].startswith('TODAY') and '11° 9°' in rows[0] and 'RAIN 20%' in rows[0], rows)
    check('...credited, with a link, as the licence asks', g.js("document.getElementById('wxLink').href") == 'https://open-meteo.com/' and 'Open-Meteo.com' in g.js("document.getElementById('wxLink').textContent"))
    tap_at(g, 0.12); fr = frames(g, 1600); check('...a second tap there closes it', fr[-1] is None and 'calendar' not in fr, fr[-1])
    # the rest of the clock: the calendar, never the week
    for fx in (0.5, 0.85):
        tap_at(g, fx); fr = frames(g)
        check(f'a tap at {int(fx * 100)}% of the clock opens the calendar, never the week', fr[-1] == 'calendar' and 'weather' not in fr, sorted(set(map(str, fr))))
        tap_at(g, fx); g.wait(1600)
    # each replaces the other
    tap_at(g, 0.5); g.wait(1800); tap_at(g, 0.12); fr = frames(g, 3200)
    check('calendar open, tap the weather: the calendar closes and the week opens', fr[-1] == 'weather', sorted(set(map(str, fr))))
    tap_at(g, 0.5); fr = frames(g, 3200)
    check('week open, tap the time: the week closes and the calendar opens', fr[-1] == 'calendar', sorted(set(map(str, fr))))
    tap_at(g, 0.5); g.wait(1600)
    # the music tray open: a tap on the weather folds it all the way up and opens the week
    b = g.js("(() => { const r = document.querySelector('#clock .bezel').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    g.pg.mouse.move(*b); g.pg.mouse.down()
    for k in range(1, 11): g.pg.mouse.move(b[0], b[1] + 36 * k); g.wait(16)
    g.pg.mouse.up(); g.wait(900)
    check('(the music tray is open)', g.js('window.__musHeight()') > 200 and W(g)['holo'] is None, g.js('window.__musHeight()'))
    tap_at(g, 0.12); g.wait(2400)
    check('tray open, tap the weather: the tray folds all the way up and the week opens', g.js('window.__musHeight()') < 1 and W(g)['holo'] == 'weather', (g.js('window.__musHeight()'), W(g)['holo']))
    tap_at(g, 0.12); g.wait(1600)
    # a pull that starts on the weather opens the music, not the week
    l, t, wd, h = lcd(g); x, y = l + wd * 0.12, t + h / 2
    g.pg.mouse.move(x, y); g.pg.mouse.down()
    for k in range(1, 11): g.pg.mouse.move(x, y + 36 * k); g.wait(16)
    g.pg.mouse.up(); g.wait(900)
    check('a pull that starts on the weather opens the music, not the week', g.js('window.__musHeight()') > 200 and W(g)['holo'] is None, (g.js('window.__musHeight()'), W(g)['holo']))
    g.js('window.handleBack()'); g.wait(700)
    # the time stays where it is, whatever the label holds
    g.js("window.__wxState.temp = -12.4"); g.js("window.wxRefresh(true)"); g.wait(400)
    x2 = time_x(g)
    check('-12°: the minus shows, the time does not move', W(g)['label'] == '-12°' and abs(x2 - x1) < 1, (W(g)['label'], x1, x2))
    g.js("window.__wxState.temp = -0.3"); g.js("window.wxRefresh(true)"); g.wait(400)
    check('never "-0°"', W(g)['label'] == '0°', W(g)['label'])
    # a reload keeps the reading and does not fetch again within 30 minutes; offline keeps the last reading
    g.reload(); g.wait(500)
    check('a reload shows the last reading without fetching again', W(g)['shown'] and g.js('window.__wxState.fetches') == 0, (W(g), g.js('window.__wxState.fetches')))
    g.js("window.__wxState.fail = true"); g.js("window.wxRefresh(true)"); g.wait(400)
    check('offline: the last reading stays', W(g)['shown'] and W(g)['label'] == '0°', W(g))
    # 3 hours without a new reading: TIME again, and the whole clock opens the calendar
    g.js("(() => { const k = 'spaceCube.weather.v1', w = JSON.parse(localStorage.getItem(k)); w.at -= 3.1 * 3600e3; localStorage.setItem(k, JSON.stringify(w)); })()")
    g.js("localStorage.setItem('test.wxFail', '1')"); g.reload(); g.wait(400)
    check('after 3 hours without a reading: TIME again', not W(g)['shown'] and W(g)['label'] == 'TIME', W(g))
    tap_at(g, 0.12); fr = frames(g)
    check('...and the left of the clock opens the calendar', fr[-1] == 'calendar' and 'weather' not in fr, sorted(set(map(str, fr))))
    check('the time sits where it did with the weather', abs(time_x(g) - x1) < 1, (time_x(g), x1))

# first start without location access: Android is asked once, never again
with Game(init='window.__wxNoAccess = 1;' + WX) as g:
    g.wait(500)
    check('no location access: Android is asked once at start', g.js('window.__wxState.asked') == 1, g.js('window.__wxState.asked'))
    g.reload(); g.js("window.__wxState.access = false"); g.wait(300)
    check('...and not again on the next start', g.js('window.__wxState.asked') == 0, g.js('window.__wxState.asked'))

# an app without the weather (1.16 and older): TIME, no error, the whole clock opens the calendar
with Game(init=CAL) as g:
    g.wait(500)
    check('an older app: TIME stays, nothing breaks', W(g)['label'] == 'TIME' and not W(g)['shown'], W(g))
done()
