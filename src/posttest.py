# Road signposts are solid where they are drawn (Dan, Dec 2026: "panels have no collisions"). The board at each road out was only a drawing:
# you walked under it, and it was drawn over you even when you stood in front. Now its width is solid at the foot of the stake, and it is drawn in depth.
from playwright.sync_api import sync_playwright
from chk import check, done
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({caught:[{seed:2,stage:2,lv:8}],party:[2],fighter:2,intro:true,xp:3000,npc:{done:['fern'],beaten:{},cleared:[],seals:['wren']},settings:Object.assign({},APP.game.state.settings,{follow:true,arpg:true})})")
    pg.evaluate("WORLD.enter('moss'); WORLD.setPaused(false)"); pg.wait_for_timeout(500)
    for _ in range(12):
        if not pg.evaluate("!!APP.dialog"): break
        pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
    T = 32; W = pg.evaluate("WORLD.map.W"); ex = pg.evaluate("WORLD.map.exits.find(e=>e.to==='town')"); bx = (W - 2.8) * T
    stops = []
    for dx in [-36, -20, 0, 20, 36]:   # across the board's width, from the road, walking up into it
        pg.evaluate(f"WORLD.setPaused(false); WORLD.setPos({bx + dx},{(ex['a'] + 0.6) * T}); WORLD.drawNow()"); pg.wait_for_timeout(80)
        pg.keyboard.down('ArrowUp'); pg.wait_for_timeout(900); pg.keyboard.up('ArrowUp'); pg.wait_for_timeout(80)
        stops.append(round(pg.evaluate("WORLD.pos().y") / T, 2))
    check('the Sproutvale board stops you across its whole width (you stay on the road, below its foot)', all(s >= ex['a'] for s in stops), stops)
    pg.evaluate(f"WORLD.setPaused(false); WORLD.setPos({(W - 4) * T},{(ex['a'] + ex['b'] + 1) / 2 * T})")
    pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(2500); pg.keyboard.up('ArrowRight'); pg.wait_for_timeout(1200)
    check('the road past it is open: walking east along it reaches Sproutvale', pg.evaluate("WORLD.map.id") == 'town', pg.evaluate("WORLD.map.id"))
    # every outdoor map: no road out is closed by its own post (walk out of each exit along its middle)
    shut = []
    for mid in pg.evaluate("Object.keys(WORLD.MAPS).filter(k=>!WORLD.MAPS[k].interior&&!WORLD.MAPS[k].dark&&k.indexOf('route-')===0)"):
        for i in range(pg.evaluate(f"WORLD.MAPS['{mid}'].exits.length")):
            r = pg.evaluate(f"""(()=>{{WORLD.enter('{mid}');WORLD.setPaused(false);const M=WORLD.map,e=M.exits[{i}],T=WORLD.TS,m=(e.a+e.b+1)/2;
              const s=e.edge==='n'?[m,3]:e.edge==='s'?[m,M.H-3]:e.edge==='w'?[3,m]:[M.W-3,m]; const d={{n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}}[e.edge];
              let x=s[0]*T,y=s[1]*T,hit=false; for(let k=0;k<40;k++){{x+=d[0]*3;y+=d[1]*3; if(WORLD.collides(x,y)){{hit=true;break;}}}} return [e.to, hit, WORLD.solidAt(Math.floor(s[0]),Math.floor(s[1]))]}})()""")
            if r[1] and not r[2]: shut.append((mid, r[0]))
    check('no road out of a route is closed by its signpost', not shut, shut[:5])
    check('no page errors', not errs, errs[:3])
    b.close()
done()
