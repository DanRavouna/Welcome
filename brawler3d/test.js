// node brawler3d/test.js   (serve the repo root first: python3 -m http.server 8765)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://127.0.0.1:8765/brawler3d/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL); await p.waitForFunction(() => window.BRAWLER);
  const E = f => p.evaluate(f);
  // depth: moving "down" increases z, moving right increases x
  let r = await E(() => { const g = BRAWLER; const z0 = g.player.z, x0 = g.player.x; g.held.add('down'); g.held.add('right'); g.advance(0.6); g.held.clear(); return { dz: g.player.z - z0, dx: g.player.x - x0 }; });
  ok(r.dz > 0.5 && r.dx > 0.5, `moves in x and depth z (dx=${r.dx.toFixed(2)} dz=${r.dz.toFixed(2)})`);
  // jump
  r = await E(() => { const g = BRAWLER; g.tap('jump'); let peak = 0; for (let i = 0; i < 70; i++) { g.step(1 / 60); peak = Math.max(peak, g.player.y); } return { peak, y: g.player.y, s: g.player.state }; });
  ok(r.peak > 1 && r.y === 0 && r.s === 'idle', `jump peaks ${r.peak.toFixed(2)} and lands idle`);
  // wave 1 triggers at x=7
  r = await E(() => { const g = BRAWLER; g.player.x = 6.5; g.god = true; g.held.add('right'); g.advance(2.5); g.held.clear(); return { locked: g.locked, n: g.fighters.filter(f => f.team === 'enemy').length, cam: g.camX }; });
  ok(r.locked && r.n === 2, `wave 1 locks camera and spawns 2 enemies (cam ${r.cam.toFixed(2)})`);
  // depth-lane combat: enemy in a different lane is NOT hit, same lane is
  r = await E(() => {
    const g = BRAWLER; const e = g.fighters.find(f => f.team === 'enemy'); g.fighters.filter(f => f !== e && f.team === 'enemy').forEach(f => f.x = 99);
    e.cool = 99; const pl = g.player; pl.x = 8; pl.z = 0; pl.face = 1; pl.vx = pl.vz = 0; e.x = 8.8; e.z = 1.6; e.vx = e.vz = 0; e.hp = e.maxhp;
    g.tap('punch'); g.advance(0.4); const missed = e.hp === e.maxhp;
    pl.toIdle(); pl.x = 8; pl.z = 0; e.x = 8.6; e.z = 0.2; g.tap('punch'); g.advance(0.3);
    return { missed, hp: e.hp, st: e.state };
  });
  ok(r.missed, 'punch misses an enemy standing in another depth lane');
  ok(r.hp < 40, `punch hits same-lane enemy (hp ${r.hp})`);
  // full clear by cheating damage, check flow
  r = await E(() => { const g = BRAWLER; for (const f of g.fighters) if (f.team === 'enemy') { f.hp = 0; f.knockdown(1, 4); } g.advance(2.5); return { wave: g.wave, locked: g.locked, left: g.fighters.filter(f=>f.team==='enemy').map(f=>[f.state,f.hp]) }; });
  console.log(JSON.stringify(r));
  ok(r.wave === 1 && !r.locked, 'clearing the wave unlocks the camera and advances');
  await p.screenshot({ path: process.env.SHOT_DIR + '/placeholder.png' });
  // model swap with a generated rigged glb
  r = await p.evaluate(async () => {
    const T = await import('three'); const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const root = new T.Bone(), mid = new T.Bone(); root.name = 'Hips'; mid.name = 'Spine'; mid.position.y = 1; root.add(mid);
    const geo = new T.BoxGeometry(0.6, 3, 0.6, 1, 6, 1); geo.translate(0, 1.5, 0); // 3 units tall, "wrong" scale on purpose
    const n = geo.attributes.position.count, si = [], sw = [];
    for (let i = 0; i < n; i++) { const y = geo.attributes.position.getY(i); si.push(y > 1.5 ? 1 : 0, 0, 0, 0); sw.push(1, 0, 0, 0); }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    const mesh = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ color: 0x33ccaa })); const sk = new T.Skeleton([root, mid]);
    const g = new T.Group(); g.add(root); g.add(mesh); mesh.bind(sk);
    const q = (a) => new T.Quaternion().setFromEuler(new T.Euler(a, 0, 0)).toArray();
    const mk = name => new T.AnimationClip(name, 1, [new T.QuaternionKeyframeTrack('Spine.quaternion', [0, 0.5, 1], [...q(0), ...q(0.5), ...q(0)])]);
    const clips = ['Idle', 'Walk', 'Punch_1', 'Punch_2', 'Kick', 'Hit_React', 'Death', 'Standing Up'].map(mk);
    const buf = await new Promise(res => new GLTFExporter().parse(g, res, console.error, { binary: true, animations: clips }));
    const m = await BRAWLER.setCharacterModel('hero', buf);
    const d = BRAWLER.chars.hero, f = BRAWLER.player, rig = f.rig;
    return { names: m.names, map: d.clipMap, fit: m.fit, rigGltf: !!rig.mixer, h: m.size };
  });
  ok(r.names.length === 8 && r.rigGltf, `glb loaded with ${r.names.length} clips, body is the glTF rig`);
  ok(Math.abs(r.fit * r.h - 1.8) < 1e-3, `3-unit model auto-scaled to 1.8 m (fit ${r.fit.toFixed(3)})`);
  ok(r.map.idle === 'Idle' && r.map.punch1 === 'Punch_1' && r.map.punch2 === 'Punch_2' && r.map.hurt === 'Hit_React' && r.map.dead === 'Death' && r.map.getup === 'Standing Up' && r.map.kick === 'Kick', 'clips auto-mapped to actions by name: ' + JSON.stringify(r.map));
  r = await E(() => { const g = BRAWLER; const f = g.player; g.player.state = 'idle'; g.tap('punch'); g.advance(0.15); const box = new (BRAWLER.player.visual.constructor)(); return { st: f.state, act: f.act.a, clipPlaying: !!f.rig.cur, wy: f.rig.holder.scale.x }; });
  ok(r.st === 'attack' && r.act === 'punch1' && r.clipPlaying, 'swapped body plays its Punch_1 clip during the attack');
  await E(() => BRAWLER.advance(0.5));
  await p.screenshot({ path: process.env.SHOT_DIR + '/glb.png' });
  r = await E(() => { BRAWLER.clearCharacterModel('hero'); return !!BRAWLER.player.rig.b; });
  ok(r, 'can switch back to placeholder body');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); process.exit(fails ? 1 : 0);
})();
