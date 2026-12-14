# Titles are gone (UI rework, Dec 2026); Fern pays the four species milestones in person instead (06-income-and-items.md).
# An old save that qualifies but was never paid is paid once when you next talk to her; an old save already paid by the title is not paid again;
# nothing is paid on load or on a keep; the old fields (`titles`, `title`) keep loading; the shiny list is still kept.
# (The pre-rework version of this test, retroactive titles and wearing one, is in git history.)
from playwright.sync_api import sync_playwright
from chk import check, done
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(); ctx=b.new_context(viewport={'width':320,'height':760}); pg=ctx.new_page()
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(900)
  # an existing save with 25 species, four seals and a worn title from before the rework, never paid for its species
  pg.evaluate("""()=>{const g=APP.game; const caught=[], have=new Set(); for(let s=1; have.size<25; s++){ const no=g.make(s,1).speciesNo; if(!have.has(no)&&!g.isShiny(s)){have.add(no); caught.push({seed:s,stage:1});} }
    const raw=JSON.parse(localStorage.getItem('critter-roll:v2')); Object.assign(raw,{caught, essence:5, seen:[...have], titles:['champion'], title:'champion', npc:{done:['fern'],beaten:{},cleared:[],seals:['wren','glacia','blaze','coral']}, intro:true}); localStorage.setItem('critter-roll:v2', JSON.stringify(raw));}""")
  pg.reload(); pg.wait_for_timeout(1500)
  check('nothing is paid on load', pg.evaluate("APP.game.state.essence")==5, pg.evaluate("APP.game.state.essence"))
  check('the old titles and the worn title keep loading', pg.evaluate("APP.game.state.titles")==['champion'] and pg.evaluate("APP.game.state.title")=='champion')
  def fern():
    pg.evaluate("WORLD.enter('town'); APP.talk(WORLD.allNpcs().town.find(n=>n.id==='fern'))"); pg.wait_for_timeout(100)
    t=pg.evaluate("APP.dialog?APP.dialog.lines.join(' '):''")
    for _ in range(6):
      if not pg.evaluate("!!APP.dialog"): break
      pg.evaluate("APP.advance()"); pg.wait_for_timeout(50)
    return t
  t=fern()
  check('Fern pays both milestones reached (10 + 15) at once', pg.evaluate("APP.game.state.essence")==30, [pg.evaluate("APP.game.state.essence"), t])
  check('she names the page at its highest mark', 'twenty-four' in t, t)
  pg.reload(); pg.wait_for_timeout(1200); fern()
  check('no double payment after a reload', pg.evaluate("APP.game.state.essence")==30, pg.evaluate("APP.game.state.essence"))
  # the 36th species on a keep pays nothing until she is visited
  pg.evaluate("""()=>{const g=APP.game; const have=new Set(g.state.seen); const add=[]; for(let s=5000; have.size<36; s++){ const no=g.make(s,1).speciesNo; if(!have.has(no)&&!g.isShiny(s)){have.add(no); add.push({seed:s,stage:1});} } g.update({caught:add.concat(g.state.caught)}, [{t:'keep'}]);}""")
  check('a keep that reaches 36 species pays nothing by itself', pg.evaluate("APP.game.state.essence")==30 and 'naturalist' not in pg.evaluate("APP.game.state.titles"), [pg.evaluate("APP.game.state.essence"), pg.evaluate("APP.game.state.seen.length")])
  t=fern()
  check('then Fern pays the third milestone: 20', pg.evaluate("APP.game.state.essence")==50 and 'thirty-six' in t, [pg.evaluate("APP.game.state.essence"), t])
  # the shiny list is still kept, and no title is earned for it
  pg.evaluate("""()=>{const g=APP.game; const sh=[]; for(let s=1; sh.length<3; s++) if(g.isShiny(s)) sh.push({seed:s,stage:1}); g.update({caught:sh.concat(g.state.caught)});}""")
  check('the shiny list is kept', len(pg.evaluate("APP.game.state.shinies"))>=3, pg.evaluate("APP.game.state.shinies"))
  check('no title for it', 'shiny' not in pg.evaluate("APP.game.state.titles"))
  pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(300)
  check('the menu shows no title', pg.inner_text('#m-title') not in ('Rookie','Fire-keeper'), pg.inner_text('#m-title'))
  check('no page errors', not errs, errs[:3])
  b.close()
done()
