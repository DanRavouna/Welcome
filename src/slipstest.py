from cr_scenarios import Scenarios
# UI rework phase 6 (docs/ui-review/07-build-plan.md): toasts become slips and object lines.
# Meaning: the world speaks where things are; the screen only holds what has no place.
# A sign's words float over the sign (a line), not in a box; news with no place is a small paper slip under the place sign, held while a page is open.
# Logged OVER REAL TIME: the line fades in, rises a little, holds and goes; walking away ends it early; the slip's time stops while a page is open.
from playwright.sync_api import sync_playwright
from chk import check, done
import math
ck = lambda name, cond, detail='': check(name, cond, '' if cond else detail)
errs = []

scenario = Scenarios(
    sign=(),
    notice=(),
    rewards=(),
)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,settings:Object.assign({},APP.game.state.settings,{arpg:true,follow:true,weather:false,ambient:false,calm:false})}); document.getElementById('tip')&&(document.getElementById('tip').hidden=true)")
    def finish():
        for _ in range(40):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false); APP.toast('')"); pg.wait_for_timeout(200)
    if scenario('sign'):
        # 1. a sign: its words float over it
        sg = pg.evaluate("(()=>{const s=WORLD.map.signs[0]; WORLD.setPos((s.x+0.5)*32,(s.y+1.4)*32); return s})()"); pg.wait_for_timeout(300)
        pg.evaluate("""()=>{window.__ln=[];const t0=performance.now();const tick=()=>{const l=WORLD.lineNow(); window.__ln.push([Math.round(performance.now()-t0), l?l.text:null]); if(performance.now()-t0<6500) requestAnimationFrame(tick);}; requestAnimationFrame(tick);}""")
        pg.click('#act'); pg.wait_for_timeout(250)
        ln = pg.evaluate("WORLD.lineNow()"); slip = pg.evaluate("!document.getElementById('toast').hidden")
        ck("the sign's words float over the sign", ln and ln['text'] == sg['text'] and abs(ln['x'] - (sg['x'] + 0.5) * 32) < 1 and abs(ln['y'] - sg['y'] * 32) < 1, [ln, sg])
        ck('no slip or box opens for it', not slip)
        ck('the last thing said is the sign’s words (WORLD.lastSay)', pg.evaluate("WORLD.lastSay()") == sg['text'])
        pg.wait_for_timeout(120)
        ck('screen readers hear it', pg.evaluate("document.getElementById('sr-live').textContent") == sg['text'], pg.evaluate("document.getElementById('sr-live').textContent"))
        pg.wait_for_timeout(6400)
        L = pg.evaluate("window.__ln"); on = [r[0] for r in L if r[1]]
        dur = min(6000, 2400 + 45 * len(sg['text']))
        ck('the line stays while it is read, then goes (gone %.1f to %.1f s after it came)' % ((dur + 300) / 1000, (dur + 800) / 1000), on and dur + 300 <= on[-1] - on[0] <= dur + 800, [on[:1], on[-1:], dur])
        ck('it never blinks out and back while shown', all(L[i][1] for i in range(len(L)) if on and on[0] <= L[i][0] <= on[-1]))
        # 2. walking away ends it early
        pg.click('#act'); pg.wait_for_timeout(300)
        t0 = pg.evaluate("performance.now()"); pg.evaluate("(()=>{const s=WORLD.map.signs[0]; WORLD.setPos((s.x+0.5)*32+9*32,(s.y+1.4)*32)})()")
        for _ in range(40):
            if not pg.evaluate("WORLD.lineNow()"): break
            pg.wait_for_timeout(50)
        gone = pg.evaluate("performance.now()") - t0
        ck('walk away from it and the line goes early (within 1.2 s)', gone < 1200, round(gone))
    if scenario('notice'):
        # 3. news with no place: a slip under the place sign
        pg.evaluate("APP.toast('A slip of news.')"); pg.wait_for_timeout(100)
        r = pg.evaluate("(()=>{const a=document.getElementById('plank').getBoundingClientRect(), t=document.getElementById('toast').getBoundingClientRect(); return {pl:a.left, pb:a.bottom, tl:t.left, tt:t.top, tw:t.width, shown:!document.getElementById('toast').hidden, txt:document.getElementById('toast').textContent}})()")
        ck('news with no place is a slip just under the place sign, on its left edge', r['shown'] and r['txt'] == 'A slip of news.' and 0 <= r['tt'] - r['pb'] <= 24 and abs(r['tl'] - r['pl']) <= 4 and r['tw'] <= 260, r)
        # 4. held while a page is open (real time): open the menu at once for 5 s; the slip is still there after, and goes about 3.8 s later
        pg.evaluate("APP.toast('Held news.')"); pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(5000)
        pg.evaluate("APP.closeMenu()"); t1 = pg.evaluate("performance.now()")
        still = pg.evaluate("!document.getElementById('toast').hidden && document.getElementById('toast').textContent")
        ck('a page open for 5 s does not use up the slip’s time', still == 'Held news.', still)
        for _ in range(80):
            if pg.evaluate("document.getElementById('toast').hidden"): break
            pg.wait_for_timeout(100)
        left = pg.evaluate("performance.now()") - t1
        ck('after the page closes it stays its time (3.2 to 4.4 s), then goes', 3200 <= left <= 4400, round(left))
    if scenario('rewards'):
        # 5. no floating rewards at a kill (the level and the critter are news; essence is not)
        src = pg.evaluate("document.documentElement.outerHTML")
        ck('no "+N essence" or "trainer XP" floats are made at kills', "' essence', '#C9A8FF'" not in src and "' trainer XP'" not in src)
    ck('no page errors', not errs, errs[:3])
    b.close()
scenario.finish()
done()
