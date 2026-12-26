"""Run from the repository root with Playwright and Chromium."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    errors = []
    pg = b.new_page(viewport={'width': 960, 'height': 540}, has_touch=True)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.route('**/*', lambda route: route.continue_())
    pg.goto(f'http://127.0.0.1:{server.server_port}/games/racing/')
    def connect():
        pg.evaluate("async()=>Object.assign(window,await import('./main.js')) && true")
    connect()
    pg.keyboard.down('w')
    pg.wait_for_function('car.z < -1')
    pg.keyboard.up('w')
    samples = pg.evaluate("""()=>new Promise(resolve=>{
        let start=performance.now(),samples=[],again=false;
        function press(){dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))}
        press();
        function sample(now){
            samples.push([Math.round(now-start),car.jumps,car.y]);
            if(!again && car.y>1){press();press();again=true}
            if((car.jumps===0 && again)||now-start>6500)resolve(samples);
            else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
    })""")
    print('Elapsed ms, jumps used, height',samples)
    assert set(s[1] for s in samples)=={0,1,2} and samples[-1][2]==0
    pg.keyboard.press('r')
    pg.locator('#tune').click()
    assert pg.locator('input[type=range]').count()==16
    pg.evaluate("""()=>document.querySelectorAll('input[type=range]').forEach(e=>{
        e.value=e.max;e.dispatchEvent(new Event('input'));
        if(p[e.id]!==+e.max)throw Error(e.id);
    })""")
    pg.select_option('select','B')
    pg.click('#save')
    pg.click('#defaults')
    assert pg.evaluate('p.max===40')
    pg.click('#load')
    assert pg.evaluate('p.max===80')
    pg.reload()
    connect()
    assert pg.evaluate('p.max===80')
    for w,h in [(390,844),(844,390)]:
        pg.set_viewport_size({'width':w,'height':h})
        assert pg.evaluate("""()=>[...document.querySelectorAll('[data-action],nav button')].every(e=>{
          let r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
        })""")
        pg.tap('#reset')
        pg.tap('[data-action=jump]')
        assert pg.evaluate('car.jumps===1')
    pg.tap('#reset')
    pg.evaluate("""()=>{
      window.pad={connected:true,buttons:Array.from({length:16},()=>({value:0})),axes:[.6]};
      navigator.getGamepads=()=>[pad];pad.buttons[7].value=.75;pad.buttons[0].value=1
    }""")
    pg.wait_for_function('car.jumps===1')
    pg.wait_for_function('car.jumps===0 && car.heading>.1 && car.z<-.5')
    assert pg.evaluate('car.jumps===0')
    pg.tap('#tune')
    pg.click('.tracks a[href="?level=mobius"]')
    connect()
    pg.set_viewport_size({'width':390,'height':844})
    pg.tap('#tune')
    assert pg.is_checked('#followCurve')
    pg.tap('#followCurve')
    pg.select_option('select','C')
    pg.get_by_role('button',name='Save Preset').tap()
    assert 'Preset C saved' in pg.inner_text('#notice')
    pg.reload()
    connect()
    assert pg.evaluate('p.followCurve===false && p.max===80')
    pg.tap('#tune')
    assert not pg.is_checked('#followCurve')
    pg.evaluate("localStorage.setItem('apex-hop:v1:A',JSON.stringify({max:36}))")
    pg.select_option('select','A')
    pg.tap('#load')
    assert pg.evaluate('p.followCurve===true && p.max===36')
    pg.tap('#defaults')
    pg.tap('#close')
    print('Manual preset, refresh and legacy slot passed')
    pg.evaluate("async()=>{window.loop=(await import('./ribbon.js')).loop;car.z=-loop+2}")
    pg.keyboard.down('w')
    pg.wait_for_function('car.z < -loop-1')
    pg.keyboard.up('w')
    assert pg.evaluate("car.lap===1 && !car.y && document.querySelector('#best').textContent.includes('2/2')")
    pg.tap('[data-action=jump]')
    pg.wait_for_function('car.y>0')
    pg.wait_for_function('!car.jumps && !car.y')
    pg.evaluate("car.z=-2*loop+1")
    pg.keyboard.down('w')
    pg.wait_for_function('car.lap===2')
    pg.keyboard.up('w')
    print('Möbius selector, halfway, inverted landing and finish passed')
    pg.tap('#reset')
    pg.evaluate("""()=>{
      window.pad={connected:true,buttons:Array.from({length:16},()=>({value:0})),axes:[.6]};
      navigator.getGamepads=()=>[pad];pad.buttons[7].value=1;
    }""")
    pg.wait_for_function('car.x > .35')
    lane = pg.evaluate("()=>{pad.axes[0]=.06; return car.x}")
    assert 0 < lane < 8
    pg.wait_for_function('car.vx===0 && car.turn===0')
    pg.tap('[data-action=jump]')
    pg.wait_for_function('car.jumps===0 && car.z < -15')
    assert pg.evaluate('car.x') == lane
    assert pg.evaluate('car.heading===0 && car.vx===0')
    print('Assisted gamepad release held lane through jump',lane)
    assert not errors,errors
    print('Keyboard, touch, mock gamepad, 16 settings and reload passed')
    b.close()
server.shutdown()
