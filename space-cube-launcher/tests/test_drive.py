"""Driving the ship: the throttle (a slider that stays where you leave it, up to 10x the old top speed), shooting ships (3 hits and they break apart), the fire button and its reticle, gyro steering while driving. Sampled over real time."""
import math
from sc import Game, check, done
DD = lambda g: g.js('window.__driveDebug()')
def press(g, sel):
    b = g.js(f"(() => {{ const r = document.querySelector('{sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }})()")
    g.pg.mouse.move(*b); g.pg.mouse.down(); return b
def throttle(g, v):                                 # drag the throttle's knob from STOP to v (0..1) and let go
    r = g.js("(() => { const r = document.getElementById('drivePedal').getBoundingClientRect(); return [r.x, r.y + r.height / 2, r.width]; })()")
    x0, y, w = r[0] + 29, r[1], r[2] - 58
    g.pg.mouse.move(x0, y); g.pg.mouse.down()
    for k in range(1, 9): g.pg.mouse.move(x0 + w * v * k / 8, y); g.wait(16)
    g.pg.mouse.up()
def gyro(g, alpha=0, beta=0, gamma=0, ms=500):    # devicemotion events every 16 ms, as a phone sends them
    g.pg.evaluate("""([a, b, c, ms]) => new Promise(res => { const t0 = performance.now(); const iv = setInterval(() => {
      window.dispatchEvent(new DeviceMotionEvent('devicemotion', { rotationRate: { alpha: a, beta: b, gamma: c }, interval: 16 }));
      if (performance.now() - t0 > ms) { clearInterval(iv); res(); } }, 16); })""", [alpha, beta, gamma, ms])
with Game() as g:
    g.fresh(); g.wait(1500)
    d = DD(g); check('home: the throttle (at STOP) and fire buttons show, nothing is driving', not d['hidden'] and not d['driving'] and not d['listening'] and d['read'] == 'STOP', d)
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
    g.js("window.__shipAhead(30)"); g.wait(12000); sd = g.js('window.__shipsDebug()')
    check('...while the throttle is on, ships keep coming and stay around you (a still ship ahead is still there 12 s later)', sd['ships'] >= 2 and sd['test'] == [0], sd)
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
done()
