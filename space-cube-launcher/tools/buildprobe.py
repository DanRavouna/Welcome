"""Proof that a refactor changed nothing that gets built: compares a commit (default HEAD) with the working files.
   python3 space-cube-launcher/tools/buildprobe.py [REV]
Each version is copied into a temporary folder (src, tools, the app's assets), tools/buildprobe.js is added to its src/game as
999-probe.js, it is built there (the repository's own page is never touched) and served, and the recorder builds every
arrival view and planet (about 1,660), whales, sparkles, ships, the Milky Way, the route dots, Settings (browser and phone)
and the calendar's views, with seeded random numbers and the clock fixed (the planets' places depend on the date). Then every
recording is compared. Per-frame code (flights, jumps, the frame loop) is not covered: that is the tests' job.
Needs: pip install playwright==1.63.0. Takes about 3 minutes."""
import functools, http.server, json, pathlib, shutil, subprocess, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; REPO = ROOT.parent
PARTS = ['src', 'tools', 'app/src/main/assets']
CLOCK = '2026-12-21T12:00:00Z'

def copy_rev(rev, dest):
    tar = subprocess.run(['git', '-C', str(REPO), 'archive', rev] + ['space-cube-launcher/' + p for p in PARTS], capture_output=True, check=True).stdout
    subprocess.run(['tar', '-x', '-C', str(dest), '--strip-components=1'], input=tar, check=True)

def copy_work(dest):
    for p in PARTS: shutil.copytree(ROOT / p, dest / p)

def record(copy):
    shutil.copy(HERE / 'buildprobe.js', copy / 'src/game/999-probe.js')
    r = subprocess.run([sys.executable, str(copy / 'tools/build.py')], capture_output=True, text=True)
    if r.returncode: sys.exit('build failed:\n' + r.stdout + r.stderr)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(copy / 'app/src/main/assets')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    res, errors = {}, []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 390, 'height': 800})
        pg.add_init_script(path=str(ROOT / 'tests/calsource.js'))
        pg.clock.set_fixed_time(CLOCK)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(url); pg.wait_for_function('window.__probe', timeout=60000); pg.wait_for_timeout(1500)
        res['sky'] = pg.evaluate('__probe.sky()')
        res['routes'] = pg.evaluate('__probe.routes()')
        places = [p for p in pg.evaluate('__probe.places()') if not p['id'].startswith(('pl:', 'star:'))]  # (markers inside a system)
        for p in places:
            res[p['id']] = pg.evaluate('([id, s]) => __probe.dest(id, null, s)', [p['id'], 7])
            for q in p['planets']:
                res[p['id'] + ' / ' + q] = pg.evaluate('([id, q, s]) => __probe.dest(id, q, s)', [p['id'], q, 11])
        for s in (1, 2, 3):
            res[f'whale {s}'] = pg.evaluate('s => __probe.whale(s)', s)
        res['ships 4'] = pg.evaluate('s => __probe.ships(s)', 4)
        res['sparks 6'] = pg.evaluate('s => __probe.sparks(s)', 6)
        res['settings (browser)'] = pg.evaluate('__probe.settings()')
        now = pg.evaluate('Date.now()')
        for view in ('month', 'week', 'year'):
            for dt in (0, -40 * 864e5, 400 * 864e5):
                res[f'calendar {view} {dt:+.0f}'] = pg.evaluate('([v, t]) => __probe.cal(v, t)', [view, now + dt])
        pg2 = b.new_page(viewport={'width': 390, 'height': 800})
        pg2.add_init_script(path=str(ROOT / 'tests/phonesource.js'))
        pg2.clock.set_fixed_time(CLOCK)
        pg2.on('pageerror', lambda e: errors.append('phone: ' + str(e)))
        pg2.goto(url); pg2.wait_for_function('window.__probe', timeout=60000); pg2.wait_for_timeout(1500)
        res['settings (phone)'] = pg2.evaluate('__probe.settings()')
        b.close()
    srv.shutdown()
    builds = sum(1 for k in res if k not in ('sky', 'routes') and not k.startswith(('whale', 'ships', 'sparks', 'settings', 'calendar')))
    failed = [k for k, v in res.items() if isinstance(v, str) and v.startswith('ERROR')]
    return res, errors, builds, failed

def first_diff(x, y, path=''):
    if isinstance(x, str) and isinstance(y, str) and x[:1] in '{[' and y[:1] in '{[':
        try: x, y = json.loads(x), json.loads(y)
        except ValueError: pass
    if type(x) != type(y): return f'{path}: {str(x)[:120]} != {str(y)[:120]}'
    if isinstance(x, dict):
        for k in sorted(set(x) | set(y)):
            if k not in x or k not in y: return f'{path}.{k}: only in one'
            d = first_diff(x[k], y[k], path + '.' + k)
            if d: return d
        return None
    if isinstance(x, list):
        if len(x) != len(y): return f'{path}: {len(x)} items != {len(y)}'
        for i, (p, q) in enumerate(zip(x, y)):
            d = first_diff(p, q, f'{path}[{i}]')
            if d: return d
        return None
    if isinstance(x, str) and x != y:                  # long text (Settings, the calendar): where it starts to differ, and how much
        i = next((n for n, (c, d) in enumerate(zip(x, y)) if c != d), min(len(x), len(y)))
        j = next((n for n, (c, d) in enumerate(zip(x[::-1], y[::-1])) if c != d), 0)
        return f'{path}: at {i}: ...{x[max(0, i - 50):len(x) - j][:160]!r} != ...{y[max(0, i - 50):len(y) - j][:160]!r}'
    return None if x == y else f'{path}: {str(x)[:160]} != {str(y)[:160]}'

if __name__ == '__main__':
    rev = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
    t0 = time.time()
    with tempfile.TemporaryDirectory() as tmp:
        a, b = pathlib.Path(tmp, 'rev'), pathlib.Path(tmp, 'work'); a.mkdir(); b.mkdir()
        copy_rev(rev, a); copy_work(b)
        ra, ea, na, fa = record(a); rb, eb, nb, fb = record(b)
    keys = sorted(set(ra) | set(rb)); diff = [k for k in keys if ra.get(k) != rb.get(k)]
    print(f'{rev} vs the working files: {len(keys)} recordings ({nb} arrival builds), identical {len(keys) - len(diff)}, different {len(diff)}'
          f' ({time.time() - t0:.0f} s)')
    for k in diff[:12]: print('  ', k, '->', first_diff(ra.get(k), rb.get(k)))
    if ea or eb or fa or fb: print('page errors:', ea[:3], eb[:3], '| builds that threw:', fa[:3], fb[:3])
    sys.exit(1 if diff or ea or eb or fb else 0)
