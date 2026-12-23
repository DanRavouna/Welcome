from cr_scenarios import Scenarios
# Party screen: add up to 4, make lead, remove and re-add, counts.
from playwright.sync_api import sync_playwright
from chk import check, done
errors=[]

scenario = Scenarios(
    party=(),
    shop=(),
    items=('shop',),
)

with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True)
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type=='error' and 'ERR_NAME' not in m.text else None)
    pg.add_init_script("window.__noFollower = true")   # test hook: no follower, so no action mode (these suites test the older flows)
    pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100); pg.evaluate('0')
    pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{follow:false})})")   # these suites test the turn-based battle screen, which is what the game uses when Critter follows you is off
    pg.evaluate("window.__r=Math.random; Math.random=()=>0.999")
    REV=pg.evaluate("APP.build")=='review'   # the review copy no longer sells the Roll Ticket (11's item 7: a day holds what it holds); held tickets still work
    pg.evaluate("APP.game.update({caught:[{seed:12,stage:1},{seed:30,stage:2},{seed:45,stage:1},{seed:77,stage:1}], essence:40})")
    if scenario('party'):
        # party overlay
        pg.evaluate("APP.game.update({xp:200})")   # trainer level 3: three walker slots (full review round 2)
        pg.evaluate("APP.openPanel('party')"); pg.wait_for_timeout(200)   # the Lab basket opens it (UI rework phase 7)
        for s in [30,12,45,77]:   # menu review 07, item 10: "Walk with you" fills a free slot; with the slots full it waits for a walker to "Sleep here"
            if pg.locator(f'[data-walk="{s}"]').count(): pg.click(f'[data-walk="{s}"]'); pg.wait_for_timeout(50)
        print('party after adding 4:', pg.evaluate("APP.game.state.party"), '| 4th waits for a swap:', pg.locator('.pwait [data-walk="77"]').count()==1, '| walkers offer Sleep here:', pg.locator('[data-sleep]').count())
        check("three walkers fill the slots", pg.evaluate("APP.game.state.party.length===3 && !APP.game.state.party.includes(77)"))
        pg.click('[data-walk="77"]'); pg.wait_for_timeout(50)   # tapping it again lets the swap go
        pg.click('[data-lead="45"]'); pg.wait_for_timeout(50); print('after make-lead 45:', pg.evaluate("APP.game.state.party"), 'fighter', pg.evaluate("APP.game.state.fighter"))
        check("leader changed", pg.evaluate("APP.game.state.party[0]===45 && APP.game.state.fighter===45"))
        pg.screenshot(path='/tmp/s_party.png')
        pg.click('[data-sleep="12"]'); pg.wait_for_timeout(50); pg.click('[data-walk="12"]'); pg.wait_for_timeout(50); print('remove+re-add 12:', pg.evaluate("APP.game.state.party"))
        pg.click('[data-walk="77"]'); pg.wait_for_timeout(50); pg.click('[data-sleep="30"]'); pg.wait_for_timeout(50); print('swap 77 in for 30:', pg.evaluate("APP.game.state.party"))
        check("swap exchanges walkers", pg.evaluate("APP.game.state.party.includes(77) && !APP.game.state.party.includes(30)"))
        pg.click('#party-close')
    if scenario('shop'):
        # shop via Mira
        pg.evaluate("APP.talk(WORLD.npcs.find(n=>n.id==='mira'))"); pg.wait_for_timeout(100); pg.evaluate("APP.advance(); APP.advance()"); pg.wait_for_timeout(200)
        print('Mira offers her shelf as choices:', pg.evaluate("[...document.querySelectorAll('#dlg-choices button')].map(b=>b.textContent.split(' ')[0])"))   # the shop is a conversation (UI rework phase 8; shoptest covers it)
        ch=pg.evaluate("((APP.dialog&&APP.dialog.choices)||[]).map(c=>String(c.label))")
        check("shop offers real choices", len(ch)>1, ch)
        pg.click("#dlg-choices button:has-text('Nothing today')"); pg.wait_for_timeout(150)
        if REV:   # menu review 07, item 18: the list shop is gone; what Mira offers is her talk, and buy() is the hook
            check('review copy: the shop sells no Roll Ticket', not any('Wick' in c or 'Ticket' in c for c in ch), ch)
            check('UI rework: the shop sells no Rare Charm', not any('Charm' in c for c in ch))
            for it in ['potion','potion','super']: pg.evaluate(f"APP.buy('{it}')"); pg.wait_for_timeout(40)
            pg.evaluate("APP.game.update({bag:Object.assign({},APP.game.state.bag,{ticket:(APP.game.state.bag.ticket|0)+1,charm:(APP.game.state.bag.charm|0)+1})})")   # a ticket and a charm held from before still work
        print('bag:', pg.evaluate("APP.game.state.bag"), '| essence left:', pg.evaluate("APP.game.state.essence"))
        print('battle screen gone:', pg.evaluate("typeof APP.game.renderVals().fight")=='undefined')
    if scenario('items'):
        # bag: charm + ticket
        # bag: charm + ticket (menu review 07, item 18: no bag page; a charm is tied on at the water, the wick is trimmed from the pocket; useItem is the hook)
        pg.evaluate("APP.useItem('charm')"); pg.wait_for_timeout(80); print('charm active:', pg.evaluate("APP.game.state.charm"), '|', pg.evaluate("WORLD.lastSay()"))
        pg.evaluate("APP.useItem('ticket')"); pg.wait_for_timeout(80); print('ticket in test mode ->', pg.evaluate("WORLD.lastSay()"))
        pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{test:false}), day:new Date().toDateString(), used:20})")
        pg.evaluate("APP.useItem('ticket')"); pg.wait_for_timeout(80); print('ticket real mode: used 20 ->', pg.evaluate("APP.game.state.used"), '| tickets', pg.evaluate("APP.game.state.tickets"))
        pg.evaluate("APP.game.update({settings:Object.assign({},APP.game.state.settings,{test:true})})")
        seen=pg.evaluate("""async () => { const g=APP.game, rec=[]; const orig=g.encounter.bind(g); g.encounter=(info)=>{ rec.push(info.rare); return false; };
          for (let i=0;i<4;i++){ APP.encounter({types:['Moss'], rare:false, zone:'Moss Forest'}); await new Promise(r=>setTimeout(r,320)); WORLD.setPaused(false); }
          g.encounter=orig; return rec; }""")
        print('charm on 4 encounters (rare odds?):', seen, '| charm left:', pg.evaluate("APP.game.state.charm"))
        check("charm lasts three encounters", seen == [True,True,True,False], seen)
        saved = pg.evaluate("[APP.game.state.party, APP.game.state.bag]")
        pg.wait_for_timeout(1200); pg.reload(); pg.wait_for_timeout(1100)
        print('after reload: party', pg.evaluate("APP.game.state.party"), '| bag', pg.evaluate("APP.game.state.bag"))
        check("party and bag survive reload", pg.evaluate("[APP.game.state.party, APP.game.state.bag]")==saved)
    b.close()
print('errors:', errors if errors else 'none')
scenario.finish()
done()
