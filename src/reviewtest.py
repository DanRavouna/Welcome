# The full review build (docs/full-review/07-agreed.md, Dec 2026). One test for the agreed items that have no test of their own.
# Item 1 (Meaning: the rare thing comes to the one who stays): a shy wild critter comes to you while you stand still and settles into the gather with no blow,
#   paid like a knock-out; walking near it, it drifts away slower than you walk; restless ones are drawn only from kinds you keep. Timed against the clock.
# Item 2: what you keep comes at the level it came at, and walks with you while fewer than three walk; "Go home" sends a walker back to the Lab.
# Item 4: Orlen and Hale are kept by lasting until dawn (about 30 s). Item 5: the verb sits nearest the thumb. Item 10: the coast roads wear their own colours.
# Item 15: a chaser with a tree between you gives up after 2 s and walks home. Item 7: a glow you cannot pay for gathers to half and fades; the lantern gutters.
# Item 11: the lead takes part in the four trials (bed, fire, ice ring, the next lamp).
from playwright.sync_api import sync_playwright
from chk import check, done
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("window.__noTransition=true; window.__noTitle=true; window.__tod='day'; window.__weather='clear'")
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,essence:100,day:new Date().toDateString(),used:0,sight:{day:new Date().toDateString(),n:0},pouch:[],unseen:[],ring:[],seen:[],settings:Object.assign({},APP.game.state.settings,{arpg:true,follow:true,weather:false,ambient:false,calm:false})}); DEV.safe=true")
    def finish():
        for _ in range(40):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)")
    # item 10: the coast roads' own palettes (they sat inside a comment and drew as lawns)
    pal = pg.evaluate("[PXW.PAL['route-fc']&&PXW.PAL['route-fc'].w, PXW.PAL['route-cc']&&PXW.PAL['route-cc'].tree, PXW.PAL['route-fc-shelf']&&PXW.PAL['route-fc-shelf'].g, PXW.PAL.frost.g, PXW.PAL['route-cc-steam']&&PXW.PAL['route-cc-steam'].tree]")
    check('the Glacier Coast and the Reef Causeway wear their own colours, and so do their sub-routes (frost ground, palms)', pal[0] == '#3C95DC' and pal[1] == 'palm' and pal[2] == pal[3] and pal[4] == 'palm', pal)
    # item 1: a shy one comes while you stand still
    def place_shy(dx, dy, wait=700, walk=False):
        # a free stretch of grass: a row of at least 6 walkable tiles, the critter at its east end and you dx tiles west of it
        pg.evaluate("""([dx,dy,walk])=>{const M=WORLD.map, ok=(x,y)=>M.grid[y]&&M.grid[y][x]==='W'||M.grid[y]&&M.grid[y][x]==='.'; let at=null;
          for(let y=4;y<M.H-4&&!at;y++)for(let x=4;x<M.W-8&&!at;x++){let f=true;for(let i=0;i<7;i++)for(let j=-1;j<=1;j++)if(!ok(x+i,y+j))f=false; if(f&&M.grid[y][x+6]==='W')at=[x,y];}
          window.__shy=true; ACT.clear(); ACT.spawn(1); window.__shy=false; const m=ACT.enemies[0]; m.x=(at[0]+6.5)*32; m.y=(at[1]+0.8)*32; m.hx=m.x; m.hy=m.y; m.mode='idle'; window.__k=m.k.seed;
          WORLD.setPos(m.x-dx*32, m.y); for(let i=0;i<3;i++)WORLD.step(1/30); if(walk){window.__x0=m.x; WORLD.input.jx=1;}}""", [dx, dy, walk]); pg.wait_for_timeout(wait)
    place_shy(3, 0)
    check('a spawned wild critter can be shy (it does not chase)', pg.evaluate("ACT.enemies[0].shy===true"))
    log = pg.evaluate("""()=>new Promise(res=>{const t0=performance.now(),out=[];const tick=()=>{const m=ACT.enemies[0],o=ACT.heroPos?ACT.heroPos():WORLD.pos();out.push([Math.round(performance.now()-t0), m?Math.round(Math.hypot(m.x-o.x,m.y-o.y)):-1, m?m.mode:'gone', m?(m.ph||''):'']);if(performance.now()-t0<4000)requestAnimationFrame(tick);else res(out);};tick();})""")
    first = log[0][1]; mid = [r for r in log if 900 <= r[0] <= 1500]
    check('standing still, it comes to you (closer after 1 s than at the start)', mid and mid[-1][1] < first - 8, [log[0], mid[-1] if mid else None])
    settled = [r for r in log if r[2] == 'down']
    check('it reaches you and settles into the gather with no blow (in about 1 to 3.5 s)', settled and 700 <= settled[0][0] <= 3500 and settled[0][3] == 'gather', settled[:1])
    check('it never chased you (no fight on the way)', all(r[2] in ('idle', 'down') for r in log), sorted(set(r[2] for r in log)))
    # it gathers and is kept like any other (stand on it)
    pg.evaluate("window.__pl=APP.game.partySeeds().length"); pg.wait_for_timeout(5600)
    kept = pg.evaluate("(()=>{const e=APP.game.state.caught.find(c=>c.seed===window.__k);return e?{lv:e.lv,stage:e.stage,party:APP.game.partySeeds()}:null})()")
    check('standing by it, it is kept when the light has gathered', kept is not None, kept)
    if kept:
        check('item 2: it is kept at the level it came at, at stage 1', kept['lv'] == pg.evaluate("(()=>{const b=WILD_LV.moss;return Math.max(b[0],Math.min(b[1],15+1))})()") or (1 <= kept['lv'] <= 6 and kept['stage'] == 1), kept)
        check('item 2: with fewer than three walking, it walks with you', bool(kept['party']) and kept['party'][-1] == pg.evaluate("window.__k"), kept)
    # walking at a shy one, it drifts away, slower than you walk
    place_shy(2.2, 0, 0, True)
    d = pg.evaluate("""()=>new Promise(res=>{const m=ACT.enemies[0];const x0=window.__x0;const t0=performance.now();const tick=()=>{if(performance.now()-t0<700)requestAnimationFrame(tick);else{WORLD.input.jx=0;const o=ACT.heroPos?ACT.heroPos():WORLD.pos();res([Math.round(m.x-x0), m.mode, m.shy, Math.round(o.x)])}};tick();})""")
    check('walking at a shy one, it drifts away and stays shy (it does not chase)', d[0] > 8 and d[1] == 'idle' and d[2] == True, d)
    pg.wait_for_timeout(300)
    # struck first, it fights
    pg.evaluate("(()=>{const m=ACT.enemies[0],o=ACT.heroPos?ACT.heroPos():WORLD.pos(); m.x=o.x+26; m.y=o.y; m.s.hp=m.s.max=999; ACT.setSel(0); ACT.attack();})()"); pg.wait_for_timeout(500)
    check('a shy one you strike first becomes restless and fights', pg.evaluate("ACT.enemies[0] && ACT.enemies[0].shy===false && ACT.enemies[0].mode==='chase'"), pg.evaluate("ACT.enemies[0]&&[ACT.enemies[0].shy,ACT.enemies[0].mode]"))
    # restless only from kinds you keep: in Ember (half restless) with no kept kinds, every spawn is shy
    rest = pg.evaluate("(()=>{APP.game.update({seen:[]}); WORLD.enter('ember'); WORLD.setPaused(false); return true})()"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)")
    shy = pg.evaluate("(()=>{let s=0,n=0;for(let i=0;i<30;i++){ACT.clear(); if(ACT.spawnNatural&&ACT.spawnNatural()){n++; if(ACT.enemies[0].shy) s++;}} return [s,n]})()")
    check('no kept kinds: every wild critter is shy, even in Ember (the first meeting with a kind is a stay)', shy[1] >= 20 and shy[0] == shy[1], shy)
    kinds = pg.evaluate("(()=>{const out=[];for(let s=1;s<4000&&out.length<48;s+=7){const no=APP.game.make(s,1).speciesNo;if(out.indexOf(no)===-1)out.push(no)}return out})()")
    pg.evaluate("(k)=>APP.game.update({seen:k})", kinds)
    shy2 = pg.evaluate("(()=>{let s=0,n=0;for(let i=0;i<60;i++){ACT.clear(); if(ACT.spawnNatural&&ACT.spawnNatural()){n++; if(ACT.enemies[0].shy) s++;}} return [s,n]})()")
    check('every kind kept: about half of Ember is restless (temperament 0.5: 15 to 45 of 60 shy)', shy2[1] >= 50 and 15 <= shy2[0] <= 45, shy2)
    lv = pg.evaluate("(()=>{const l=[];for(let i=0;i<20;i++){ACT.clear(); if(ACT.spawnNatural()) l.push(ACT.enemies[0].k.lv)} return [Math.min(...l),Math.max(...l)]})()")
    check('wild levels sit inside the region band (Ember 6 to 12, the lead is 15)', 6 <= lv[0] and lv[1] <= 12, lv)
    # item 15: a chaser with a wall between you gives up after about 2 s and walks home
    g = pg.evaluate("""(()=>{ACT.clear(); ACT.spawn(1); const m=ACT.enemies[0], o=ACT.heroPos?ACT.heroPos():WORLD.pos(); m.x=o.x; m.y=o.y-5*32; m.hx=m.x; m.hy=m.y-64; m.mode='chase'; m.bestD=1e9; m.progT=0; m.cd=99;
      const tx=Math.floor(o.x/32), ty=Math.floor(o.y/32); const cells=[]; for(let x=tx-3;x<=tx+3;x++) cells.push([x,ty-2,'T']); WORLD.setTiles(cells); return true})()""")
    log2 = pg.evaluate("""()=>new Promise(res=>{const t0=performance.now(),out=[];const tick=()=>{const m=ACT.enemies[0];out.push([Math.round(performance.now()-t0), m.mode, m.calmT>0, !!m.homing]);if(performance.now()-t0<4200)requestAnimationFrame(tick);else res(out);};tick();})""")
    gave = [r for r in log2 if r[1] == 'idle' and r[2]]
    check('a chaser stuck behind trees gives up after about 2 s (1.8 to 3.5 s) and walks home calm', gave and 1800 <= gave[0][0] <= 3500 and gave[0][3], gave[:1] or log2[-1])
    # item 4: the keeper's watch
    w = pg.evaluate("(()=>{const out={};[].concat(...Object.values(WORLD.allNpcs())).forEach(n=>{if(n.id==='hale'||n.id==='keeper')out[n.id]=!!n.watch});return out})()")
    check('Orlen and Hale are watches (kept by lasting until dawn)', w.get('hale') and w.get('keeper'), w)
    # item 5: the verb on the slot nearest the thumb's rest (left of the button), quick on the far one
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)")
    box = pg.locator('#atk').bounding_box(); cx = box['x'] + box['width'] / 2; cy = box['y'] + box['height'] / 2 - 8
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.wait_for_timeout(450)
    sl = pg.evaluate("[...document.querySelectorAll('#wheel .slot')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.kind, Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)]})")
    pg.mouse.up()
    dist = {k: ((x - cx) ** 2 + (y - (cy + 40)) ** 2) ** 0.5 for k, x, y in sl}
    check('the wheel puts the verb nearest the thumb resting below the button, quick farthest', sl and dist.get('verb', 999) == min(dist.values()) and dist.get('quick', 0) == max(dist.values()), sl)
    # item 2: Go home from the pocket
    pg.evaluate("(()=>{const g=APP.game;g.update({caught:g.state.caught.concat([{seed:77,stage:1,lv:4}]),party:[2,77]})})()")
    pg.evaluate("APP.openMenu&&APP.openMenu()"); pg.wait_for_timeout(200)
    home = pg.evaluate("!!document.querySelector('#m-grid [data-home=\"77\"]')")
    check('the pocket offers "Go home" for a walker when two or more walk', home)
    if home:
        pg.click('#m-grid [data-home="77"]'); pg.wait_for_timeout(300)
        r = pg.evaluate("({party:APP.game.partySeeds(), walk:ACT.kept().map(w=>w.seed), kept:APP.game.state.caught.some(c=>c.seed===77)})")
        check('"Go home": it leaves the walkers, is still kept, and walks off toward Sproutvale', 77 not in r['party'] and r['kept'] and 77 in r['walk'], r)
    # item 7: a glow the day's light cannot pay for gathers only to half and fades as you come to it; the lantern gutters (no price is shown). Logged against the clock.
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(900); finish(); pg.evaluate("WORLD.setPaused(false)")
    pg.evaluate("window.__tm=APP.game.state.settings.test; APP.game.update({used:19, settings:Object.assign({},APP.game.state.settings,{test:false})})")
    pg.evaluate("(()=>{ACT.clear(); window.__shy=false; ACT.spawn(1); const m=ACT.enemies[0], o=ACT.heroPos?ACT.heroPos():WORLD.pos(); m.x=o.x+24; m.y=o.y; m.hx=m.x; m.hy=m.y; m.s.hp=1; m.k.rarity='Rare'; m.mode='chase'; ACT.setSel(0); ACT.attack();})()")   # one light left, a Rare costs two
    g7 = pg.evaluate("""()=>new Promise(res=>{const t0=performance.now(),out=[];const tick=()=>{const m=ACT.enemies.find(q=>q.mode==='down'),L=WORLD.lantern();out.push([Math.round(performance.now()-t0), m?m.ph:'-', m?!!m.short:null, +(ACT.gutter?ACT.gutter():0).toFixed(2), L?L.h:-1]);
      if(performance.now()-t0<6800)requestAnimationFrame(tick);else res(out)};tick()})""")
    sh = [r for r in g7 if r[2] is not None]
    check('item 7: a glow you cannot pay for is marked short as it gathers', sh and all(r[2] for r in sh), sh[:1])
    fade = [r for r in g7 if r[1] == 'fade']
    check('item 7: standing by it, it fades instead of being kept (no price shown)', fade and not pg.evaluate("document.body.innerText.indexOf('Needs ')!==-1"), [fade[:1], g7[-1]])
    gut = [r for r in g7 if r[3] > 0 and r[4] >= 0]
    check('item 7: the lantern gutters over real time while the light fades (its flame height changes frame to frame)', len(set(r[4] for r in gut)) >= 2, sorted(set(r[4] for r in gut)))
    pg.evaluate("APP.game.update({used:0, settings:Object.assign({},APP.game.state.settings,{test:window.__tm})})")
    # item 11: the lead takes part in each trial (timed against the clock; gymtest and gymtest2 time the same trials without a lead)
    def lead_of(t):
        pg.evaluate("""(t)=>{const g=APP.game; let s=1; while(g.make(s,1).element.name!==t) s++; g.update({caught:[{seed:s,stage:1,lv:10}], party:[s], fighter:s, adv:Object.assign({}, g.state.adv||{}, {flags:{}})});}""", t)
    def room(m):
        pg.evaluate("(m)=>{WORLD.enter(m); WORLD.setPaused(false)}", m); pg.wait_for_timeout(700); finish(); pg.evaluate("WORLD.setPaused(false)")
    lead_of('Moss'); room('gym-wren')
    pg.evaluate("(()=>{const o=WORLD.map.objects.find(q=>q.id==='bed1');WORLD.setPos((o.x+0.5)*32,(o.y+1.5)*32)})()")
    lg = pg.evaluate("""()=>new Promise(res=>{const t0=performance.now();const tick=()=>{if((APP.game.state.adv.flags['wb:bed1']|0)>=1)res(Math.round(performance.now()-t0));else if(performance.now()-t0<5000)requestAnimationFrame(tick);else res(-1)};tick()})""")
    check('item 11: with a Moss lead the bed grows a stage in about 0.6 + 2.5/1.5 s (1.9 to 2.7 s; 3.1 s with no lead)', 1900 <= lg <= 2700, lg)
    lead_of('Ember'); room('gym-blaze')
    pg.evaluate("(()=>{const W=WORLD.map.objects.find(q=>q.kind==='woodpile'); WORLD.setPos((W.x+0.5)*32,(W.y-0.5)*32)})()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('act').click()"); pg.wait_for_timeout(150)
    fid = pg.evaluate("(()=>{const f=WORLD.map.objects.find(q=>q.kind==='gbrazier'); WORLD.setPos((f.x+0.5)*32,(f.y+1.5)*32); return f.id})()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('act').click()"); pg.wait_for_timeout(100)
    b0 = pg.evaluate("(id)=>APP.burn()[id]", fid); pg.wait_for_timeout(6000); b1 = pg.evaluate("(id)=>APP.burn()[id]", fid)
    check('item 11: with an Ember lead a fed fire burns 25% longer (about 0.73 left after 6 s; 0.67 with no lead)', b0 > 0.9 and 0.70 <= b1 <= 0.77, [b0, b1])
    lead_of('Frost'); room('gym-glacia')
    pg.evaluate("(()=>{const G=WORLD.map; WORLD.setPos((G.pool[0]+4+0.5)*32,(G.pool[1]-1+0.5)*32)})()"); pg.wait_for_timeout(1900)
    ring = pg.evaluate("(()=>{const G=WORLD.map,P=WORLD.pos(),tx=Math.floor(P.x/32),ty=Math.floor(P.y/32);let far=0;for(let y=ty-2;y<=ty+2;y++)for(let x=tx-2;x<=tx+2;x++){const d=Math.max(Math.abs(x-tx),Math.abs(y-ty));if(d===2&&G.grid[y]&&G.grid[y][x]==='.'&&y>=G.pool[1]&&y<=G.pool[3]&&x>=G.pool[0]&&x<=G.pool[2])far++;}return far})()")
    check('item 11: with a Frost lead the ice ring is one tile wider (ice forms two tiles out)', ring > 0, ring)
    lead_of('Tide'); pg.evaluate("APP.game.update({adv:Object.assign({}, APP.game.state.adv, {flags:{}})})"); room('gym-coral')
    cl = pg.evaluate("""()=>new Promise(res=>{const t0=performance.now();const tick=()=>{const c=APP.coral();if(c.phase==='listen'&&performance.now()-t0>0){setTimeout(()=>{const c2=APP.coral();res([c2.phase,c2.round,c2.lit])},700);}else if(performance.now()-t0<8000)requestAnimationFrame(tick);else res(null)};tick()})""")
    check('item 11: with a Tide lead, the first time, the next lamp glows faintly while Coral listens (round 1 only)', cl and cl[0] == 'listen' and cl[1] == 0 and 0.15 <= (cl[2].get('2') or 0) <= 0.3, cl)
    check('no page errors', not errs, errs[:3])
    b.close()
done()
