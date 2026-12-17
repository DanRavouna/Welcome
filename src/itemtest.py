# Shops and battle items per city, lure.
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("APP.game.update({caught:[5000,5001,5002].map(s=>({seed:s,stage:3,lv:15})), party:[5000,5001,5002], fighter:5000, essence:200, seen:[1,2,3], npc:{done:['fern'],beaten:{},cleared:[],seals:[]}})")
  for city in ['town','mossbrook','frosthold','cinderport','coralbay']:
    # menu review 07, item 18: the list shop is gone; what a keeper offers is her own talk
    pg.evaluate(f"WORLD.enter('{city}')"); pg.wait_for_timeout(80)
    k=pg.evaluate("(()=>{const n=(WORLD.allNpcs()[WORLD.map.id]||[]).find(x=>x.kind==='shop'); if(!n) return null; APP.shopTalk(n); return n.id})()"); pg.wait_for_timeout(80)
    print(city, 'shop:', pg.evaluate("((APP.dialog&&APP.dialog.choices)||[]).map(c=>String(c.label).split(' · ')[0].trim()).filter(t=>t!=='Nothing today')"))
    pg.evaluate("APP.dialog && APP.dialog.choices && APP.dialog.choices.find(c=>c.label==='Nothing today') ? APP.dialog.choices.find(c=>c.label==='Nothing today').fn() : null"); pg.wait_for_timeout(40)
    for _ in range(6):
      if not pg.evaluate("!!APP.dialog"): break
      pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
  pg.evaluate("APP.game.update({bag:Object.assign({},APP.game.state.bag,{herb:1,ward:1,whet:1,lure:1})})")
  # (the turn-based battle screen is gone, Nov 2026: items in a fight are used through the action wheel, covered by acttest)
  # lure: next encounter is an unkept species; consumed only on success
  pg.evaluate("WORLD.enter('moss'); APP.useItem('lure')"); pg.wait_for_timeout(60)
  print('lure set:', pg.evaluate("APP.game.state.lure"))
  pg.evaluate("APP.closePanel && APP.closePanel(); APP.encounter({types:['Moss','Bloom'], zone:'Moss Forest', rare:false})"); pg.wait_for_timeout(1300)
  print('encounter happened:', pg.evaluate("APP.game.state.tab==='roll'"), '| lured species unkept:', pg.evaluate("!APP.game.state.seen.includes(APP.game.make(APP.game.state.seed,1).speciesNo)"), '| lure left:', pg.evaluate("APP.game.state.lure"))
  pg.evaluate("APP.close()")
  # keep + beat quest kinds
  print('coralbay before any keep:', pg.evaluate("APP.game.cityQuest('coralbay').n"), '(raw load of 3 critters must not count)')
  pg.evaluate("(()=>{const g=APP.game; for(let s=7000;;s++){ const k=g.make(s,1); if(['Ember','Volt'].includes(k.element.name)){ g.pickSeed=()=>s; break; } } })()")
  pg.evaluate("APP.encounter({types:['Ember','Volt'], zone:'x', rare:false})"); pg.wait_for_timeout(1300); pg.evaluate("APP.game.renderVals().keep(); APP.close()"); pg.wait_for_timeout(100)
  print('cinderport keep quest progress:', pg.evaluate("JSON.stringify(APP.game.cityQuest('cinderport'))"))
  pg.evaluate("APP.game.questTick('beat','mako')"); print('coralbay quest:', pg.evaluate("JSON.stringify(APP.game.cityQuest('coralbay'))"))
  print('errors:', errs or 'none'); b.close()
