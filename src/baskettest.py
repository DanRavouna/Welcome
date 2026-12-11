# Fern's word on the basket (UI rework, Dec 2026): the first time you have a second critter, Fern says once where it sleeps, so the Lab basket (where you choose who walks with you) is met before you go to it.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("window.__says=[]; const o=WORLD.noteSay; WORLD.noteSay=(t)=>{window.__says.push(t); if(o) return o(t);}")
  line='Fern: “It’ll sleep in the basket at the Lab.”'
  pg.evaluate("APP.game.update({caught:[{seed:5000,stage:1,lv:3}], party:[5000], fighter:5000, intro:true, hints:[]})"); pg.wait_for_timeout(300)
  check('with only the starter, Fern says nothing about the basket', line not in pg.evaluate("window.__says"), pg.evaluate("window.__says"))
  pg.evaluate("APP.game.update({caught:[{seed:5001,stage:1,lv:3},{seed:5000,stage:1,lv:3}]})"); pg.wait_for_timeout(300)
  check('a second critter kept: Fern says where it sleeps', pg.evaluate("window.__says").count(line)==1, pg.evaluate("window.__says"))
  check('the kept critter does not join on its own (the basket is where you choose)', pg.evaluate("APP.game.partySeeds()")==[5000], pg.evaluate("APP.game.partySeeds()"))
  pg.evaluate("APP.game.update({caught:[{seed:5002,stage:1,lv:3},{seed:5001,stage:1,lv:3},{seed:5000,stage:1,lv:3}]})"); pg.wait_for_timeout(5200)
  check('said once only', pg.evaluate("window.__says").count(line)==1, pg.evaluate("window.__says"))
  pg.evaluate("APP.game.update({npc:Object.assign({},APP.game.state.npc,{seals:['wren']}), hints:['online']})"); pg.wait_for_timeout(5000)
  check('an older save with a fire kept still hears it once (the basket is new to it too)', pg.evaluate("window.__says").count(line)==2, pg.evaluate("window.__says"))
  check('no page errors', not errs, errs)
  b.close()
done()
