# The shut gates (gates review 07, Dec 2026). Meaning: a road opens when you bring it a fire you were trusted with; only the first one is lit for you.
# A shut gate is a closed leaf beside a lamp with one pane per fire it needs; staying beside it, still, lights one pane per 1.2 s for each fire you hold (timed against the clock);
# coming through from the far side lights it; an old save keeps every road it had, and after that a level opens nothing new; the harbour lamp is left on by day;
# in the night of darkness only the west and harbour lamps go out; a shut gate says nothing.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("window.__noTransition=true; window.__noTitle=true; window.__tod='day'; window.__weather='clear'")
  # an old save (made before the fires build): level 4, one seal; the old level rule opened Frost Peaks (level 3) and the Highland Pass (level 3, and its seal)
  pg.add_init_script("""(()=>{ if (sessionStorage.getItem('gt')) return; sessionStorage.setItem('gt','1'); localStorage.setItem('critter-roll:v2', JSON.stringify({caught:[{seed:5000,stage:2,lv:12}],party:[5000],essence:0,wins:0,intro:true,xp:400,npc:{done:['fern'],beaten:{},cleared:[],seals:['wren']},settings:{sound:false,vibrate:false,calm:false,test:false,daynight:true,track:true}})); })()""")
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1500)
  pg.evaluate("for(let i=0;i<20&&APP.dialog;i++)APP.advance()")
  f=pg.evaluate("APP.game.state.adv.flags")
  lv=pg.evaluate("APP.game.levelInfo(APP.game.state.xp).level")
  check('an old save is migrated once (the marker is written)', f.get('gates')==1, f)
  check('an old save keeps every road the old rules opened (level %d: Frost Peaks and the Pass, both ends)' % lv, lv==4 and f.get('gate:frost')==2 and f.get('gate:route-mf-gate')==1 and f.get('gate:route-mf-fork')==1, [lv, f])
  check('and nothing it had not opened (Ember, Tide, Ashwood, the coast roads, the Ascent, the Peak)', not any(f.get('gate:'+k) for k in ['ember','tide','route-cm-crossing','route-fc-shelf','route-cc-steam','ascent','peak']), f)
  pg.evaluate("APP.game.update({xp:60000})"); pg.wait_for_timeout(200)
  pg.evaluate("WORLD.enter('mossbrook'); WORLD.setPaused(false)"); pg.wait_for_timeout(300)
  ashwood=pg.evaluate("APP.game.state.adv.flags['gate:route-cm-crossing']||0")
  check('after the migration a level opens nothing new (level 30, Ashwood still has no pane)', ashwood==0, ashwood)
  # the lamps: one pane per fire the road needs, on both sides of the gap
  panes=pg.evaluate("Object.fromEntries(['town','mossbrook','frosthold','cinderport','coralbay'].flatMap(id=>(WORLD.MAPS[id].objects||[]).filter(o=>o.kind==='gatelamp').map(o=>[o.gatekey, APP.objState(o).need])))")
  check('every gate lamp has one pane per fire its road needs (the Peak and the Ascent four)', panes.get('peak')==4 and panes.get('ascent')==4 and panes.get('route-mf-gate')==1 and panes.get('route-cm-crossing')==2 and panes.get('tide')==3 and panes.get('descent')==3, panes)
  far=pg.evaluate("['frost','ember','tide','route-mf-gate','route-cm-crossing'].map(k=>Object.values(WORLD.MAPS).some(M=>(M.objects||[]).some(o=>o.kind==='gatelamp'&&o.far&&o.gatekey===k)))")
  check('the same lamp stands on the far side of the gap (Frost Peaks sees the north gate lamp)', all(far), far)
  marks=pg.evaluate("Object.keys(PXW.MARKS)"); same=pg.evaluate("(()=>{const m=PXW.MARKS, s=Object.values(m).map(x=>JSON.stringify(x));return new Set(s).size===s.length})()")
  check('the four fires have four different marks (never colour alone)', marks==['wren','glacia','blaze','coral'] and same, marks)
  # the stay, over real time: Ashwood needs two panes; with one fire one pane takes, the second waits
  o=pg.evaluate("(()=>{const o=WORLD.objects.find(q=>q.gatekey==='route-cm-crossing'&&!q.far);return [o.x,o.y]})()")
  pg.evaluate("(xy)=>{WORLD.setPos((xy[0]+1.4)*32,(xy[1]+0.9)*32);for(let i=0;i<3;i++)WORLD.step(1/30)}", o)
  log=pg.evaluate("""()=>new Promise(res=>{const t0=performance.now(),out=[];const tick=()=>{out.push([Math.round(performance.now()-t0),APP.game.state.adv.flags['gate:route-cm-crossing']||0]);if(performance.now()-t0<3200)requestAnimationFrame(tick);else res(out);};tick();})""")
  first=[t for t,v in log if v>=1]
  check('standing still beside the lamp, a pane takes after about 1.2 s (0.9 to 1.8 s)', first and 900<=first[0]<=1800, first[:1])
  check('with one fire, only one of the two panes takes (the second waits for the next fire)', log[-1][1]==1, log[-1])
  check('the gate is still shut with one pane of two', pg.evaluate("(()=>{const e=WORLD.map.exits.find(x=>x.to==='route-cm-crossing');return WORLD.collides(e.a*32+40, (WORLD.map.H-2)*32+16)})()"), '')
  fx=pg.evaluate("(()=>{const o=WORLD.objects.find(q=>q.gatekey==='route-cm-crossing'&&!q.far);return APP.objState(o)})()")
  check('the lit pane wears the fire that lit it (Wren green), the cold one the mark of the fire that usually goes there', fx['cols'][0]=='#4FB06D' and fx['marks']==['wren','glacia'], fx)
  # a second fire: stand again; the second pane takes and the leaf opens. Walk away mid-stay first: the pane fades and nothing is saved
  pg.evaluate("APP.game.update({npc:Object.assign({},APP.game.state.npc,{seals:['wren','glacia']})})")
  pg.evaluate("(xy)=>{WORLD.setPos((xy[0]+1.4)*32,(xy[1]+0.9)*32);for(let i=0;i<3;i++)WORLD.step(1/30)}", o); pg.wait_for_timeout(600)
  pg.evaluate("(xy)=>{WORLD.setPos((xy[0]+6)*32,(xy[1]-6)*32);for(let i=0;i<3;i++)WORLD.step(1/30)}", o); pg.wait_for_timeout(1500)
  check('leaving mid-stay saves nothing (the pane fades)', pg.evaluate("APP.game.state.adv.flags['gate:route-cm-crossing']")==1, '')
  pg.evaluate("(xy)=>{WORLD.setPos((xy[0]+1.4)*32,(xy[1]+0.9)*32);for(let i=0;i<3;i++)WORLD.step(1/30)}", o); pg.wait_for_timeout(1900)
  check('with the second fire the second pane takes and the gate opens', pg.evaluate("APP.game.state.adv.flags['gate:route-cm-crossing']")==2 and not pg.evaluate("(()=>{const e=WORLD.map.exits.find(x=>x.to==='route-cm-crossing');return WORLD.collides(e.a*32+40, (WORLD.map.H-2)*32+16)})()"), '')
  # a half-lit lamp across a reload; coming through from the far side
  pg.evaluate("(()=>{const a=APP.game.state.adv;APP.game.update({adv:{clues:a.clues,open:a.open,flags:Object.assign({},a.flags,{'gate:route-cc-steam':1})}})})()"); pg.wait_for_timeout(600)
  pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("for(let i=0;i<20&&APP.dialog;i++)APP.advance()")
  check('a half-lit lamp waits across a reload', pg.evaluate("APP.game.state.adv.flags['gate:route-cc-steam']")==1, '')
  pg.evaluate("WORLD.enter('route-fc-shelf'); WORLD.enter('frosthold')"); pg.wait_for_timeout(200)
  check('coming through a gate from its far side lights it (Frosthold east, from the Glacier Coast)', pg.evaluate("APP.game.state.adv.flags['gate:route-fc-shelf']")==3, pg.evaluate("APP.game.state.adv.flags"))
  # a shut gate says nothing
  said=pg.evaluate("WORLD.enter('town'); WORLD.noteSay(''); (()=>{const e=WORLD.map.exits.find(x=>x.to==='peak');WORLD.setPos((e.a+0.9)*32, 2.6*32); for(let i=0;i<40;i++){WORLD.input.jy=-1;WORLD.step(1/30);} WORLD.input.jy=0; return WORLD.lastSay();})()")
  check('walking into the lashed Peak says nothing (the four-pane lamp replaced "Lashed shut.")', not said, said)
  check('and the Peak is shut', pg.evaluate("WORLD.pos().y/32")>1.9, pg.evaluate("WORLD.pos().y/32"))
  # the harbour lamp, and the night of darkness
  h=pg.evaluate("APP.objState(WORLD.MAPS.coralbay.objects.find(o=>o.id==='c-lamp')).lit")
  check('the harbour lamp is left on by day ("Left on.")', h is True, h)
  pg.evaluate("APP.game.update({npc:Object.assign({},APP.game.state.npc,{seals:['wren','glacia','blaze','coral']})})"); pg.wait_for_timeout(200)
  h2=pg.evaluate("APP.objState(WORLD.MAPS.coralbay.objects.find(o=>o.id==='c-lamp')).lit")
  frost=pg.evaluate("APP.objState(WORLD.MAPS.town.objects.find(o=>o.gatekey==='frost'&&!o.far)).burn")
  check('in the night of darkness the harbour lamp goes out, the lamps you lit stay lit', pg.evaluate("APP.keptDark()") and h2 is False and frost==1, [h2, frost])
  # Wren at the first lamp: a new save that has just won her fire
  pg.evaluate("(()=>{const a=APP.game.state.adv;const fl=Object.assign({},a.flags);delete fl['gate:route-mf-gate'];APP.game.update({npc:Object.assign({},APP.game.state.npc,{seals:['wren']}),adv:{clues:a.clues,open:a.open,flags:fl}})})()")
  pg.evaluate("WORLD.enter('mossbrook'); WORLD.setPaused(false)"); pg.wait_for_timeout(300)
  w=pg.evaluate("(()=>{const o=WORLD.objects.find(q=>q.gatekey==='route-mf-gate'&&!q.far);return o?[o.x,o.y]:null})()")
  wr=pg.evaluate("(APP.gateFx()||{}).wren||null")
  check('Wren stands at the first lamp once her fire is won, beside it (not in the gap)', wr is not None and abs(wr['x']-w[0])<1 and wr['y']>w[1], [wr, w])
  pg.evaluate("(xy)=>{WORLD.setPos((xy[0]+1.6)*32,(xy[1]+1.2)*32);for(let i=0;i<3;i++)WORLD.step(1/30)}", w); pg.wait_for_timeout(1700)
  check('the first lamp takes and the Highland gate opens', pg.evaluate("APP.game.state.adv.flags['gate:route-mf-gate']")==1, '')
  mid=pg.evaluate("(APP.gateFx()||{}).wren||null"); pg.wait_for_timeout(3800); gone=pg.evaluate("(APP.gateFx()||{}).wren||null")
  check('then she walks back toward her garden, and is gone', mid is not None and mid.get('moving') and gone is None, [mid, gone])
  check('no page errors', not errs, errs)
  b.close()
done()
