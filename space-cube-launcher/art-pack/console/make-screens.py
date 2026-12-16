# Remakes screens/ from the current build: python3 space-cube-launcher/art-pack/console/make-screens.py
# (then delete 03b/03c if produced; copy app/src/main/assets into live/ for a fresh live page)
import sys, os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; TESTS = HERE.parents[1] / 'tests'
sys.path.insert(0, str(TESTS)); os.chdir(TESTS)
from playwright.sync_api import sync_playwright
from sc import PAGE, ARGS
OUT = str(HERE / 'screens') + '/'
MSG = open('msgsource.js').read(); MUS = open('mussource.js').read(); CAL = open('calsource.js').read()
def page(pw, w=390, h=800, dpr=3, init=''):
    b = pw.chromium.launch(args=ARGS); ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
    if init: ctx.add_init_script(init)
    pg = ctx.new_page(); pg.goto(PAGE); pg.wait_for_timeout(1500); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(4500)
    return b, pg
def shot(pg, name, crop=False):
    if crop:
        h = pg.evaluate('innerHeight'); w = pg.evaluate('innerWidth')
        pg.screenshot(path=OUT + name, clip={'x': 0, 'y': h - 260, 'width': w, 'height': 260})
    else: pg.screenshot(path=OUT + name)
with sync_playwright() as pw:
    b, pg = page(pw)
    shot(pg, '01-home-full.png'); shot(pg, '02-console-closeup.png', True)
    # arrival fly-in, sampled over time
    pg.evaluate("document.body.classList.add('arriving')"); pg.wait_for_timeout(200); shot(pg, '03a-arrival-start.png')
    pg.evaluate("document.body.classList.remove('arriving')")
    pg.wait_for_timeout(1500); shot(pg, '03d-arrival-1500ms.png')
    pg.wait_for_timeout(800)
    # egg pressed
    pg.evaluate("document.querySelector('#console .egg').classList.add('press')"); pg.wait_for_timeout(200); shot(pg, '04-egg-pressed-closeup.png', True)
    pg.evaluate("document.querySelector('#console .egg').classList.remove('press')")
    pg.evaluate("document.querySelectorAll('#console .egg').forEach(e => e.classList.add('target'))"); pg.wait_for_timeout(400); shot(pg, '05-eggs-drop-target-closeup.png', True)
    pg.evaluate("document.querySelectorAll('#console .egg').forEach(e => e.classList.remove('target'))")
    # search: keyboard up, console lifted, results
    pg.click('#searchInput'); pg.wait_for_timeout(500); shot(pg, '06-search-keyboard-up.png')
    for k in 'ca':
        pg.evaluate("k => [...document.querySelectorAll('#kbd button')].find(b => b.dataset.k === k && b.offsetParent).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))", k)
    pg.wait_for_timeout(1200); shot(pg, '07-search-typing-results.png')
    pg.evaluate("document.getElementById('searchInput').value=''; document.getElementById('searchInput').dispatchEvent(new Event('input'))")
    pg.evaluate("[...document.querySelectorAll('#kbd button')].find(b => b.dataset.k === 'hide' && b.offsetParent).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); pg.wait_for_timeout(800)
    # drive buttons pulled out of the deck
    x, y = pg.evaluate("[innerWidth / 2, innerHeight - 25]"); pg.mouse.move(x, y); pg.mouse.down()
    for k in range(1, 7): pg.mouse.move(x, y - 12 * k); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(700); shot(pg, '08-drive-buttons-pulled-out.png')
    pg.mouse.move(x, y); pg.mouse.down()
    for k in range(1, 7): pg.mouse.move(x, y + 12 * k); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(700)
    # favourite picker (long-press an egg)
    pg.evaluate("document.querySelector('#console .egg').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 50, clientY: 720 }))"); pg.wait_for_timeout(900)
    pg.evaluate("document.querySelector('#console .egg').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 50, clientY: 720 }))"); pg.wait_for_timeout(500)
    shot(pg, '09-egg-long-press-picker.png')
    b.close()
    # other scenes behind the console
    for place, planet, name in (('sol', 'JUPITER', '10-at-jupiter.png'), ('m42', None, '11-at-orion-nebula.png')):
        b, pg = page(pw); pg.evaluate('([a, b]) => window.SpaceJump(a, b)', [place, planet]); pg.wait_for_timeout(9000); shot(pg, name); b.close()
    # the rest of the chrome, for style consistency: calendar window, CD tray, messages badge + window
    b, pg = page(pw, init=CAL + MUS + MSG)
    shot(pg, '12-top-clock-and-badge.png')
    pg.click('#clock', force=True); pg.wait_for_timeout(2200); shot(pg, '13-calendar-window.png'); pg.click('#clock', force=True); pg.wait_for_timeout(2200)
    pg.evaluate("document.getElementById('msgBadge').click()"); pg.wait_for_timeout(2200); shot(pg, '14-messages-window.png'); pg.evaluate("document.getElementById('msgClose').click()"); pg.wait_for_timeout(2200)
    pg.evaluate("document.getElementById('cfgBtn').click()"); pg.wait_for_timeout(900); shot(pg, '15-settings.png'); b.close()
    # other phone sizes
    for w, h in ((360, 740), (412, 915)):
        b, pg = page(pw, w, h); shot(pg, f'16-home-{w}x{h}.png'); b.close()
