from cr_scenarios import Scenarios
# UI rework phase 3 (docs/ui-review/07-build-plan.md): the keep walks with you, then goes home.
# Meaning: a kept critter is not a card you dismiss; it comes along a little, then goes home ahead of you.
# Menu review 07, item 11: with every walker slot full the keep does not turn home; it falls in behind you (the trail, at most 2)
# until the map changes, and a third keep sends the oldest of the trail home. The walk home is logged on that path.
# Logged OVER REAL TIME (every frame against the clock): the light takes its shape, it walks beside you about 3 s, then walks off toward home and fades.
# No page opens and the world never pauses. Reduce motion shows the name only. Its Dex page waits with a "new" mark (a first species is also ringed) until looked at.
from playwright.sync_api import sync_playwright
from chk import check, done
import math
ck = lambda name, cond, detail='': check(name, cond, '' if cond else detail)
errs = []

scenario = Scenarios(
    trail=(),
    calm=(),
    crossing=('calm',),
    marks=(),
)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15},{seed:3,stage:1,lv:3},{seed:4,stage:1,lv:3}],party:[2,3,4],fighter:2,intro:true,xp:99999,essence:100,day:new Date().toDateString(),used:0,sight:{day:new Date().toDateString(),n:0},pouch:[],unseen:[],ring:[],settings:Object.assign({},APP.game.state.settings,{arpg:true,follow:true,weather:false,ambient:false,calm:false})})")
    def finish():
        for _ in range(40):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)")
    box = pg.locator('#atk').bounding_box(); tap = lambda: pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2 - 8)
    def foe(seen):   # one wild critter right below you at 1 HP; seen=False makes its species new
        pg.evaluate("""((seen)=>{const g=APP.game;ACT.enemies.splice(0);ACT.spawn(1);const p=WORLD.pos(),m=ACT.enemies[0];
          const no=g.make(m.k.seed,1).speciesNo;let s=(g.state.seen||[]).filter(n=>n!==no);if(seen)s.push(no);g.update({seen:s});
          m.x=p.x+2;m.y=p.y+64;m.hx=m.x;m.hy=m.y;m.mode="idle";m.cd=99;m.tele=0;m.s.hp=1;window.__k=m.k.seed})(%s)""" % ('true' if seen else 'false')); pg.wait_for_timeout(80)
    def down():
        for _ in range(40):
            if pg.evaluate("ACT.foes().some(f=>f.mode==='down')"): return True
            pg.wait_for_timeout(20)
        return False
    def stand():   # stand on the fallen one until it is kept
        pg.evaluate("(()=>{const m=ACT.enemies.find(x=>x.mode==='down'); if(m) WORLD.setPos(m.x, m.y+4)})()")
    # [t ms, kept count, walkers [[ph, x, y]], hero x, y, screen open, paused, homeward x, y]
    LOG = """(ms)=>new Promise(res=>{const out=[];const t0=performance.now();const tick=()=>{const h=WORLD.pos();
      out.push([Math.round(performance.now()-t0), APP.game.state.caught.length, ACT.kept().map(w=>[w.ph, Math.round(w.x), Math.round(w.y), w.seed, Math.round(w.hx||0), Math.round(w.hy||0)]), Math.round(h.x), Math.round(h.y),
        !document.getElementById('screen').hidden, !!WORLD.paused]);
      if(performance.now()-t0<ms) requestAnimationFrame(tick); else res(out);}; requestAnimationFrame(tick);})"""
    if scenario('trail'):
        # 1. a new species: knocked out, stood on, kept; the walker's whole life logged against the clock
        n0 = pg.evaluate("APP.game.state.caught.length")
        foe(False); tap(); ck('the knock-out lands', down()); stand()
        L = pg.evaluate(LOG, 13000)
        kept = [r[0] for r in L if r[1] > n0]
        ck('it is kept (standing on it)', bool(kept), L[-1][:2])
        if kept:
            tk = kept[0]
            ph = lambda name: [r[0] for r in L if any(w[0] == name for w in r[2])]
            fo, wi, le = ph('form'), ph('with'), ph('leave')
            gone = [r[0] for r in L if r[0] > tk and not r[2]]
            ck('the light takes its shape where it fell the moment it is kept (form, within 0.1 s)', fo and abs(fo[0] - tk) <= 100, [tk, fo[:1]])
            ck('it walks with you from about 0.4 s (0.3 to 0.6)', wi and 300 <= wi[0] - tk <= 600, [tk, wi[:1]])
            tr = ph('trail')
            ck('it walks with you about 3 s, then falls in behind you (3.2 to 3.7 s after the keep: every slot is full)', tr and 3200 <= tr[0] - tk <= 3700, [tk, tr[:1]])
            ck('it stays in the trail and does not go home on its own (no leave, never gone, through the 13 s log)', not le and not gone, [le[:1], gone[:1]])
            ck('the phases come in order, never back (form, with, trail)', [p_ for p_ in dict.fromkeys(w[0] for r in L for w in r[2])] == ['form', 'with', 'trail'], list(dict.fromkeys(w[0] for r in L for w in r[2])))
            ck('no page opens and the world never pauses, at any frame', not any(r[5] or r[6] for r in L if r[0] >= tk), [r for r in L if r[5] or r[6]][:2])
            near = [math.hypot(r[2][0][1] - r[3], r[2][0][2] - r[4]) / 32 for r in L if r[2] and r[2][0][0] == 'with' and r[0] - wi[0] >= 1000]
            ck('beside you while it walks with you: within 2 tiles', near and max(near) <= 2.0, [round(max(near or [0]), 2)])
            nt = [math.hypot(r[2][0][1] - r[3], r[2][0][2] - r[4]) / 32 for r in L if r[2] and r[2][0][0] == 'trail' and r[0] - tr[0] >= 1000] if tr else []
            ck('behind you in the trail: within 3 tiles', nt and max(nt) <= 3.0, [round(max(nt or [0]), 2)])
            mv = [(L[i][0] - L[i - 1][0], math.hypot(L[i][2][0][1] - L[i - 1][2][0][1], L[i][2][0][2] - L[i - 1][2][0][2])) for i in range(1, len(L)) if L[i][2] and L[i - 1][2] and L[i][2][0][0] != 'form']
            jumps = [m for m in mv if m[1] > 96 * max(m[0], 17) / 1000 * 1.6 + 1]
            ck('no jumps: no frame moves it further than its walking speed allows', not jumps, jumps[:3])
            first_seed = L[-1][2][0][3] if L[-1][2] else None
        st = pg.evaluate("({u:APP.game.state.unseen, r:APP.game.state.ring, k:window.__k, sr:document.getElementById('sr-live').textContent})")
        ck('its page waits with a "new" mark, and a first species is ringed', st['k'] in st['u'] and st['k'] in st['r'], st)
        ck('screen readers hear "Kept: <name>."', st['sr'].startswith('Kept: ') and st['sr'].endswith('.'), st['sr'])
        card = pg.evaluate("(()=>{const c=APP.game.renderVals().caught.find(k=>k.seed===window.__k); return c?{n:c.isNew,r:c.ringed}:null})()")
        ck('the Dex card shows it new and ringed', card == {'n': True, 'r': True}, card)
        pg.evaluate("APP.game.renderVals().caught.find(k=>k.seed===window.__k).open()"); pg.wait_for_timeout(100)
        st = pg.evaluate("({u:APP.game.state.unseen.includes(window.__k), r:APP.game.state.ring.includes(window.__k)})")
        ck('looking at its page clears both marks', st == {'u': False, 'r': False}, st)
        # 2. a species already seen: new mark, no ring
        n1 = pg.evaluate("APP.game.state.caught.length")
        foe(True); tap(); ck('the second knock-out lands', down()); stand(); pg.wait_for_timeout(6500)
        st = pg.evaluate("({n:APP.game.state.caught.length, u:APP.game.state.unseen.includes(window.__k), r:APP.game.state.ring.includes(window.__k)})")
        ck('a species already seen: kept, marked new, not ringed', st == {'n': n1 + 1, 'u': True, 'r': False}, st)
        # 2b. a third keep with the trail full sends the oldest of the trail home: it walks off toward the road to Sproutvale and fades (logged over real time)
        pg.wait_for_timeout(500)
        tr0 = pg.evaluate("ACT.trail().map(w=>w.seed)")
        foe(False); tap(); ck('the third knock-out lands', down()); stand()
        L = pg.evaluate(LOG, 9000)
        lw = lambda r: next((w for w in r[2] if w[3] == first_seed and w[0] == 'leave'), None)
        lv = [(r[0], lw(r)) for r in L if lw(r)]
        k3 = [r[0] for r in L if r[1] > n1 + 1]
        ck('the trail held two before the third keep, the first keep oldest', len(tr0) == 2 and tr0[0] == first_seed, tr0)
        ck('the oldest of the trail turns home the moment the third is kept (within 0.1 s)', k3 and lv and abs(lv[0][0] - k3[0]) <= 100, [k3[:1], lv[:1]])
        gone = [r[0] for r in L if lv and r[0] > lv[0][0] and not any(w[3] == first_seed for w in r[2])]
        at_exit = bool(lv) and math.hypot(lv[-1][1][1] - lv[-1][1][4], lv[-1][1][2] - lv[-1][1][5]) <= 4
        ck('it is gone when it walks out through the exit, or after 2.4 s of walking, and never comes back', lv and gone and gone[0] - lv[0][0] <= 2700 and (at_exit or gone[0] - lv[0][0] >= 2200) and all(not any(w[3] == first_seed for w in r[2]) for r in L if r[0] >= gone[0]), [lv[:1] and lv[0][0], gone[:1], at_exit])
        stall = [i for i in range(1, len(lv)) if lv[i][0] - lv[i - 1][0] < 60 and (lv[i][1][1], lv[i][1][2]) == (lv[i - 1][1][1], lv[i - 1][1][2])]
        ck('leaving, it keeps walking (no stalled frames)', lv and len(stall) <= 2, len(stall))
        hw = pg.evaluate("(()=>{const M=WORLD.map,hop=WORLD.nextHop(M.id,'town'),ex=M.exits.find(e=>e.to===hop); return ex? ex.edge : null})()")
        dx, dy = (lv[-1][1][1] - lv[0][1][1], lv[-1][1][2] - lv[0][1][2]) if lv else (0, 0)
        toward = {'n': dy < 0, 's': dy > 0, 'w': dx < 0, 'e': dx > 0}.get(hw, False)
        ck('it walks off toward home (the exit on the road to Sproutvale)', toward and math.hypot(dx, dy) > 48, [hw, dx, dy])
        ck('the trail holds two again (the second and third keeps)', len(pg.evaluate("ACT.trail()")) == 2, pg.evaluate("ACT.trail().map(w=>w.ph)"))
    if scenario('calm'):
        # 3. reduce motion (the calm setting): with a slot free the keep joins your walkers; the name only, about 1.5 s, it never walks
        pg.evaluate("WORLD.enter('town')"); pg.wait_for_timeout(300); finish(); pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)")
        box = pg.locator('#atk').bounding_box()
        pg.evaluate("APP.game.update({party:[2,3]})")
        pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{calm:true})})")
        n2 = pg.evaluate("APP.game.state.caught.length")
        foe(False); tap(); ck('the calm knock-out lands', down()); stand()
        L = pg.evaluate(LOG, 9000)
        kept = [r[0] for r in L if r[1] > n2]; phs = set(w[0] for r in L for w in r[2])
        gone = [r[0] for r in L if kept and r[0] > kept[0] and not r[2]]
        ck('reduce motion: the name only (no form, walk or leave)', kept and phs == {'name'}, [bool(kept), phs])
        ck('reduce motion: the name is gone after about 1.5 s (1.3 to 1.9)', kept and gone and 1300 <= gone[0] - kept[0] <= 1900, [kept[:1], gone[:1]])
        pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{calm:false})})")
    if scenario('crossing'):
        # 4. leaving the map takes the walkers with it (the trail too)
        pg.evaluate("APP.game.update({party:[2,3,4]})")
        foe(False); tap(); down(); stand(); pg.wait_for_timeout(7000)
        w0 = pg.evaluate("ACT.kept().length"); pg.evaluate("WORLD.enter('town')"); pg.wait_for_timeout(1200); finish()
        ck('a walker is on the map, and none follow you to the next map', w0 >= 1 and pg.evaluate("ACT.kept().length") == 0, [w0, pg.evaluate("ACT.kept().length")])
    if scenario('marks'):
        # 5. the two new fields survive a save and a reload
        pg.evaluate("APP.game.update({unseen:[5,6],ring:[6]})"); pg.wait_for_timeout(400); pg.reload(); pg.wait_for_timeout(1300)
        st = pg.evaluate("({u:APP.game.state.unseen, r:APP.game.state.ring})")
        ck('"new" and ring marks survive a reload', st == {'u': [5, 6], 'r': [6]}, st)
    ck('no page errors', not errs, errs[:3])
    b.close()
scenario.finish()
done()
