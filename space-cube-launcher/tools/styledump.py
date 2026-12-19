"""Proof for a style-only change: the final computed style of every element (and its ::before, ::after, ::placeholder) in 10 app
states (home, keyboard, music tray, calendar, weather, messages, Settings, favourite picker, drive buttons, star map), at 360x740,
390x800 and 412x915, with and without the system bars. Time is frozen, animations paused, the sky's tags left out.
  1. copy the built folder before the change:   cp -r space-cube-launcher/app/src/main/assets /tmp/before
  2. make the change, build, copy again:          cp -r space-cube-launcher/app/src/main/assets /tmp/after
  3. dump both (about 7 minutes each):            python3 space-cube-launcher/tools/styledump.py /tmp/before /tmp/before.json   (same for after)
  4. compare (with both folders, it also prints the differing properties of a few elements):
                                                  python3 space-cube-launcher/tools/styledump.py --diff /tmp/before.json /tmp/after.json /tmp/before /tmp/after
Expect noise only from: absolute picture addresses (each folder is served on its own port) and the star map's labels (they move between runs).
Used for screen 97 (saturn.css merged into the page's styles)."""
import datetime, functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
TESTS = pathlib.Path(__file__).resolve().parent.parent / 'tests'
STANDINS = ''.join((TESTS / f).read_text() for f in ('wxsource.js', 'calsource.js', 'mussource.js', 'msgsource.js'))
ARGS = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
SIZES = [(360, 740), (390, 800), (412, 915)]
INSETS = [(0, 0), (30, 24)]
DUMP_JS = r"""(only) => {
  document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
  const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
  const path = el => { const p = []; for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      p.unshift(e.id ? '#' + e.id : e.tagName.toLowerCase() + ':' + ([...e.parentElement.children].indexOf(e) + 1)); if (e.id) break; } return p.join('>'); };
  const str = cs => { let s = ''; for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('--')) continue; s += k + ':' + cs.getPropertyValue(k) + ';'; } return s; };
  const out = {};
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('#hud') || el.tagName === 'CANVAS' || el.tagName === 'SCRIPT') continue;
    const p = path(el);
    if (only && !only.includes(p)) continue;
    for (const pseudo of ['', '::before', '::after', ...(el.tagName === 'INPUT' ? ['::placeholder'] : [])]) {
      const s = str(getComputedStyle(el, pseudo || null));
      out[p + pseudo] = only ? s : h(s);
    }
  }
  return out;
}"""

def serve(folder):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(folder)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_address[1]}/index.html'

def pull(pg, sel, dy):
    b = pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", sel)
    pg.mouse.move(*b); pg.mouse.down()
    for k in range(1, 11): pg.mouse.move(b[0], b[1] + dy * k / 10); pg.wait_for_timeout(16)
    pg.mouse.up()

def tap_lcd(pg, fx):
    l, t, w, h = pg.evaluate("(() => { const r = document.querySelector('#clock .lcd').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    pg.mouse.click(l + w * fx, t + h / 2)

STATES = {
    'home':     lambda pg: None,
    'keyboard': lambda pg: pg.tap('#searchInput'),
    'tray':     lambda pg: pull(pg, '#clock .bezel', 360),
    'calendar': lambda pg: tap_lcd(pg, 0.5),
    'weather':  lambda pg: tap_lcd(pg, 0.12),
    'messages': lambda pg: pg.evaluate("document.getElementById('msgBadge').click()"),
    'settings': lambda pg: pg.click('#cfgBtn'),
    'picker':   lambda pg: (pg.mouse.move(*pg.evaluate("(() => { const r = document.querySelector('.egg[data-egg=\"0\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")), pg.mouse.down(), pg.wait_for_timeout(900), pg.mouse.up()),
    'drive':    lambda pg: pull(pg, '#console .deck', -72),
    'map':      lambda pg: pg.click('#mapBtn'),
}

def dump(folder, only=None, states=None):
    url = serve(folder); res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        for (w, hh) in SIZES:
            for ins in INSETS:
                for st in (states or STATES):
                    ctx = b.new_context(viewport={'width': w, 'height': hh}, has_touch=True)
                    ctx.add_init_script(STANDINS)
                    pg = ctx.new_page()
                    pg.clock.set_fixed_time(datetime.datetime(2026, 12, 18, 15, 21, 0))
                    pg.goto(url); pg.wait_for_timeout(2200)
                    pg.evaluate(f"window.setInsets({ins[0]}, {ins[1]})"); pg.wait_for_timeout(400)
                    STATES[st](pg); pg.wait_for_timeout(2600)
                    key = f'{st}@{w}x{hh}/{ins[0]}-{ins[1]}'
                    res[key] = pg.evaluate(DUMP_JS, (only or {}).get(key))
                    ctx.close()
                    print(key, len(res[key]), flush=True)
        b.close()
    return res

if __name__ == '__main__':
    if sys.argv[1] == '--diff':
        a, bb = json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
        bad = {k: sorted(set(a[k]) ^ set(bb[k]) | {e for e in a[k] if e in bb[k] and a[k][e] != bb[k][e]}) for k in a}
        bad = {k: v for k, v in bad.items() if v}
        print('states with differences:', len(bad), 'of', len(a))
        if bad and len(sys.argv) > 5:          # show the property differences for the first few elements
            only = {k: [e.split('::')[0] for e in v[:12]] for k, v in list(bad.items())[:4]}
            da, db = dump(sys.argv[4], only, sorted({k.split('@')[0] for k in only})), dump(sys.argv[5], only, sorted({k.split('@')[0] for k in only}))
            for k in only:
                if k not in da: continue
                for e in bad[k][:12]:
                    pa = dict(x.split(':', 1) for x in da[k].get(e, '').split(';') if ':' in x); pb = dict(x.split(':', 1) for x in db[k].get(e, '').split(';') if ':' in x)
                    diffs = {q: (pa.get(q), pb.get(q)) for q in set(pa) | set(pb) if pa.get(q) != pb.get(q)}
                    print(k, e, diffs)
        else:
            for k, v in list(bad.items())[:10]: print(k, v[:8])
    else:
        json.dump(dump(sys.argv[1]), open(sys.argv[2], 'w'))
