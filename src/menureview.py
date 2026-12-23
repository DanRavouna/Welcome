from cr_scenarios import Scenarios
# The menu review (docs/menu-review/07-agreed.md), played through the menus. Meaning: the house is the menu; away from home you carry a light and the ones who walk with you.
# Covers: 4 the hidden level chip, 2 no pocket in a duel, 5 Back closes the top layer, 3 letting go (the 0.4 s guard, the last walker stays, the day's pay),
# 7 growing by staying, 8/22 the pocket (a down walker rests), 10 the basket, 12 the page from the pocket and Fern's book, 13 Settings alone,
# 15 the chests' own lines, 21 the memory lines (20, the fires over Home's door, is checked by eye from a screenshot only). Runs with the seed hook.
from playwright.sync_api import sync_playwright
from chk import check, done
import time
errs = []

scenario = Scenarios(
    hud=(),
    duel=(),
    pocket=(),
    walker=(),
    settings=('walker',),
    send_home=('walker',),
    release=('send_home',),
    book=(),
    basket=(),
    growth=(),
    chest=(),
    memory=('book',),
)

with sync_playwright() as p:
  b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.on('pageerror', lambda e: errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_function("typeof APP!=='undefined' && APP.game"); pg.wait_for_timeout(800)
  pg.evaluate("""APP.game.update({caught:[{seed:57,stage:1,lv:5,d:'2000-01-01'},{seed:9,stage:1,lv:7,d:'2000-01-01'},{seed:2,stage:1,lv:9,at:'town',first:1,d:'2000-01-01'}],party:[2,9,57],fighter:2,intro:true,essence:40,
    settings:Object.assign({},APP.game.state.settings,{weather:false,ambient:false})}); document.getElementById('tip')&&(document.getElementById('tip').hidden=true)""")
  pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(900)

  if scenario('hud'):
    # 4: the level chip hidden takes no space
    lv = pg.evaluate("(()=>{const c=document.getElementById('c-lv'); if(!c) return null; c.hidden=true; const r=c.getBoundingClientRect(); return [getComputedStyle(c).display, r.width]})()")
    check('4: the hidden level chip takes no space', lv == ['none', 0], lv)

  if scenario('duel'):
    # 2: no pocket in a duel (a real duel on the map: the portrait is dimmed and locked, opening does nothing; it opens again once the duel is over)
    pg.evaluate("APP.startTrainer(Object.values(WORLD.allNpcs()).flat().find(n=>n.id==='wren'))"); pg.wait_for_timeout(900)
    pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(300)
    check('2: in a duel the pocket stays shut and its button is locked', pg.evaluate("ACT.dueling() && document.getElementById('menu').hidden && document.getElementById('b-menu').classList.contains('locked')"),
          pg.evaluate("[ACT.dueling(), document.getElementById('menu').hidden, document.getElementById('b-menu').className]"))
    pg.evaluate("ACT.abortDuel ? ACT.abortDuel('') : 0"); pg.wait_for_timeout(500)
    if pg.evaluate("ACT.dueling()"): pg.reload(); pg.wait_for_function("typeof APP!=='undefined' && APP.game"); pg.wait_for_timeout(800); pg.evaluate("document.getElementById('tip')&&(document.getElementById('tip').hidden=true); WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(900)
    for _ in range(6):
      if not pg.evaluate("!!APP.dialog"): break
      pg.evaluate("APP.advance()"); pg.wait_for_timeout(80)

  if scenario('pocket'):
    # 8, 22: the pocket: a light, the carried things, the walkers with Page / First / Go home; a down walker rests (turned on its side)
    pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(300)
    rows = pg.evaluate("[...document.querySelectorAll('#m-grid .walker')].length")
    check('8: the pocket lists the three walkers', rows == 3, rows)
    check('8: Save and Settings sit on the rail, not as tiles', pg.evaluate("!!document.getElementById('m-save') && !!document.getElementById('m-set') && !document.querySelector('#m-grid [data-tile]:not([data-tile=dev])')"))
    # 5: Back closes the pocket, and the game stays
    pg.go_back(); pg.wait_for_timeout(400)
    check('5: Back closes the pocket and the game stays loaded', pg.evaluate("document.getElementById('menu').hidden && typeof APP!=='undefined'"), pg.url[-30:])

  if scenario('walker'):
    # 12: Page from the pocket opens only that walker's page; Next walker; it closes back to the pocket; no "Collection" away from home
    pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(300)
    pg.locator('#m-grid [data-page="2"]').click(); pg.wait_for_timeout(400)
    check('12: Page opens that walker\'s page, with no "Collection" away from home', pg.evaluate("APP.game.state.selected")==2 and pg.locator('#screen button:has-text("Collection")').count()==0)
    check('12: the starter\'s page reads "Met at your door."', 'Met at your door.' in pg.inner_text('#screen main'))
    check('12: the fold summary is at least 44 px tall', pg.locator('#screen summary').bounding_box()['height'] >= 44)
    pg.click('#next-walker'); pg.wait_for_timeout(200)
    check('12: Next walker shows the next one who walks with you', pg.evaluate("APP.game.state.selected")==9)
    check('12: the lead\'s bars stand as a faint outline on another walker\'s page', pg.locator('#screen .leadbar').count() >= 4)
    pg.click('#close-screen'); pg.wait_for_timeout(300)
    check('12: the page closes back to the pocket', pg.evaluate("!document.getElementById('menu').hidden && document.getElementById('screen').hidden"))

  if scenario('settings'):
    # 13: Settings on its own page, back to the pocket
    pg.click('#m-set'); pg.wait_for_timeout(300)
    t = pg.inner_text('#screen')
    check('13: Settings holds only its toggles (no fires, no light or essence chips)', 'Settings' in t and 'four fires' not in t and pg.locator('#screen header').count()==0, t[:80])
    pg.click('#close-screen'); pg.wait_for_timeout(300)
    check('13: Settings closes back to the pocket', pg.evaluate("!document.getElementById('menu').hidden"))

  if scenario('send_home'):
    # 3: Go home is armed first; a second tap inside 0.4 s does nothing
    pg.locator('#m-grid [data-home="57"]').click(); pg.wait_for_timeout(80)
    check('3: the first tap arms "Go home?"', pg.inner_text('#m-grid [data-home="57"]').strip()=='Go home?')
    pg.locator('#m-grid [data-home="57"]').click()
    check('3: a second tap inside 0.4 s does nothing', pg.evaluate("APP.game.partySeeds()")==[2,9,57])
    pg.wait_for_timeout(450); pg.locator('#m-grid [data-home="57"]').click(); pg.wait_for_timeout(150)
    check('3: a second tap after 0.4 s sends it home', pg.evaluate("APP.game.partySeeds()")==[2,9])
    pg.evaluate("APP.closeMenu()"); pg.wait_for_timeout(200)

  if scenario('release'):
    # 3: letting go on a page: armed first, 2 essence for a critter kept on an earlier day, nothing for one kept today; the last walker stays with you
    pg.evaluate("APP.open('dex','book'); APP.game.setState({selected:57})"); pg.wait_for_timeout(300)
    e0 = pg.evaluate("APP.game.state.essence")
    pg.evaluate("APP.game.renderVals().release()"); pg.wait_for_timeout(450); pg.evaluate("APP.game.renderVals().releaseNow()"); pg.wait_for_timeout(200)
    check('3: a critter kept on an earlier day goes, and leaves 2 essence', pg.evaluate("!APP.game.state.caught.some(e=>e.seed===57)") and pg.evaluate("APP.game.state.essence")==e0+2)
    pg.evaluate("APP.game.update({caught:[{seed:77,stage:1,lv:1,d:(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()}].concat(APP.game.state.caught)}); APP.game.setState({selected:77})"); pg.wait_for_timeout(200)
    e1 = pg.evaluate("APP.game.state.essence")
    pg.evaluate("APP.game.renderVals().release()"); pg.wait_for_timeout(450); pg.evaluate("APP.game.renderVals().releaseNow()"); pg.wait_for_timeout(200)
    check('3: a critter kept today goes, and pays nothing', pg.evaluate("!APP.game.state.caught.some(e=>e.seed===77)") and pg.evaluate("APP.game.state.essence")==e1)
    pg.evaluate("APP.game.update({party:[2]}); APP.game.setState({selected:2})"); pg.wait_for_timeout(200)
    check('3: the last walker stays with you', pg.evaluate("APP.game.renderVals().releaseLabel")=='It stays with you')
    pg.evaluate("APP.close()"); pg.wait_for_timeout(200)

  if scenario('book'):
    # 12: Fern's book at home: newest first, one switch, the kind marks jump, the scroll is kept after a page
    many = ','.join("{seed:%d,stage:1,lv:3}" % s for s in range(100, 160, 2))
    pg.evaluate("APP.game.update({caught:[%s].concat(APP.game.state.caught), party:[2,9]})" % many)
    pg.evaluate("WORLD.enter('in-home'); APP.open('dex','book')"); pg.wait_for_timeout(400)
    check('12: the book is Fern\'s book, newest first', pg.inner_text('#screen nav span')=='Fern’s book' and pg.evaluate("APP.game.renderVals().caught[0].seed")==100)
    check('12: no type or sort chips, counts or instruction line', pg.locator('#screen [aria-label="Filter by type"]').count()==0 and 'Showing' not in pg.inner_text('#screen main') and 'Tap a critter' not in pg.inner_text('#screen main'))
    pg.evaluate("document.querySelector('#screen main').scrollTop=1200"); pg.wait_for_timeout(100); s0 = pg.evaluate("document.querySelector('#screen main').scrollTop")
    pg.evaluate("[...document.querySelectorAll('#screen main button')].filter(b=>b.getBoundingClientRect().top>200)[0].click()"); pg.wait_for_timeout(300)
    pg.locator('#screen button:has-text("Collection")').click(); pg.wait_for_timeout(300)
    check('12: the scroll is kept when you come back from a page', abs(pg.evaluate("document.querySelector('#screen main').scrollTop")-s0) < 2, [s0, pg.evaluate("document.querySelector('#screen main').scrollTop")])
    pg.locator('#screen button:has-text("By kind")').click(); pg.wait_for_timeout(300)
    marks = pg.evaluate("[...document.querySelectorAll('#screen .kmark')].map(m=>Math.round(m.getBoundingClientRect().height))")
    check('12: by kind, a row of eight marks, each 44 px tall', len(marks)==8 and min(marks)>=44, marks)
    kind = pg.evaluate("document.querySelector('#screen .kindhead').dataset.kind")
    pg.evaluate("document.querySelector('#screen main').scrollTop=0")
    pg.evaluate("(k)=>document.querySelector('#screen .kmark[aria-label=\"'+k+'\"]').click()", pg.evaluate("[...document.querySelectorAll('#screen .kindhead')].slice(-1)[0].dataset.kind")); pg.wait_for_timeout(200)
    check('12: a kind mark jumps to that kind', pg.evaluate("document.querySelector('#screen main').scrollTop") > 0)
    pg.evaluate("APP.close()"); pg.wait_for_timeout(200)

  if scenario('basket'):
    # 10: the basket: walkers first, then the free frames, then sleepers by level
    pg.evaluate("APP.openPanel('party')"); pg.wait_for_timeout(300)
    check('10: the basket is called the basket', 'basket' in pg.inner_text('#party-title').lower())
    pg.evaluate("APP.closePanel()"); pg.wait_for_timeout(200)

  if scenario('growth'):
    # 7: growing: the motes gather while you stay still; the name stays, the stage's own name is the species line
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false); APP.game.update({essence:40})"); pg.wait_for_timeout(700)
    n0 = pg.evaluate("APP.game.make(9,1).name")
    pg.evaluate("APP.growStart(9)"); t0 = time.time(); log = []
    while time.time() - t0 < 3.0:
      g = pg.evaluate("APP.growing()"); log.append((round(time.time()-t0, 2), g and round(g['t'], 2)));
      if g is None and time.time()-t0 > 0.3: break
      pg.wait_for_timeout(100)
    print('grow stay over real time:', log)
    e9 = pg.evaluate("APP.game.state.caught.find(e=>e.seed===9)")
    check('7: staying still grows it to stage 2, about 1.5 s after it starts', e9['stage']==2 and 1.3 < log[-1][0] < 2.2, log[-1])
    check('7: the name stays through the stages', pg.evaluate("APP.game.make(9,2).name")==n0 and pg.evaluate("!!APP.game.make(9,2).formName"))
    check('7: the essence is spent only when the motes land', pg.evaluate("APP.game.state.essence")==25)

  if scenario('chest'):
    # 15: a chest reads its own line, then what is inside; no number, no "!"
    pg.evaluate("WORLD.enter('route-cc-shoals'); WORLD.setPaused(false)"); pg.wait_for_timeout(400)
    pg.evaluate("(()=>{const o=WORLD.objects.find(x=>x.id==='cc-chest1'); WORLD.setPos((o.x+1.5)*WORLD.TS,(o.y+0.6)*WORLD.TS)})()")
    pg.wait_for_function("document.getElementById('act-label').textContent==='Open the chest'", timeout=4000); pg.click('#act'); pg.wait_for_timeout(200)
    said = pg.evaluate("WORLD.lastSay()")
    check('15: the chest reads its own line, then what is inside, with no amount and no "!"', said.startswith('A chest, crusted with salt.') and 'Inside,' in said and '!' not in said and not any(ch.isdigit() for ch in said), said)

  if scenario('memory'):
    # 21: whoever walks with you when a fire is kept remembers it (two lines at most, plus where it was kept)
    for k in ['fire:wren', 'fire:glacia', 'lamp']: pg.evaluate("(k)=>APP.remember(k)", k)
    mem = pg.evaluate("APP.game.state.caught.find(e=>e.seed===2).mem")
    check('21: a walker keeps up to two more lines', mem == ['fire:wren', 'fire:glacia'], mem)
    check('21: a critter that did not walk keeps none', pg.evaluate("!APP.game.state.caught.find(e=>e.seed===100).mem"))

  check('no page errors', not errs, errs); b.close()
scenario.finish()
done()
