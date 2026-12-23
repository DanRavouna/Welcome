from cr_scenarios import Scenarios
# Action mode keeping: defeated critters drop catch orbs (new species / rare / shiny by default), orbs are collected into a pouch icon, the pouch opens the full critter card.
from playwright.sync_api import sync_playwright
from chk import check, done
ck=lambda name, cond, detail='': check(name, cond, '' if cond else detail)   # the detail only when it fails (it holds random names and times)
errs=[]

scenario = Scenarios(
    keep=(),
    glow=(),
    migration=(),
)

with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':780}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
  REV=pg.evaluate("APP.build")=='review'   # the review copy (11's item 29): keep by staying; no orbs for wild critters
  pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,essence:100,day:new Date().toDateString(),used:0,sight:{day:new Date().toDateString(),n:0},pouch:[],settings:Object.assign({},APP.game.state.settings,{arpg:true,follow:true,weather:false,ambient:false,test:false,keepall:false})}); APP.game.props.testMode=false; document.getElementById('tip')&&(document.getElementById('tip').hidden=true); DEV.safe=true")
  def finish():
    for _ in range(40):
      if not pg.evaluate("!!APP.dialog"): break
      pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
  pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(1300); finish(); pg.evaluate("WORLD.setPaused(false)")
  box=pg.locator('#atk').bounding_box(); tap=lambda: pg.mouse.click(box['x']+box['width']/2, box['y']+box['height']/2-8)
  print('no keep chips in the page any more:', pg.evaluate("!document.getElementById('keepbar')"))
  def foe(kind):   # kind: 'new' = species not seen, 'seen' = species already seen, 'rare'
    pg.evaluate("""((kind)=>{const g=APP.game;ACT.enemies.splice(0);ACT.orbs().splice(0);ACT.spawn(1,undefined,kind==='rare');const p=WORLD.pos(),m=ACT.enemies[0];
      const no=g.make(m.k.seed,1).speciesNo;let seen=(g.state.seen||[]).filter(n=>n!==no);if(kind==='seen')seen.push(no);g.update({seen:seen});
      m.x=p.x+2;m.y=p.y+64;m.hx=m.x;m.hy=m.y;m.mode="idle";m.cd=99;m.tele=0;m.s.hp=1;window.__k=m.k.seed})(%s)"""%repr(kind)); pg.wait_for_timeout(80)
  def kill(kind):
    foe(kind); tap(); pg.wait_for_timeout(600)
  if REV:
    def log_foes(ms):   # [t, ph, joined, glow, still on the map (1/0), kept count] of the critter just knocked out, every frame, against the clock
      return pg.evaluate("""(ms)=>new Promise(res=>{const out=[];const t0=performance.now();const tick=()=>{const f=ACT.foes().find(m=>m.mode==='down');out.push([Math.round(performance.now()-t0), f?f.ph:null, f?f.joined:0, f?f.glow:0, f?1:0, APP.game.state.caught.length, f?f.size:0, f?f.pulse:0]); if(performance.now()-t0<ms) requestAnimationFrame(tick); else res(out);}; requestAnimationFrame(tick);})""", ms)
    def landed():
      for _ in range(40):
        if pg.evaluate("ACT.foes().some(f=>f.mode==='down')"): return True
        pg.wait_for_timeout(20)
      return False
    def hz(rows):   # pulses per second of the glow: half the crossings of its mean
      gs=[r[3] for r in rows]; m=sum(gs)/max(1,len(gs)); c=sum(1 for i in range(1,len(gs)) if (gs[i-1]-m)*(gs[i]-m)<0); span=(rows[-1][0]-rows[0][0])/1000 if len(rows)>1 else 1; return c/2/span
    if scenario('keep'):
      # 1. a wild critter at 0 HP becomes light: a burst of particles where it fell (no orb, no pouch, no sprite)
      foe('new'); pg.evaluate("ACT.spawn(1); const p=WORLD.pos(), o=ACT.enemies[1]; o.x=p.x+3*32; o.y=p.y; o.hx=o.x; o.hy=o.y; o.mode='chase'; o.cd=99; o.s.hp=o.s.max=999")
      a=pg.evaluate("({n:APP.game.state.caught.length, used:APP.game.state.used|0, cost:APP.game.actKeepCost(APP.game.make(window.__k,1)).cost})")
      tap(); ck('the knock-out lands', landed())
      f=[x for x in pg.evaluate("ACT.foes()") if x['mode']=='down']
      ck('at 0 HP it bursts into particles that will gather (mode down, gathering, 200 particles, none joined yet)', len(f)==1 and f[0]['ph']=='gather' and f[0]['parts']==200 and f[0]['joined']<=1, f)
      ck('no orb drops and nothing goes into the pouch', pg.evaluate("ACT.orbs().length")==0 and pg.evaluate("APP.game.state.pouch.length")==0)
      # 2. stand on it from the start: not picked while it gathers, picked the moment it is ready (5 s), logged over real time
      pg.evaluate("(()=>{const m=ACT.enemies.find(x=>x.mode==='down'); WORLD.setPos(m.x, m.y+4)})()"); pg.wait_for_timeout(200)
      ck('while you are near it, a critter within 5 tiles of you lets you be (calm, idle)', pg.evaluate("(()=>{const o=ACT.enemies.find(m=>m.mode!=='down'); return !!o && o.calmT>0 && o.mode==='idle';})()"), pg.evaluate("ACT.foes().map(f=>[f.mode,f.calm])"))
      L=log_foes(6000); kept=[r[0] for r in L if r[5]>a['n']]
      ck('standing on it, it is not kept while it gathers, and is kept when it is ready (4.5 to 5.6 s after the knock-out)', kept and 4300<=kept[0]+250<=5600, [kept[:1], [x for x in L if x[0]%1000<20]])
      b2=pg.evaluate("({n:APP.game.state.caught.length, used:APP.game.state.used|0, has:APP.game.state.caught.some(e=>e.seed===window.__k)})")
      ck('kept at the price of any keep, and it is the one that was knocked out', b2['n']==a['n']+1 and b2['used']-a['used']==a['cost'] and b2['has'], [a,b2])
      ck('the kept one is off the map', pg.evaluate("ACT.foes().every(f=>f.mode!=='down')"), pg.evaluate("ACT.foes().map(f=>f.mode)"))
      pg.evaluate("APP.close&&APP.close(); WORLD.setPaused(false)"); pg.wait_for_timeout(900)
    if scenario('glow'):
      # 3. nobody picks it: the particles join one by one over 5 s, the glow pulses faster and brighter when ready, it waits 10 s, then fades back into the grass
      foe('new'); n0=pg.evaluate("APP.game.state.caught.length"); tap(); ck('the second knock-out lands', landed())
      pg.evaluate("(()=>{const p=WORLD.pos(); const q={x:p.x-9*32, y:p.y}; WORLD.setPos(q.x,q.y); const h=ACT.hero; if(h){h.x=q.x; h.y=q.y;}})()")
      L=log_foes(16600)
      js=[r[2] for r in L if r[4]]; full=[r[0] for r in L if r[2]==200]; ready=[r[0] for r in L if r[1]=='ready']; gone=[r[0] for r in L if not r[4]]
      ck('the particles come back one by one: the joined count only grows, through at least 30 distinct steps', all(js[i]>=js[i-1] for i in range(1,len(js))) and len(set(js))>=30, sorted(set(js)))
      ck('all of them have joined at about 5 s (4.6 to 5.4 s), and that is when it is ready', full and ready and 4600<=full[0]<=5400 and abs(full[0]-ready[0])<80, [full[:1], ready[:1]])
      # everything eases from the burst to ready together (Dan, Dec 2026): the pulse speeds up and the glow brightens gradually, no jump at ready
      pr=[(r[0], r[7]) for r in L if r[4] and r[1] in ('gather','ready')]
      ck('the pulse speeds up gradually: about 1 a second at the burst, 3 when ready, never slowing, no step over 0.1 between frames', abs(pr[0][1]-1.1)<0.15 and abs([v for t,v in pr if t>=5600][0]-3.0)<0.01 and all(pr[i][1]>=pr[i-1][1]-1e-6 and pr[i][1]-pr[i-1][1]<=0.1 for i in range(1,len(pr))), [pr[0], [x for x in pr if x[0]%1000<20]])
      e0=[r[3] for r in L if 0<=r[0]<=1000 and r[4]]; e2=[r[3] for r in L if 6000<=r[0]<=14000 and r[1]=='ready']; steps=[abs(L[i][3]-L[i-1][3]) for i in range(1,len(L)) if L[i][4] and L[i-1][4] and L[i][1] in ('gather','ready')]
      m0, m2 = sum(e0)/max(1,len(e0)), sum(e2)/max(1,len(e2))
      ck('the glow brightens gradually: ready it is at least 1.6 times as bright as in the first second, and no frame jumps more than 0.15', m2>=1.6*m0 and max(steps)<=0.15, [round(m0,2), round(m2,2), round(max(steps),3)])
      sz=[(r[0], r[6]) for r in L if r[4] and r[1] in ('gather','ready')]
      jumps=[round(sz[i][1]-sz[i-1][1],2) for i in range(1,len(sz)) if abs(sz[i][1]-sz[i-1][1])>1.0]
      ck('the glow grows gradually to its final size: never shrinks, no step over 1 px between frames, final size (10) reached when ready', all(sz[i][1]>=sz[i-1][1]-1e-6 for i in range(1,len(sz))) and not jumps and abs([v for t,v in sz if t>=5600][0]-10)<0.01, [sz[0], [x for x in sz if x[0]%1000<20], jumps[:3]])
      ck('not picked, it fades back into the grass at about 15.8 s (15.2 to 16.5), not kept', gone and 15200<=gone[0]<=16500 and pg.evaluate("APP.game.state.caught.length")==n0, [gone[:1], pg.evaluate("ACT.foes()")])
    if scenario('migration'):
      # 4. menu review 07, item 18: the pouch is gone; seeds held in it from before are kept on load (in the book, marked new), and no pouch button is left
      pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('critter-roll:v2'));s.pouch=[57];localStorage.setItem('critter-roll:v2',JSON.stringify(s))})()"); pg.reload(); pg.wait_for_timeout(1300)
      st=pg.evaluate("({k:APP.game.state.caught.some(c=>c.seed===57), u:(APP.game.state.unseen||[]).includes(57), p:(APP.game.state.pouch||[]).length, b:!!document.getElementById('pouch')})")
      ck('review copy: a pouch held from before is kept on load, marked new, and no pouch button is left', st=={'k':True,'u':True,'p':0,'b':False}, st)
  else:
    kill('seen'); print('every defeated critter you do not own drops an orb (even of a known species):', pg.evaluate("ACT.orbs().length+APP.game.state.pouch.length"))
    kill('new'); print('a defeated critter of a NEW species drops an orb:', pg.evaluate("ACT.orbs().length"), '| the orb carries its type colour:', pg.evaluate("ACT.orbs()[0]&&ACT.orbs()[0].k.element.color"))
    pg.screenshot(path='/tmp/orb.png')
    # collect: stand on it
    pg.evaluate("(()=>{const o=ACT.orbs()[0],p=WORLD.pos();WORLD.setPos(o.x,o.y+4)})()"); pg.wait_for_timeout(500)
    print('walking over it collects it:', pg.evaluate("[ACT.orbs().length, APP.game.state.pouch.length]"), '| pouch icon shown with the count:', pg.evaluate("[!document.getElementById('pouch').hidden, document.querySelector('#pouch b').textContent]"))
    # the screen is not cluttered: after several defeats there is still only the small pouch icon
    for i in range(3):
      kill('new'); pg.evaluate("(()=>{const o=ACT.orbs()[0];if(o)WORLD.setPos(o.x,o.y+4)})()"); pg.wait_for_timeout(500)
    print('after more defeats: pouch holds', pg.evaluate("APP.game.state.pouch.length"), '| visible HUD extras besides the pouch:', pg.evaluate("[...document.querySelectorAll('#hud > *')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(e=>e.id||e.className).filter(x=>['keepbar','offer'].includes(x))"))
    # open the pouch: the full card
    pg.click('#pouch'); pg.wait_for_timeout(600); t=pg.inner_text('#screen'); first=pg.evaluate("APP.game.state.pouch[0]"); nm=pg.evaluate("(s)=>APP.game.make(s,1).name", first)
    print('the pouch opens the critter card:', nm in t, '| shows type / ability / moves:', 'Ability' in t and 'Moves' in t, '| has Keep and Let it go:', 'Keep (' in t and 'Let it go' in t, '| note:', [l for l in t.split('\n') if 'Dropped by' in l][0][:70])
    pg.screenshot(path='/tmp/card.png')
    # keep it: same price as grass (keep cost + free sighting)
    a=pg.evaluate("({n:APP.game.state.caught.length,used:APP.game.state.used,sight:APP.game.state.sight.n,pouch:APP.game.state.pouch.length})"); pg.locator('#screen button', has_text='Keep (').first.click(); pg.wait_for_timeout(400); c=pg.evaluate("({n:APP.game.state.caught.length,used:APP.game.state.used,sight:APP.game.state.sight.n,pouch:APP.game.state.pouch.length,stage:APP.game.state.caught[0].stage,seed:APP.game.state.caught[0].seed})")
    print('kept:', a['n'],'->',c['n'], '| rolls used', a['used'],'->',c['used'], '| free sighting', a['sight'],'->',c['sight'], '| pouch', a['pouch'],'->',c['pouch'], '| it was the one shown:', c['seed']==first, '| joins at stage', c['stage'])
    # next critter, let one go
    t=pg.inner_text('#screen'); print('after keeping the button offers the next critter:', 'Next critter' in t)
    pg.locator('#screen button', has_text='Next critter').click(); pg.wait_for_timeout(400); n0=pg.evaluate("APP.game.state.pouch.length"); pg.locator('#screen button', has_text='Let it go').first.click(); pg.wait_for_timeout(400)
    print('letting one go removes it from the pouch:', n0, '->', pg.evaluate("APP.game.state.pouch.length"), '| no critter was added:', pg.evaluate("APP.game.state.caught.length")==c['n'])
    # back chip closes and leaves the rest
    n1=pg.evaluate("APP.game.state.pouch.length"); pg.evaluate("APP.close()"); pg.wait_for_timeout(300); print('closing the card leaves the rest in the pouch:', n1, '->', pg.evaluate("APP.game.state.pouch.length"), '| world playable again:', pg.evaluate("[!WORLD.paused, !document.getElementById('hud').hidden]"))
    # not enough rolls: disabled, nothing charged
    pg.evaluate("APP.game.update({used:20,day:new Date().toDateString()})"); pg.click('#pouch'); pg.wait_for_timeout(500); t=pg.inner_text('#screen'); a=pg.evaluate("APP.game.state.caught.length")
    print('no rolls left:', 'Needs' in t, '| keep button disabled:', pg.evaluate("[...document.querySelectorAll('#screen button')].filter(b=>/Needs \\d/.test(b.innerText)).every(b=>b.disabled)")); pg.evaluate("APP.close(); APP.game.update({used:0})")
    # sightings used up costs one more
    print('price with / without free sightings:', pg.evaluate("(()=>{const g=APP.game,k=g.make(5,1);const a=g.actKeepCost(k).cost;g.update({sight:{day:new Date().toDateString(),n:40}});const b=g.actKeepCost(k).cost;g.update({sight:{day:new Date().toDateString(),n:0}});return [a,b]})()"))
    pg.evaluate("APP.game.update({pouch:[]})"); foe('rare'); tap(); pg.wait_for_timeout(700); print('a rare critter drops one too (orbs):', pg.evaluate("ACT.orbs().length + APP.game.state.pouch.length"), '| its rarity is Rare or better:', pg.evaluate("['Rare','Mythic'].includes(APP.game.make(window.__k,1).rarity)"))
    pg.evaluate("APP.game.update({pouch:[APP.game.state.caught[0].seed]})"); pg.evaluate("(()=>{ACT.enemies.splice(0);ACT.orbs().splice(0);ACT.spawn(1);const m=ACT.enemies[0];window.__own=APP.game.worthyOwned=APP.game.actWorthy({seed:APP.game.state.caught[0].seed})})()"); print('a critter you already keep does not drop one:', not pg.evaluate('window.__own'))
    # expiry, full pouch, map change
    pg.evaluate("ACT.orbs().forEach(o=>o.t=o.life-0.1)"); pg.wait_for_timeout(400); print('uncollected orbs fade away:', pg.evaluate("ACT.orbs().length"))
    pg.evaluate("APP.game.update({pouch:[11,12,13,14,15,16,17,18]})"); kill('new'); pg.evaluate("(()=>{const o=ACT.orbs()[0];if(o)WORLD.setPos(o.x,o.y+4)})()"); pg.wait_for_timeout(500); print('full pouch (8): the orb stays on the ground, pouch', pg.evaluate("[ACT.orbs().length, APP.game.state.pouch.length]"))
    pg.evaluate("WORLD.enter('frost'); WORLD.setPaused(false)"); pg.wait_for_timeout(600); print('changing map clears orbs, the pouch stays:', pg.evaluate("[ACT.orbs().length, APP.game.state.pouch.length]"))
    # saves
    s=pg.evaluate("localStorage.getItem('critter-roll:v2')"); print('save holds the pouch:', '"pouch":[11' in s)
    pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('critter-roll:v2'));delete s.pouch;localStorage.setItem('critter-roll:v2',JSON.stringify(s))})()"); pg.reload(); pg.wait_for_timeout(1300); print('old save without pouch loads:', pg.evaluate("JSON.stringify(APP.game.state.pouch)"))
  print('errors:', errs or 'none'); b.close()
scenario.finish()
done()
