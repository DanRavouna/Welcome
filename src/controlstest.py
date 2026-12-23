from cr_scenarios import Scenarios
import re
# UI rework phase 4 (docs/ui-review/07-build-plan.md): the HUD and the controls.
# The place sign top left; the portrait top right with the level chip under it; essence off the HUD. The action button only when something is near;
# the floating joystick appears where the left thumb lands and fades on release (logged over real time); the wheel shows marks for quick, heavy and guard
# and the type's verb on slot 4; in a duel the rival's critters are marks in a slip with "Leave", and the action button swaps in the next critter.
from playwright.sync_api import sync_playwright
from chk import check, done
ck = lambda name, cond, detail='': check(name, cond, '' if cond else detail)
errs = []

scenario = Scenarios(
    hud=(),
    context=(),
    stick=(),
    wheel=(),
    duel=(),
)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15},{seed:30,stage:2,lv:12}],party:[2,30],fighter:2,intro:true,xp:99999,essence:40,settings:Object.assign({},APP.game.state.settings,{arpg:true,follow:true,weather:false,ambient:false,calm:false})}); document.getElementById('tip')&&(document.getElementById('tip').hidden=true)")
    def finish():
        for _ in range(40):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.enter('town'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)")
    if scenario('hud'):
        # the HUD
        r = pg.evaluate("""(()=>{const bb=(id)=>{const e=document.getElementById(id); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,shown:!!(r.width&&r.height)}};
          const c=document.getElementById('portrait'), d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>0) n++;
          return {plank:bb('plank'), por:bb('b-menu'), lv:bb('c-lv'), ess:bb('c-esschip'), essEl:!!document.getElementById('c-ess'), px:n, lvText:document.getElementById('c-lv').textContent, lvHidden:document.getElementById('c-lv').hidden}})()""")
        ck('the place sign is top left', r['plank']['x'] < 60 and r['plank']['y'] < 60, r['plank'])
        ck('the portrait is top right and draws the trainer', r['por']['x'] + r['por']['w'] > 330 and r['por']['y'] < 60 and r['px'] > 60, [r['por'], r['px']])
        ck('the trainer level is not on the HUD (full review 07, item 9: it stays in the pocket)', r['lvHidden'], r['lvText'])
        ck('essence is off the HUD (its element stays in the page for older readers)', not r['ess']['shown'] and r['essEl'], r['ess'])
    if scenario('context'):
        # the action button: only when something is near
        pg.evaluate("WORLD.setPos(20*32, 20*32)"); pg.wait_for_timeout(400)
        far = pg.evaluate("(()=>{const n=WORLD.nearest(); const b=document.getElementById('act'); return {near:!!n, shown:b.getBoundingClientRect().width>0}})()")
        pg.evaluate("(()=>{const n=Object.values(WORLD.allNpcs()).flat().find(x=>x.id==='fern'||x.id==='mira')||Object.values(WORLD.allNpcs()).flat()[0]; WORLD.setPos((n.x+0.5)*32,(n.y+1.5)*32)})()"); pg.wait_for_timeout(500)
        near = pg.evaluate("(()=>{const n=WORLD.nearest(); const b=document.getElementById('act'); return {near:!!n, shown:b.getBoundingClientRect().width>0, label:document.getElementById('act-label').textContent}})()")
        ck('nothing near: no action button is drawn', not far['near'] and not far['shown'], far)
        ck('something near: the action button shows what it does', near['near'] and near['shown'] and near['label'] != 'Walk up to a place', near)
        pg.evaluate("WORLD.enter('mossbrook'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)"); pg.wait_for_timeout(300)
        ck('in a city nothing roams, so there is no attack button', pg.evaluate("document.getElementById('atk').hidden"))
    if scenario('stick'):
        # the floating joystick, over real time: nothing at rest; it appears where the thumb lands (left half), steers, and fades on release
        pg.evaluate("WORLD.enter('town'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false); WORLD.setPos(20*32, 20*32)"); pg.wait_for_timeout(300)
        pg.evaluate("APP.toast && APP.toast('A toast over the joystick.')"); pg.wait_for_timeout(100)   # news on screen must not take the touch
        op = lambda: pg.evaluate("+getComputedStyle(document.getElementById('sbase')).opacity")
        ck('at rest nothing is drawn', op() == 0, op())
        pg.mouse.move(110, 560); pg.mouse.down(); pg.wait_for_timeout(60)
        bp = pg.evaluate("(()=>{const r=document.getElementById('sbase').getBoundingClientRect(); return {cx:r.x+r.width/2, cy:r.y+r.height/2}})()")
        ck('it appears where the thumb lands (within 3 px)', abs(bp['cx'] - 110) <= 3 and abs(bp['cy'] - 560) <= 3 and op() == 1, [bp, op()])
        pg.mouse.move(110, 620, steps=4); pg.wait_for_timeout(100)
        jy = pg.evaluate("WORLD.input.jy"); ck('dragging steers (down)', jy > 0.9, jy)
        # release and log the fade against the clock
        pg.evaluate("""()=>{window.__fade=[];const el=document.getElementById('sbase');const t0=performance.now();window.__t0=t0;
          const tick=()=>{window.__fade.push([Math.round(performance.now()-t0), +getComputedStyle(el).opacity, WORLD.input.jy]); if(performance.now()-t0<800) requestAnimationFrame(tick);}; requestAnimationFrame(tick);}""")
        pg.mouse.up(); pg.wait_for_timeout(900)
        F = pg.evaluate("window.__fade")
        up = [r for r in F if r[2] == 0]
        t_up = up[0][0] if up else None
        after = [r for r in F if t_up is not None and r[0] >= t_up]
        gone = [r[0] for r in after if r[1] == 0]
        ck('releasing stops the walk at once', t_up is not None, F[:3])
        ck('on release it fades out over about 0.3 s (gone 0.2 to 0.5 s after), never brightening', gone and 200 <= gone[0] - t_up <= 500 and all(after[i][1] <= after[i - 1][1] + 1e-6 for i in range(1, len(after))), [t_up, gone[:1], [round(r[1], 2) for r in after[:20:3]]])
        mid = [r[1] for r in after if 60 <= r[0] - t_up <= 200]
        ck('the fade is gradual (in between values while fading, not a jump)', any(0.05 < v < 0.95 for v in mid), mid[:6])
        pg.mouse.move(300, 560); pg.mouse.down(); pg.wait_for_timeout(80); rh = op(); pg.mouse.up()
        ck('a touch on the right half does not start the joystick', rh == 0, rh)
    if scenario('wheel'):
        # the wheel
        pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)"); pg.wait_for_timeout(300)
        ck('where something can be fought, the attack button is there', not pg.evaluate("document.getElementById('atk').hidden"))
        box = pg.locator('#atk').bounding_box(); pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); pg.wait_for_timeout(450)
        w = pg.evaluate("[...document.querySelectorAll('#wheel .slot')].map(s=>({k:s.dataset.kind, svg:!!s.querySelector('svg'), t:s.textContent.trim()}))")
        vn = pg.evaluate("ACT.verbName(ACT.hero.k.element.name)")
        pg.mouse.up(); pg.wait_for_timeout(200)
        ck('the wheel has four slots and no bench', len(w) == 4, w)
        ck('slots 1 to 3 are marks for quick, heavy and guard (no words)', [x['k'] for x in w[:3]] == ['quick', 'heavy', 'guard'] and all(x['svg'] and not x['t'] for x in w[:3]), w)
        ck("slot 4 is the type's verb, by name", len(w) == 4 and w[3]['k'] == 'verb' and vn and w[3]['t'] == vn, [w[3:] , vn])
    if scenario('duel'):
        # a duel: the real way in (a trainer spots you)
        pg.evaluate("WORLD.enter('town'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)")
        pg.evaluate("(()=>{const n=Object.values(WORLD.allNpcs()).flat().find(x=>x.id==='rowan');n.declined=false;WORLD.setPos((n.x+0.5)*32,(n.y-3+0.9)*32)})()")
        pg.wait_for_timeout(2500)
        pg.evaluate("APP.dialog || APP.talk(Object.values(WORLD.allNpcs()).flat().find(x=>x.id==='rowan'))"); pg.wait_for_timeout(100)   # full review 07, item 8: you walk up and talk; only the Arena spots you
        for _ in range(12):
            if pg.locator('#dlg button', has_text=re.compile('^(Spar|Yes)$')).count(): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(300)
        pg.locator('#dlg button', has_text=re.compile('^(Spar|Yes)$')).click(timeout=3000); pg.wait_for_timeout(1500)
        d = pg.evaluate("(()=>{const di=ACT.duelInfo(); const el=document.getElementById('duel'); return {on:ACT.dueling(), total:di&&di.total, marks:el.querySelectorAll('.marks i').length, btn:(el.querySelector('button')||{}).textContent, txt:el.textContent, act:document.getElementById('act-label').textContent, actShown:document.getElementById('act').getBoundingClientRect().width>0, lead:ACT.hero.k.seed}})()")
        ck('a duel starts', d['on'], d)
        ck("the rival's critters are marks in the slip, one each", d['total'] and d['marks'] == d['total'], d)
        ck('the slip says Leave, not Give up, and counts no bodies', d['btn'] == 'Leave' and 'down' not in d['txt'] and 'Give up' not in d['txt'], d)
        ck('the action button offers the next critter', d['actShown'] and d['act'].startswith('Swap in '), d)
        pg.click('#act'); pg.wait_for_timeout(700)
        ck('the action button swaps it in', pg.evaluate("ACT.hero.k.seed") != d['lead'], [d['lead'], pg.evaluate("ACT.hero.k.seed")])
        pg.click('#duel button'); pg.wait_for_timeout(800); finish()
        ck('Leave ends the duel and the world is playable', not pg.evaluate("ACT.dueling()") and not pg.evaluate("WORLD.paused"), pg.evaluate("({d:ACT.dueling(), p:WORLD.paused})"))
        ck('after the duel the action button is the world\'s again', pg.evaluate("document.getElementById('act-label').textContent.indexOf('Swap in')") == -1)
    ck('no page errors', not errs, errs[:3])
    b.close()
scenario.finish()
done()
