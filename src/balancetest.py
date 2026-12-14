# Balance and meaning constants pinned as explicit expectations (snapshots mask numbers, so a silent drift in these would otherwise pass): duel tuning, level gates, action rewards, Tower, and the seal wording (tending, never conquest).
from playwright.sync_api import sync_playwright
from chk import check, done
with sync_playwright() as p:
  b=p.chromium.launch(); pg=b.new_page(); pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_function("typeof APP!=='undefined' && APP.game")
  REV=pg.evaluate("APP.build")=='review'   # the review copy: gates by seals (11's item 9), the leaders retuned, the day's keep prices (item 7)
  v=pg.evaluate("({DUEL_HP,DUEL_DMG,DUEL_PACE,ACT_XP,ACT_ESS_CAP,SHINY_ODDS,GATES,ROUTE_GATES,TOWER,CQ_REWARD,DUEL_TUNE})")
  check('duel multipliers (tuned with duelsim.py)', [v['DUEL_HP'],v['DUEL_DMG'],v['DUEL_PACE']]==[2.65,1.48,0.73], [v['DUEL_HP'],v['DUEL_DMG'],v['DUEL_PACE']])
  check('per-boss duel corrections', v['DUEL_TUNE']=={'maren':{'hp':1.15},'keeper':{'hp':1.25},'coral':{'hp':1.35}}, v['DUEL_TUNE'])
  check('action rewards: half a KO of XP, 18 essence a day (UI rework, 06-income)', [v['ACT_XP'],v['ACT_ESS_CAP']]==[0.5,18], [v['ACT_XP'],v['ACT_ESS_CAP']])
  LVG={'moss':1,'frost':3,'ember':6,'tide':9}; LVR={'route-mf':3,'route-mf-gate':3,'route-mf-fork':3,'route-cm':6,'route-cm-edge':6,'route-cm-crossing':6,'route-fc':9,'route-fc-shelf':9,'route-fc-landing':9,'route-cc':9,'route-cc-pier':9,'route-cc-steam':9,'ascent':11,'descent':13}
  if not REV:
    check('zone level gates 1/3/6/9', v['GATES']==LVG, v['GATES'])
    check('route gates follow the higher of the two places (3/6/9/9), climbs 11 and 13', v['ROUTE_GATES']==LVR, v['ROUTE_GATES'])
  else:
    check('review copy: town gates by seals (Moss 0, the north gate to Frost 2, Ember 2, Tide 3)', v['GATES']=={'moss':0,'frost':2,'ember':2,'tide':3}, v['GATES'])
    check('review copy: routes by seals (the Pass 1, Ashwood 2, the coast and the causeway 3, Ascent 4, Descent 3)', v['ROUTE_GATES']=={'route-mf':1,'route-mf-gate':1,'route-mf-fork':1,'route-cm':2,'route-cm-edge':2,'route-cm-crossing':2,'route-fc':3,'route-fc-shelf':3,'route-fc-landing':3,'route-cc':3,'route-cc-pier':3,'route-cc-steam':3,'ascent':4,'descent':3}, v['ROUTE_GATES'])
    old=pg.evaluate("({GATES_LV,ROUTE_GATES_LV})")
    check('review copy: the old level gates are kept unchanged for older saves', old['GATES_LV']==LVG and old['ROUTE_GATES_LV']==LVR, old)
    g=pg.evaluate("""(()=>{const g=APP.game, s0=JSON.parse(JSON.stringify(g.state)); const r={};
      g.update({lvGates:false, xp:200, npc:Object.assign({},g.state.npc,{seals:[]}), visited:[]}); r.newLv3=g.gateOpen('frost')||g.gateOpen('route-mf');
      g.update({lvGates:true}); r.oldLv3=[g.gateOpen('route-mf'), g.gateOpen('frost'), g.gateOpen('ember')];
      g.update({lvGates:false, xp:0, npc:Object.assign({},g.state.npc,{seals:['wren']})}); r.oneSealLv1=[g.gateOpen('route-mf'), g.gateOpen('frost')];
      g.update({npc:Object.assign({},g.state.npc,{seals:['wren','glacia','blaze']})}); r.three=[g.gateOpen('ascent'), g.gateOpen('descent')];
      g.update({visited:['ascent']}); r.walked=g.gateOpen('ascent');
      g.update({lvGates:s0.lvGates, xp:s0.xp, npc:s0.npc, visited:s0.visited}); return r;})()""")
    check('review copy: a new save at level 3 with no seal is not let through by its level', g['newLv3'] is False, g)
    check('review copy: a save with lvGates keeps the level rule (level 3: the Pass and Frost, not Ember)', g['oldLv3']==[True,True,False], g)
    check('review copy: one seal at level 1 opens the Highland Pass (Frost Peaks is walked to), the town\'s north gate stays shut', g['oneSealLv1']==[True,False], g)
    check('review copy: three seals open the Descent, not the Ascent; a save that walked the Ascent keeps it', g['three']==[False,True] and g['walked'] is True, g)
    lv=pg.evaluate("(()=>{const all=WORLD.allNpcs(),o={};for(const k in all)all[k].forEach(n=>{if(n.leader)o[n.id]=n.lv});return o})()")
    check('the keepers\' levels after the full-review retune: Wren 1, Glacia 7 (stage 1), Blaze 1 (stage 2), Coral 1 (duelsim per fire band, docs/handoff-archive.md)', lv=={'wren':1,'glacia':7,'blaze':1,'coral':1}, lv)
    k=pg.evaluate("({KEEP_COST})")['KEEP_COST']
    check('review copy: keep prices Common 1, Uncommon 1, Rare 2, Mythic 4', k=={'Common':1,'Uncommon':1,'Rare':2,'Mythic':4}, k)
    t=pg.evaluate("({still:APP.STILL_S, burn:APP.BURN_S})")
    check('review copy: STILL_S 1.2 and BURN_S 18', t=={'still':1.2,'burn':18}, t)
  check('the Long Watch: 20 floors, 2 climbs a day, 30% heal', v['TOWER']=={'floors':20,'runsPerDay':2,'heal':0.3}, v['TOWER'])
  check('shiny odds 1 in 200, city favour reward 6 (UI rework, 06-income)', [v['SHINY_ODDS'],v['CQ_REWARD']]==[200,6])
  # the seals are handed over as fires to tend, never conceded (Meaning section of the handoff)
  L=pg.evaluate("(()=>{const all=WORLD.allNpcs(),o={};for(const k in all)all[k].forEach(n=>{if(n.leader)o[n.id]=[n.winLine,n.sealLine,(n.intro||[]).join(' ')]});return o})()")
  want={'wren':'It grows because someone stays beside it.','glacia':'The cold keeps what it is given.','blaze':'You did not put it out. You fed it.','coral':'The sea gives back what it is given.'}
  rev=pg.evaluate("APP.build||''")=='review'   # the review copy: the leaders say what they see, not what the trial meant (docs/review/02-words.md F3)
  if rev: want={'wren':'Four in bloom.','glacia':'The pool is still.','blaze':'All three at once.','coral':'Every lamp answered.'}
  for k,w in want.items(): check('%s hands over a fire: "%s"'%(k,w), k in L and w in L[k][0], L.get(k,['?'])[0])
  bad=['fallen to you','beat me','Champion','put out every flame','thawed','hold every seal']
  check('no conquest wording on any leader', not any(any(s.lower() in ' '.join(x).lower() for s in bad) for x in L.values()), [x for x in L.values() if any(s.lower() in ' '.join(x).lower() for s in bad)])
  check('Coral ends with the light left on', ('The harbour lamp was already lit' if rev else 'Someone left a light on for you') in L.get('coral',['','',''])[1])
  if REV: check('review copy: no leader\'s seal line names a trainer level (the gates are fires now)', not any('level' in x[1].lower() for x in L.values()), [x[1] for x in L.values()])
  names=pg.evaluate("[WORLD.MAPS.peak.name, WORLD.MAPS.peak.places[0].name, TITLES.find(t=>t.id==='champion').name, TITLES.find(t=>t.id==='summit').name]")
  check('Vigil Peak / The Long Watch / Fire-keeper / Watchkeeper', names==['Vigil Peak','The Long Watch','Fire-keeper','Watchkeeper'], names)
  b.close()
done()
