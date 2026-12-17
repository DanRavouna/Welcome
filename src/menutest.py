# The pocket (UI rework phase 7): away from home the portrait opens your three walkers (make one first, read its page), Save and Settings. Nothing else.
# Run WITHOUT the pwhook (real defaults): bash src/run-tests.sh menutest.py handles this via the NOHOOK list.
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
  # an existing player (intro done) but NOTHING about the menu: real defaults
  ctx.add_init_script("try{ if(!sessionStorage.getItem('s')){ sessionStorage.setItem('s','1'); localStorage.setItem('critter-roll:v2', JSON.stringify({caught:[{seed:2,stage:2,lv:9},{seed:7,stage:1,lv:3}],party:[2,7],fighter:2,essence:20,wins:0,intro:true,settings:{sound:true,vibrate:true,calm:false,test:false,daynight:true,track:true}})); } }catch(e){}")
  pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("document.getElementById('tip')&&(document.getElementById('tip').hidden=true)")
  pg.click('#b-menu'); pg.wait_for_timeout(250)
  names=lambda: pg.evaluate("[...document.querySelectorAll('#m-grid .walker b')].map(e=>e.textContent)")
  party=pg.evaluate("APP.game.partySeeds().map(s=>APP.game.make(s,APP.game.state.caught.find(c=>c.seed===s).stage).name)")
  check('the pocket shows the walkers in their order', names()==party, names())
  # menu review 07, item 8: Save and Settings sit on the pocket's rail; the pocket itself holds the light, what you carry and the walkers
  check('Save and Settings are on the rail, and the pocket holds no tiles', pg.evaluate("!!document.getElementById('m-save') && !!document.getElementById('m-set') && document.querySelectorAll('#m-grid [data-tile]').length===0"), pg.evaluate("[...document.querySelectorAll('#m-grid [data-tile]')].map(e=>e.dataset.tile)"))
  check('no map, journal, dex, bag or fires in the pocket', not pg.evaluate("!!document.querySelector('#m-grid [data-tile=map],#m-grid [data-tile=journal],#m-grid [data-tile=dex],#m-grid [data-tile=bag],#m-grid [data-tile=seals],#m-grid [data-group]')"))
  check('the light left is on the pocket', 'light' in pg.inner_text('#m-light'), pg.inner_text('#m-light'))
  check('the ID is not on the pocket (it lives on the save page)', pg.evaluate("!document.querySelector('#menu #m-id') && !!document.querySelector('#bk #m-id')"))
  # make the second walker first
  second=pg.evaluate("APP.game.partySeeds()[1]")
  pg.click(f'[data-first="{second}"]'); pg.wait_for_timeout(150)
  check('First makes it lead the walk', pg.evaluate("APP.game.partySeeds()[0]")==second and pg.evaluate("APP.game.state.fighter")==second, pg.evaluate("APP.game.partySeeds()"))
  check('the pocket redraws in the new order, focus stays on that walker', names()[0]==party[1] and pg.evaluate("document.activeElement && document.activeElement.dataset.page")==str(second), names())
  check('the lead has no First button', pg.evaluate(f"!document.querySelector('[data-first=\"{second}\"]')"))
  # read its page
  pg.click(f'[data-page="{second}"]'); pg.wait_for_timeout(350)
  check('Page opens that critter in the book', pg.evaluate("!document.getElementById('screen').hidden && APP.game.state.tab==='dex' && APP.game.state.selected")==second, pg.evaluate("[APP.game.state.tab, APP.game.state.selected]"))
  pg.evaluate("APP.close()"); pg.wait_for_timeout(200)
  # Save and Settings
  pg.click('#b-menu'); pg.wait_for_timeout(200); pg.click('#m-save'); pg.wait_for_timeout(300)
  check('Save opens the save page', pg.evaluate("!document.getElementById('bk').hidden"))
  pg.click('#bk-close'); pg.wait_for_timeout(200)
  pg.click('#b-menu'); pg.wait_for_timeout(200); pg.click('#m-set'); pg.wait_for_timeout(500)
  check('Settings opens the settings page', pg.evaluate("!document.getElementById('screen').hidden && APP.game.state.tab==='badges'"))
  pg.evaluate("APP.close()"); pg.wait_for_timeout(200)
  # keyboard: the walkers' buttons are real buttons
  pg.click('#b-menu'); pg.wait_for_timeout(200); pg.focus(f'[data-page="{second}"]'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
  check('keyboard Enter on Page opens it', pg.evaluate("APP.game.state.selected")==second)
  pg.evaluate("APP.close()"); pg.wait_for_timeout(200)
  # nobody walking yet: an empty pocket says so, it does not break
  pg.evaluate("APP.game.update({party:[]})"); pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(200)
  check('with no walkers the pocket still opens', pg.evaluate("document.querySelectorAll('#m-grid .walker').length")==len(pg.evaluate("APP.game.partySeeds()")))
  pg.evaluate("APP.closeMenu()"); pg.evaluate("APP.game.update({party:[2,7]})")
  # layout: no overflow at several widths
  bad=[]
  for w in [320,360,390,430]:
    pg.set_viewport_size({'width':w,'height':780}); pg.wait_for_timeout(150)
    pg.evaluate("APP.closeMenu(); APP.openMenu()"); pg.wait_for_timeout(150)
    o=pg.evaluate("(()=>{const p=document.querySelector('.mpanel');return p.scrollWidth>p.clientWidth+1 || document.documentElement.scrollWidth>innerWidth+1})()")
    if o: bad.append(w)
  check('no sideways overflow at 320-430 px', not bad, bad)
  pg.set_viewport_size({'width':390,'height':844}); pg.evaluate("APP.closeMenu(); APP.openMenu()"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/menu-pocket.png')
  check('no page errors', not errs, errs)
  b.close()
done()
