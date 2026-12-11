# The shop as a conversation (UI rework phase 8): each keeper speaks with their own name; the shelf is a set of choices that stay after each purchase until "Nothing today";
# essence and what you carry show on the counter; from two fires the keeper gives instead of selling; from four the keeper only talks.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("APP.game.update({caught:[{seed:5000,stage:3,lv:15}], party:[5000], fighter:5000, essence:9, bag:{potion:0,super:0}, intro:true, npc:{done:['fern'],beaten:{},cleared:[],seals:[]}})")
  keepers=pg.evaluate("Object.entries(WORLD.allNpcs()).flatMap(([m,l])=>l.filter(n=>n.kind==='shop').map(n=>[m,n.id,n.name]))")
  check('every shop has a keeper with their own name', len(keepers)>=6 and len(set(k[2] for k in keepers))==len(keepers), keepers)
  def talk(mid, kid):
    pg.evaluate(f"(()=>{{WORLD.enter('{mid}'); const n=WORLD.allNpcs()['{mid}'].find(x=>x.id==='{kid}'); APP.talk(n)}})()"); pg.wait_for_timeout(100)
    for _ in range(12):
      if pg.evaluate("!document.getElementById('dlg-choices').hidden || !APP.dialog"): break
      pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
  opts=lambda: pg.evaluate("[...document.querySelectorAll('#dlg-choices button')].map(b=>[b.textContent,b.disabled])")
  note=lambda: pg.evaluate("(document.querySelector('#dlg-choices .dnote')||{}).textContent||''")
  mid,kid,name=[k for k in keepers if k[1]=='mira'][0]
  talk(mid,kid)
  check('the keeper speaks first, under their own name', pg.evaluate("APP.dialog&&APP.dialog.name")==name, pg.evaluate("APP.dialog&&APP.dialog.name"))
  o=opts(); check('the shelf is choices with prices, then Nothing today', o[-1][0]=='Nothing today' and any('Potion' in t and '3' in t for t,_ in o), o)
  check('essence shows on the counter', note().startswith('9 '), note())
  check('what you cannot afford is shown, not offered', [d for t,d in o if t.startswith('Super Potion')]==[False] , o)
  pg.click("#dlg-choices button:has-text('Potion ·')"); pg.wait_for_timeout(300)
  for _ in range(6):
    if pg.evaluate("!document.getElementById('dlg-choices').hidden"): break
    pg.evaluate("APP.advance()"); pg.wait_for_timeout(40)
  check('a purchase is paid and carried', pg.evaluate("[APP.game.state.essence, APP.game.state.bag.potion]")==[6,1], pg.evaluate("[APP.game.state.essence, APP.game.state.bag.potion]"))
  o=opts(); check('the choices stay after a purchase, with what you carry', any(t.startswith('Potion') and '(have 1)' in t for t,_ in o) and o[-1][0]=='Nothing today', o)
  check('the counter shows the new essence', note().startswith('6 '), note())
  check('Super Potion is now out of reach', [d for t,d in o if t.startswith('Super Potion')]==[True], o)
  pg.click("#dlg-choices button:has-text('Nothing today')"); pg.wait_for_timeout(200)
  check('Nothing today ends the talk', pg.evaluate("!APP.dialog && document.getElementById('dlg').hidden"))
  # a city keeper: the city's own thing is on the shelf
  ck=[k for k in keepers if k[0]=='mossbrook'][0]
  talk(ck[0],ck[1]); o=opts(); print('city keeper', ck[2], 'offers', [t for t,_ in o])
  check('a city keeper offers more than the two potions', len(o)>=4, o); pg.evaluate("for(let i=0;i<5&&APP.dialog;i++){const b=[...document.querySelectorAll('#dlg-choices button')].pop(); if(b) b.click(); else APP.advance()}"); pg.wait_for_timeout(150)
  # two fires: the keeper gives
  pg.evaluate("APP.game.update({essence:0, npc:{done:['fern'],beaten:{},cleared:[],seals:['wren','glacia']}})")
  talk(mid,kid); o=opts()
  check('from two fires the keeper gives (Take, no price)', any(t.startswith('Take a Potion') for t,_ in o) and not any('◆' in t for t,_ in o), o)
  pg.click("#dlg-choices button:has-text('Take a Potion')"); pg.wait_for_timeout(300)
  check('taking costs nothing', pg.evaluate("[APP.game.state.essence, APP.game.state.bag.potion]")==[0,2], pg.evaluate("[APP.game.state.essence, APP.game.state.bag.potion]"))
  pg.evaluate("for(let i=0;i<8&&APP.dialog;i++){const b=[...document.querySelectorAll('#dlg-choices button')].pop(); if(b&&!document.getElementById('dlg-choices').hidden) b.click(); else APP.advance()}"); pg.wait_for_timeout(150)
  # four fires: only talk
  pg.evaluate("APP.game.update({npc:{done:['fern'],beaten:{},cleared:[],seals:['wren','glacia','blaze','coral']}})")
  pg.evaluate(f"(()=>{{WORLD.enter('{mid}'); APP.talk(WORLD.allNpcs()['{mid}'].find(x=>x.id==='{kid}'))}})()"); pg.wait_for_timeout(100)
  check('from four fires the keeper only talks', pg.evaluate("!!APP.dialog && !APP.dialog.choices"), pg.evaluate("APP.dialog&&[APP.dialog.lines, !!APP.dialog.choices]"))
  pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
  # the shop looks right on a phone
  pg.evaluate("APP.game.update({essence:20, npc:{done:['fern'],beaten:{},cleared:[],seals:[]}})"); talk(ck[0],ck[1]); pg.wait_for_timeout(200)
  check('the choices fit the screen', pg.evaluate("(()=>{const r=document.getElementById('dlg-choices').getBoundingClientRect();return r.top>=0&&r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth})()"))
  pg.screenshot(path='/tmp/cr/shop_talk.png')
  check('no page errors', not errs, errs)
  b.close()
done()
