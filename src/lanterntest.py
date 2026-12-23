from cr_scenarios import Scenarios
# UI rework phase 5 (docs/ui-review/07-build-plan.md): the lantern in the world.
# Meaning: the day's light is something you carry, not a number you watch. The trainer holds a lantern; its flame is the day's light and shrinks with each keep.
# The HUD lamp chip is gone (its words stay for screen readers); touching the portrait shows how much light is left.
# Logged OVER REAL TIME: the flame height against keeps and the clock (it changes only when a keep spends light, only downward, and never flickers between).
from playwright.sync_api import sync_playwright
from chk import check, done
ck = lambda name, cond, detail='': check(name, cond, '' if cond else detail)
S = '/tmp/cr/'
errs = []

scenario = Scenarios(
    flame=(),
    pose=(),
    readout=(),
    watch=(),
)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("window.__tod='day'; APP.game.update({caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,day:new Date().toDateString(),used:0,settings:Object.assign({},APP.game.state.settings,{test:false,arpg:true,follow:true,weather:false,ambient:false,calm:false})}); document.getElementById('tip')&&(document.getElementById('tip').hidden=true)")
    def finish():
        for _ in range(40):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)"); pg.wait_for_timeout(300)
    if scenario('flame'):
        L0 = pg.evaluate("WORLD.lantern()")
        ck('the trainer carries a lantern, its flame full at the start of the day (4 px)', L0 and L0['k'] == 1 and L0['h'] == 4, L0)
        # the flame against the light that is left
        hs = {}
        for used in (5, 10, 15, 19, 20):
            pg.evaluate("(u)=>APP.game.update({used:u})", used); pg.wait_for_timeout(150); hs[used] = pg.evaluate("WORLD.lantern().h")
        ck('the flame shrinks with the light: 3 px at 15 left, 2 at 10, 1 at 5, still 1 at the last, none when spent', hs == {5: 3, 10: 2, 15: 1, 19: 1, 20: 0}, hs)
        pg.evaluate("APP.game.update({used:0})"); pg.wait_for_timeout(150)
        # real keeps, logged against the clock: the flame changes only when a keep spends light, only downward
        pg.evaluate("""()=>{window.__fl=[];const t0=performance.now();window.__keeps=[];
          const tick=()=>{const L=WORLD.lantern(); window.__fl.push([Math.round(performance.now()-t0), L?L.h:-1, APP.game.energy().left]); if(performance.now()-t0<4200) requestAnimationFrame(tick);}; requestAnimationFrame(tick);
          const keep=(sd)=>{const k=APP.game.make(sd,1); const r=APP.game.actKeep(k,true); window.__keeps.push([Math.round(performance.now()-t0), r.ok, APP.game.energy().left]);};
          [500,1300,2100,2900].forEach((ms,i)=>setTimeout(()=>keep(3001+i*7), ms));}""")
        pg.wait_for_timeout(4500)
        F = pg.evaluate("window.__fl"); K = pg.evaluate("window.__keeps")
        ck('four keeps went through (each spends light)', len(K) == 4 and all(k[1] for k in K) and K[-1][2] < 20, K)
        ups = [(F[i - 1], F[i]) for i in range(1, len(F)) if F[i][1] > F[i - 1][1]]
        ck('the flame never grows back during the day', not ups, ups[:2])
        changes = [F[i][0] for i in range(1, len(F)) if F[i][1] != F[i - 1][1]]
        ck('it changes only right after a keep (within 0.2 s), never between', all(any(0 <= t - k[0] <= 200 for k in K) for t in changes), [changes, [k[0] for k in K]])
        ck('the flame always matches the light left (4 px per 5 of 20, at least 1 until spent)', all(r[1] == (0 if r[2] == 0 else max(1, round(4 * r[2] / 20))) for r in F), [r for r in F if r[1] != (0 if r[2] == 0 else max(1, round(4 * r[2] / 20)))][:3])
        ck('drawn every frame (about 60 a second, no stalls over 0.1 s)', len(F) > 200 and max(F[i][0] - F[i - 1][0] for i in range(1, len(F))) < 100, [len(F), max(F[i][0] - F[i - 1][0] for i in range(1, len(F)))])
    if scenario('pose'):
        # it hangs in the near hand; facing away, it is behind the body; it sways with the walk
        pg.evaluate("WORLD.input.jx=0; WORLD.input.jy=-1"); pg.wait_for_timeout(500); up = pg.evaluate("WORLD.lantern()")
        pg.evaluate("WORLD.input.jx=1; WORLD.input.jy=0"); pg.wait_for_timeout(500)
        xs = pg.evaluate("""()=>new Promise(res=>{const out=[];const t0=performance.now();const tick=()=>{out.push(WORLD.lantern().x); if(performance.now()-t0<600) requestAnimationFrame(tick); else res(out);}; requestAnimationFrame(tick);})""")
        pg.evaluate("WORLD.input.jx=0; WORLD.input.jy=0"); pg.wait_for_timeout(400)
        ck('walking away from you, the lantern is drawn behind the body', up['behind'], up)
        ck('walking, it sways a pixel each way with the steps', max(xs) - min(xs) >= 2, sorted(set(xs))[:6])
    if scenario('readout'):
        # the HUD
        hud = pg.evaluate("(()=>{const r=document.getElementById('c-lamp').getBoundingClientRect(); return {w:r.width, h:r.height, aria:document.getElementById('c-rolls').getAttribute('aria-label')}})()")
        ck('the HUD lamp chip is gone from sight', hud['w'] <= 1 and hud['h'] <= 1, hud)
        ck('its words stay for screen readers ("The day’s lamp: N left")', hud['aria'].startswith('The day’s lamp: ') and hud['aria'].endswith(' left'), hud)
        pg.click('#b-menu'); pg.wait_for_timeout(300)
        ml = pg.evaluate("document.getElementById('m-light').textContent"); left = pg.evaluate("APP.game.energy().left")
        ck('touching the portrait shows the light left', ml == 'The day’s light: %d left' % left, [ml, left])
        pg.evaluate("APP.closeMenu()"); pg.wait_for_timeout(200)
    if scenario('watch'):
        # screenshots by day, at night and in the Watch, for a person to look at
        import os; os.makedirs(S, exist_ok=True)
        def shot(name):
            L = pg.evaluate("WORLD.lantern()"); pg.screenshot(path=S + 'lantern_' + name + '.png', clip={'x': max(0, L['x'] - 60), 'y': max(0, L['y'] - 70), 'width': 120, 'height': 110})
        shot('day')
        pg.evaluate("window.__tod='night'"); pg.wait_for_timeout(500); shot('night')
        pg.evaluate("WORLD.enter('in-tower'); WORLD.setPaused(false)"); pg.wait_for_timeout(1200); finish(); pg.evaluate("WORLD.setPaused(false)"); pg.wait_for_timeout(400); shot('watch')
        ck('in the Watch the lantern is still carried', pg.evaluate("!!WORLD.lantern() && performance.now()-WORLD.lantern().t < 200"))
    ck('no page errors', not errs, errs[:3])
    b.close()
scenario.finish()
done()
