# Moved here from the gameplay director's scratch work (UI rework, Dec 2026). Usage: N=150 DOWNS=60 WINS=2 python3 src/econsim.py
# A 20-minute action-mode day, modelled over 30 days with the game's own make(), KEEP_COST, beats(), levelInfo(), questDefs(), TITLES, CQ_REWARD.
# Scenarios: today | removed (no daily quests, no title essence; badges never paid) | replacement (see REPL below).
# Usage: python3 econ.py   (no seed hook; loads the shipped build)
import json, sys
from playwright.sync_api import sync_playwright
JS = r"""(cfg) => { const g = APP.game, B = g.beats(), QD = g.questDefs(), out = {};
 const xpAt = (n) => 80 * (n - 1) + 20 * (n - 1) * (n - 2), lvOf = (xp) => g.levelInfo(xp).level;
 const pool = ['keep', 'win', 'adv', 'type', 'evolve', 'species'], TYPES = Object.keys(B);
 const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[Math.floor(p * (a.length - 1))]; };
 for (const sc of cfg.scenarios) {
  const P = sc.p, perDay = { ess: [], xp: [], keeps: [], parts: [] }; for (let d = 0; d < cfg.days; d++) { perDay.ess.push([]); perDay.xp.push([]); perDay.keeps.push([]); perDay.parts.push({}); }
  const gateDays = { 3: [], 6: [], 9: [], 11: [], 13: [] }, evoDays = { party2: [], lead3: [], party3: [] }, essAt = { 7: [], 14: [], 30: [] };
  for (let run = 0; run < cfg.n; run++) {
   const lead = TYPES[Math.floor(Math.random() * TYPES.length)], partyTypes = new Set([lead, TYPES[Math.floor(Math.random() * 8)], TYPES[Math.floor(Math.random() * 8)]]);
   const seen = new Set(); let xp = 0, essence = 0, spentEvo = 0, stages = [1, 1, 1], titlesPaid = new Set(); const hit = {}, eh = {};
   for (let d = 1; d <= cfg.days; d++) {
    let ess = 0, dxp = 0, rolls = 20, keeps = 0, newSp = 0, kills = 0, txp = 0; const part = {}; const add = (k, e, x) => { part[k] = part[k] || [0, 0]; part[k][0] += e; part[k][1] += x; ess += e; dxp += x; };
    const tiers = [[['moss','Moss','Bloom'],['route-mf','Moss','Frost']], [['frost','Frost','Stone'],['ember','Ember','Volt'],['route-cm','Ember','Moss']], [['tide','Tide','Dusk'],['route-fc','Frost','Tide'],['route-cc','Tide','Ember']], [['ascent','Frost','Stone']]];
    const open = d >= 6 ? 4 : d >= 4 ? 3 : d >= 2 ? 2 : 1, newest = tiers[open - 1], all = tiers.slice(0, open).flat();
    for (let i = 0; i < P.downs; i++) { const z = Math.random() < 0.5 ? newest[Math.floor(Math.random() * newest.length)] : all[Math.floor(Math.random() * all.length)];
      const k = g.make(g.pickSeed(z.slice(1), Math.random() < P.rareShare), 1);
      if (kills < P.cap) add('kills', 1 + (k.rarity === 'Rare' ? 1 : 0) + (k.rarity === 'Mythic' ? 2 : 0) + (B[lead].indexOf(k.element.name) !== -1 ? 1 : 0), 0);
      kills++;
      const c = k.shiny ? 0 : (KEEP_COST[k.rarity] || 1), isNew = k.speciesNo <= 48 && !seen.has(k.speciesNo);
      if ((sc.keeper === 'all' || isNew) && rolls >= c) { rolls -= c; keeps++; add('keeps', 0, 3); if (isNew) { seen.add(k.speciesNo); newSp++; add('species', 0, 25); } }
      else if (rolls <= 0 && txp < 15) { txp++; add('spent-day kills', 0, 1); } }
    // trainer wins (rematches and the Arena's one a day): W a day, 10 XP and about 5 essence each
    const W = P.wins; for (let i = 0; i < W; i++) add('wins', 5, 10);
    // leaders: the four seals on days 1, 2, 4, 6 (100 XP, 10 essence each), the same in every scenario
    if ([1, 2, 4, 6].indexOf(d) !== -1) add('leaders', 10, 100);
    // evolves: party of three, stage 2 at 15, stage 3 at 60, bought when the essence is there (after a 3-a-day potion habit)
    essence -= P.potions; let evoToday = 0;
    // city favours: cities reached (1 on day 1, 2 from day 2, 3 from day 4, 4 from day 6); a player does up to 2 a day, each done with p 0.8
    const cities = d >= 6 ? 4 : d >= 4 ? 3 : d >= 2 ? 2 : 1, slots = Math.min(2, cities + (P.board ? 1 : 0));
    for (let i = 0; i < slots; i++) if (Math.random() < 0.8) add('favours', P.cq, P.cqxp);
    if (P.table && d <= 6 && Math.random() < (P.tableP || 1)) add('mom table', P.table, 0);
    // species milestones (titles today; Fern in the replacement)
    if (P.titles) for (const [m, e] of [[12, 10], [24, 15], [36, 20], [48, 40]]) if (seen.size >= m && !titlesPaid.has(m)) { titlesPaid.add(m); add('species milestones', e, 0); }
    essence += ess;
    for (let i = 0; i < 3; i++) { const j = stages.indexOf(Math.min(...stages)); const cost = stages[j] === 1 ? 15 : stages[j] === 2 ? 60 : 1e9; if (essence >= cost) { essence -= cost; stages[j]++; evoToday++; add('evolve', 0, 40); } }
    // daily quests: three of the six kinds, done when the day did it, claimed
    if (P.quests) { const pick = pool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      for (const key of pick) { const done = key === 'keep' ? keeps >= 2 : key === 'species' ? newSp >= 1 : key === 'win' ? W >= 2 : key === 'adv' ? Math.random() < 1 - Math.pow(2 / 3, W) : key === 'type' ? (W >= 1 && Math.random() < partyTypes.size / 8) : evoToday > 0;
        if (done) { add('daily quests', QD[key].ess, 30); essence += QD[key].ess; } } }
    // trainer level-ups pay 2 essence each
    const l0 = lvOf(xp); xp += dxp; const l1 = lvOf(xp); if (l1 > l0) { add('level-ups', 2 * (l1 - l0), 0); essence += 2 * (l1 - l0); }
    perDay.ess[d - 1].push(ess); perDay.xp[d - 1].push(dxp); perDay.keeps[d - 1].push(keeps);
    for (const k in part) { perDay.parts[d - 1][k] = perDay.parts[d - 1][k] || [0, 0]; perDay.parts[d - 1][k][0] += part[k][0]; perDay.parts[d - 1][k][1] += part[k][1]; }
    for (const L of [3, 6, 9, 11, 13]) if (!hit[L] && lvOf(xp) >= L) { hit[L] = d; gateDays[L].push(d); }
    if (!eh.party2 && Math.min(...stages) >= 2) { eh.party2 = d; evoDays.party2.push(d); }
    if (!eh.lead3 && Math.max(...stages) >= 3) { eh.lead3 = d; evoDays.lead3.push(d); }
    if (!eh.party3 && Math.min(...stages) >= 3) { eh.party3 = d; evoDays.party3.push(d); }
    if (essAt[d]) essAt[d].push(lvOf(xp));
   }
   for (const L in gateDays) if (!hit[L]) gateDays[L].push(cfg.days + 1);
   for (const k in evoDays) if (!eh[k]) evoDays[k].push(cfg.days + 1);
  }
  const r1 = (x) => Math.round(x * 10) / 10, days = [1, 2, 3, 7, 14, 30];
  out[sc.name] = { essDay: Object.fromEntries(days.map((d) => [d, r1(mean(perDay.ess[d - 1]))])), xpDay: Object.fromEntries(days.map((d) => [d, r1(mean(perDay.xp[d - 1]))])),
   ess7: r1(mean(perDay.ess.slice(0, 7).flat())), xp7: r1(mean(perDay.xp.slice(0, 7).flat())), ess30: r1(mean(perDay.ess.flat())), xp30: r1(mean(perDay.xp.flat())),
   keeps: Object.fromEntries([1, 7].map((d) => [d, r1(mean(perDay.keeps[d - 1]))])),
   parts7: Object.fromEntries(Object.entries(perDay.parts.slice(0, 7).reduce((a, p) => { for (const k in p) { a[k] = a[k] || [0, 0]; a[k][0] += p[k][0]; a[k][1] += p[k][1]; } return a; }, {})).map(([k, v]) => [k, [r1(v[0] / cfg.n / 7), r1(v[1] / cfg.n / 7)]])),
   gates: Object.fromEntries(Object.entries(gateDays).map(([L, a]) => ['Lv ' + L, q(a, 0.5) + ' (' + q(a, 0.1) + '-' + q(a, 0.9) + ')'])),
   evo: Object.fromEntries(Object.entries(evoDays).map(([k, a]) => [k, q(a, 0.5) + ' (' + q(a, 0.1) + '-' + q(a, 0.9) + ')'])),
   lvAt: Object.fromEntries(Object.entries(essAt).map(([d, a]) => ['day ' + d, q(a, 0.5)])) };
 }
 return out; }"""
import os
BASE = dict(rareShare=0.1, downs=60, cap=15, wins=2, potions=3, cq=4, cqxp=30, titles=True, quests=True, board=False)
def S(name, keeper, **o): p = dict(BASE); p.update(o); return {'name': name, 'keeper': keeper, 'p': p}
DOWNS = int(os.environ.get('DOWNS', '60')); WINS = int(os.environ.get('WINS', '2'))
BASE.update(downs=DOWNS, wins=WINS)
REPL = dict(cq=6, cqxp=40, cap=18, board=True, titles=True, quests=False)
TABLE = dict(cq=6, cqxp=40, cap=18, board=False, titles=True, quests=False, table=6, tableP=0.8)   # Dan's choice: Mom's table (taken on 80% of mornings) instead of her favour   # titles=True here = Fern pays the species milestones (same 10/15/20/40)
scen = []
for kp in ['all', 'collector']:
    scen += [S('today / ' + kp, kp), S('removed / ' + kp, kp, quests=False, titles=False), S('replacement / ' + kp, kp, **REPL), S('table / ' + kp, kp, **TABLE)]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('file:///mnt/user-data/outputs/critter-roll-world.html'); pg.wait_for_timeout(1500)
    r = pg.evaluate(JS, {'n': int(os.environ.get('N', '300')), 'days': 30, 'scenarios': scen})
    print('downs a day', DOWNS, '| wins a day', WINS)
    for k, v in r.items(): print(k); print('  ', json.dumps(v))
    b.close()
