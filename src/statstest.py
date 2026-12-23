from cr_scenarios import Scenarios
from chk import check, done
# Daily stats, reload, latest 60 days and export.
from playwright.sync_api import sync_playwright
errs=[]

scenario = Scenarios(
    daily=(),
    retention=('daily',),
    export=('daily',),
)

with sync_playwright() as p:
  b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844}); ctx.grant_permissions(['clipboard-read','clipboard-write']); pg=ctx.new_page()
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1100)
  pg.evaluate("APP.game.update({essence:100})")
  if scenario('daily'):
    # keep 3 via encounter flow
    for i in range(3):
      pg.evaluate("APP.encounter({types:['Moss','Bloom'], zone:'Moss Forest', rare:false})"); pg.wait_for_timeout(80); pg.evaluate("APP.game.renderVals().keep(); APP.close()"); pg.wait_for_timeout(60)
    # evolve one (spends essence)
    pg.evaluate("(()=>{const g=APP.game; const v=g.renderVals(); })()")
    e0=pg.evaluate("APP.game.state.essence")
    pg.evaluate("(()=>{const g=APP.game; const c=g.state.caught[0]; g.update({caught:[Object.assign({},c,{stage:2})].concat(g.state.caught.slice(1)), essence:g.state.essence-15},[{t:'evolve'}]);})()")
    # win a wild battle
    pg.evaluate("(()=>{const g=APP.game; const k=g.state.caught[0]; const nb=g.newBattle(g.make(k.seed,2,15), g.make(77,1,1), 4); nb.s[1].hp=0; g.actDuelEnd({id:'wild',name:'Wild',reward:4,winLine:''}, true, {lead:nb.s[0],foe:nb.s[1],bench:[],part:{[k.seed]:true},koXp:{}});})()")   # a win through the duel's settle path
    pg.evaluate("APP.game.addPlayTime(2.5); APP.game.update({})")
    day=pg.evaluate("APP.game.statDay()"); r=pg.evaluate(f"JSON.stringify(APP.game.state.stats.days['{day}'])")
    print('today row:', r)
    check('minutes and spending recorded', pg.evaluate("day => {const r=APP.game.state.stats.days[day]; return r.min>=2.5 && r.spend>=15}", day), r)
    pg.reload(); pg.wait_for_timeout(1100); print('row survives reload:', pg.evaluate(f"!!APP.game.state.stats.days['{day}']"))
    check('play time survives reload', pg.evaluate("day => APP.game.state.stats.days[day]?.min>=2.5",day))
  if scenario('retention'):
    # 60 day cap
    expected = pg.evaluate("""() => {
      const g=APP.game, stats=structuredClone(g.state.stats);
      const today = g.statDay();
      for(let i=1;i<=70;i++){
        const d=new Date(today+'T12:00:00Z');
        d.setUTCDate(d.getUTCDate()-i);
        stats.days[d.toISOString().slice(0,10)]={min:1,earn:1,spend:0,ev:{},tower:{runs:0,best:0,top:0},end:{}};
      }
      const dates=Object.keys(stats.days).sort().slice(-60);
      g.setState({stats}); g.update({essence:g.state.essence+1});
      return dates;
    }""")
    print('days kept after 70 extra:', pg.evaluate("Object.keys(APP.game.state.stats.days).length"))
    check('exactly the newest sixty days remain', pg.evaluate('Object.keys(APP.game.state.stats.days).sort()')==expected)
  if scenario('export'):
    print('save size bytes:', pg.evaluate("localStorage.getItem('critter-roll:v2').length"))
    ex=pg.evaluate("APP.game.statsExport()"); print('export head:\n' + '\n'.join(ex.split('\n')[:2]) + '\n' + [l for l in ex.split('\n') if l.startswith(day)][0])
    check('export includes current date and columns', 'essence +/- ' in ex and any(row.startswith(day+' |') for row in ex.splitlines()), ex[:120])
    pg.evaluate("APP.openMenu(); document.getElementById('m-save').click()"); pg.wait_for_timeout(300); pg.click('#bk-stats-copy'); pg.wait_for_timeout(200)
    print('copy msg:', pg.inner_text('#bk-msg'), '| clipboard starts:', pg.evaluate("navigator.clipboard.readText()")[:30])
    check('clipboard equals exported stats', pg.evaluate('navigator.clipboard.readText()')==pg.evaluate('APP.game.statsExport()'))
  print('errors:', errs or 'none'); b.close()
check('no browser errors', not errs, errs)
scenario.finish()
done()
