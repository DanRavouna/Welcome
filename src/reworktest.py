from cr_scenarios import Scenarios
# The UI rework (Dec 2026, docs/ui-review/07-build-plan.md), checked phase by phase.
# Phase 1: the removed systems are gone and their income comes back through people (06-income-and-items.md):
# Fern pays the species milestones in person (never twice, even for a save already paid by the old title), Mom's table gives each morning until the fourth fire,
# the board by Home holds the favours' notes, the Rare Charm is not sold, the two chests changed, and no title, quest claim or red dot is left.
from playwright.sync_api import sync_playwright
from chk import check, done
errs = []

scenario = Scenarios(
    milestones=(),
    gift=(),
    board=(),
    charm=(),
    loot=(),
    menu=(),
    style=('menu',),
)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1200)
    pg.evaluate("APP.game.update({hints:['party','shop','evolve','weather','zone','grass','keep','battle','online','basket'],caught:[{seed:2,stage:3,lv:15}],party:[2],fighter:2,intro:true,xp:99999,essence:0,titles:['fern:shiny1','fern:shiny3','fern:secrets'],seen:[],npc:{done:['fern'],beaten:{},cleared:[],seals:[]}}); DEV.safe=true; window.__noTransition=true; window.__noFollower=true; window.__tod='day'; window.__weather='clear'")
    ess = lambda: pg.evaluate("APP.game.state.essence")
    def talk(id):
        pg.evaluate("(id)=>{const n=(WORLD.allNpcs()[WORLD.map.id]||[]).find(x=>x.id===id); APP.talk(n)}", id); pg.wait_for_timeout(150)
        t = pg.evaluate("APP.dialog ? JSON.stringify(APP.dialog.lines||APP.dialog) : ''")
        for _ in range(8):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(60)
        return t

    if scenario('milestones'):
        # Fern: the milestones are paid in person, once, and her line names the page, never the reward
        pg.evaluate("WORLD.enter('town')")
        pg.evaluate("APP.game.update({seen:Array.from({length:12},(_,i)=>i+1)})")
        e0 = ess(); t = talk('fern')
        check('Fern pays the first milestone (12 species) in person: 10 essence', ess() - e0 == 10, [e0, ess()])
        check('her line names the page, not the reward', 'twelve' in t and 'essence' not in t.lower(), t)
        check('the milestone is written into titles (already paid)', 'explorer' in pg.evaluate("APP.game.state.titles"))
        e1 = ess(); t = talk('fern')
        check('talking again pays nothing more', ess() == e1, t)
        pg.evaluate("APP.game.update({seen:Array.from({length:30},(_,i)=>i+1)})")
        e2 = ess(); t = talk('fern')
        check('24 reached pays 15', ess() - e2 == 15, [e2, ess(), t])
        # an old save already paid by the title is never paid twice
        pg.evaluate("APP.game.update({titles:['explorer','collector','naturalist','fern:shiny1','fern:shiny3','fern:secrets'],seen:Array.from({length:40},(_,i)=>i+1)})")
        e3 = ess(); talk('fern')
        check('a save paid by the old titles is not paid again', ess() == e3, [e3, ess()])
        pg.evaluate("APP.game.update({seen:Array.from({length:48},(_,i)=>i+1)})")
        e4 = ess(); t = talk('fern')
        check('all 48 pays the last 40 once', ess() - e4 == 40 and 'Every name' in t, [ess() - e4, t])
        # full review item 14: the page keeps going past 48 (what shines), paid once in person
        pg.evaluate("APP.game.update({shinies:[APP.game.state.caught[0].seed],titles:APP.game.state.titles.filter(t=>t!=='fern:shiny1')})")
        e5 = ess(); t = talk('fern'); check('past 48: the first shine pays 10 once, in person', ess() - e5 == 10 and 'shines' in t, [ess() - e5, t])
        e6 = ess(); talk('fern'); check('past 48: not paid twice', ess() == e6)
        check('no title is earned by keeping any more', pg.evaluate("APP.game.titleGains({caught:APP.game.state.caught.concat([{seed:77,stage:1,lv:1}])}).length") == 0)

    if scenario('gift'):
        # Mom's table: each morning until the fourth fire, then empty
        pg.evaluate("WORLD.enter('in-home')"); pg.wait_for_timeout(200)
        gift = lambda: pg.evaluate("(()=>{const o=WORLD.map.objects.find(o=>o.kind==='momgift'); return {st:APP.objState(o), hidden:!!o.hidden}})()")
        g = gift(); check("Mom's table holds something this morning", g['st'].get('full') and not g['hidden'], g)
        e5 = ess(); pg.evaluate("(()=>{const o=WORLD.map.objects.find(o=>o.kind==='momgift'); WORLD.setPos((o.x+0.5)*WORLD.TS,(o.y+1.5)*WORLD.TS)})()"); pg.wait_for_timeout(100)
        near = pg.evaluate("(()=>{const n=WORLD.nearest(); return n&&n.kind==='object'?n.obj.kind:null})()")
        check('it can be reached from the floor', near == 'momgift', near)
        pg.evaluate("WORLD.setPaused(false); WORLD.step(1/30)"); pg.wait_for_timeout(100)
        pg.evaluate("document.getElementById('act').click()"); pg.wait_for_timeout(200)
        check('taking it gives 6 essence, with no line', ess() - e5 == 6 and not pg.evaluate("!!APP.dialog"), [ess() - e5])
        g = gift(); check('then the table is empty for the day', not g['st'].get('full') and g['hidden'], g)
        pg.evaluate("APP.game.update({adv:Object.assign({},APP.game.state.adv,{flags:Object.assign({},(APP.game.state.adv||{}).flags,{giftDay:'x'})}),npc:Object.assign({},APP.game.state.npc,{seals:['wren','glacia','blaze','coral']})})")
        g = gift(); check('from the fourth fire the table stays empty', not g['st'].get('full') and g['hidden'], g)
        pg.evaluate("APP.game.update({npc:Object.assign({},APP.game.state.npc,{seals:[]})})")

    if scenario('board'):
        # the board by Home: the favours' notes
        pg.evaluate("WORLD.enter('town'); APP.game.update({visited:['town','mossbrook']})")
        pg.evaluate("(()=>{const p=WORLD.map.places.find(p=>p.kind==='board'); WORLD.setPos((p.door[0]+1)*WORLD.TS,(p.door[1]+1.1)*WORLD.TS)})()"); pg.wait_for_timeout(100)
        pg.evaluate("WORLD.setPaused(false); WORLD.step(1/30)"); pg.wait_for_timeout(100)
        lbl = pg.evaluate("(()=>{const n=WORLD.nearest(); return n&&n.place?n.place.open:null})()")
        check('the board opens the notes, not a quests page', lbl == 'notes', lbl)
        pg.evaluate("document.getElementById('act').click()"); pg.wait_for_timeout(250)
        t = pg.evaluate("APP.dialog ? JSON.stringify(APP.dialog.lines||APP.dialog) : ''")
        check("the board lists Mossbrook's favour", 'Mossbrook' in t, '' if 'Mossbrook' in t else t[:160])   # the favour changes daily: its text only when the check fails
        for _ in range(6):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(60)

    if scenario('charm'):
        # Mira does not sell the Rare Charm; a held charm still has honest words
        # menu review 07, item 18: the list-style shop is gone; Mira's own talk is what she offers
        pg.evaluate("APP.shopTalk(Object.values(WORLD.allNpcs()).flat().find(n=>n.id==='mira'))"); pg.wait_for_timeout(150)
        shop = pg.evaluate("(document.getElementById('dlg-choices')||{}).innerText||''")
        check('the Rare Charm is not sold', bool(shop) and 'Rare Charm' not in shop, shop[:120])
        for _ in range(6):
            if not pg.evaluate("!!APP.dialog"): break
            pg.evaluate("APP.advance()"); pg.wait_for_timeout(60)
        e6 = ess(); pg.evaluate("APP.game.update({essence:50})"); pg.evaluate("APP.buy('charm')")
        check('buying a charm by hook does nothing', pg.evaluate("(APP.game.state.bag||{}).charm||0") == 0 and ess() == 50)

    if scenario('loot'):
        # the two chests
        r = pg.evaluate("(()=>{const f=(id)=>{for(const k in WORLD.MAPS){const o=(WORLD.MAPS[k].objects||[]).find(o=>o.id===id); if(o) return o.reward;} return null}; return [f('hp-chest2'), f('cc-chest2')]})()")
        check('the Highland Pass chest holds two Potions and 8 essence', r[0] == {'potion': 2, 'essence': 8}, r[0])
        check('the coast chest holds a Tide Lure', r[1] == {'lure': 1, 'essence': 7}, r[1])

    if scenario('menu'):
        # nothing of the removed systems is left on screen
        pg.evaluate("APP.openMenu()"); pg.wait_for_timeout(200)
        m = pg.evaluate("document.getElementById('menu').innerText")
        check('the menu has no Quests, Badges, Trainer or title', not any(w in m for w in ['Quests', 'Badges', 'Trainer', 'Rookie']), m.replace(chr(10),' ')[:200])
        check('no red dot and no "?" button', pg.evaluate("!document.getElementById('b-menu-dot') && !document.getElementById('m-help')"))
        pg.evaluate("APP.closeMenu()")
        pg.evaluate("APP.open('badges')"); pg.wait_for_timeout(300)
        s = pg.evaluate("document.getElementById('screen').innerText")
        # menu review 07, item 13: Settings is its own page; the fires are seen where they burn (the map cards and over Home's door), not counted here
        check('the Settings page holds only the settings: no fires, quests, titles or badges', 'Settings' in s and 'The four fires' not in s and not any(w in s for w in ['Daily quests', 'Titles', 'battle wins', 'Trainer', 'Fire-keeper']), s.replace(chr(10),' ')[:200])
    if scenario('style'):
        # Phase 2: the kept page (ink on paper, square corners, no glass, gold only for kept light)
        pg.evaluate("APP.close()")
        st = pg.evaluate("""(()=>{const cs=(sel,p)=>{const e=document.querySelector(sel); return e?getComputedStyle(e)[p]:null};
          APP.openPanel('party'); const r={panel:cs('#party .wm-panel','borderRadius'), btn:cs('.pbtn','borderRadius'), blur:cs('#party','backdropFilter')}; APP.closePanel();
          r.act=cs('#act .ring','backgroundColor'); r.dname=cs('.dname','color'); r.font=cs('.pn2 b','fontFamily')||''; return r})()""")
        check('panels and buttons have square corners', st['panel'] == '0px' and st['btn'] == '0px', st)
        check('no glass blur behind the panels', st['blur'] in ('none', None), st['blur'])
        check('the action button is paper, not gold', st['act'] not in ('rgb(255, 201, 77)', 'rgb(255, 216, 107)'), st['act'])
        check("the dialog's name tab is not gold", st['dname'] != 'rgb(255, 216, 107)', st['dname'])
    check('no page errors', not errs, errs[:3])
    b.close()
scenario.finish()
done()
