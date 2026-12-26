# The shelf page (root index.html): the cartridges, the bar, the keyboard, the record this device holds, and the link into Critter Roll.
# Runs WITHOUT the seed hook (run-tests.sh lists it): the shelf reads the game's local save to show a record, so it starts from a clean device.
import os, sys
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chk import check, done
from playwright.sync_api import sync_playwright
SHELF = 'file:///mnt/user-data/outputs/shelf.html'
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, want in [(1280, 800, 10), (390, 844, 3)]:
        pg = b.new_page(viewport={'width': w, 'height': h}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(SHELF); pg.wait_for_timeout(400)
        cols = pg.evaluate("getComputedStyle(document.getElementById('shelf')).gridTemplateColumns.split(' ').length")
        check('%dx%d: no page errors' % (w, h), not errs, errs)
        check('%dx%d: %d columns' % (w, h, want), cols == want, cols)
        check('%dx%d: no horizontal scroll' % (w, h), pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
        n = pg.evaluate('window.__shelf.games'); slots = pg.evaluate("document.querySelectorAll('.cart').length")
        check('%dx%d: five cartridges on the shelf' % (w, h), n == 5, n)
        check('%dx%d: shelf filled to %d slots' % (w, h, pg.evaluate('window.__shelf.slots')), slots == pg.evaluate('window.__shelf.slots'), slots)
        bar = pg.inner_text('#bar').split('\n')
        check('%dx%d: the bar names the first cartridge' % (w, h), bar[0].strip().upper() == '01 CRITTER ROLL', bar)
        check('%dx%d: no record on a clean device' % (w, h), pg.evaluate('window.__shelf.record()') == '-No record-', pg.evaluate('window.__shelf.record()'))
        pg.close()
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.goto(SHELF); pg.wait_for_timeout(300)
    # the record comes from the game's own local save
    pg.evaluate("localStorage.setItem('critter-roll:v2', JSON.stringify({caught:[{seed:1},{seed:2},{seed:3}],essence:0}))"); pg.reload(); pg.wait_for_timeout(300)
    check('a save with three critters shows as a record', pg.evaluate('window.__shelf.record()') == '3 kept', pg.evaluate('window.__shelf.record()'))
    pg.evaluate("localStorage.removeItem('critter-roll:v2')")
    # keyboard: the arrows select, Enter opens
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(100)
    check('ArrowRight focuses the second cartridge', pg.evaluate("document.activeElement && document.activeElement.id") == 'g2', pg.evaluate("document.activeElement && document.activeElement.id"))
    check('the second cartridge is Pendulum, opening its page', pg.evaluate("document.getElementById('g2').getAttribute('href')") == 'games/pendulum/index.html', pg.evaluate("document.getElementById('g2').getAttribute('href')"))
    pg.keyboard.press('ArrowRight')
    check('third cartridge is Stormwalker', pg.evaluate("document.activeElement.id === 'g3' && document.activeElement.getAttribute('href') === 'games/stormwalker/index.html'"))
    pg.keyboard.press('ArrowRight')
    check('fourth cartridge is Ivalice', pg.evaluate("document.activeElement.id === 'g4' && document.activeElement.getAttribute('href') === 'games/ivalice/index.html'"))
    pg.keyboard.press('ArrowRight')
    check('fifth cartridge is Apex Hop', pg.evaluate("document.activeElement.id === 'g5' && document.activeElement.getAttribute('href') === 'games/racing/index.html'"))
    pg.keyboard.press('ArrowLeft')
    pg.keyboard.press('ArrowLeft')
    pg.keyboard.press('ArrowLeft')
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(100)
    check('ArrowLeft goes back to the first cartridge', pg.evaluate("document.activeElement && document.activeElement.id") == 'g1', pg.evaluate("document.activeElement && document.activeElement.id"))
    # accessibility: axe finds nothing to report
    pg.add_script_tag(path='/tmp/node_modules/axe-core/axe.min.js'); pg.wait_for_timeout(200)
    v = pg.evaluate("axe.run(document, {runOnly: ['wcag2a', 'wcag2aa']}).then(r => r.violations.map(x => x.id + ':' + x.nodes.length))")
    check('axe: no violations', not v, v)
    # the cartridge opens the game at its new path, and the game shows its title screen (the lit window) with the vendored library beside it
    pg.keyboard.press('Enter'); pg.wait_for_url('**/games/critter-roll/index.html', timeout=5000); pg.wait_for_timeout(1500)
    check('Enter opens Critter Roll', pg.url.endswith('/games/critter-roll/index.html'), pg.url)
    check('the title screen shows the lit window', pg.evaluate("!document.getElementById('title').hidden && !!document.getElementById('title-light')"))
    check('the vendored Supabase library loads beside the game', pg.evaluate("!window.__supaFailed && typeof window.supabase !== 'undefined'"))
    # The sprite canvas and the audio fetches both require a same-origin HTTP page.
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1]))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    home = 'http://127.0.0.1:%d/' % server.server_port
    player = b.new_page(viewport={'width': 390, 'height': 844})
    player.route('https://**/*', lambda route: route.abort())
    faults = []
    player.on('pageerror', lambda error: faults.append(str(error)))
    player.goto(home)
    player.locator('#g4').press('Enter')
    player.wait_for_url('**/games/ivalice/index.html*')
    def ready():
        player.wait_for_function("document.getElementById('status').textContent === 'Ready'", timeout=10000)
    ready()
    check('Ivalice opens the forest loop', player.locator('#pieces').input_value() == 'the-trees-remember-me'
          and player.locator('#loop').get_attribute('aria-pressed') == 'true')
    check('mobile player fits', player.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    check('forest downloads', player.locator('#wavLink').is_visible() and player.locator('#originalFoot a').first.get_attribute('href').endswith('.mp3'))
    def restart_intro():
        player.locator('#forest3').click()
        player.wait_for_function("""() => {
            const t = Number(document.querySelector('#seek').value)
            return document.querySelector('#forest3').getAttribute('aria-pressed') === 'true'
                && document.querySelector('#status').textContent === 'Playing' && t > 0.1 && t < 2
        }""", timeout=10000)
        assert player.locator('#range').inner_text().startswith('0:00')
    restart_intro()
    assert player.url.endswith('#the-trees-remember-me-iii')
    player.locator('#forestCompare').click()
    restart_intro()  # already playing III inside the excerpt
    player.locator('#forestCompare').click()
    for button in ('#forest1', '#forest2'):
        player.locator(button).click()
        player.wait_for_function("document.querySelector('#status').textContent === 'Playing'", timeout=10000)
        assert player.locator(button).get_attribute('aria-pressed') == 'true'
        assert 22 <= float(player.locator('#seek').input_value()) <= 49
        suffix = {'#forest1': '', '#forest2': '-II'}[button]
        assert player.locator('#wavLink').get_attribute('download') == 'The-Trees-Remember-Me' + suffix + '.wav'
    restart_intro()  # switching from II with a middle loop
    assert player.locator('#wavLink').get_attribute('download') == 'The-Trees-Remember-Me-III.wav'
    player.locator('#forestCompare').click()
    player.locator('#forest1').click()
    player.wait_for_function("document.querySelector('#status').textContent === 'Playing'")
    player.locator('#play').click()
    restart_intro()  # switching from paused I
    player.locator('#pieces').select_option('contemplating-loneliness')
    ready()
    check('earlier recordings retained', player.locator('#versions button').count() == 17)
    player.locator('#pieces').select_option('tworldmap')
    ready()
    player.get_by_text('Hear these two', exact=True).click()
    player.wait_for_function("document.querySelector('#status').textContent === 'Playing'", timeout=5000)
    check('World Map pair plays', player.locator('#rows input[type=checkbox]:checked').count() == 2)
    player.locator('#studyNav a[href="studies.html"]').click()
    player.wait_for_url("**/games/ivalice/studies.html", wait_until="domcontentloaded")
    check('all score studies open', player.locator('article').count() == 40)
    check('player has no errors', not faults, faults)
    player.close()
    game = b.new_page()
    game.route('https://**/*', lambda route: route.abort())
    errors = []
    game.on('pageerror', lambda e: errors.append(str(e)))
    game.goto(home)
    game.locator('#g3').press('Enter')
    game.wait_for_url('**/games/stormwalker/index.html', timeout=5000)
    game.wait_for_function("typeof last === 'number' && last > 0", timeout=5000)
    check('Stormwalker starts', game.title() == 'Stormwalker · Sprint v52')
    game.keyboard.down('ArrowRight')
    game.wait_for_function("m === 1 && d === 2 && travel > 0", timeout=3000)
    game.keyboard.up('ArrowRight')
    game.keyboard.down('Shift')
    game.keyboard.down('ArrowUp')
    game.wait_for_function("m === 2 && d === 3 && travel > 1", timeout=3000)
    samples = game.evaluate("""() => new Promise(resolve => {
        const startTime = performance.now(), samples = [];
        function sample(t) {
            samples.push([t - startTime, frame, y]);
            if (t - startTime < 720) requestAnimationFrame(sample);
            else resolve(samples);
        }
        requestAnimationFrame(sample);
    })""")
    game.keyboard.up('ArrowUp')
    game.keyboard.up('Shift')
    game.wait_for_function('m === 0', timeout=3000)
    poses = [s for i, s in enumerate(samples) if not i or s[1] != samples[i-1][1]]
    print('Stormwalker sprint (ms, frame, y)', poses)
    check('sprint advances in sequence', len(poses) >= 6 and all(
        (b[1] - a[1]) % 6 == 1 for a, b in zip(poses, poses[1:])))
    check('sprint moves upward', samples[-1][2] < samples[0][2])
    check('no Stormwalker page errors', not errors, errors)
    server.shutdown()
    server.server_close()
    b.close()
done()
