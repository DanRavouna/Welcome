# Fern's book (menu review 07, item 12): one order, newest first; one "By when / By kind" switch; by kind, eight marks jump to a kind.
# The species view lives in the Lab only. Meaning: the book is the house's memory of who came home, not a sortable table.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  # a mixed collection: 2 Ember, 2 Tide, 1 Moss, one of them shiny, different levels (the list's own order is newest first: index 0 was kept last)
  setup=pg.evaluate("""(()=>{const g=APP.game,by={},sh=[];for(let s=1;s<6000;s++){const k=g.make(s,1);if(k.shiny){if(sh.length<1)sh.push(s)}else{(by[k.element.name]=by[k.element.name]||[]).push(s)}}
    const seeds=[by.Ember[0],by.Tide[0],by.Moss[0],by.Ember[1],by.Tide[1],sh[0]];
    g.update({caught:seeds.map((s,i)=>({seed:s,stage:1,lv:1+i*3})),party:seeds.slice(0,3),fighter:seeds[0],seen:seeds.map(s=>g.make(s,1).speciesNo),intro:true});
    return {seeds, shinyType:g.make(sh[0],1).element.name}})()""")
  print('collection:', setup)
  pg.evaluate("WORLD.enter('in-home')"); pg.wait_for_timeout(300)
  pg.evaluate("APP.open('dex','book')"); pg.wait_for_timeout(500)
  txt=lambda: pg.inner_text('#screen')
  cards="[...document.querySelectorAll('#screen button')].filter(b=>/St\\.\\d · Lv/.test(b.innerText))"
  lv=lambda: pg.evaluate(cards+".map(b=>+b.innerText.match(/Lv (\\d+)/)[1])")
  check('the book is newest first: the list order (levels were kept 16, 13, ... 1, the level 1 last)', lv()==[1,4,7,10,13,16], lv())
  check('no filter chips, no count line, no sort row', not any(w in txt() for w in ['All types','Shiny only','Kept order','Showing ']), [w for w in ['All types','Shiny only','Kept order','Showing '] if w in txt()])
  check('one switch: By when / By kind', pg.locator("#screen [aria-label=Order] button").all_inner_texts()==['By when','By kind'], pg.locator("#screen [aria-label=Order] button").all_inner_texts())
  check('away from the Lab there is no species view', pg.locator("#screen button:has-text('Species')").count()==0)
  # by kind
  pg.click("#screen button:has-text('By kind')"); pg.wait_for_timeout(200)
  heads=pg.evaluate("[...document.querySelectorAll('#screen h3.kindhead')].map(h=>h.dataset.kind)")
  check('by kind: one heading per kind kept, in the fixed kind order', heads==[k for k in ['Ember','Tide','Moss','Volt','Frost','Dusk','Stone','Bloom'] if k in heads] and set(heads)=={'Ember','Tide','Moss',setup['shinyType']}, heads)
  grp=pg.evaluate("(()=>{const out=[];let cur=null;[...document.querySelectorAll('#screen h3.kindhead, #screen button')].forEach(e=>{if(e.matches('h3'))cur=e.dataset.kind;else if(/St\\.\\d · Lv/.test(e.innerText))out.push([cur,e.innerText.includes(cur+' ·'),+e.innerText.match(/Lv (\\d+)/)[1]])});return out})()")
  check('by kind: every card sits under its own kind, newest first inside it', all(g[1] for g in grp) and all(grp[i][2]<grp[i+1][2] for i in range(len(grp)-1) if grp[i][0]==grp[i+1][0]), grp)
  km=pg.evaluate("[...document.querySelectorAll('#screen .kmark')].map(b=>[b.getAttribute('aria-label'),b.getAttribute('aria-disabled')])")
  check('eight kind marks, the kinds not kept are off', len(km)==8 and {k for k,d in km if d=='false'}==set(heads), km)
  pg.evaluate("document.querySelector('#screen main').scrollTop=0")
  pg.click("#screen .kmark[aria-label='%s']" % heads[-1]); pg.wait_for_timeout(150)
  st=pg.evaluate("(()=>{const m=document.querySelector('#screen main'),h=document.querySelector('#screen [data-kind=\"%s\"]');return [m.scrollTop, h.offsetTop-m.offsetTop-4, m.scrollHeight-m.clientHeight]})()" % heads[-1])
  check('a kind mark jumps to its heading', st[0]>0 and abs(st[0]-min(st[1],st[2]))<=2, st)
  pg.click("#screen button:has-text('By when')"); pg.wait_for_timeout(150)
  check('By when puts the book back in its order, with no headings', lv()==[1,4,7,10,13,16] and pg.locator('#screen h3.kindhead').count()==0, lv())
  check('the switch is not saved', pg.evaluate("!('dexBy' in JSON.parse(localStorage.getItem('critter-roll:v2')||'{}'))"))
  pg.screenshot(path='/tmp/dex-mine.png'); pg.evaluate("APP.close()"); pg.wait_for_timeout(200)
  # the Lab: Kept / Species
  pg.evaluate("WORLD.enter('in-lab')"); pg.wait_for_timeout(300); pg.evaluate("APP.open('dex')"); pg.wait_for_timeout(400)
  check('the Lab reads the same book, with a Kept / Species switch', 'Critter Lab' in txt() and pg.locator("#screen button:has-text('Species')").count()>=1)
  pg.click("#screen button:has-text('Species')"); pg.wait_for_timeout(300)
  n_all=pg.evaluate("document.querySelectorAll('#screen button[aria-label^=\"#\"]').length")
  pg.click("#screen button:has-text('Not yet found')"); pg.wait_for_timeout(200)
  n_miss=pg.evaluate("document.querySelectorAll('#screen button[aria-label^=\"#\"]').length")
  found=len(set(pg.evaluate("APP.game.state.seen")))
  check('species cells: all 48, and the ones not yet found', n_all==48 and n_miss==48-found, [n_all, n_miss, found])
  print('species detail line:', [l for l in txt().split('\n') if l.startswith('Ability')])
  pg.screenshot(path='/tmp/dex-species.png')
  pg.evaluate("APP.game.update({seen:Array.from({length:48},(_, i)=>i+1)})"); pg.wait_for_timeout(300)
  check('everything found: the message says nothing is missing', 'Nothing is missing' in txt())
  check('no page errors', not errs, errs[:3])
  b.close()
done()
