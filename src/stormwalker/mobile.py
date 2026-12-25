"""Real Chromium multitouch, using the browser's native touch dispatch."""
from playwright.sync_api import sync_playwright
import os
import json
url = "http://127.0.0.1:8773/games/stormwalker/"
def check_camera(page):
    page.evaluate("""async () => {
        const original=[x,y,camX,camY], cfg=settings();
        const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
        const frame=()=>loop(last);
        try{
            for(const sign of [-1,1]){
                for(const [a,b] of [[0,10],[10,0]]){
                    applyCamera({cameraX:a,cameraY:b});
                    x=Math.floor(W/2);y=Math.floor(H/2)+30;
                    camX=x-Math.floor(c.width/2);camY=y-30-Math.floor(c.height/2);
                    const cx=camX,cy=camY;
                    x+=sign*5;y+=sign*5;await frame();
                    if(Math.abs(camX-cx-(a?0:sign*5))>1 || Math.abs(camY-cy-(b?0:sign*5))>1)
                        throw Error('independent dead zones');
                    x+=sign*Math.round(c.width*a/100);y+=sign*Math.round(c.height*b/100);await frame();
                    if(Math.abs(camX-Math.max(0,Math.min(W-c.width,x-c.width/2-sign*a*c.width/100)))>1 ||
                       Math.abs(camY-Math.max(0,Math.min(H-c.height,y-30-c.height/2-sign*b*c.height/100)))>1)
                        throw Error('camera threshold '+[x,y,camX,camY,c.width,c.height,a,b,sign,cx,cy]);
                }
            }
        }finally{[x,y,camX,camY]=original;applyCamera(cfg);window.requestAnimationFrame=raf}
    }""")

def check_opacity(page, initial):
    page.tap('#padTune')
    page.tap('#groupCamera > summary')
    control=page.locator('#occlusion')
    assert control.input_value()==str(initial)
    assert control.bounding_box()['width']>=70
    assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
    control.press('Home')
    assert control.input_value()=='0'
    control.press('ArrowRight')
    assert control.input_value()=='1'
    page.evaluate("""async () => {
        const input=document.querySelector('#occlusion'), start=[x,y];
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        if(world.props){
            const tree=world.props.find(p=>p.tree&&p.h>100);
            x=tree.x;y=tree.y-30;
        }else{
            const [,l,t,,,w,,s]=oasisPieces.find(p=>p[5]>=240);
            x=(l+w*s/2)*world.unit;y=t*world.unit+30;
        }
        center();
        const draw=g.drawImage, paint=world.paint;
        const values=[];
        world.paint=function(...args){
            g.drawImage=function(...call){
                values.push(this.globalAlpha);
                return draw.apply(this,call);
            };
            try{return paint(...args)}finally{delete g.drawImage}
        };
        try{
            for(const percent of [0,100,43]){
                input.value=percent;
                input.dispatchEvent(new Event('input',{bubbles:true}));
                values.length=0;
                await frame();
                if(!values.length||Math.abs(Math.min(...values)-percent/100)>.001||
                   document.querySelector('output[for="occlusion"]').value!==percent+'%')
                    throw Error('wrong foreground opacity '+percent+' '+[...new Set(values)]);
            }
        }finally{
            world.paint=paint;
            [x,y]=start;center();await frame();
        }
    }""")
    page.tap('#padTune')

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width,height in [(360,800),(800,360),(320,568),(412,915)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
        errors = []
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        page.set_default_timeout(5000)
        page.goto(url)
        page.wait_for_function("last>0")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.locator("canvas").bounding_box()['height']>170
        session = page.context.new_cdp_session(page)
        def point(selector,i,dx=0,dy=0):
            box = page.locator(selector).bounding_box()
            return dict(id=i,x=box['x']+box['width']*(.5+dx),y=box['y']+box['height']*(.5+dy))
        def send(kind,*points):
            session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
        stick = point('#stick',1,.34)
        sprint = point('#dash',2)
        attack = point('#hit',3)
        send('Start',stick)
        page.wait_for_function('m===1 && d===2')
        angled=point('#stick',1,.30,-.20)
        send('Move',angled)
        page.wait_for_function('m===1 && walkFacing===6')
        assert page.evaluate('Math.abs(motion().vy/motion().vx+2/3)<.06')
        send('Move',point('#stick',1,.32,-.08))
        page.wait_for_function('walkFacing===2 && walkHeading===31')
        send('Move',point('#stick',1,0,0))
        page.wait_for_function('!keys.size && !m && !stickVector')
        send('Move',angled)
        send('Start',angled,sprint)
        page.wait_for_function('m===2 && sprintHeld && walkFacing===6 && sprintSheets.length===8')
        send('Start',angled,sprint,attack)
        page.wait_for_function('strike!==null')
        send('End')
        page.wait_for_function('!keys.size && !sprintHeld && !strike && !m')
        send('Start',point('#stick',4,0,-.32))
        page.wait_for_function('m===1 && d===3')
        send('Cancel')
        page.wait_for_function('!keys.size && !m && !stickVector')
        page.tap('#padTune')
        assert page.locator('#occlusion').count()==0
        page.tap('#groupCamera > summary')
        for axis in ('cameraX','cameraY'):
            slider=page.locator('#'+axis)
            assert slider.input_value()=='28' and slider.bounding_box()['width']>=70
            slider.press('Home')
            assert slider.input_value()=='0'
        page.tap('#resetCamera')
        assert page.evaluate("settings().cameraX===28 && settings().cameraY===28")
        page.tap('#groupMovement > summary')
        assert not page.locator('#cameraX').is_visible()
        for name in ['walkSpeed','sprintSpeed']:
            slider=page.locator('#'+name)
            slider.scroll_into_view_if_needed()
            slider.tap()
            assert page.evaluate("id=>settings()[id]===+document.getElementById(id).value", name)
            assert slider.bounding_box()['width']>=70
        page.tap('#groupTurning > summary')
        page.tap('#smoothTurn')
        assert page.get_attribute('#smoothTurn','aria-pressed')=='false'
        page.tap('#smoothTurn')
        page.tap('#turnTools summary')
        page.locator('#walkHeading').fill('5')
        page.wait_for_function('walkHeading===5 && m===1 && !keys.size')
        assert page.locator('output[for=walkHeading]').text_content()=='56.25°'
        for angle in (45,90,180):
            slider=page.locator('#turn'+str(angle))
            slider.tap()
            assert slider.evaluate("el=>el.nextElementSibling.value===el.value+' ms'")
        assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
        page.tap('#turnTools summary')
        page.tap('#groupCombat > summary')
        page.locator('#edit').tap()
        assert page.locator('#panel').is_visible()
        page.tap('#closePanel')
        assert page.locator('#saveTune').is_visible()
        assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
        page.tap('#padTune')
        # The multitouch strike above used Fist 1.
        # Some Chromium touch clicks have detail=0 after pointerdown.
        # A complete tap must start exactly one strike, even on rapid combos.
        page.evaluate("() => {window.hands=[]; const doAttack=attackNow; attackNow=()=>{doAttack(); hands.push(strike.hand)}}")
        page.tap('#hit')
        page.tap('#hit')
        assert page.evaluate('hands') == [1,0], page.evaluate('hands')
        assert not errors,errors
        print('Touch passed',width,height)
        page.tap('#levels')
        page.get_by_role('link',name='Forgotten Forest',exact=True).tap()
        page.wait_for_function('typeof last!=="undefined" && last>0 && world')
        check_camera(page)
        assert page.evaluate('!rocks.length && !world.blocked(x,y) && x===world.spawn[0] && y===world.spawn[1]')
        if width==412:
            page.evaluate('''async () => {
                const watcher=world.entranceWatcher, {x:wx,y:wy}=watcher;
                const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
                if(!world.blocked(wx,wy)||world.terrainBlocked(wx,wy)||watcher.facing!==0)throw Error('bad entrance position or facing');
                const matches=world.props.filter(p=>p.name==='watcher');
                if(matches.length!==1||matches[0].img.naturalWidth!==512||matches[0].img.naturalHeight!==256)
                    throw Error('wrong watcher atlas');
                const draw=g.drawImage, frames=[];
                g.drawImage=function(img,...args){
                    if(img===matches[0].img&&args[4]+camX+64===wx&&args[5]+camY+110===wy)frames.push([...args,this.globalAlpha]);
                    return draw.call(this,img,...args);
                };
                const directions=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
                const start=[x,y];
                for(const [expected,[dx,dy]] of directions.entries()){
                    frames.length=0;
                    x=wx+dx*12;y=wy+dy*12;
                    await frame();
                    if(frames.length!==1)throw Error('expected one watcher draw');
                    const [u,v,sw,sh,l,t,w,h,alpha]=frames[0];
                    if(u!==expected%4*128||v!==(expected>>2)*128||[sw,sh,w,h].some(n=>n!==128)||
                       l+camX+64!==wx||t+camY+110!==wy||Math.abs(alpha-(dy<0?world.occlusionOpacity:1))>.001)
                        throw Error('wrong watcher frame, pivot or opacity '+expected+' '+frames[0]);
                    if(watcher.facing!==expected||watcher.x!==wx||watcher.y!==wy)
                        throw Error('wrong stationary facing '+expected);
                }
                x=wx;y=wy;
                await frame();
                if(watcher.facing!==7)throw Error('lost facing on overlap');
                // Approach each physical 22.5-degree boundary on the projected floor.
                for(let i=0;i<8;i++)for(const offset of [-.1,.1]){
                    const angle=(45*i+22.5+offset)*Math.PI/180;
                    x=wx-24*Math.sin(angle);y=wy+12*Math.cos(angle);
                    await frame();
                    if(watcher.facing!==((i+(offset>0))&7))throw Error('watcher sector '+i+' '+offset);
                }
                [x,y]=start;
                await frame();
                delete g.drawImage;
                if(watcher.facing!==0)throw Error('did not face spawn');
            }''')
            print('Stationary forest watcher passed all eight directions and overlap')
            page.evaluate("""() => {
                const {patrols,advancePatrols,paths,terrainBlocked:blocked,deckLift,entranceWatcher}=world;
                const check=(ok,msg)=>{if(!ok)throw Error(msg)};
                check(patrols.length===15,'patrol population');
                const hero=world.entranceWatcher;
                for(const p of [hero,...patrols]){
                    check(world.blocked(p.x,p.y),'missing robot collision');
                    for(const s of [-1,1]){
                        const [a]=world.move(p.x+s*56,p.y,p.x-s*56,p.y);
                        check((a-p.x)*s>=36,'crossed robot horizontally');
                        const [,b]=world.move(p.x,p.y+s*32,p.x,p.y-s*32);
                        check((b-p.y)*s>=18,'crossed robot vertically');
                    }
                }
                // Hold the player still on the east bridge. The walker must yield and reverse.
                const bot=patrols[8],backup={...bot};
                const bridgeLeg=bot.route.legs.find(l=>l.dx>300);
                const bx=20*128+64,by=8*128+64;
                Object.assign(bot,{distance:bridgeLeg.start+bx-bridgeLeg.x-60,sign:1,wait:0,untilPause:8});
                let yielded=false;
                for(let k=0;k<30;k++){
                    advancePatrols(.05,bx,by);
                    check(!world.blocked(bx,by)&&bot.x<=bx-36,'robot crossed idle player');
                    yielded||=bot.yielding;
                }
                check(yielded&&bot.sign===-1,'robot failed to retreat');
                Object.assign(bot,backup);
                const roads=[],areas=new Set(),crossings=new Set();
                // Sample full routes rather than relying on random initial positions.
                for(const p of patrols){
                    if(!p.wait)check(p.img.naturalWidth===1024&&p.img.naturalHeight===1024,'walk atlas');
                    const samples=[];
                    for(const leg of p.route.legs){
                        const steps=Math.ceil((leg.end-leg.start)/4);
                        for(let n=0;n<=steps;n++){
                            const x=leg.x+leg.dx*n/steps,y=leg.y+leg.dy*n/steps;
                            check(paths[(y>>7)*24+(x>>7)]&&!blocked(x,y),'patrol off road');
                            if(deckLift(x,y)===17)crossings.add(y);
                            areas.add((y>>10)*3+(x>>10));
                            if(n%4===0||n===steps)samples.push([x,y]);
                        }
                    }
                    for(const [x,y] of samples){
                        check(Math.hypot(x-entranceWatcher.x,y-entranceWatcher.y)>=256,'crowded entrance');
                        for(const [a,b] of roads)check((x-a)**2+(y-b)**2>=256**2,'patrol routes overlap');
                    }
                    roads.push(...samples);
                }
                check(areas.size===9&&crossings.size===2,'missing patrol coverage');
                const moved=new Set(),paused=new Set(),turned=new Set(),steps=new Set();
                for(let tick=0;tick<1800;tick++){
                    const before=patrols.map(p=>[p.distance,p.sign]);
                    advancePatrols(.05);
                    patrols.forEach((p,i)=>{
                        const delta=Math.abs(before[i][0]-p.distance);
                        if(delta)moved.add(i);
                        if(p.sign!==before[i][1])turned.add(i);
                        if(p.wait>0)paused.add(i);else steps.add(p.frame%8);
                        check(delta<=3.101&&!blocked(p.x,p.y),'invalid patrol movement');
                        check(p.top+110===Math.round(p.y)-deckLift(p.x,p.y),'patrol bridge pivot');
                        check(p.wait>0?p.frame===p.facing:p.frame===8*p.facing+p.step,'patrol frame');
                    });
                }
                check(moved.size===15&&paused.size===15&&turned.size===15&&steps.size===8,'patrol cycle');
            }""")
            positions=page.evaluate("world.patrols.map(p=>p.distance)")
            page.wait_for_function("start=>world.patrols.some((p,i)=>p.distance!==start[i])",arg=positions)
            print('15 independent patrols, nine areas, two bridges and 90 simulated seconds passed')
        if width==412: check_opacity(page,26)
        north = point('#stick',5,0,-.35)
        send('Start',north)
        page.wait_for_function('y<world.spawn[1]-6 && m===1')
        send('Start',north,point('#dash',6))
        page.wait_for_function('m===2 && y<world.spawn[1]-22')
        send('End')
        page.tap('#hit')
        page.wait_for_function('strike!==null')
        page.wait_for_function('strike===null')
        assert page.evaluate('!world.blocked(x,y) && document.documentElement.scrollWidth<=innerWidth')
        if width==412:
            page.evaluate("""() => {
                function check(ok,why){if(!ok)throw Error(why)}
                const {paths,river,bridges,props,terrainBlocked:blocked}=world;
                // Topology ignores temporary occupants, tested independently above.
                const move=(a,b,c,d)=>world.move(a,b,c,d,blocked);
                check(paths.filter((v,k)=>v&&river[k]).length===2,'unexpected crossing');
                for(const [i,j] of bridges){
                    const a=i*128+64,b=j*128+64;
                    check(move(a-110,b,a+110,b)[0]===a+110,'bridge closed');
                    check(move(a+110,b,a-110,b)[0]===a-110,'return crossing closed');
                    check(world.deckLift(a,b)===17&&world.deckLift(a-96,b)===0,'deck height');
                    for(const sign of [-1,1]){
                        check(Math.abs(move(a,b,a,b+sign*80)[1]-b)<=16,'crossed rail');
                        check(blocked(a-81,b+sign*24)&&blocked(a+81,b+sign*24),'missed post');
                    }
                    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
                    canvas.width=320;canvas.height=240;
                    const deck=props.find(p=>p.x===a&&p.y===b&&p.name==='bridge');
                    const rail=props.find(p=>p.x===a&&p.y===b&&p.name==='rail');
                    const draws=[],draw=ctx.drawImage;
                    ctx.drawImage=function(img,...args){
                        if(img===deck.img||img===rail.img)draws.push(img===deck.img?'deck':'rail');
                        return draw.call(this,img,...args);
                    };
                    world.ground(ctx,a-160,b-120,a,b);
                    draws.push('player');
                    world.paint(ctx,a-160,b-120,a,b);
                    check(draws.join(',')==='deck,player,rail','bridge draw order');
                    const pixels=rail.img.getContext('2d');
                    check(pixels.getImageData(103,63,1,1).data[3]>200&&
                          pixels.getImageData(103,42,1,1).data[3]===0,'rail mask cuts into deck');
                    check(move(a-80,b+48,a+80,b+48)[0]<a,'walked on water');
                }
                const remains=props.filter(p=>/^(dormant-|wreck-|relic-)/.test(p.name));
                const expected=[
                    ['dormant-seated',2528,333,76,41],
                    ['wreck-split',2323,429,107,56],
                    ['relic-beak',2253,474,46,27],
                    ['wreck-prone',2138,538,71,39],
                    ['dormant-kneeling',2637,627,38,23],
                    ['relic-skull',2413,682,29,18],
                    ['relic-chest',1651,719,30,19],
                    ['wreck-supine',2511,723,83,45],
                    ['dormant-curled',333,2351,63,35],
                    ['relic-foot',692,2437,29,18],
                    ['relic-arm',774,2501,45,26],
                    ['wreck-hollow',602,2534,81,44],
                    ['relic-claw',220,2643,45,26],
                    ['dormant-stump',2557,2661,60,33],
                    ['relic-leg',710,2781,40,24],
                    ['relic-spine',858,2797,46,27],
                ];
                check(remains.length===expected.length,'wrong abandoned machine count');
                for(const [name,x,y,rx,ry] of expected){
                    const p=remains.find(p=>p.name===name);
                    check(p&&p.img.naturalWidth&&p.x===x&&p.y===y&&p.rx===rx&&p.ry===ry,'changed remains '+name);
                }
                check(!props.some(p=>/^(sentinel$|husk$|Robots-|titan-)/.test(p.name)),'old golem left behind');
                const hard=['granite','stump','Nature-boulder','Nature-lichen-rock','Nature-slate','cliff','ledge','log','wheel','steps','roots'];
                for(const p of props)if(p.tree||p.rx||hard.includes(p.name))
                    check(p.rx&&blocked(p.x,p.y),'missing footprint '+p.name);
                check(props.every(p=>p.left+p.w>0&&p.top+p.h>0&&p.left<W&&p.top<H),'off-map prop');
                for(const p of props.filter(p=>p.slope)){
                    const dx=p.w*.32;
                    check(blocked(p.x+dx,p.y+p.slope*dx),'log slope');
                }
                const n=W/8,seen=new Uint8Array(n*n),q=[world.spawn[0]/8+world.spawn[1]/8*n];
                seen[q[0]]=1;
                for(let i=0;i<q.length;i++){
                    const p=q[i];
                    for(const k of [p-1,p+1,p-n,p+n]){
                        if(!seen[k]&&!blocked((k%n)*8,Math.floor(k/n)*8)){
                            seen[k]=1;q.push(k);
                        }
                    }
                }
                let areas=new Set();
                for(let k=0;k<paths.length;k++)if(paths[k]){
                    const i=k%24,j=Math.floor(k/24);
                    if(j===23)continue;
                    check(seen[(j*16+8)*n+i*16+8],'unreachable path '+i+','+j);
                    const a=i*128+64,b=j*128+64;
                    if(paths[k]&2)check(move(a,b,a+128,b)[0]===a+128,'east path blocked '+k);
                    if(paths[k]&4)check(move(a,b,a,b+128)[1]===b+128,'south path blocked '+k);
                    areas.add(Math.floor(i/8)+3*Math.floor(j/8));
                }
                check(areas.size===9,'unreachable area');
                const [i,j]=bridges[0];
                x=i*128-16;y=j*128+112;walkHeading=0;attackNow();slide(1000);
                check(x<i*128+64&&!blocked(x,y),'attack crossed creek');
            }""")
        assert page.evaluate("Object.values(world.stops).every(p=>!world.terrainBlocked(...p))")
        page.tap('#levels')
        page.get_by_role('link',name='Oasis Town',exact=True).tap()
        page.wait_for_function("typeof last!=='undefined' && last>0 && activeLevel.id==='town'")
        # First verify every fixed start position, then exercise moving footprints below.
        if width==412: page.evaluate("world.life.paused=true")
        # Town uses absolute milliseconds for idle animation, never a frame delta.
        page.evaluate("""async()=>{
            const draw=world.ground;
            let clock;
            try{
                world.ground=(...args)=>{clock=args[5]??performance.now();return draw(...args)};
                await new Promise(resolve=>requestAnimationFrame(resolve));
                if(!(clock>1))throw Error('town idle clock replaced by delta');
            }finally{world.ground=draw}
        }""")
        assert page.evaluate("W===2400 && H===3000 && world.unit===.75 && !rocks.length && !world.blocked(x,y)")
        check_camera(page)
        if width in (320,412): check_opacity(page,43 if width==412 else 28)
        send('Start',point('#stick',6,0,-.35))
        page.wait_for_function("y<world.spawn[1]-6")
        send('End')
        page.tap('#levels')
        page.get_by_role('button',name='Market',exact=True).tap()
        assert page.evaluate("y===world.stops.Market[1] && !world.blocked(x,y)")
        page.tap('#levels')
        page.tap('#collisionView')
        page.wait_for_function("!document.querySelector('#levelMenu').open")
        page.tap('#hit')
        page.wait_for_function("strike && strike.pose===2")
        page.wait_for_function("!strike")
        assert page.evaluate("!world.blocked(x,y) && document.documentElement.scrollWidth<=innerWidth")
        if width==412:
            page.evaluate("""()=>{
              const {blocked,stops,unit}=world;
              const n=W/8,seen=new Uint8Array(n*H/8),q=[x/8+y/8*n];
              // Start on the exact spawn, independent of touch travel above.
              q[0]=world.spawn[0]/8+world.spawn[1]/8*n;
              seen[q[0]]=1;
              for(let i=0;i<q.length;i++){
                for(const k of [q[i]+1,q[i]-1,q[i]+n,q[i]-n]){
                  if(seen[k])continue;
                  if(!blocked((k%n)*8,Math.floor(k/n)*8)){seen[k]=1;q.push(k)}
                }
              }
              // Town paths and old trouble spots, in game pixels.
              const locations={...stops,west:[80,1456],east:[2320,1472],south:[1120,2944],
                north:[1152,112],forge:[480,1320],inn:[1860,1472],stable:[488,2216],
                tower:[416,632],garden:[1784,1024],westBank:[848,1432],eastBank:[1496,1424]};
              for(const [name,[a,b]] of Object.entries(locations)){
                if(blocked(a,b)||!seen[Math.round(a/8)+Math.round(b/8)*n])throw Error('Unreachable '+name);
              }
              const residents=world.scenery.filter(o=>o.npc);
              if(residents.length!==36||new Set(residents.map(o=>o.u+','+o.v)).size!==36)
                throw Error('Check all 36 resident sprites');
              for(const o of residents){
                const a=o.x+40,b=o.base,near=b+32;
                if(!blocked(a,b)||blocked(a,near)||!seen[Math.round(a/8)+Math.round(near/8)*n])
                  throw Error('Unreachable resident '+o.name);
                if(world.move(a,near,a,b-28)[1]<b)throw Error('Crossed '+o.name);
              }
              // Verify actual draw passes, even with occlusion set to fully opaque.
              const probe=document.createElement('canvas').getContext('2d');
              probe.canvas.width=probe.canvas.height=100;
              // Every resident must play four unique complete cels in order,
              // with the same pivot and no pixels outside its draw rectangle.
              for(const o of residents){
                const sheet=o.atlas,frames=new Set(),played=[];
                if(sheet.width!==768||sheet.height!==3072)throw Error('Idle sheet dimensions');
                const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
                ctx.canvas.width=ctx.canvas.height=128;
                // Hand-drawn boots can vary in contour. Check contact and pivot,
                // including the spirit's seven-pixel clearance above the sand.
                const sole=o.name==='Oasis spirit'?104:111;
                let feet;
                for(let i=0;i<4;i++){
                  ctx.clearRect(0,0,128,128);
                  ctx.drawImage(sheet,o.u-24,o.v-8+i*768,128,128,0,0,128,128);
                  const rgba=ctx.getImageData(0,0,128,128).data;
                  let hash=0,count=0,left=128,right=-1,bottom=0;
                  for(let j=0;j<rgba.length;j+=4){
                    if(!rgba[j+3])continue;
                    const col=j/4%128,row=Math.floor(j/512);
                    if(col<24||col>=104||row<8||row>=112)throw Error('Clipped idle '+o.name);
                    bottom=Math.max(bottom,row);
                    if(row>=sole-3){left=Math.min(left,col);right=Math.max(right,col)}
                    hash=Math.imul(hash^j^rgba[j],16777619);count++;
                  }
                  if(count<500)throw Error('Empty idle '+o.name);
                  frames.add(hash);
                  if(bottom!==sole||Math.abs(left+right-127)>3||
                     (feet&&(Math.abs(left-feet[0])>1||Math.abs(right-feet[1])>1)))
                    throw Error('Moving feet '+o.name);
                  feet??=[left,right];
                }
                const a=o.x+40,b=o.base;
                for(let ms=0;ms<4800;ms+=80){
                  probe.drawImage=(art,u,v,w,h,l,t)=>{
                    if(art!==sheet||u!==o.u||l!==10||t!==-54) return;
                    const frame=(v-o.v)/768;
                    if(played.at(-1)!==frame)played.push(frame);
                  };
                  world.ground(probe,a-50,b-50,a,b,ms);
                }
                if(frames.size!==4||new Set(played).size!==4||
                   played.some((v,i)=>i&&v!==(played[i-1]+1)%4))throw Error('Idle order '+o.name);
              }
              const boy=world.life.agents[10].o;
              if(boy.name!=='Boy'||residents.filter(o=>o.walkAtlas).length!==1||
                 boy.walkAtlas.width!==768||boy.walkAtlas.height!==1024)throw Error('Boy walk sheet');
              const walkCrops=new Set(),a0=boy.x+40,b0=boy.base;
              probe.drawImage=(art,u,v,w,h,l,t)=>{
                if(art===boy.walkAtlas&&l===10&&t===-54&&w===80&&h===104)walkCrops.add(u+','+v);
              };
              for(let row=0;row<8;row++)for(let k=0;k<6;k++){
                Object.assign(boy,{walking:true,walkRow:row,walkDistance:10*k});
                world.ground(probe,a0-50,b0-50,a0,b0);
                if(!walkCrops.has((24+128*k)+','+(8+128*row)))throw Error('Walk crop '+row+','+k);
              }
              boy.walking=false;boy.walkDistance=0;
              world.ground(probe,a0-50,b0-50,a0,b0);
              if(boy.walkCell!=null)throw Error('Walk did not stop');
              function checkDepth(o,a,b,expected){
                let front=false,draws=[];
                probe.drawImage=(art,u,v,w,h,l,t)=>{
                  if(u===o.u&&v===o.v+(o.npc?o.frame*768:0)&&l===o.x-a+50&&t===o.y-b+50)draws.push(front);
                };
                world.ground(probe,a-50,b-50,a,b);
                front=true;
                world.paint(probe,a-50,b-50,a,b,true,1);
                if(draws.length!==1||draws[0]!==expected)throw Error('Depth '+o.name+' at '+a+','+b);
              }
              const home=world.scenery.find(o=>o.name==='low-home'&&o.y>2000);
              if(blocked(1482,2382)||!blocked(1482,2368)||!blocked(1346,2380))
                throw Error('Separate the south doorway from its flowerpot');
              checkDepth(home,1482,2382,false);
              for(const o of world.scenery){
                if(o.floor)continue;
                const a=Math.round(o.x+o.w/2),edge=o.frontAt(a);
                if(!Number.isFinite(edge)||edge<o.y||edge>o.base+5)throw Error('Bad anchor '+o.name);
                checkDepth(o,a,Math.ceil(edge),false);
                checkDepth(o,a,Math.floor(edge)-1,true);
                let contact=false;
                for(let i=o.x;i<o.x+o.w;i+=4){
                  const b=Math.ceil(o.frontAt(i));
                  if(blocked(i,b-2))contact=true;
                  if(o.building&&!blocked(i,b+2))checkDepth(o,i,b+2,false);
                }
                if(!contact)throw Error('Missing footprint '+o.name);
              }
              // Door centres in each unscaled sprite. Check access and clearance for the 72px child.
              const doors={'04-courtyard':318,'blue-home':180,forge:180,'02-wide':84,'low-home':180,'05-merchant':75,'03-corner':77};
              const buildings=oasisPieces.filter(p=>p[5]>=240);
              if(buildings.length!==13)throw Error('Review town footprint coverage');
              for(const [name,l,t,u,v,w,h,s] of buildings){
                const a=(l+(doors[name]??60)*s)*unit,b=(t+h*s)*unit+12;
                if(s*unit<.75||s*unit>.91||blocked(a,b)||!seen[Math.round(a/8)+Math.round(b/8)*n])
                  throw Error('Check scale or doorstep '+name);
              }
              if(world.scenery.filter(p=>p.name==='bastion').length!==8||
                 world.scenery.some(p=>p.name==='block'||p.name==='merlon'))
                throw Error('Check directional wall sprites');
              for(const line of ramparts){
                for(let i=2;i<line.length;i+=2){
                  const a=line[i-2],b=line[i-1]-16,dx=line[i]-a,dy=line[i+1]-16-b;
                  const n=Math.ceil(Math.hypot(dx,dy)/8);
                  for(let j=1;j<n;j++)if(!blocked(a+dx*j/n,b+dy*j/n))throw Error('Gap in town wall');
                }
              }
              for(const [a,c] of [[2110,2320],[2320,2110]]){
                const stop=world.move(a,800,c,800)[0];
                if(blocked(a,800)||Math.abs(stop-2208)>40||(stop-2208)*(a-2208)<=0)
                  throw Error('Temple wall collision');
              }
              // Side openings should pass a full sprint or a lunge, on both faces of the wall.
              for(const [a,b,c] of [[96,1936,400],[3110,1960,2840]]){
                if(Math.abs(world.move(a*unit,b*unit,c*unit,b*unit)[0]-c*unit)>1)throw Error('Narrow side opening');
              }
              // Test the actual sprite bases and water, including the fountain lunge.
              for(const [a,b] of [[1154,1480],[1152,2016],[404,547],[1818,620],[1040,540],
                [485,2120],[1655,940],[1041,217],[1009,2812],[450,1190]]){
                if(!blocked(a,b))throw Error('Unprotected '+a+','+b);
              }
              if(world.scenery.some(p=>!p.wall && (p.w>p.sw||p.h>p.sh)))
                throw Error('Upscaled town sprite');
              x=1152;y=2064;walkHeading=24;attackNow();slide(1000);
              if(y<2048||blocked(x,y))throw Error('Attack crossed fountain');
              finish();

            }""")
            page.tap('#levels')
            page.tap('#townDebug')
            page.select_option('#townInspector select','2')
            page.tap('#visitNPC')
            page.tap('#rateNPC')
            page.tap('#rateNPC')
            assert page.evaluate('world.life.rate===4 && Math.hypot(x-world.life.agents[2].x,y-world.life.agents[2].y)<150')
            page.tap('#levels')
            page.tap('#startScene')
            page.wait_for_function("levelTools.camera(false)?.i===2 && world.life.scenes.size>0")
            page.tap('#pauseNPC')
            assert page.evaluate('world.life.paused')
            page.tap('#closeNPC')
            assert page.evaluate('!world.life.paused && world.life.rate===1 && !levelTools.camera(false)')
            page.evaluate("""()=>{
              const life=world.life,people=life.agents;
              if(people.length!==24)throw Error('Resident roster');
              // Run each staged encounter from the same starting layout, without
              // moving real actors or sharing queues between simulations.
              for(let id=0;id<life.events.length;id++){
                const copy=oasisLife(people.map(a=>({...a.o})),world.terrainBlocked,W,H);
                copy.init();copy.preview(id);
                const scene=copy.agents[copy.events[id][1][0]].scene,phases=new Set();
                for(let k=0;k<1800&&copy.scenes.has(scene);k++){
                  copy.advance(.1,1152,2184,false,null);
                  if(scene.until)phases.add(scene.phase);
                }
                if(phases.size!==scene.event.length-2)throw Error('Rendezvous failed '+scene.event[0]);
              }
              const sites=people.map(a=>[a.x,a.y]),met=new Set();
              for(let i=0;i<6000;i++){
                life.advance(.05,x,y,false,null);
                for(const a of people){
                  if(world.terrainBlocked(a.x,a.y)||!world.blocked(a.o.x+40,a.o.base)||
                    a.o.frontAt()!==a.o.base||a.o.y!==a.o.base-104)throw Error('Moving pivot '+a.name);
                  if(a.scene?.until)met.add(a.scene.event[0]);
                }
                if(world.blocked(x,y))throw Error('NPC walked onto player');
              }
              if(met.size<3||people.some((a,i)=>!a.visits||!a.jobs.length))
                throw Error('Missing routine or encounter '+JSON.stringify(people.map(a=>[a.name,a.visits])));
              if(!sites.some(([u,v])=>!world.blocked(u,v)))throw Error('Stale resident collision');
              for(const [id,expected] of [[18,'Investigating'],[10,'Fleeing'],[12,'Recoiling']]){
                const a=people[id];
                for(let j=0;j<100;j++)life.advance(.05,x,y,false,null);
                life.advance(.05,a.x,a.y+50,false,{});
                if(a.detour?.[0]!==expected)throw Error('Reaction '+a.name);
              }
            }""")
            print('24 routines, social encounters, reactions, moving footprints and inspector passed')
        page.tap('#levels')
        page.get_by_role('link',name='Sandbox',exact=True).tap()
        page.wait_for_function('typeof last!=="undefined" && last>0 && !world && rocks.length===1')
        assert not errors,errors
        print('Forest round trip passed',width,height)
        page.close()
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_function("document.querySelector('#publishTune').hasAttribute('href')")
    page.wait_for_function('last>0')
    page.evaluate("""() => {
        const legacy={...settings(),frames:3};
        delete legacy.cameraX; delete legacy.cameraY; delete legacy.walkSpeed; delete legacy.sprintSpeed;
        localStorage.setItem(storageKey,JSON.stringify(legacy));
        localStorage.setItem('stormwalker.localRevision',document.querySelector('#version').textContent.split(' ').pop());
    }""")
    def reload_settings():
        page.reload()
        page.wait_for_function("last>0 && document.querySelector('#publishTune').hasAttribute('href')")
    reload_settings()
    check_camera(page)
    assert page.evaluate('settings().walkSpeed===83 && settings().sprintSpeed===196')
    def measure():
        # Advance one 50 ms game step per mode, without starting a second animation loop.
        return page.evaluate("""() => {
            const raf=window.requestAnimationFrame;
            window.requestAnimationFrame=()=>0;
            try {
                keys.add('ArrowRight');
                return [false,true].map(held=>{
                    x=300;y=300;sprintHeld=held;
                    loop(last+50);
                    return Math.round((x-300)*20);
                });
            } finally {
                keys.clear();sprintHeld=false;m=0;window.requestAnimationFrame=raf;
            }
        }""")
    assert measure()==[83,196]
    # Sample both sides of each sector through the real game loop.
    page.evaluate("""() => {
        const check=(ok,msg)=>{if(!ok)throw Error(msg)};
        const raf=window.requestAnimationFrame, draw=g.drawImage;
        let sprite;
        check(!document.querySelector("#walkBlend, #compareWalk, script[src*=blend]"),"obsolete blend controls or renderer");
        window.requestAnimationFrame=()=>0;
        g.drawImage=function(image,...args){
            if(walkSheets.includes(image)){
                check(this.globalAlpha===1 && args[2]===96 && args[3]===96 &&
                      args[6]===96 && args[7]===96,'walk must use a whole original frame');
                sprite=[image,...args];
            }
            return draw.call(this,image,...args);
        };
        check(walkSheets.length===8,'all walk sheets loaded');
        check(performance.getEntriesByType('resource').filter(e=>
            /walk32[/]Walk-0[1-8][.]png[?]v=walk96aligned1$/.test(e.name)).length===8,
            'expected eight refreshed walk sheets');
        const sectors=Array.from({length:32},(_,i)=>i);
        const held=[['KeyD'],['KeyD','KeyS'],['KeyS'],['KeyS','KeyA'],['KeyA'],
                    ['ArrowLeft','ArrowUp'],['ArrowUp'],['ArrowUp','ArrowRight']];
        try{
            const toggle=document.getElementById('smoothTurn');
            check(toggle.getAttribute('aria-pressed')==='true','smooth default');
            for(let i=0;i<32;i++){
                walkTurn.reset();
                const face=sectors[i];
                for(const offset of [-5.624,0,5.624]){
                    const angle=(11.25*i+offset)*Math.PI/180;
                    const vx=Math.cos(angle),vy=Math.sin(angle);
                    keys.clear();
                    if(offset||i%4){stickVector={vx,vy};keys.add('Stick')}
                    else{stickVector=null;held[i/4].forEach(k=>keys.add(k))}
                    for(let frame=0;frame<6;frame++){
                        sprite=null;x=300;y=300;travel=frame;loop(last+50);
                        check(Math.hypot(x-300-4.15*vx,y-300-4.15*vy)<.001,'velocity '+i);
                        check(walkHeading===face && sprite && sprite[0]===walkSheets[face>>2]
                          && sprite[1]===frame*96 && sprite[2]===face%4*96,'pose '+i+' '+frame);
                    }
                }
            }
            // Test every start/target pair, including wraparound and reversal.
            for(let i=0;i<32;i++)for(let j=0;j<32;j++){
                walkTurn.reset();
                walkTurn.facing(sectors[i],0);
                const delta=(j-i+32)%32, hops=Math.min(delta,32-delta);
                for(let ms=0;ms<=180;ms+=5){
                    const index=(i+(delta<=16?1:-1)*Math.min(hops,Math.floor(ms/10))+32)%32;
                    check(walkTurn.facing(sectors[j],ms)===sectors[index],'turn '+i+' '+j+' '+ms);
                }
            }
            walkTurn.reset();
            walkTurn.facing(0,0);walkTurn.facing(16,1);
            check(walkTurn.facing(16,41)===4,'first step');
            check(walkTurn.facing(0,50)===4 && walkTurn.facing(0,90)===0 &&
                  walkTurn.facing(0,500)===0,'cancel stale target');
            for(const [angle,target] of [[45,4],[90,8],[180,16]]){
                const input=document.getElementById('turn'+angle);
                input.value=120;input.oninput();walkTurn.reset();
                walkTurn.facing(0,0);walkTurn.facing(target,0);
                check(walkTurn.facing(target,119)!==target && walkTurn.facing(target,121)===target,'timing '+angle);
                input.value=input.defaultValue;input.oninput();
            }
            // A live change of movement must not reset phase or delay travel.
            keys.clear();stickVector=null;keys.add('KeyD');walkTurn.reset();
            x=300;y=300;travel=2.2;loop(last+10);
            keys.clear();keys.add('KeyS');
            const before=travel, oldY=y;
            for(const [dt,face] of [[10,0],[41,4],[41,8]]){
                sprite=null;loop(last+dt);
                check(walkFacing===0 && sprite && sprite[0]===walkSheets[face>>2] &&
                      sprite[2]===face%4*96 && sprite[1]===Math.floor(travel)%6*96,'turn phase');
            }
            check(Math.abs(y-oldY-83*.092)<.001 && Math.abs(travel-before-.92)<.001,'turn speed');
            toggle.click(); keys.clear();keys.add('KeyW');loop(last+10);
            check(sprite[0]===walkSheets[6] && sprite[2]===0,'instant mode');
            toggle.click();
            const shapes=new Set();
            for(const sheet of walkSheets){
                const ctx=sheet.getContext('2d');
                check(sheet.width===576 && sheet.height===384 && !ctx.imageSmoothingEnabled,'native walk sheet');
                const pixels=ctx.getImageData(0,0,576,384).data;
                const centers=Array.from({length:4},()=>[]);
                for(let row=0;row<4;row++)for(let col=0;col<6;col++){
                    let count=0,hash=0,headX=0,headPixels=0;
                    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
                        const k=((row*96+y)*576+col*96+x)*4;
                        if(pixels[k+3]<128)continue;
                        check(x>0&&x<95&&y>0&&y<95,'cropped drawing');
                        // Track the warm hair and face above the shoulders, independent of arm swing.
                        if(y<44 && pixels[k]>110 && pixels[k]>pixels[k+1]+21 && pixels[k+1]>pixels[k+2]+18){
                            headX+=x;headPixels++;
                        }
                        count++;hash=(Math.imul(hash,31)+y*96+x)|0;
                    }
                    check(count>1100 && count<4900,'empty pose or opaque background');
                    shapes.add(hash);
                    check(headPixels>0,'missing head pixels');
                    centers[row].push(headX/headPixels);
                }
                centers.forEach((xs,row)=>check(Math.max(...xs)-Math.min(...xs)<=2,
                    'walk head drift at heading '+(4*walkSheets.indexOf(sheet)+row)+' '+xs.join(',')));
            }
            check(shapes.size===192,'repeated walk silhouettes');
            const drawings=Object.values(walkPoses).flat();
            check(drawings.length===24 && new Set(drawings).size===24,'duplicate drawing');
            const ctx=diagonalSheet.getContext('2d');
            for(let r=0;r<4;r++){
                const poses=new Set();
                for(let f=0;f<6;f++){
                    const data=ctx.getImageData(96*f,96*r,96,96).data;
                    const lines=walkPoses[['SE','SW','NE','NW'][r]][f].split('\\n');
                    check(lines.length===86 && lines.every(line=>line.length<=64),'cell bounds');
                    let count=0,hash=0;
                    for(const [dy,line] of lines.entries())for(let dx=0;dx<line.length;dx++){
                        if(line[dx]==='.')continue;
                        const expected=walkPalette[walkColors.indexOf(line[dx])-1];
                        const i=((dy+4)*96+dx+16)*4;
                        check(expected && data[i+3]===255 &&
                          (data[i]*65536+data[i+1]*256+data[i+2])===parseInt(expected,16),'wrong drawing');
                    }
                    for(let k=3;k<data.length;k+=4)if(data[k]>128){
                        ++count;hash=(Math.imul(31,hash)+k)|0;
                        const col=(k>>2)%96,row=Math.floor(k/384);
                        check(col>0&&col<95&&row>0&&row<95,'clipped sprite');
                    }
                    check(count>1100,'empty pose');poses.add(hash);
                }
                check(poses.size===6,'repeated pose');
            }
            stickVector=null;keys.clear();keys.add('KeyA');keys.add('ArrowRight');
            x=300;y=300;loop(last+50);
            check(!m && x===300 && y===300,'opposites must cancel');
            keys.delete('KeyA');keys.add('KeyW');sprintHeld=true;
            loop(last+50);
            check(m===2 && Math.abs(Math.hypot(x-300,y-300)-9.8)<.001 && d<4,'sprint speed');
        } finally {
            keys.clear();stickVector=null;sprintHeld=false;m=0;travel=0;set();
            g.drawImage=draw;window.requestAnimationFrame=raf;
        }
    }""")
    page.evaluate("""() => {
        const check=(ok,msg)=>{if(!ok)throw Error(msg)};
        check(sprintSheets.length===8 && performance.getEntriesByType('resource').filter(e=>
            /walk32[/]Sprint-0[1-8][.]png[?]v=sprint96a$/.test(e.name)).length===8,'sprint resources');
        const raf=window.requestAnimationFrame, draw=g.drawImage, shapes=new Set();
        let sprite;
        window.requestAnimationFrame=()=>0;
        g.drawImage=function(image,...args){
            if(sprintSheets.includes(image))sprite=[image,...args];
            return draw.call(this,image,...args);
        };
        try{
            for(let face=0;face<32;face++){
                const sheet=sprintSheets[face>>2], ctx=sheet.getContext('2d'), row=face%4;
                check(sheet.width===672 && sheet.height===384 && !ctx.imageSmoothingEnabled,'sprint size');
                const centers=[], a=face*Math.PI/16;
                walkTurn.reset();sprintHeld=true;keys.add('Stick');stickVector={vx:Math.cos(a),vy:Math.sin(a)};
                launchAt=last;travel=0;settleUntil=0;x=y=300;
                for(const col of [6,0,1,2,3,4,5]){
                    sprite=null;
                    travel=col===6?0:col+1;
                    loop(last+20);
                    check(m===2 && sprite && sprite[0]===sheet && sprite[1]===96*col &&
                        sprite[2]===96*row && sprite[3]===96 && sprite[4]===96 &&
                        sprite[7]===96 && sprite[8]===96,'sprint pose '+face+' '+col);
                    const data=ctx.getImageData(col*96,row*96,96,96).data;
                    let count=0,hash=0,head=0,sum=0;
                    for(let k=0;k<data.length;k+=4){
                        if(data[k+3]<128)continue;
                        const i=k/4,px=i%96,py=Math.floor(i/96);
                        check(px>0 && px<95 && py>0 && py<95,'cropped sprint');
                        count++;hash=(Math.imul(hash,31)+i)|0;
                        if(py<44 && data[k]>110 && data[k]>data[k+1]+21 && data[k+1]>data[k+2]+18){
                            head++;sum+=px;
                        }
                    }
                    check(count>1100 && count<4900 && head>0,'sprint silhouette');
                    shapes.add(hash);
                    if(col!==6)centers.push(sum/head);
                }
                check(Math.max(...centers)-Math.min(...centers)<=2,'sprint drift '+face);
                keys.clear();stickVector=null;m=0;settleUntil=last+100;sprite=null;loop(last+20);
                check(sprite && sprite[0]===sheet && sprite[1]===576 && sprite[2]===row*96,'settle '+face);
            }
            check(shapes.size===224,'repeated sprint silhouettes');
        }finally{
            keys.clear();stickVector=null;sprintHeld=false;m=0;travel=0;launchAt=-Infinity;settleUntil=0;
            walkTurn.reset();set();g.drawImage=draw;window.requestAnimationFrame=raf;
        }
    }""")
    print('All 192 sprint poses and 32 launch/settle poses passed')
    for sprint in (False,True):
        samples=page.evaluate("""async sprint => {
            const sheets=sprint?sprintSheets:walkSheets;sprintHeld=sprint;
            const draw=g.drawImage, log=[];
            last=performance.now();travel=0;x=300;y=300;keys.clear();keys.add('KeyD');walkTurn.reset();
            const startTime=performance.now();
            g.drawImage=function(image,sx,sy,...args){
                if(sheets.includes(image)){
                    const face=sy/96+4*sheets.indexOf(image);
                    log.push([Math.round(performance.now()-startTime),face,sx/96]);
                }
                return draw.call(this,image,sx,sy,...args);
            };
            try{
                document.getElementById('turn180').value=640;
                await new Promise(r=>setTimeout(r,120));
                keys.clear();keys.add('KeyA');
                await new Promise(r=>setTimeout(r,950));
                return log;
            }finally{document.getElementById("turn180").value=160;keys.clear();sprintHeld=false;m=0;g.drawImage=draw;walkTurn.reset()}
        }""", sprint)
        print('Sprint' if sprint else 'Walk','Timed reversal (ms, heading, phase)', samples)
        assert [v[1] for i,v in enumerate(samples) if not i or samples[i-1][1]!=v[1]]==list(range(17))
        assert all((b[2]-a[2])%6 in (0,1) for a,b in zip(samples,samples[1:]))
    page.keyboard.down('w')
    page.keyboard.down('d')
    page.wait_for_function('walkFacing===6 && m===1')
    page.keyboard.up('d')
    page.wait_for_function('walkFacing===3 && m===1')
    page.keyboard.up('w')
    page.wait_for_function('!m && !keys.size')
    print('All 32 headings, 192 poses, legacy sheets, sector boundaries and normalized travel passed')
    assert page.evaluate("settings().cameraX===28 && settings().cameraY===28")
    page.click('#groupCamera > summary')
    page.locator('#cameraX').fill('0')
    page.locator('#cameraY').fill('36')
    page.click('#groupMovement > summary')
    page.locator('#walkSpeed').fill('106')
    assert measure()==[106,196]
    page.locator('#sprintSpeed').fill('259')
    page.locator('#sprintSpeed').press('ArrowRight')
    assert measure()==[106,260]
    assert page.locator('#saveTune').evaluate("el=>el.classList.contains('dirty')")
    page.click('#saveTune')
    page.click('#localTune')
    reload_settings()
    assert measure()==[106,260]
    assert page.evaluate("settings().cameraX===0 && settings().cameraY===36")
    print('Legacy save, independent measured movement and local reload passed')
    page.route('**/defaults.json',lambda route:route.fulfill(json=dict(revision=1,settings=dict(
        walkSpeed=62,sprintSpeed=301,frames=7,distance=3.25,radius=2,rockMaxHits=8,curve=[0,.2,.7,1],mode='Custom'))))
    page.reload()
    page.wait_for_function("settings().frames===7 && settings().rockMaxHits===8")
    page.click('#saveTune')
    from urllib.parse import urlparse,parse_qs
    link=urlparse(page.get_attribute('#publishTune','href'))
    assert link.netloc=='github.com' and link.path=='/DanRavouna/Welcome/issues/new'
    args=parse_qs(link.query)
    assert args['title']==['Stormwalker: publish defaults']
    request=json.loads(args['body'][0])
    assert request==dict(revision=1,settings=page.evaluate('settings()'))
    assert request['settings']['walkSpeed']==62 and request['settings']['sprintSpeed']==301
    page.click('#restoreTune')
    assert measure()==[106,260]
    assert page.evaluate('settings().frames===3')
    page.click('#saveTune')
    page.click('#resetTune')
    assert page.evaluate('settings().frames===7')
    assert measure()==[62,301]
    print('Shared defaults, confirmation link, local recovery passed')
    # Exercise the actual strike loop, including the two hands and all 32 directions.
    page.reload()
    page.wait_for_function("last>0")
    page.evaluate("""() => {
        const check=(ok,msg)=>{if(!ok)throw Error(msg)};
        check(fistSheets.length===8,'missing fist sheets');
        const raf=window.requestAnimationFrame,draw=g.drawImage;
        window.requestAnimationFrame=()=>0;
        let cell=null;
        g.drawImage=function(image,...args){
            if(fistSheets.includes(image)||image===punch)cell=[image,...args];
            return draw.call(this,image,...args)
        };
        try{
            rocks=[];nextFist=0;range.value='1';keys.clear();
            for(let heading=0;heading<32;heading++)for(let hand=0;hand<2;hand++){
                x=500;y=380;
                const a=heading*Math.PI/16, vx=Math.cos(a),vy=Math.sin(a);
                stickVector={vx,vy};
                attackNow();
                check(strike.heading===heading&&strike.hand===hand,'wrong heading or fist');
                const duration=100*strike.steps.length, at=strike.time;
                stickVector={vx:-vx,vy:-vy};
                for(const [pose,fraction] of [0,.25,.5,.8].entries()){
                    cell=null;loop(at+duration*fraction);
                    check(cell&&cell[0]===fistSheets[hand*4+pose]&&
                        cell[1]===96*(heading%8)&&cell[2]===96*(heading>>3)&&
                        cell[3]===96&&cell[4]===96&&cell[7]===96&&cell[8]===96,
                        'attack cell '+[heading,hand,pose])
                }
                stickVector=null;loop(at+duration+1);
                check(!strike&&Math.hypot(x-500-64*vx,y-380-64*vy)<.01,'lunge direction')
            }
            x=500;y=380;walkHeading=16;targetRadiusBlocks=2;
            const rock=createRock(515,395);rocks=[rock];
            attackNow();check(strike.heading===4,'lock overrides facing');
            attackNow();check(strike.hand===1&&strike.stationary,'interrupt alternates fist');
            check(pendingHits.length===1,'interrupt reserves exactly one hit');
            finish();pendingHits.length=0;
            rocks=[];walkHeading=5;attackNow();
            check(strike.heading===5,'standing attack retains heading');
            finish();
        }finally{g.drawImage=draw;window.requestAnimationFrame=raf}
    }""")
    page.route("**/Fist-04.png*",lambda route: route.abort())
    page.reload()
    page.wait_for_function("last>0")
    assert page.evaluate("""() => {
        let image;
        attackNow();
        drawAttack({drawImage(src){image=src}},strike,2,0,0);
        return image===punch && !fistSheets.length && walkSheets.length===8 && sprintSheets.length===8
    }""")
    print('256 attack cells, lunge, target lock, interrupt, fallback passed')
    browser.close()
