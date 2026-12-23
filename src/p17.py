from cr_scenarios import Scenarios
from chk import check, done
# New player first run with REAL defaults (no seed hook): test mode, rolls chip, intro dialog, starter choice.
import json
from playwright.sync_api import sync_playwright
errors=[]

scenario = Scenarios(
    starter=(),
    hints=('starter',),
    reload=('starter',),
    returning=(),
)

with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True)
    if scenario('starter'):
        pg=ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type=='error' and 'ERR_NAME' not in m.text else None)
        pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1500)
        print('title screen first: shown', pg.is_visible('#title'), '| the light is a button:', pg.evaluate("document.getElementById('title-light').getAttribute('aria-label')"), '| HUD hidden:', pg.evaluate("document.getElementById('hud').hidden"))
        check('accessible title hides HUD', pg.is_visible('#title') and pg.get_attribute('#title-light','aria-label') and pg.is_hidden('#hud'))
        pg.screenshot(path='/tmp/t_title.png'); pg.click('#title-light'); pg.wait_for_timeout(1000)   # the title crosses into the game like a zone change (0.65 s)
        print('new player: test mode', pg.evaluate("APP.game.props.testMode"), '| rolls chip:', pg.inner_text('#c-rolls'), '| intro dialog:', pg.evaluate("APP.dialog && APP.dialog.name"))
        check('new profile uses real defaults', not pg.evaluate('APP.game.props.testMode') and pg.inner_text('#c-rolls')=='20')
        pg.screenshot(path='/tmp/t_intro.png')
        for _ in range(6): pg.evaluate("APP.advance()"); pg.wait_for_timeout(30)
        pg.wait_for_timeout(200); print('starter screen open:', pg.is_visible('#starter'), '| by the door:', pg.evaluate("WORLD.map.objects.filter(o=>o.kind==='starter').map(o=>o.label)"))   # no choice screen (UI rework phase 7): three wait by Home's door
        pg.screenshot(path='/tmp/t_starter.png')
        seeds=pg.evaluate("APP.game.starters()"); types=pg.evaluate("APP.game.starters().map(s=>APP.game.make(s,1).element.name)"); print('starter types:', types, '| same on reload:', seeds)
        check('three starter types', types==['Ember','Tide','Moss'], types)
        door=pg.evaluate("WORLD.pos()"); o=pg.evaluate("(()=>{const o=WORLD.map.objects.filter(o=>o.kind==='starter')[1];return [o.x+0.5,o.y+0.5]})()")
        pg.evaluate(f"WORLD.setPos({o[0]}*WORLD.TS,{o[1]+0.5}*WORLD.TS); WORLD.step(1/60)"); pg.wait_for_timeout(200); pg.click('#act'); pg.wait_for_timeout(900)
        pg.evaluate("APP.dialog&&APP.dialog.shown<APP.dialog.lines[0].length&&APP.advance()"); pg.wait_for_timeout(200)
        pg.locator('#dlg-choices button').first.click(); pg.wait_for_timeout(200); pg.evaluate(f"WORLD.setPos({door['x']},{door['y']})")
        st=pg.evaluate("({caught:APP.game.state.caught, party:APP.game.state.party, intro:APP.game.state.intro, seen:APP.game.state.seen.length, xp:APP.game.state.xp})")
        print('after choosing:', st, '| Fern says:', pg.evaluate("APP.dialog.lines[0]"))
        check('chosen starter becomes first walker', st['intro'] and len(st['caught'])==1 and st['caught'][0]['seed']==seeds[1] and st['party']==[seeds[1]], st)
        for _ in range(6): pg.evaluate("APP.advance()"); pg.wait_for_timeout(30)
        pg.wait_for_timeout(200); print('no goal pill, no arrow:', pg.evaluate("!document.getElementById('goal')"))
    if scenario('hints'):
        # walk toward grass to see arrow + first grass hint
        pg.evaluate("window.__r=Math.random; Math.random=()=>0.999")
        pg.screenshot(path='/tmp/t_goal.png')
        pg.evaluate("(()=>{ const M=WORLD.map; for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++) if(M.grid[y][x]==='W'){ WORLD.setPos((x+0.5)*WORLD.TS,(y+0.7)*WORLD.TS); WORLD.step(1/60); return; } })()")
        pg.wait_for_timeout(250); t1=pg.evaluate("WORLD.lastSay()")
        pg.evaluate("WORLD.setPos(21.9*WORLD.TS, 23.6*WORLD.TS); WORLD.step(1/60)"); pg.wait_for_timeout(5000)
        pg.evaluate("(()=>{ const M=WORLD.map; for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++) if(M.grid[y][x]==='W'){ WORLD.setPos((x+0.5)*WORLD.TS,(y+0.7)*WORLD.TS); WORLD.step(1/60); return; } })()"); pg.wait_for_timeout(250)
        print('grass hint first time:', t1[:45], '| shown again?', pg.evaluate("document.getElementById('toast').hidden ? 'no' : WORLD.lastSay().slice(0,30)"), '| hints saved:', pg.evaluate("APP.game.state.hints"))
        # zone + battle hints
        pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{test:true})})")
        pg.evaluate("WORLD.enter('moss')"); pg.wait_for_timeout(1300); print('zone hint:', pg.evaluate("APP.game.state.hints.includes('zone')"))
        pg.evaluate("APP.open('battle')"); pg.wait_for_timeout(700); print('battle hint:', pg.evaluate("APP.game.state.hints.includes('battle')")); pg.evaluate("APP.close()")
        check('retired hints stay absent', pg.evaluate("!APP.game.state.hints.some(k=>['grass','zone','battle'].includes(k))"))
    if scenario('reload'):
        pg.wait_for_timeout(1300); pg.reload(); pg.wait_for_timeout(1500)
        print('after reload: no intro again:', pg.evaluate("APP.dialog === null"), '| starter hidden:', pg.evaluate("document.getElementById('starter').hidden"), '| track kept:', pg.evaluate("APP.game.state.settings.track"))
        check('no repeated intro', pg.evaluate("!APP.dialog && document.getElementById('starter').hidden && APP.game.state.settings.track"))
        ctx.close()
    if scenario('returning'):
        # existing player from an older version: has critters, test on, no intro field
        ctx=b.new_context(); pg=ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.add_init_script("localStorage.getItem('critter-roll:v2') || localStorage.setItem('critter-roll:v2', JSON.stringify({caught:[{seed:12,stage:2}],essence:5,wins:2,settings:{sound:true,vibrate:true,calm:false,test:true,daynight:true}}))")
        pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1500)
        print('existing player: intro shown:', pg.evaluate("!!APP.dialog"), '| test mode kept:', pg.evaluate("APP.game.props.testMode"))
        check('older save retains critter and mode', pg.evaluate("!APP.dialog && APP.game.props.testMode && APP.game.state.caught.some(c=>c.seed===12)"))
    b.close()
print('errors:', errors if errors else 'none')
check('no browser errors', not errors, errors)
scenario.finish()
done()
