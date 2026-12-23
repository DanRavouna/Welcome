"""Real Chromium multitouch, using the browser's native touch dispatch."""
from playwright.sync_api import sync_playwright
import os
import json
url = "http://127.0.0.1:8773/games/stormwalker/"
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
        page.wait_for_function('walkFacing===2')
        send('Move',point('#stick',1,0,0))
        page.wait_for_function('!keys.size && !m && !stickVector')
        send('Move',angled)
        send('Start',angled,sprint)
        page.wait_for_function('m===2 && sprintHeld')
        send('Start',angled,sprint,attack)
        page.wait_for_function('strike!==null')
        send('End')
        page.wait_for_function('!keys.size && !sprintHeld && !strike && !m')
        send('Start',point('#stick',4,0,-.32))
        page.wait_for_function('m===1 && d===3')
        send('Cancel')
        page.wait_for_function('!keys.size && !m && !stickVector')
        page.tap('#padTune')
        for name in ['walkSpeed','sprintSpeed']:
            slider=page.locator('#'+name)
            slider.scroll_into_view_if_needed()
            slider.tap()
            assert page.evaluate("id=>settings()[id]===+document.getElementById(id).value", name)
            assert slider.bounding_box()['width']>=70
        page.tap('#smoothTurn')
        assert page.get_attribute('#smoothTurn','aria-pressed')=='false'
        page.tap('#smoothTurn')
        page.tap('#turnTools summary')
        for angle in (45,90,180):
            slider=page.locator('#turn'+str(angle))
            slider.tap()
            assert slider.evaluate("el=>el.nextElementSibling.value===el.value+' ms'")
        assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
        page.tap('#turnTools summary')
        page.locator('#edit').tap()
        assert page.locator('#panel').is_visible()
        page.tap('#closePanel')
        assert page.locator('#saveTune').is_visible()
        assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
        page.tap('#padTune')
        assert not errors,errors
        print('Touch passed',width,height)
        page.close()
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_function("document.querySelector('#publishTune').hasAttribute('href')")
    page.wait_for_function('last>0')
    page.evaluate("""() => {
        const legacy={...settings(),frames:3};
        delete legacy.walkSpeed; delete legacy.sprintSpeed;
        localStorage.setItem(storageKey,JSON.stringify(legacy));
        localStorage.setItem('stormwalker.localRevision',document.querySelector('#version').textContent.split(' ').pop());
    }""")
    def reload_settings():
        page.reload()
        page.wait_for_function("last>0 && document.querySelector('#publishTune').hasAttribute('href')")
    reload_settings()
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
            if(image===s||image===diagonalSheet){
                check(this.globalAlpha===1 && args[2]===96 && args[3]===96 &&
                      args[6]===96 && args[7]===96,'walk must use a whole original frame');
                sprite=[image,...args];
            }
            return draw.call(this,image,...args);
        };
        const sectors=[2,4,0,5,1,7,3,6];
        const held=[['KeyD'],['KeyD','KeyS'],['KeyS'],['KeyS','KeyA'],['KeyA'],
                    ['ArrowLeft','ArrowUp'],['ArrowUp'],['ArrowUp','ArrowRight']];
        try{
            const toggle=document.getElementById('smoothTurn');
            check(toggle.getAttribute('aria-pressed')==='true','smooth default');
            for(let i=0;i<8;i++){
                walkTurn.reset();
                const face=sectors[i];
                for(const offset of [-22.49,0,22.49]){
                    const angle=(45*i+offset)*Math.PI/180;
                    const vx=Math.cos(angle),vy=Math.sin(angle);
                    keys.clear();
                    if(offset){stickVector={vx,vy};keys.add('Stick')}
                    else{stickVector=null;held[i].forEach(k=>keys.add(k))}
                    for(let frame=0;frame<6;frame++){
                        sprite=null;x=300;y=300;travel=frame;loop(last+50);
                        check(Math.hypot(x-300-4.15*vx,y-300-4.15*vy)<.001,'velocity '+i);
                        check(walkFacing===face && sprite && sprite[0]===(face<4?s:diagonalSheet)
                          && sprite[1]===frame*96 && sprite[2]===face%4*96,'pose '+i+' '+frame);
                    }
                }
            }
            // Test every start/target pair, including wraparound and reversal.
            for(let i=0;i<8;i++)for(let j=0;j<8;j++){
                walkTurn.reset();
                walkTurn.facing(sectors[i],0);
                const delta=(j-i+8)%8, hops=Math.min(delta,8-delta);
                for(let ms=0;ms<=180;ms+=5){
                    const index=(i+(delta<=4?1:-1)*Math.min(hops,Math.floor(ms/40))+8)%8;
                    check(walkTurn.facing(sectors[j],ms)===sectors[index],'turn '+i+' '+j+' '+ms);
                }
            }
            walkTurn.reset();
            walkTurn.facing(2,0);walkTurn.facing(1,1);
            check(walkTurn.facing(1,41)===4,'first step');
            check(walkTurn.facing(2,50)===4 && walkTurn.facing(2,90)===2 &&
                  walkTurn.facing(2,500)===2,'cancel stale target');
            for(const [angle,target] of [[45,4],[90,0],[180,1]]){
                const input=document.getElementById('turn'+angle);
                input.value=120;input.oninput();walkTurn.reset();
                walkTurn.facing(2,0);walkTurn.facing(target,0);
                check(walkTurn.facing(target,119)!==target && walkTurn.facing(target,121)===target,'timing '+angle);
                input.value=input.defaultValue;input.oninput();
            }
            // A live change of movement must not reset phase or delay travel.
            keys.clear();stickVector=null;keys.add('KeyD');walkTurn.reset();
            x=300;y=300;travel=2.2;loop(last+10);
            keys.clear();keys.add('KeyS');
            const before=travel, oldY=y;
            for(const [dt,face] of [[10,2],[41,4],[41,0]]){
                sprite=null;loop(last+dt);
                check(walkFacing===0 && sprite && sprite[0]===(face<4?s:diagonalSheet) &&
                      sprite[2]===face%4*96 && sprite[1]===Math.floor(travel)%6*96,'turn phase');
            }
            check(Math.abs(y-oldY-83*.092)<.001 && Math.abs(travel-before-.92)<.001,'turn speed');
            toggle.click(); keys.clear();keys.add('KeyW');loop(last+10);
            check(sprite[0]===s && sprite[2]===288,'instant mode');
            toggle.click();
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
    samples=page.evaluate("""async () => {
        const draw=g.drawImage, log=[];
        last=performance.now();travel=0;x=300;y=300;keys.clear();keys.add('KeyD');walkTurn.reset();
        const startTime=performance.now();
        g.drawImage=function(image,sx,sy,...args){
            if(image===s||image===diagonalSheet){
                const face=sy/96+(image===s?0:4);
                log.push([Math.round(performance.now()-startTime),face,sx/96]);
            }
            return draw.call(this,image,sx,sy,...args);
        };
        try{
            await new Promise(r=>setTimeout(r,120));
            keys.clear();keys.add('KeyA');
            await new Promise(r=>setTimeout(r,700));
            return log;
        }finally{keys.clear();m=0;g.drawImage=draw;walkTurn.reset()}
    }""")
    print('Timed reversal (ms, heading, phase)', samples)
    assert [v[1] for i,v in enumerate(samples) if not i or samples[i-1][1]!=v[1]]==[2,4,0,5,1]
    assert all((b[2]-a[2])%6 in (0,1) for a,b in zip(samples,samples[1:]))
    page.keyboard.down('w')
    page.keyboard.down('d')
    page.wait_for_function('walkFacing===6 && m===1')
    page.keyboard.up('d')
    page.wait_for_function('walkFacing===3 && m===1')
    page.keyboard.up('w')
    page.wait_for_function('!m && !keys.size')
    print('All eight headings, 24 diagonal poses, sector boundaries and normalized travel passed')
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
    browser.close()
