# Wild critters wander (Dan, Dec 2026: "creatures freeze in place"). Since the full review, every wild critter starts shy: it comes when you stay,
# drifts off when you rush at it, and when it is too far to notice you it wanders. The wander sat in an else a shy one never reached, so they all stood still.
# Logged OVER REAL TIME with the critters as the map spawns them (nothing placed by hand): they move, no frame jumps, and a shy one far away never chases.
from playwright.sync_api import sync_playwright
from chk import check, done
import math
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:2,lv:8},{seed:3,stage:1,lv:5}],party:[2,3],fighter:2,intro:true,xp:3000,npc:{done:['fern'],beaten:{},cleared:[],seals:['wren']},settings:Object.assign({},APP.game.state.settings,{follow:true,arpg:true,test:false})})")
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(600)
    for _ in range(12):
        if not pg.evaluate("!!APP.dialog"): break
        pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.setPaused(false)")
    LOG = """(ms)=>new Promise(res=>{const out=[];const t0=performance.now();const tick=()=>{const h=WORLD.pos();
      out.push([Math.round(performance.now()-t0), ACT.enemies.map(m=>[Math.round(m.x*10)/10, Math.round(m.y*10)/10, m.mode, !!m.shy, Math.round(Math.hypot(m.x-h.x,m.y-h.y))])]);
      if(performance.now()-t0<ms) requestAnimationFrame(tick); else res(out);}; requestAnimationFrame(tick);})"""
    L = pg.evaluate(LOG, 8000)
    n = len(L[0][1])
    check('the map has wild critters, all shy at first', n >= 2 and all(f[3] for f in L[0][1]), [len(L[0][1]), [f[3] for f in L[0][1]]])
    far = [i for i in range(n) if all(r[1][i][4] > 5 * 32 for r in L if len(r[1]) == n)]
    moved = [i for i in far if math.hypot(L[-1][1][i][0] - L[0][1][i][0], L[-1][1][i][1] - L[0][1][i][1]) > 8]
    check('far from you, they wander: most move more than 8 px in 8 s', far and len(moved) >= max(1, len(far) - 1), [len(far), len(moved)])
    walked = [sum(1 for k in range(1, len(L)) if len(L[k][1]) == n and len(L[k - 1][1]) == n and (L[k][1][i][0], L[k][1][i][1]) != (L[k - 1][1][i][0], L[k - 1][1][i][1])) for i in far]
    check('they move on many frames, not in one jump (over 60 moving frames each)', walked and min(walked[j] for j, i in enumerate(far) if i in moved) > 60, walked)
    jumps = [(L[k][0], i) for k in range(1, len(L)) for i in range(n) if len(L[k][1]) == n and len(L[k - 1][1]) == n and math.hypot(L[k][1][i][0] - L[k - 1][1][i][0], L[k][1][i][1] - L[k - 1][1][i][1]) > 26 * max(L[k][0] - L[k - 1][0], 17) / 1000 * 1.6 + 1]
    check('no jumps: no frame moves one further than its wandering speed allows', not jumps, jumps[:3])
    check('a shy one far from you never starts a chase', not any(f[2] == 'chase' for r in L for f in r[1]), [f[2] for f in L[-1][1]])
    check('no page errors', not errs, errs[:3])
    b.close()
done()
