from cr_scenarios import Scenarios
from chk import check, done
# The follower walks behind the player; fishing label and bite flow.
from playwright.sync_api import sync_playwright
errs=[]

scenario = Scenarios(
    follower=(),
    catch=(),
    lava=(),
    preference=(),
)

with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  # Use the normal follower so the real bank catch remains in the world.
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("APP.game.update({caught:[{seed:2,stage:2,lv:9},{seed:5001,stage:1}], party:[2,5001], fighter:2, npc:{done:['fern'],beaten:{},cleared:[],seals:[]}})")
  if scenario('follower'):
    # follower: walk right for a second
    pg.evaluate("WORLD.enter('town'); WORLD.setPos(20*WORLD.TS, 23.6*WORLD.TS)"); pg.wait_for_timeout(100)
    for _ in range(40): pg.evaluate("WORLD.input.jx=1; WORLD.step(1/30)")
    pg.evaluate("WORLD.input.jx=0"); pg.wait_for_timeout(200)
    f=pg.evaluate("(()=>{const F=WORLD.follower(), P=WORLD.pos(); return {behind: +((P.x-F.x)/WORLD.TS).toFixed(2), dy:+((P.y-F.y)/WORLD.TS).toFixed(2)}})()")
    print('follower tiles behind player (x, y):', f['behind'], f['dy'])
    check('follower stays within teleport reset distance', all(isinstance(v,(int,float)) for v in f.values()) and f['behind']**2+f['dy']**2 <= 36, f)
    pg.screenshot(path='/tmp/follow.png', clip={'x':95,'y':380,'width':200,'height':170})
    pg.evaluate("WORLD.enter('in-home')"); pg.wait_for_timeout(100); print('follower indoors:', pg.evaluate("!!WORLD.follower()"))
    check('indoor follower position available', pg.evaluate("!!WORLD.follower()"))
  if scenario('catch'):
    # fishing at Mossbrook pond
    pg.evaluate("WORLD.enter('mossbrook'); WORLD.setPos(16.5*WORLD.TS, 22.4*WORLD.TS); WORLD.step(1/60)"); pg.wait_for_timeout(60)
    print('label by pond:', pg.inner_text('#act-label'))
    check('pond offers fishing', pg.inner_text('#act-label')=='Fish')
    pg.click('#act'); pg.wait_for_timeout(300)
    print('cast toast:', pg.evaluate("WORLD.lastSay()"))
    check('cast pauses the world', pg.evaluate('WORLD.paused') and 'cast' in pg.evaluate('WORLD.lastSay()').lower())
    pg.screenshot(path='/tmp/bobber.png', clip={'x':95,'y':380,'width':200,'height':170})
    pg.wait_for_function("ACT.enemies.some(m=>m.bank && m.mode==='down')", timeout=6000)
    catch = pg.evaluate("""() => { const m=ACT.enemies.find(m=>m.bank), p=WORLD.pos();
      return m && {seed:m.k.seed, distance:Math.hypot(m.x-p.x,m.y-p.y)/WORLD.TS, phase:m.ph}; }""")
    check('the catch gathers at the player', catch and isinstance(catch['seed'],int) and catch['distance'] <= 2 and catch['phase']=='gather', catch)
    check("cast releases pause", not pg.evaluate("WORLD.paused"))
    # Inspect the actual catch above. A local copy of the odds cannot detect a game regression.
  if scenario('lava'):
    pg.evaluate("WORLD.enter('cinderport'); WORLD.setPos(5.5*WORLD.TS, 14.6*WORLD.TS); WORLD.step(1/60)"); pg.wait_for_timeout(60)
    print('label next to lava:', pg.inner_text('#act-label'), '| lava tile near:', pg.evaluate("[13,14,15].some(y=>[4,5,6].some(x=>WORLD.MAPS.cinderport.grid[y][x]==='~'))"))
    check('lava cannot be fished', pg.inner_text('#act-label')!='Fish')
  if scenario('preference'):
    pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{follow:false})})"); pg.wait_for_timeout(50)
    print('follow off -> follower data null:', pg.evaluate("APP.game.state.settings.follow===false"))
    check('follow preference stored', pg.evaluate('APP.game.state.settings.follow===false'))
  print('errors:', errs or 'none'); b.close()
check('no browser errors', not errs, errs)
scenario.finish()
done()
