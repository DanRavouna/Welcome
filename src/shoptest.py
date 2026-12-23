from cr_scenarios import Scenarios
# The shop as a conversation (UI rework phase 8): each keeper speaks with their own name; the shelf is a set of choices that stay after each purchase until "Nothing today";
# essence and what you carry show on the counter. Menu review 07 (items 1, 9, 19): each item has one sentence in the keeper's voice; from two fires the keeper gives
# what you need once a day (2 Potions, 1 Super, her city item, one Ward or Whetstone at most); from four fires only the Tide Lure is still sold, and the shelf at home holds the need.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]

scenario = Scenarios(
    prices=(),
    supplies=(),
    late=(),
    shelf=('late',),
    layout=(),
)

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
  ck=[k for k in keepers if k[0]=='mossbrook'][0]
  if scenario('prices'):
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

    talk(ck[0],ck[1]); o=opts(); print('city keeper', ck[2], 'offers', [t for t,_ in o])
    check('a city keeper offers more than the two potions', len(o)>=4, o); pg.evaluate("for(let i=0;i<5&&APP.dialog;i++){const b=[...document.querySelectorAll('#dlg-choices button')].pop(); if(b) b.click(); else APP.advance()}"); pg.wait_for_timeout(150)
  if scenario('supplies'):
    # two fires: the keeper gives what you need, once a day (menu review 07, item 1)
    pg.evaluate("APP.game.update({essence:0, bag:{potion:0,super:0,herb:0,ward:0,whet:0,lure:0}, adv:{clues:[],open:{},flags:{}}, npc:{done:['fern'],beaten:{},cleared:[],seals:['wren','glacia']}})")
    talk(mid,kid); o=opts()
    check('from two fires the keeper offers one choice, Take what you need, with no price', o[0][0]=='Take what you need' and not any('◆' in t for t,_ in o) and len(o)==2, o)
    pg.click("#dlg-choices button:has-text('Take what you need')"); pg.wait_for_timeout(300)
    check('it fills the bag to the need (2 Potions, 1 Super) and costs nothing', pg.evaluate("[APP.game.state.essence, APP.game.state.bag.potion, APP.game.state.bag.super]")==[0,2,1], pg.evaluate("[APP.game.state.essence, APP.game.state.bag]"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()"); pg.evaluate(f"APP.talk(WORLD.allNpcs()['{mid}'].find(x=>x.id==='{kid}'))"); pg.wait_for_timeout(100)
    check('the same day: You have what you need, nothing to take', pg.evaluate("!!APP.dialog && !APP.dialog.choices && APP.dialog.lines[0]")=='You have what you need.', pg.evaluate("APP.dialog&&APP.dialog.lines"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
    pg.evaluate("(()=>{const a=APP.game.state.adv; APP.game.update({bag:Object.assign({},APP.game.state.bag,{potion:0}), adv:{clues:a.clues,open:a.open,flags:Object.assign({},a.flags,{'help:mira':'Mon Jan 01 2001'})}})})()")
    talk(mid,kid); pg.click("#dlg-choices button:has-text('Take what you need')"); pg.wait_for_timeout(300)
    check('the next day it fills again, only up to the need', pg.evaluate("[APP.game.state.bag.potion, APP.game.state.bag.super]")==[2,1], pg.evaluate("APP.game.state.bag"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
    fk=[k for k in keepers if k[0]=='frosthold'][0]
    talk(fk[0],fk[1]); pg.click("#dlg-choices button:has-text('Take what you need')"); pg.wait_for_timeout(300)
    check('a Frosthold keeper adds one Frost Ward', pg.evaluate("APP.game.state.bag.ward")==1, pg.evaluate("APP.game.state.bag"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
    ck2=[k for k in keepers if k[0]=='cinderport'][0]
    pg.evaluate("APP.game.update({bag:Object.assign({},APP.game.state.bag,{potion:0})})")
    talk(ck2[0],ck2[1]); pg.click("#dlg-choices button:has-text('Take what you need')"); pg.wait_for_timeout(300)
    check('a Ward or a Whetstone, never both: carrying a Ward, Cinderport gives no Whetstone', pg.evaluate("[APP.game.state.bag.whet, APP.game.state.bag.potion]")==[0,2], pg.evaluate("APP.game.state.bag"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
  if scenario('late'):
    # four fires: a keeper sells only what was never help (the Tide Lure); the shelf at home holds the need (item 19)
    pg.evaluate("APP.game.update({essence:20, bag:{potion:0,super:0}, npc:{done:['fern'],beaten:{},cleared:[],seals:['wren','glacia','blaze','coral']}, adv:{clues:[],open:{},flags:{}}})")
    pg.evaluate(f"(()=>{{WORLD.enter('{mid}'); APP.talk(WORLD.allNpcs()['{mid}'].find(x=>x.id==='{kid}'))}})()"); pg.wait_for_timeout(100)
    check('from four fires Mira only talks', pg.evaluate("!!APP.dialog && !APP.dialog.choices"), pg.evaluate("APP.dialog&&[APP.dialog.lines, !!APP.dialog.choices]"))
    pg.evaluate("for(let i=0;i<8&&APP.dialog;i++)APP.advance()")
    cb=[k for k in keepers if k[0]=='coralbay'][0]
    talk(cb[0],cb[1]); o=opts()
    check('from four fires Coralbay still sells the Tide Lure, at its price', any(t.startswith('Tide Lure') and '12' in t for t,_ in o) and not any('Potion' in t for t,_ in o), o)
    pg.evaluate("for(let i=0;i<5&&APP.dialog;i++){const b=[...document.querySelectorAll('#dlg-choices button')].pop(); if(b&&!document.getElementById('dlg-choices').hidden) b.click(); else APP.advance()}"); pg.wait_for_timeout(150)
    check('nothing fills the bag by itself at four fires', pg.evaluate("[APP.game.state.bag.potion|0, APP.game.state.bag.super|0]")==[0,0], pg.evaluate("APP.game.state.bag"))
  if scenario('shelf'):
    pg.evaluate("WORLD.enter('in-home')"); pg.wait_for_timeout(200)
    sh=pg.evaluate("(()=>{const o=WORLD.map.objects.find(x=>x.kind==='homeshelf'); return o&&!o.hidden})()")
    check('the shelf by Home\'s door stands there from four fires', sh, sh)
    pg.evaluate("WORLD.setPos(3.5*32, 8.3*32)"); pg.wait_for_timeout(300)
    check('its action is Take what you need', pg.evaluate("document.getElementById('act-label').textContent")=='Take what you need', pg.evaluate("document.getElementById('act-label').textContent"))
    pg.click('#act'); pg.wait_for_timeout(250)
    check('one tap fills to the need', pg.evaluate("[APP.game.state.bag.potion, APP.game.state.bag.super]")==[2,1], pg.evaluate("APP.game.state.bag"))
    pg.evaluate("APP.game.update({bag:{potion:0,super:0}})"); pg.click('#act'); pg.wait_for_timeout(250); pg.evaluate("for(let i=0;i<5&&APP.dialog;i++)APP.advance()")
    check('once a day', pg.evaluate("[APP.game.state.bag.potion|0, APP.game.state.bag.super|0]")==[0,0], pg.evaluate("APP.game.state.bag"))
  if scenario('layout'):
    # the shop looks right on a phone
    pg.evaluate("WORLD.enter('town'); APP.game.update({essence:20, npc:{done:['fern'],beaten:{},cleared:[],seals:[]}})"); talk(ck[0],ck[1]); pg.wait_for_timeout(200)
    check('the choices fit the screen', pg.evaluate("(()=>{const r=document.getElementById('dlg-choices').getBoundingClientRect();return r.top>=0&&r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth})()"))
    pg.screenshot(path='/tmp/cr/shop_talk.png')
  check('no page errors', not errs, errs)
  b.close()
scenario.finish()
done()
