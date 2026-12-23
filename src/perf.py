"""4x CPU throttle. Validate samples while leaving hardware-dependent budgets to calibration."""
import math
import time
from playwright.sync_api import sync_playwright
from chk import check, done
from cr_scenarios import Scenarios

scenario = Scenarios(startup=(), render=(), update=(), frames=())
errors = []


def record(name, ms):
    print(name, ms, 'ms')
    check(name + ' valid duration', math.isfinite(ms) and ms >= 0, ms)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width':390,'height':844}, device_scale_factor=3, has_touch=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    ctx.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': 4})
    start = time.perf_counter()
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html')
    pg.wait_for_function("typeof APP !== 'undefined' && APP.game && APP.game.state && APP.game.state.seen")
    if scenario('startup'):
        elapsed = (time.perf_counter()-start)*1000
        check('startup recorded', elapsed > 0, elapsed)
        record('load to playable', elapsed)
    pg.evaluate("""() => {
        Math.random=()=>0.999;
        const caught=[];
        for(let i=1;caught.length<150;i+=37) caught.push({seed:i,stage:1+(i%3)});
        APP.game.update({caught});
        window.measure = fn => {const t=performance.now(); fn(); return performance.now()-t};
    }""")
    check('150 critter fixture', pg.evaluate('APP.game.state.caught.length')==150)
    if scenario('render'):
        samples = pg.evaluate("""() => {
            const g=APP.game, r={};
            r.renderVals_150=measure(()=>g.renderVals());
            r.renderVals_again=measure(()=>g.renderVals());
            g.setState({tab:'dex'});
            r.openDex_first=measure(()=>APP.open('dex')); APP.close();
            g.setState({dexView:'species'});
            r.openSpecies=measure(()=>{APP.open('dex');g.setState({dexView:'species'});g.renderVals()});
            APP.close();
            return r;
        }""")
        check('all render samples present', len(samples)==4, samples)
        for key, value in samples.items():
            record(key, value)
    if scenario('update'):
        before = pg.evaluate('APP.game.state.essence')
        record('keep_update', pg.evaluate('measure(()=>APP.game.update({essence:APP.game.state.essence+1}))'))
        check('update applied', pg.evaluate('APP.game.state.essence')==before+1)
    if scenario('frames'):
        count, elapsed = pg.evaluate("""() => {
            let n=0;
            const ms=measure(()=>{for(let i=0;i<60;i++){
                WORLD.input.jx=1; WORLD.step(1/60); WORLD.drawNow(); n++;
            }});
            return [n,ms];
        }""")
        check('all world frames drawn', count==60, count)
        record('world_frame_avg', elapsed/60)
    browser.close()
check('no browser errors', not errors, errors)
scenario.finish()
done()
