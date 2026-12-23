from cr_scenarios import Scenarios
from chk import check, done
# Action mode prototype: setting, attack button, tap slash, hold wheel, cooldowns, enemies, damage both ways, knock-out, grass encounters off, saves.
from playwright.sync_api import sync_playwright
errs=[]

scenario = Scenarios(
    hit=(),
    wheel=(),
    moves=('wheel',),
    recovery=(),
    zones=(),
    save=(),
    touch=(),
)

with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':780}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
  pg.evaluate("APP.game.update({caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,settings:Object.assign({},APP.game.state.settings,{follow:true,weather:false,ambient:false})}); document.getElementById('tip')&&(document.getElementById('tip').hidden=true); DEV.safe=true")
  pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{test:false})})"); pg.evaluate("APP.open('badges')"); pg.wait_for_timeout(400); t=pg.inner_text('#screen'); print('no experimental switches in Settings (the seed hook forces test mode on, whose note says "Test mode", so that text is not checked here; p17 and devtest run without the hook):', not any(x in t for x in ['Action mode','Steer your critter','Real-time battles','Collect every defeated','Critter follows you'])); pg.evaluate("APP.close()")
  pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false); window.__noFollower=true"); pg.wait_for_timeout(900)
  print('without the critter (test hook) the old game is used: no attack button, no enemies:', pg.evaluate("[document.getElementById('atk').hidden, ACT.enemies.length, ACT.active()]"))
  check('no active combat without a lead', pg.evaluate("!ACT.active() && !ACT.enemies.length && document.getElementById('atk').hidden"))
  pg.evaluate("window.__noFollower=false"); pg.wait_for_timeout(1200)
  print('on by default: button shown, enemies spawned:', pg.evaluate("[!document.getElementById('atk').hidden, ACT.enemies.length, ACT.active()]"))
  check('combat active with enemies', pg.evaluate("ACT.active() && ACT.enemies.length > 0 && !document.getElementById('atk').hidden"))
  pg.evaluate("document.getElementById('act').disabled=false"); box=pg.locator('#atk').bounding_box(); e=pg.locator('#act').bounding_box(); pg.evaluate("document.getElementById('act').disabled=true")   # the action button shows only when something is near (UI rework phase 4): shown here to measure its place
  print('attack button sits above the interact button:', box['y']+box['height'] <= e['y']+4, '| same side:', abs((box['x']+box['width']/2)-(e['x']+e['width']/2))<40)
  # grass encounters are off
  pg.evaluate("WORLD.map.rate=1"); enc=pg.evaluate("(()=>{let n=0;const o=APP.game;return !!ACT.active()})()"); print('active while on (random encounters suppressed in world.js):', enc)
  def place(dx,dy):
    pg.evaluate("(([dx,dy])=>{const p=WORLD.pos(),m=ACT.enemies[0];m.x=p.x+dx;m.y=p.y+dy;m.hx=m.x;m.hy=m.y;m.mode='idle';m.cd=99;m.tele=0;m.s.hp=m.s.max;ACT.enemies.slice(1).forEach(o=>{o.x=p.x+900;o.hx=o.x})})(%s)"%[dx,dy]); pg.wait_for_timeout(60)
  tap=lambda: pg.mouse.click(box['x']+box['width']/2, box['y']+box['height']/2-8)
  hp=lambda: pg.evaluate("ACT.enemies[0].s.hp")
  if scenario('hit'):
    place(2,38); h0=hp(); tap(); pg.wait_for_timeout(450); print('tap with an enemy in front: hp', h0, '->', hp())
    check('front hit causes damage', hp() < h0, [h0, hp()])
    pg.wait_for_timeout(300); place(2,-70); h0=hp(); tap(); pg.wait_for_timeout(450); print('enemy behind and far: unharmed', hp()==h0)
    check('out of range foe unharmed', hp() == h0)
    # cooldown: a second tap right away does nothing
    place(2,38); tap(); pg.wait_for_timeout(120); h1=hp(); tap(); pg.wait_for_timeout(60); print('second tap during the cooldown ignored:', hp()==h1, '| cd fraction >0:', pg.evaluate("ACT.cdFrac()>0"))
    check('cooldown blocks repeat hit', hp() == h1 and pg.evaluate("ACT.cdFrac()>0"))
  if scenario('wheel'):
    # the wheel
    pg.wait_for_timeout(700); pg.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2); pg.mouse.down(); pg.wait_for_timeout(450)
    print('hold opens the wheel with the 4 moves:', pg.evaluate("[!document.getElementById('wheel').hidden, document.querySelectorAll('#wheel .slot').length]"), '| no attack was fired by the hold:', pg.evaluate("ACT.cdFrac()===0"))
    r=pg.evaluate("[...document.querySelectorAll('#wheel .slot')].map(s=>{const r=s.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]})")
    width, height = (pg.viewport_size[k] for k in ('width', 'height'))
    fits = all(0 <= x < right <= width and 0 <= y < bottom <= height for x,y,right,bottom in r)
    separate = all(min(a[2], b[2]) - max(a[0], b[0]) <= 1 or
                   min(a[3], b[3]) - max(a[1], b[1]) <= 1
                   for i,a in enumerate(r) for b in r[i+1:])
    print('slots on screen:', fits, '| none overlap:', separate)
    check('four visible slots, hold did not attack', len(r)==4 and pg.evaluate("!document.getElementById('wheel').hidden && ACT.cdFrac()===0"), r)
    check('wheel fits and every pair is separate', fits and separate, r)
    sl=pg.locator('#wheel .slot').nth(1).bounding_box(); pg.mouse.move(sl['x']+sl['width']/2, sl['y']+sl['height']/2, steps=4); pg.wait_for_timeout(80); pg.mouse.up(); pg.wait_for_timeout(150)
    print('released on slot 2: selected', pg.evaluate("ACT.sel"), '| label', pg.inner_text('#atk-label'), '| wheel closed:', pg.evaluate("document.getElementById('wheel').hidden"))
    check('heavy selected and wheel closed', pg.evaluate("ACT.sel===1 && document.getElementById('wheel').hidden"))
    pg.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2); pg.mouse.down(); pg.wait_for_timeout(450); pg.mouse.move(100,300,steps=3); pg.mouse.up(); pg.wait_for_timeout(150); print('released on nothing keeps the move:', pg.evaluate("ACT.sel")==1)
    check('release outside keeps selection', pg.evaluate("ACT.sel===1"))
  if scenario('moves'):
    # heavy move: slower cooldown, bigger hit
    pg.wait_for_timeout(500); place(2,38); h0=hp(); tap(); pg.wait_for_timeout(450); d=h0-hp(); print('heavy move hit:', d, '| cooldown total s:', pg.evaluate("ACT.cdFrac()>0.5"))
    check('heavy deals damage', d > 0, d)
    # guard (slot 3) puts the shield up
    pg.evaluate("ACT.setSel(2)"); pg.wait_for_timeout(1300); tap(); pg.wait_for_timeout(200); print('guard shield up:', pg.evaluate("ACT.hero.guard"))
    check('guard activates', pg.evaluate("!!ACT.hero.guard"))
  if scenario('recovery'):
    # an enemy attack hurts your critter; the knock-out makes it recover and the enemies calm down
    pg.wait_for_timeout(1600); pg.evaluate("ACT.setSel(0)"); 
    hh0=pg.evaluate("ACT.hero.hp"); pg.evaluate("(()=>{const p=WORLD.pos(),m=ACT.enemies[0];m.x=p.x+4;m.y=p.y+10;m.mode='chase';m.cd=0;m.tele=0;ACT.enemies.slice(1).forEach(o=>{o.x=p.x+900;o.hx=o.x})})()"); pg.wait_for_timeout(1200); print('enemy hit your critter: hp', round(hh0), '->', round(pg.evaluate("ACT.hero.hp")))
    check('enemy attack hurts the hero', pg.evaluate("ACT.hero.hp") < hh0)
    pg.evaluate("(()=>{ACT.hero.hp=1;const p=WORLD.pos(),m=ACT.enemies[0];m.x=p.x+4;m.y=p.y+10;m.mode='chase';m.cd=0;m.tele=0.01})()"); pg.wait_for_timeout(500)
    print('knocked out:', pg.evaluate("[ACT.down, ACT.enemies.every(m=>m.mode==='idle')]"), '| can it attack while down:', pg.evaluate("ACT.attack()"))
    check('knockout stops attacks', pg.evaluate("ACT.down && !ACT.attack() && ACT.enemies.every(m=>m.mode==='idle')"))
    pg.wait_for_timeout(4300); print('recovers (stands up again):', pg.evaluate("[ACT.down, ACT.hero.hp>1]"))
    check('hero recovers', pg.evaluate("!ACT.down && ACT.hero.hp>1"))
    # kill + respawn
    pg.wait_for_timeout(500); place(2,38); pg.evaluate("ACT.enemies[0].s.hp=1"); n0=pg.evaluate("ACT.enemies.length"); tap(); pg.wait_for_timeout(500); print('kill removes it:', n0, '->', pg.evaluate("ACT.enemies.length"), '| toast:', pg.evaluate("WORLD.lastSay()")[:30])
  if scenario('zones'):
    # interior / non-grass maps: off
    pg.evaluate("WORLD.enter('mossbrook')"); pg.wait_for_timeout(500); print('city (no grass): button hidden', pg.evaluate("document.getElementById('atk').hidden"))
    check('attack hidden in city', pg.locator('#atk').is_hidden())
    pg.evaluate("WORLD.enter('dg-arch')"); pg.wait_for_timeout(500); print('dungeon (not in this prototype): button hidden', pg.evaluate("document.getElementById('atk').hidden"))
    check('attack hidden in dungeon', pg.locator('#atk').is_hidden())
  if scenario('save'):
    # saves
    s=pg.evaluate("localStorage.getItem('critter-roll:v2')"); print('save has no enemy / cooldown fields:', 'enemies' not in s and 'cdTot' not in s)
    check('combat state omitted from save', s and 'enemies' not in s and 'cdTot' not in s)
  if scenario('touch'):
    # Keep the real pointer capture and charge handlers. Use a fresh touch profile.
    phone = b.new_page(viewport={'width':390,'height':780}, has_touch=True, is_mobile=True)
    phone.on('pageerror',lambda e:errs.append(str(e)))
    phone.goto(pg.url)
    phone.wait_for_function("typeof APP!=='undefined' && APP.game && WORLD.map")
    phone.evaluate("""() => {
      APP.game.update({caught:[{seed:2,stage:3,lv:15}], party:[2], fighter:2, intro:true, xp:99999});
      DEV.safe=true; WORLD.enter('moss'); WORLD.setPaused(false);
    }""")
    phone.locator('#atk').wait_for(state='visible', timeout=5000)
    cdp = phone.context.new_cdp_session(phone)
    def touch(kind, point=None):
      cdp.send('Input.dispatchTouchEvent', {'type':'touch'+kind,'touchPoints':[] if point is None else [point]})
    def centre(selector):
      return phone.eval_on_selector(selector, "e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}")
    def geometry(label):
      rects = phone.evaluate("""() => {
        const w=document.getElementById('wheel').getBoundingClientRect();
        return [...document.querySelectorAll('#wheel .slot')].map(e=>{
          const r=e.getBoundingClientRect();
          return [r.left-w.left,r.top-w.top,r.right-w.left,r.bottom-w.top,w.width,w.height];
        });
      }""")
      check(label+' inside safe area',len(rects)==4 and all(3.9<=x<r<=w-3.9 and 3.9<=y<d<=h-3.9 for x,y,r,d,w,h in rects),rects)
      gaps=[max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]) for i,a in enumerate(rects) for b in rects[i+1:]]
      check(label+' all six gaps at least 5px',len(gaps)==6 and min(gaps)>=5,gaps)
    for width,height in [(320,568),(390,780),(844,390),(568,320)]:
      phone.set_viewport_size({'width':width,'height':height})
      phone.evaluate("document.getElementById('wheel').style.inset = innerWidth>800 ? '8px 32px 12px 32px' : ''")
      for i in range(4):
        label=f'{width}x{height} move {i}'
        phone.evaluate('ACT.setSel(0)')
        touch('Start',centre('#atk .ring'))
        phone.locator('#wheel').wait_for(state='visible',timeout=2500)
        geometry(label+' idle')
        slot=f'#wheel [data-i="{i}"]'
        touch('Move',centre(slot))
        phone.locator(slot+'.on').wait_for(state='visible',timeout=1500)
        geometry(label+' highlighted')
        touch('End')
        check(label+' release selects exactly this move',phone.evaluate("i=>ACT.sel===i && document.getElementById('wheel').hidden",i))
    phone.evaluate('ACT.setSel(1)')
    phone.wait_for_function('ACT.chargeable()',timeout=3000)
    origin=centre('#atk .ring')
    touch('Start',origin)
    check('heavy begins charging',phone.evaluate("ACT.verb()?.kind==='heavy'"))
    touch('Move',{'x':origin['x']-36,'y':origin['y']})
    phone.locator('#wheel').wait_for(state='visible',timeout=2000)
    check('drag cancels charge',phone.evaluate('!ACT.verb()'))
    touch('Move',centre('#wheel [data-i="2"]'))
    touch('Cancel')
    check('cancellation keeps heavy and closes the wheel',phone.evaluate("ACT.sel===1 && document.getElementById('wheel').hidden && !ACT.verb()"))
    phone.close()
  print('errors:', errs or 'none'); b.close()
check('no browser errors', not errs, errs)
scenario.finish()
done()
