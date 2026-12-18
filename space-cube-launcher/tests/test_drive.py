"""Driving the ship: the throttle (a slider that stays where you leave it, up to 10x the old top speed), shooting ships (3 hits and they break apart), the fire button and its reticle, gyro steering while driving. Sampled over real time."""
import math
from sc import Game, check, done
DD = lambda g: g.js('window.__driveDebug()')
def pull(g, up=True):                              # a drag on the console's deck, up (the buttons come out) or down (they go back)
    x, y = g.js("[innerWidth / 2, innerHeight - 25]")
    g.pg.mouse.move(x, y); g.pg.mouse.down()
    for k in range(1, 7): g.pg.mouse.move(x, y + (-12 if up else 12) * k); g.wait(16)
    g.pg.mouse.up(); g.wait(400)
def out(g):
    if g.js('window.__driveDebug()')['tucked']: pull(g)
def press(g, sel):
    out(g)
    b = g.js(f"(() => {{ const r = document.querySelector('{sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }})()")
    g.pg.mouse.move(*b); g.pg.mouse.down(); return b
def throttle(g, v):                                 # drag the throttle's knob from STOP to v (0..1) and let go
    out(g)
    r = g.js("(() => { const r = document.getElementById('drivePedal').getBoundingClientRect(); return [r.x + r.width / 2, r.bottom, r.height]; })()")
    x, y0, h = r[0], r[1] - 29, r[2] - 58                # vertical: STOP at the bottom
    g.pg.mouse.move(x, y0); g.pg.mouse.down()
    for k in range(1, 9): g.pg.mouse.move(x, y0 - h * v * k / 8); g.wait(16)
    g.pg.mouse.up()
def gyro(g, alpha=0, beta=0, gamma=0, ms=500):    # devicemotion events every 16 ms, as a phone sends them
    g.pg.evaluate("""([a, b, c, ms]) => new Promise(res => { const t0 = performance.now(); const iv = setInterval(() => {
      window.dispatchEvent(new DeviceMotionEvent('devicemotion', { rotationRate: { alpha: a, beta: b, gamma: c }, interval: 16 }));
      if (performance.now() - t0 > ms) { clearInterval(iv); res(); } }, 16); })""", [alpha, beta, gamma, ms])
with Game() as g:
    g.fresh(); g.wait(1500)
    d = DD(g); check('home: the throttle and fire buttons are tucked in the console, nothing is driving', d['tucked'] and not d['driving'] and not d['listening'] and d['read'] == 'STOP', d)
    vis = lambda: g.js("(() => { const r = document.getElementById('driveFire').getBoundingClientRect(), c = document.getElementById('console').getBoundingClientRect(); return [+getComputedStyle(document.getElementById('driveFire')).opacity, r.bottom <= c.top]; })()")
    check('...and not seen', vis()[0] < 0.05, vis())
    pull(g); g.wait(300); check('pull up from the console: they come out, above it', not DD(g)['tucked'] and vis()[0] > 0.95 and vis()[1], vis())
    pull(g, False); g.wait(300); check('pull down: they go back', DD(g)['tucked'] and vis()[0] < 0.05, vis())
    pull(g); g.wait(10800); check('out but unused for 10 s: they go back by themselves', DD(g)['tucked'], DD(g)['tucked'])
    empty = g.js("document.getElementById('recentEmpty').innerText.trim()")
    check('no line of text on the empty home screen', 'SEARCH' not in empty, empty)
    q0 = DD(g)['q']; gyro(g, beta=-90, ms=400); q1 = DD(g)['q']
    check('untouched: turning the phone does nothing (the gyro is not even listened to)', max(abs(a - b) for a, b in zip(q0, q1)) < 0.01 and not DD(g)['listening'], (q0, q1))
    # the throttle, over real time, facing the planet
    g.js("window.__face('body')"); g.wait(300)
    d0 = DD(g)['bodyDist']; throttle(g, 0.1); samples = []
    d = DD(g); check('drag the throttle to the first tick and let go: it stays there (x1.0, the old top speed)', abs(d['lev'] - 0.1) < 0.02 and d['read'] in ('×0.9', '×1.0', '×1.1'), (d['lev'], d['read']))
    for i in range(15): g.wait(200); samples.append(DD(g)['bodyDist'])
    check('...the ship flies forward on its own, closer and closer, smoothly', samples[-1] < d0 * 0.9 and all(b <= a + 1e-6 for a, b in zip(samples, samples[1:])), [round(s, 2) for s in [d0] + samples])
    d = DD(g); base = min(2000, max(0.15, 0.45 * d['near']))
    check('...at the old top speed (speed = 10 x throttle x the old formula)', abs(d['spd'] / base - 10 * d['thr']) < 0.05 and 0.8 < d['spd'] / base < 1.2, (d['spd'], base, d['thr']))
    check('...the dots speed up and the gyro listens', DD(g)['navWarp'] > 2 and DD(g)['listening'], DD(g))
    throttle(g, 1); g.wait(1500); d = DD(g); base = min(2000, max(0.15, 0.45 * d['near']))
    check('throttle to the end: 10x the old top speed', d['read'] == '×10.0' and 9.5 < d['spd'] / base <= 10.01, (d['read'], d['spd'] / base))
    for i in range(28): g.wait(1000)            # 30 s in all at full throttle, straight at the planet
    dmin = DD(g)['bodyDist']
    check('30 s at full throttle straight at the planet: it never gets inside it', dmin > 0, dmin)
    g.js("window.__shipAhead(60)"); t0 = g.js('window.__shipsDebug()')['testDist'][0]; g.wait(1500); t1 = g.js('window.__shipsDebug()')['testDist']
    check('...while the throttle is on you gain on a ship ahead (it comes closer)', t1 and t1[0] < t0 - 10, (t0, t1))
    n = []
    for i in range(10): g.wait(1000); n.append(g.js('window.__shipsDebug()')['ships'])
    check('...and ships keep coming while you drive (at full throttle)', max(n) >= 3 and sum(n) / len(n) >= 1.5, n)
    g.js("window.__clearTestShips()")
    throttle(g, 0); g.wait(1500); d = DD(g)
    check('throttle back to STOP: the ship stops, the dots calm down', d['read'] == 'STOP' and d['thr'] == 0 and d['navWarp'] == 1 and not d['owning'], d)
    # gyro while driving: a turn in the camera's frame; and a yaw while looking 80 deg up stays a yaw
    dot = lambda a, b: sum(x * y for x, y in zip(a, b))
    cross = lambda a, b: [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    f0, u0 = DD(g)['fwd'], DD(g)['up']; right0 = cross(f0, u0); gyro(g, beta=-90, ms=500); f1 = DD(g)['fwd']
    check('turning the phone right (negative beta, as Dan\'s phone sends it) turns the view right', dot(f1, right0) > 0.3, dot(f1, right0))
    f2, u2 = DD(g)['fwd'], DD(g)['up']; gyro(g, alpha=60, ms=300); f3 = DD(g)['fwd']
    check('a positive alpha (tilting up, as Dan\'s phone sends it) turns the view up, not round', dot(f3, u2) > 0.2 and abs(dot(DD(g)['up'], cross(f2, u2))) < 0.05, (dot(f3, u2), dot(DD(g)['up'], cross(f2, u2))))
    gyro(g, alpha=-60, ms=300)
    ang = math.degrees(math.acos(max(-1, min(1, sum(a * b for a, b in zip(f0, f1))))))
    check('driving: turning the phone turns the view (about 45 deg for 90 deg/s over half a second)', 30 < ang < 60, ang)
    gyro(g, alpha=160, ms=500); up = DD(g)['up']
    fa = DD(g)['fwd']; gyro(g, beta=-90, ms=500); fb = DD(g)['fwd']
    elev = lambda f: math.degrees(math.asin(max(-1, min(1, sum(a * b for a, b in zip(f, up))))))
    check('...a turn while looking up stays a turn around your own up (no swirl)', abs(elev(fa)) < 3 and abs(elev(fb)) < 3, (elev(fa), elev(fb)))
    # fire and reticle
    check('no reticle before shooting', not DD(g)['reticle'])
    b0 = DD(g)['bolts']; press(g, '#driveFire'); g.wait(80); g.pg.mouse.up(); g.wait(100)
    check('tap FIRE: twin lasers fly and the reticle shows', DD(g)['shots'] == 1 and DD(g)['bolts'] >= b0 + 2 and DD(g)['reticle'], DD(g))
    # one shot while the phone turns: both lasers end in the reticle's centre (sampled over real time)
    g.wait(1200); press(g, '#driveFire'); g.wait(30); g.pg.mouse.up()
    s = g.pg.evaluate("""() => new Promise(res => { const out = [], q0 = window.__driveDebug().q, t0 = performance.now(); const iv = setInterval(() => {
      window.dispatchEvent(new DeviceMotionEvent('devicemotion', { rotationRate: { alpha: 40, beta: -60, gamma: 30 }, interval: 16 }));
      const d = window.__driveDebug(); if (d.aim.length) out.push(d.aim);
      if (performance.now() - t0 > 1000) { clearInterval(iv); res({ out, turned: Math.max(...q0.map((v, i) => Math.abs(v - d.q[i]))) }); } }, 16); })""")
    cx, cy = g.js('[innerWidth / 2, innerHeight / 2]')
    off = [max(math.hypot(x - cx, y - cy) for x, y in a) for a in s['out']]
    check('a shot while the phone turns: the view turned, and both lasers close in on the reticle and end in its centre (within 4 px)',
          s['turned'] > 0.02 and len(off) > 10 and off[-1] < 4 and off[-1] < off[0] / 10, (round(s['turned'], 3), [round(o) for o in off[::6]], round(off[-1], 1)))
    press(g, '#driveFire'); g.wait(700); g.pg.mouse.up()
    check('hold FIRE: it keeps firing', DD(g)['shots'] >= 5, DD(g)['shots'])
    g.wait(6000); press(g, '#driveFire'); g.wait(60); g.pg.mouse.up(); g.wait(6000)
    check('another shot restarts the 10 s', DD(g)['reticle'])
    g.wait(4600); check('10 s after the last shot the reticle is gone', not DD(g)['reticle'])
    g.wait(500); check('...and driving ends: the gyro is no longer listened to', not DD(g)['listening'] and not DD(g)['driving'], DD(g))
    # shooting a ship: two bolts per pull count as one hit; 3 hits and it breaks into pieces that fly apart, then fade
    g.js("window.__shipAhead(30)"); SD = lambda: g.js('window.__shipsDebug()')
    k0 = SD()['kills']
    for n in (1, 2):
        press(g, '#driveFire'); g.wait(30); g.pg.mouse.up(); g.wait(900)
        check(f'shot {n} at a ship on the reticle: it counts {n} hit(s), the ship is still there', SD()['test'] == [n], SD())
    press(g, '#driveFire'); g.wait(30); g.pg.mouse.up(); g.wait(700); s1 = SD()
    check('third hit: the ship is gone and its pieces are flying', s1['test'] == [] and s1['kills'] == k0 + 1 and s1['debris'] == 1, s1)
    g.wait(500); s2 = SD()
    check('...the pieces spread further apart over time', s2['debris'] == 1 and s2['spread'][0] > s1['spread'][0] * 1.2, (s1['spread'], s2['spread']))
    g.wait(1500); s3 = SD(); check('...all still there 2.7 s after the blast (each flies 3-5 s before it goes)', s3['debris'] == 1 and s3['debris'] == 1 and s3['left'][0] > 0 and s3['left'] == s1['left'], (s1['left'], s3['left']))
    g.wait(2300); s4 = SD(); check('...then they go one by one, not all at once', s4['debris'] == 1 and 0 < s4['left'][0] < s1['left'][0], s4['left'])
    g.wait(2200); check('...and are all gone about 6 s after the blast', SD()['debris'] == 0, SD())
    # everything else still works after driving
    throttle(g, 0.5); g.fly('TITAN'); g.wait(2000)
    check('a flight with the throttle on: it goes back to STOP, you arrive and stay', g.js('window.__navDebug()')['target'] == 'TITAN' and DD(g)['read'] == 'STOP', (g.js('window.__navDebug()')['target'], DD(g)['read']))
    g.js("window.__deepGo('pl:JUPITER')"); g.wait_warp(); check('...a warp still works', g.where() == ('sol', 'JUPITER'))
    g.reload(); check('...and a reload', g.where() == ('sol', 'JUPITER'))
    # no gyro events at all (as here): after 2 s of driving a note says so
    throttle(g, 0.3); g.wait(2600); n = DD(g)['gyroNote']; throttle(g, 0)
    check('no gyro signal: after 2 s of driving a note says so', n)
    # a far planet: from Saturn, aim near Jupiter and drive: its tag counts down, you fly straight at it and end up at Jupiter
    g.js("window.__deepGo('pl:SATURN')"); g.wait_warp(); g.js("window.__face('JUPITER')"); g.wait(500)
    tag = lambda: g.js("[...document.querySelectorAll('text')].map(t => t.textContent).find(t => t.startsWith('JUPITER')) || ''")
    tags = [tag()]; throttle(g, 0.1); arrived = None
    for i in range(40):
        g.wait(1000); tags.append(tag())
        if g.where() == ('sol', 'JUPITER'): arrived = i + 1; break
    au = [float(t.split()[-2]) for t in tags if t.endswith('AU')]
    check('driving at x1 toward Jupiter from Saturn: its distance on the tag counts down', len(au) >= 3 and all(b <= a for a, b in zip(au, au[1:])) and au[-1] < au[0] / 3, tags)
    check('...and you arrive at Jupiter (about 17 s at x1)', arrived is not None and arrived < 30, arrived)
    g.wait(1000); d = DD(g); throttle(g, 0)
    check('...Jupiter is there, ahead, at a real distance, and you keep flying toward it', d['bodyDist'] is not None and d['bodyDist'] > 0 and d['far'] is None, d['bodyDist'])
    g.reload(); check('...a reload keeps you at Jupiter', g.where() == ('sol', 'JUPITER'))

# An egg tap (Dan, 2026-12-18): the egg's own cube (drawn by the page, in real perspective) leaves the well where it is, at its size, and comes
# straight at you until it covers the screen; the app opens behind it; Back flies it home. Sampled over real time.
with Game(touch=True) as g:
    r = g.js("(() => { const b = document.querySelector('.egg[data-egg=\"0\"] .float').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()")
    g.js("window.__T0=performance.now();window.__log=[];(function f(){const e=window.__eggFlyDebug();let m=null;if(e){const b=document.querySelector('#eggFly .pos').getBoundingClientRect();m=[b.left+b.width/2,b.top+b.height/2]}window.__log.push([performance.now()-window.__T0,e,m]);if(performance.now()-window.__T0<6000)requestAnimationFrame(f)})()")
    g.pg.tap('.egg[data-egg="0"]'); g.wait(1600)
    check('...its twin among the home cubes does not spin or grow (Dan, 2026-12-18)', g.js("window.__eggTwin()") == [False, False], g.js("window.__eggTwin()"))
    check('...no system tap square: the page turns the tap highlight off', g.js("getComputedStyle(document.querySelector('.egg')).webkitTapHighlightColor") == 'rgba(0, 0, 0, 0)', g.js("getComputedStyle(document.querySelector('.egg')).webkitTapHighlightColor"))
    shown = g.js("getComputedStyle(document.getElementById('appScreen')).opacity") == '1'
    g.pg.click('#backBtn'); g.wait(1800)
    log = g.js('window.__log'); fl = [(e, m) for _, e, m in log if e]
    W, H = g.js('[innerWidth, innerHeight]')
    check('an egg tap flies the egg\'s cube; the egg is empty meanwhile', fl and all(e['shown'] and e['well'] == 'hidden' for e, _ in fl), len(fl))
    check('...it starts at the egg\'s size', fl and abs(fl[0][0]['px'] - fl[0][0]['face']) / fl[0][0]['face'] < 0.15, fl[0][0] if fl else None)
    near = [m for e, m in fl if e['px'] < 300 and m]                               # while it is still small enough to measure on screen
    check('...and comes straight at you: on screen it stays on the egg', near and all(abs(m[0] - r[0]) < 2 and abs(m[1] - r[1]) < 2 for m in near), [(round(m[0]), round(m[1])) for m in near[::6]], )
    big = max(e['px'] for e, _ in fl) / 2 if fl else 0
    check('...until it covers the screen (front face bigger still)', big > 600, big)
    sz = [e['px'] for e, _ in fl[:len(fl) // 3]]
    check('...growing smoothly, no jump back', all(b >= a - 1e-6 for a, b in zip(sz, sz[1:])), [round(x) for x in sz[:8]])
    check('...the app opens behind it', shown)
    check('...Back: it goes back into the egg and the egg shows its cube again', log[-1][1] is None and g.js("document.querySelector('.egg[data-egg=\"0\"] .swap').style.visibility") == '' and not g.js("document.getElementById('eggFly').classList.contains('show')") and abs(fl[-1][0]['px'] - fl[-1][0]['face']) / fl[-1][0]['face'] < 0.3, fl[-1][0] if fl else None)
done()
