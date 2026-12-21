// Brawler3D: an original 3D side-scrolling beat-'em-up engine (belt scroller).
// Characters are data (characters.json) and their bodies are swappable: any rigged glTF/GLB,
// or the built-in procedural placeholder. Nothing here comes from any commercial game.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/* ------------------------------------------------------------------ actions & clip mapping */

// The animation vocabulary the game asks a body for. A body may implement any subset.
export const ACTIONS = ['idle', 'walk', 'jump', 'punch1', 'punch2', 'punch3', 'kick', 'jumpkick',
  'special', 'hurt', 'down', 'getup', 'dead'];
// When a body has no clip for an action, ask for this one instead.
const FALLBACK = { punch2: 'punch1', punch3: 'punch1', kick: 'punch1', jumpkick: 'kick', special: 'punch1',
  jump: 'idle', walk: 'idle', hurt: 'idle', down: 'hurt', getup: 'idle', dead: 'down' };
// Order matters: a clip is given to the first rule that matches it, so specific rules go first.
const RULES = [
  ['jumpkick', /(jump|air|flying).*kick|kick.*(jump|air|flying)/i],
  ['special', /special|spin|super|ultimate|whirl|cyclone/i],
  ['punch3', /(punch|attack|jab|hook|combo|strike).*3|3.*(punch|attack)|uppercut|finish/i],
  ['punch2', /(punch|attack|jab|hook|combo|strike).*2|2.*(punch|attack)|cross|hook/i],
  ['punch1', /punch|jab|attack|strike|hit1/i],
  ['kick', /kick/i],
  ['getup', /get.?up|stand(ing)?.?up|rise|recover|wake/i],
  ['dead', /dead|death|die|\bko\b/i],
  ['down', /down|fall|knock|lying|flat/i],
  ['hurt', /hurt|hit|damage|react|pain|flinch|impact/i],
  ['jump', /jump|leap|air/i],
  ['walk', /walk|run|jog|move/i],
  ['idle', /idle|stand|breath|wait|rest|t-?pose|default/i],
];
// Seconds a one-shot reaction is stretched or squeezed to, so gameplay timing never depends on a clip's length.
const FIT = { hurt: 0.3, down: 0.5, getup: 0.6, dead: 0.8 };

export function autoMap(clipNames) {
  const used = new Set(), out = {};
  for (const [action, re] of RULES) {
    const n = clipNames.find(c => !used.has(c) && re.test(c));
    if (n) { out[action] = n; used.add(n); }
  }
  return out;
}

/* ------------------------------------------------------------------ rigs (a "body": plays actions) */

// A rig is { root: Object3D, flashMats, play(action,{fit,loop}), update(dt), has(action), dispose() }.

const kf = (u, pts) => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i][0]) {
      const [u0, v0] = pts[i - 1], [u1, v1] = pts[i], k = (u - u0) / (u1 - u0);
      return v0 + (v1 - v0) * k * k * (3 - 2 * k);
    }
  }
  return pts[pts.length - 1][1];
};
const DUR = { idle: 2, walk: 0.7, jump: 0.8, punch1: 0.35, punch2: 0.35, punch3: 0.5, kick: 0.5, jumpkick: 0.6,
  special: 0.7, hurt: 0.3, down: 0.5, getup: 0.6, dead: 0.8 };
const LOOPING = new Set(['idle', 'walk']);

// Placeholder body: a hand-posed humanoid built from boxes. Same interface as a glTF body.
class ProcRig {
  constructor(color, accent) {
    const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    const box = (w, h, d, m, y = 0) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.y = y; me.castShadow = true; return me; };
    const skin = mat(0xe0b08a), cloth = mat(color), pants = mat(accent);
    this.flashMats = [skin, cloth, pants];
    this.root = new THREE.Group();
    const b = this.b = new THREE.Group(); this.root.add(b);
    const hips = this.hips = new THREE.Group(); b.add(hips);
    const torso = this.torso = new THREE.Group(); hips.add(torso);
    torso.add(box(0.5, 0.62, 0.28, cloth, 0.31));
    const head = this.head = new THREE.Group(); head.position.y = 0.7; torso.add(head);
    const hm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), skin); hm.position.y = 0.14; hm.castShadow = true; head.add(hm);
    const arm = x => { const g = new THREE.Group(); g.position.set(x, 0.56, 0); g.add(box(0.14, 0.6, 0.14, skin, -0.3)); torso.add(g); return g; };
    this.aL = arm(-0.33); this.aR = arm(0.33);
    const leg = x => { const g = new THREE.Group(); g.position.set(x, 0, 0); g.add(box(0.19, 0.92, 0.2, pants, -0.46)); hips.add(g); return g; };
    this.lL = leg(-0.13); this.lR = leg(0.13);
    this.action = 'idle'; this.t = 0; this.dur = 2; this.loop = true;
    this.update(0);
  }
  has() { return true; }
  play(action, o = {}) {
    this.action = action; this.t = 0;
    this.dur = o.fit || DUR[action] || 1;
    this.loop = o.loop ?? LOOPING.has(action);
    this.update(0);
  }
  update(dt) {
    this.t += dt;
    const u = this.loop ? (this.t / this.dur) % 1 : Math.min(this.t / this.dur, 1);
    const ph = u * Math.PI * 2, s = Math.sin(this.t * 3);
    const { b, hips, torso, head, aL, aR, lL, lR } = this;
    b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); hips.position.y = 0.95;
    torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    aL.rotation.set(-0.7, 0, -0.1); aR.rotation.set(-0.7, 0, 0.1); lL.rotation.set(0, 0, 0); lR.rotation.set(0, 0, 0);
    const lieDown = e => { b.rotation.x = -Math.PI / 2 * e; b.position.set(0, 0.15 * e, 0.9 * e); aL.rotation.set(0, 0, -0.3 * e); aR.rotation.set(0, 0, 0.3 * e); };
    switch (this.action) {
      case 'idle': hips.position.y = 0.95 + s * 0.015; torso.rotation.x = s * 0.03; break;
      case 'walk':
        lR.rotation.x = Math.sin(ph) * 0.8; lL.rotation.x = -Math.sin(ph) * 0.8;
        aR.rotation.x = -0.6 - Math.sin(ph) * 0.5; aL.rotation.x = -0.6 + Math.sin(ph) * 0.5;
        hips.position.y = 0.95 - Math.abs(Math.cos(ph)) * 0.05; break;
      case 'jump': lR.rotation.x = -0.7; lL.rotation.x = 0.3; aR.rotation.x = aL.rotation.x = -2.4; break;
      case 'punch1': case 'punch2': case 'punch3': {
        const R = this.action !== 'punch2', a = R ? aR : aL, big = this.action === 'punch3';
        a.rotation.x = kf(u, [[0, -0.7], [0.22, 0.6], [0.4, -1.57], [0.62, -1.57], [1, -0.7]]);
        torso.rotation.y = (R ? -1 : 1) * kf(u, [[0, 0], [0.22, 0.35], [0.4, -0.4], [0.62, -0.3], [1, 0]]);
        if (big) { torso.rotation.x = kf(u, [[0, 0], [0.3, -0.2], [0.45, 0.4], [0.7, 0.3], [1, 0]]); hips.position.y -= 0.12 * kf(u, [[0, 0], [0.45, 1], [1, 0]]); }
        break;
      }
      case 'kick':
        lR.rotation.x = kf(u, [[0, 0], [0.25, 0.6], [0.45, -1.5], [0.65, -1.5], [1, 0]]);
        torso.rotation.x = kf(u, [[0, 0], [0.3, 0.1], [0.45, -0.35], [0.7, -0.3], [1, 0]]); break;
      case 'jumpkick': lR.rotation.x = -1.5; lL.rotation.x = 0.4; aR.rotation.x = -1; aL.rotation.x = 0.6; torso.rotation.x = -0.3; break;
      case 'special':
        b.rotation.y = u * Math.PI * 4; aR.rotation.set(0, 0, 1.5); aL.rotation.set(0, 0, -1.5);
        lR.rotation.z = 0.5; lL.rotation.z = -0.5; break;
      case 'hurt':
        torso.rotation.x = -0.4 * kf(u, [[0, 0], [0.2, 1], [1, 0.7]]); head.rotation.x = -0.3;
        aR.rotation.x = 0.5; aL.rotation.x = 0.7; hips.position.y = 0.93; break;
      case 'down': case 'dead': lieDown(kf(u, [[0, 0], [0.5, 1], [1, 1]])); break;
      case 'getup': lieDown(1 - kf(u, [[0, 0], [0.7, 1], [1, 1]])); break;
    }
  }
  dispose() { this.root.traverse(o => { o.geometry?.dispose(); }); }
}

// glTF body: wraps a cloned scene + AnimationMixer. Actions are mapped to clip names by `map`.
class GltfRig {
  constructor(model, def) {
    this.def = def;
    this.root = new THREE.Group();
    const inner = SkeletonUtils.clone(model.scene);
    this.holder = new THREE.Group();
    this.holder.scale.setScalar(model.fit * (def.scaleMul || 1));
    this.holder.position.y = model.footY * model.fit * (def.scaleMul || 1) + (def.offsetY || 0);
    this.holder.rotation.y = THREE.MathUtils.degToRad(def.faceYaw || 0);
    this.holder.add(inner); this.root.add(this.holder);
    this.flashMats = [];
    inner.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false;   // skinned bounds are unreliable once animated
      const clone = m => { const c = m.clone(); if (c.emissive) { c.userData.base = c.emissive.clone(); this.flashMats.push(c); } return c; };
      o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
    });
    this.mixer = new THREE.AnimationMixer(inner);
    this.clips = new Map(model.clips.map(c => [c.name, c]));
    this.cur = null;
  }
  clipFor(action) {
    const map = this.def.clipMap || {};
    for (let a = action; a; a = FALLBACK[a]) if (map[a] && this.clips.has(map[a])) return this.clips.get(map[a]);
    return null;
  }
  has(action) { return !!this.clipFor(action); }
  play(action, o = {}) {
    const clip = this.clipFor(action);
    if (!clip) { this.cur?.fadeOut(0.1); this.cur = null; return; }
    const act = this.mixer.clipAction(clip);
    const loop = o.loop ?? LOOPING.has(action);
    act.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    act.clampWhenFinished = true;
    act.timeScale = o.fit ? clip.duration / o.fit : 1;
    act.enabled = true;
    if (this.cur && this.cur !== act) { act.crossFadeFrom(this.cur, o.blend ?? 0.08, false); }
    act.play(); this.cur = act;
  }
  update(dt) { this.mixer.update(dt); }
  dispose() { this.mixer.stopAllAction(); }
}

/* ------------------------------------------------------------------ fighters */

const CHAR_DEFAULTS = { height: 1.8, hp: 100, speed: 3.6, jumpV: 8.5, radius: 0.35, color: 0x3a6fd8, accent: 0x222a44, faceYaw: 0, moves: {}, ai: null };
const sgn = v => (v < 0 ? -1 : 1);
const rand = (a, b) => a + Math.random() * (b - a);
const GRAV = 24;

class Fighter {
  constructor(game, charId, team, x, z) {
    this.g = game; this.charId = charId; this.team = team;
    this.def = game.chars[charId];
    this.hp = this.maxhp = this.def.hp;
    this.x = x; this.y = 0; this.z = z; this.vx = 0; this.vy = 0; this.vz = 0;
    this.face = team === 'player' ? 1 : -1; this.yaw = this.face * Math.PI / 2;
    this.state = 'idle'; this.t = 0; this.move = null; this.hit = new Set(); this.buffer = false;
    this.invuln = 0; this.flash = 0; this.stun = 0; this.cool = rand(0.6, 1.6); this.zoff = rand(-0.4, 0.4); this.side = 0; this.deadT = 0;
    this.act = null;
    this.buildVisual();
    this.setState('idle'); this.anim('idle', { loop: true });
  }
  get radius() { return this.def.radius; }
  buildVisual() {
    if (this.visual) { this.g.scene.remove(this.visual); this.rig.dispose(); }
    const d = this.def;
    this.rig = d.model ? new GltfRig(d.model, d) : (() => {
      const r = new ProcRig(d.color, d.accent), k = d.height / 1.8; r.root.scale.setScalar(k * (d.scaleMul || 1)); return r;
    })();
    this.visual = this.rig.root;
    this.g.scene.add(this.visual);
    if (this.act) this.anim(this.act.a, this.act.o);
    this.sync(0);
  }
  anim(a, o = {}) { this.act = { a, o }; this.rig.play(a, o); }
  setState(s) { this.state = s; this.t = 0; }
  toIdle() { this.setState('idle'); this.anim('idle', { loop: true }); }

  // One path for everybody: a "command" {mx,mz,punch,kick,jump,special,face}. Players read the keyboard; enemies run the AI.
  aiCommand(dt) {
    const c = { mx: 0, mz: 0 }, d = this.def, ai = d.ai || {}, t = this.g.nearestPlayer(this);
    if (!t) return c;
    this.cool -= dt;
    if (!this.side) this.side = sgn(this.x - t.x);
    const range = ai.range ?? 0.9, can = this.cool <= 0 && this.g.attackers() < this.g.maxAttackers;
    const gx = t.x + this.side * (can ? range * 0.85 : range + 1.5), gz = t.z + this.zoff;
    const dx = gx - this.x, dz = gz - this.z, len = Math.hypot(dx, dz);
    if (len > 0.12) { const sp = Math.min(1, len / 0.6) * (ai.speed ?? 0.75); c.mx = dx / len * sp; c.mz = dz / len * sp; }
    c.face = sgn(t.x - this.x);
    const m = d.moves[ai.move || 'punch1'];
    if (can && m && Math.abs(t.x - this.x) < range && Math.abs(t.z - this.z) < m.depth * 0.8 && t.canBeHit()) {
      c.punch = true; this.cool = rand(...(ai.cooldown || [1, 2.2]));
      if (Math.random() < 0.35) this.side = -this.side;
    }
    return c;
  }
  control(c) {
    const d = this.def, grounded = this.y === 0;
    if (grounded) {
      if (c.special && d.moves.special && this.hp > d.moves.special.cost) return this.start('special');
      if (c.jump) { this.vy = d.jumpV; this.y = 0.001; this.setState('jump'); this.anim('jump', { fit: 0.9 }); }
      else if (c.kick && d.moves.kick) return this.start('kick');
      else if (c.punch) return this.start(this.comboT > 0 && this.nextCombo ? this.nextCombo : 'punch1');
    } else if ((c.punch || c.kick) && d.moves.jumpkick && this.state === 'jump') return this.start('jumpkick');
    const sp = d.speed * (grounded ? 1 : 0.85);
    this.vx = c.mx * sp; this.vz = c.mz * sp * 0.8;
    if (c.face) this.face = c.face; else if (c.mx) this.face = sgn(c.mx);
    if (grounded) {
      const want = (c.mx || c.mz) ? 'walk' : 'idle';
      if (this.state !== want) { this.setState(want); this.anim(want, { loop: true, fit: want === 'walk' ? (d.walkCycle || 0.7) : undefined }); }
    }
  }
  start(name) {
    const m = this.def.moves[name]; if (!m) return;
    this.move = m; this.moveName = name; this.setState('attack'); this.hit.clear(); this.buffer = false;
    this.vx = m.lunge ? this.face * m.lunge : 0; this.vz = 0;
    this.anim(name, { fit: m.end, loop: false });
    if (m.cost) { this.hp = Math.max(1, this.hp - m.cost); }
    if (m.invuln) this.invuln = m.end;
  }
  attackStep(c) {
    const m = this.move, dt = this.dt;
    this.vx *= Math.exp(-7 * dt);
    if (this.t >= m.start && this.t <= m.start + m.active) this.g.resolveHits(this, m);
    if (m.next && (c.punch || this.buffer) && this.t >= m.start + m.active) { this.nextCombo = null; return this.start(m.next); }
    if (c.punch && m.next) this.buffer = true;
    if (this.t >= m.end) {
      if (m.next) { this.nextCombo = m.next; this.comboT = 0.45; }
      if (this.y > 0) { this.setState('jump'); this.anim('jump', { fit: 0.6 }); } else this.toIdle();
    }
  }
  canBeHit() { return !['lying', 'dead', 'getup', 'fall'].includes(this.state) && this.invuln <= 0; }
  knockdown(dir, speed) {
    this.setState('fall'); this.vx = dir * speed; this.vy = 4.5; this.y = Math.max(this.y, 0.001); this.vz = 0;
    this.anim('down', { fit: FIT.down, loop: false });
  }
  land() {
    if (this.state === 'fall') {
      if (this.hp <= 0) { this.setState('dead'); this.anim('dead', { fit: FIT.dead, loop: false }); }
      else this.setState('lying');
    } else if (this.state === 'jump') this.toIdle();
    else if (this.state === 'attack' && this.move.air) this.toIdle();
  }
  update(dt) {
    this.dt = dt; this.t += dt;
    this.invuln = Math.max(0, this.invuln - dt); this.flash = Math.max(0, this.flash - dt * 5);
    this.comboT = Math.max(0, (this.comboT || 0) - dt);
    const player = this.team === 'player';
    const c = this.state === 'dead' ? {} : (player ? this.g.input : this.aiCommand(dt));
    switch (this.state) {
      case 'idle': case 'walk': case 'jump': this.control(c); break;
      case 'attack': this.attackStep(c); break;
      case 'hurt': this.vx *= Math.exp(-8 * dt); if (this.t >= this.stun) this.toIdle(); break;
      case 'lying': this.vx *= Math.exp(-10 * dt); if (this.t >= 0.8) { this.setState('getup'); this.invuln = 0.6; this.anim('getup', { fit: FIT.getup, loop: false }); } break;
      case 'getup': if (this.t >= FIT.getup) this.toIdle(); break;
      case 'dead': this.vx *= Math.exp(-10 * dt); this.deadT += dt; break;
    }
    // physics
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAV * dt; this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.land(); }
    }
    this.g.clampToStage(this);
    this.sync(dt);
  }
  sync(dt) {
    this.visual.position.set(this.x, this.y, this.z);
    const target = this.face * Math.PI / 2;
    let diff = target - this.yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.yaw += diff * Math.min(1, dt * 18); if (dt === 0) this.yaw = target;
    this.visual.rotation.y = this.yaw;
    this.rig.update(dt);
    const k = this.flash * 0.9;
    for (const m of this.rig.flashMats) { if (m.emissive) { m.emissive.setRGB(k, k * 0.8, k * 0.3); if (!k && m.userData.base) m.emissive.copy(m.userData.base); } }
    if (this.state === 'dead' && this.team !== 'player') this.visual.visible = this.deadT < 1 || Math.floor(this.deadT * 14) % 2 === 0;
  }
}

/* ------------------------------------------------------------------ game */

export class Game {
  constructor(canvas, config, hud = {}) {
    this.canvas = canvas; this.hud = hud; this.stage = config.stage;
    this.chars = {};
    for (const [id, c] of Object.entries(config.characters)) this.chars[id] = { ...CHAR_DEFAULTS, ...c, id, moves: { ...c.moves }, clips: c.clips || {}, clipMap: { ...(c.clips || {}) } };
    this.playerId = config.player || 'hero';
    this.input = { mx: 0, mz: 0 }; this.held = new Set(); this.pressed = new Set();
    this.fighters = []; this.sparks = []; this.dbgPool = []; this.timeScale = 1; this.paused = false; this.showBoxes = false; this.god = false;
    this.maxAttackers = 2; this.hitstop = 0; this.shake = 0; this.score = 0; this.combo = 0; this.comboT = 0;
    this.loader = new GLTFLoader();
    this.initGL(); this.buildStage(); this.bindInput(); this.restart();
    let last = performance.now(), acc = 0;
    const loop = now => {
      requestAnimationFrame(loop);
      acc += Math.min(0.1, (now - last) / 1000); last = now;
      while (acc >= 1 / 60) { this.step(1 / 60); acc -= 1 / 60; }
      this.render();
    };
    requestAnimationFrame(loop);
  }

  initGL() {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0d0f24); this.scene.fog = new THREE.Fog(0x0d0f24, 16, 46);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.scene.add(new THREE.HemisphereLight(0x9aa6ff, 0x2a1c1c, 1.0));
    const sun = this.sun = new THREE.DirectionalLight(0xfff0dd, 2.4);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.bias = -0.0004;
    this.scene.add(sun, sun.target);
    const resize = () => {
      const w = innerWidth, h = innerHeight; r.setSize(w, h, false);
      this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      this.halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 10.8 * this.camera.aspect;
    };
    addEventListener('resize', resize); resize();
  }

  buildStage() {
    const L = this.stage.length, tex = document.createElement('canvas'); tex.width = tex.height = 256;
    const c = tex.getContext('2d'); c.fillStyle = '#2b2b36'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? 255 : 0},${Math.random() < .5 ? 255 : 0},255,.05)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    c.fillStyle = '#c9a63a'; c.fillRect(0, 124, 256, 6);
    c.strokeStyle = '#1b1b24'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256);
    const ft = new THREE.CanvasTexture(tex); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
    const W = L + 60; ft.repeat.set(W / 6, 14 / 6);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, 14), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(L / 2, 0, 0); floor.receiveShadow = true; this.scene.add(floor);
    const win = document.createElement('canvas'); win.width = win.height = 64;
    const w = win.getContext('2d'); w.fillStyle = '#14172e'; w.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { w.fillStyle = Math.random() < 0.45 ? '#ffd877' : '#232a52'; w.fillRect(x * 16 + 3, y * 16 + 3, 10, 10); }
    const wt = new THREE.CanvasTexture(win); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace; wt.magFilter = THREE.NearestFilter;
    let rng = 7; const rnd = () => (rng = (rng * 16807) % 2147483647) / 2147483647;
    for (let x = -24; x < L + 40; x += 0) {
      const bw = 2 + rnd() * 3, bh = 5 + rnd() * 9, bd = 3, t = wt.clone(); t.needsUpdate = true; t.repeat.set(bw / 1.6, bh / 1.6);
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 1 }));
      m.position.set(x + bw / 2, bh / 2, -8 - rnd() * 2); this.scene.add(m); x += bw + 0.3;
    }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(W, 1.1, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a3a4c, roughness: 1 }));
    wall.position.set(L / 2, 0.55, -3.6); wall.castShadow = wall.receiveShadow = true; this.scene.add(wall);
    for (let x = 0; x < L + 30; x += 8) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4, 8), new THREE.MeshStandardMaterial({ color: 0x20202a })); post.position.set(x, 2, -3.2); post.castShadow = true;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); bulb.position.set(x, 4.05, -3.2);
      this.scene.add(post, bulb);
    }
    this.sparkGeo = new THREE.IcosahedronGeometry(0.25, 1);
    this.dbg = new THREE.Group(); this.scene.add(this.dbg);
  }

  /* ---- input */
  bindInput() {
    const map = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
      j: 'punch', z: 'punch', i: 'kick', k: 'jump', x: 'jump', l: 'special', c: 'special' };
    const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
    addEventListener('keydown', e => {
      if (typing(e)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Enter' && this.over) return this.restart();
      if (k === 'p') this.paused = !this.paused;
      if (k === 'h') this.showBoxes = !this.showBoxes;
      const a = map[k]; if (!a) return; e.preventDefault();
      if (!this.held.has(a)) this.pressed.add(a);
      this.held.add(a);
    });
    addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; const a = map[k]; if (a) this.held.delete(a); });
    addEventListener('blur', () => this.held.clear());
  }
  readInput() {
    const h = this.held, p = this.pressed;
    let mx = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), mz = (h.has('down') ? 1 : 0) - (h.has('up') ? 1 : 0);
    if (mx && mz) { mx *= 0.707; mz *= 0.707; }
    this.input = { mx, mz, punch: p.has('punch'), kick: p.has('kick'), jump: p.has('jump'), special: p.has('special') };
  }
  // Test/automation hook: tap a button for the next fixed step.
  tap(a) { this.pressed.add(a); }

  /* ---- stage & flow */
  restart() {
    for (const f of this.fighters) { this.scene.remove(f.visual); f.rig.dispose(); }
    this.fighters = []; this.wave = 0; this.locked = false; this.over = false; this.cleared = false; this.score = 0; this.combo = 0;
    this.camX = 0; this.lastHit = null; this.msg = ''; this.msgT = 0;
    this.player = this.spawn(this.playerId, 'player', 1.5, 0.3);
    this.say('GET READY', 1.5);
  }
  spawn(charId, team, x, z) { const f = new Fighter(this, charId, team, x, z); this.fighters.push(f); return f; }
  nearestPlayer(f) { const p = this.player; return p && p.hp > 0 ? p : null; }
  attackers() { return this.fighters.filter(f => f.team === 'enemy' && f.state === 'attack').length; }
  say(t, sec = 2) { this.msg = t; this.msgT = sec; }
  clampToStage(f) {
    f.z = Math.max(-2.4, Math.min(2.4, f.z));
    if (f.team === 'player') f.x = Math.max(this.camX - this.halfW + 0.7, Math.min(this.camX + this.halfW - 0.7, f.x, this.stage.length + 2));
  }
  stageLogic() {
    const p = this.player, waves = this.stage.waves;
    if (this.locked) {
      const left = this.fighters.filter(f => f.team === 'enemy' && f.state !== 'dead' && f.hp > 0).length;
      if (!left) { this.locked = false; this.wave++; this.say(this.wave >= waves.length ? 'GO TO THE END' : 'GO  >>>', 2.5); }
    }
    const w = waves[this.wave];   // read after the unlock above, or a cleared wave would re-trigger
    const limit = this.locked ? w.at : (this.wave < waves.length ? waves[this.wave].at : this.stage.length);
    const want = Math.min(Math.max(this.camX, p.x), limit);
    this.camX += (want - this.camX) * Math.min(1, 4 / 60);
    if (!this.locked && w && this.camX >= w.at - 0.05) {
      this.locked = true;
      w.enemies.forEach((id, i) => this.spawn(id, 'enemy', this.camX + (i % 2 ? -1 : 1) * (this.halfW + 1 + i * 0.6), rand(-1.6, 1.8)));
    }
    if (!this.cleared && this.wave >= waves.length && p.x >= this.stage.length - 0.5) { this.cleared = true; this.over = true; this.say('STAGE CLEAR   (Enter = again)', 999); }
  }

  /* ---- combat */
  resolveHits(a, m) {
    for (const t of this.fighters) {
      if (t.team === a.team || a.hit.has(t) || !t.canBeHit()) continue;
      const dx = (t.x - a.x) * a.face, dz = t.z - a.z;
      if (m.radial) { if (Math.hypot(t.x - a.x, dz) > m.reach + t.radius) continue; }
      else if (dx < -0.15 || dx > m.reach + t.radius || Math.abs(dz) > m.depth) continue;
      if (Math.abs(t.y - a.y) > (m.height ?? 1.0)) continue;
      a.hit.add(t); this.applyHit(a, t, m);
    }
  }
  applyHit(a, t, m) {
    if (t === this.player && this.god) return;
    t.hp -= m.dmg; t.flash = 1; this.hitstop = m.hitstop ?? 0.06;
    const dir = m.radial ? sgn(t.x - a.x) : a.face;
    this.spark(t.x - dir * 0.2, t.y + t.def.height * 0.6, t.z + 0.3, m.knock ? 1.6 : 1);
    if (a.team === 'player') { this.combo++; this.comboT = 1.4; this.score += m.dmg * 10; this.lastHit = t; this.lastHitT = 3; }
    else this.lastHit = this.lastHit === t ? null : this.lastHit;
    if (t.hp <= 0) { t.hp = 0; t.knockdown(dir, (m.kb || 3) + 2); this.shake = 0.25; }
    else if (m.knock || t.y > 0) { t.knockdown(dir, m.kb || 4); this.shake = 0.2; }
    else if (t.def.armor) { /* heavy bodies shrug off light hits */ }
    else { t.face = -dir; t.setState('hurt'); t.stun = m.stun ?? 0.3; t.vx = dir * (m.kb || 1.5); t.anim('hurt', { fit: FIT.hurt, loop: false }); }
  }
  spark(x, y, z, k) {
    const mesh = new THREE.Mesh(this.sparkGeo, new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true }));
    mesh.position.set(x, y, z); mesh.scale.setScalar(k * 0.6); this.scene.add(mesh); this.sparks.push({ mesh, t: 0, k });
  }

  /* ---- per-step update */
  step(dt) {
    if (this.paused) return;
    dt *= this.timeScale;
    if (this.hitstop > 0) { this.hitstop -= dt; this.fx(dt); return; }
    this.readInput();
    for (const f of this.fighters) f.update(dt);
    this.pressed.clear();
    for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) {
      const a = this.fighters[i], b = this.fighters[j];
      if (a.team !== b.team || a.y > 0.3 || b.y > 0.3 || a.state === 'dead' || b.state === 'dead') continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
      if (d < min && d > 1e-4) { const p = (min - d) / 2; a.x -= dx / d * p; a.z -= dz / d * p; b.x += dx / d * p; b.z += dz / d * p; }
    }
    this.fighters = this.fighters.filter(f => { if (f.team === 'enemy' && f.deadT > 1.6) { this.scene.remove(f.visual); f.rig.dispose(); return false; } return true; });
    if (!this.over) {
      this.stageLogic();
      if (this.player.state === 'dead' && this.player.deadT > 0.8) { this.over = true; this.say('GAME OVER   (Enter = retry)', 999); }
    }
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.lastHitT = (this.lastHitT || 0) - dt; if (this.lastHitT <= 0) this.lastHit = null;
    this.fx(dt);
  }
  // Run the simulation by hand (tests / replays), independent of the display's frame rate.
  advance(seconds) { const n = Math.round(seconds * 60); for (let i = 0; i < n; i++) this.step(1 / 60); }
  fx(dt) {
    this.sparks = this.sparks.filter(s => {
      s.t += dt; const u = s.t / 0.18; s.mesh.scale.setScalar((0.6 + u * 1.4) * s.k); s.mesh.material.opacity = 1 - u;
      if (u >= 1) { this.scene.remove(s.mesh); s.mesh.material.dispose(); return false; } return true;
    });
    this.shake = Math.max(0, this.shake - dt);
    this.msgT -= dt;
  }

  /* ---- render & HUD */
  render() {
    const sh = this.shake * 0.3, c = this.camera;
    c.position.set(this.camX + (Math.random() - 0.5) * sh, 3.4 + (Math.random() - 0.5) * sh, 10.5);
    c.lookAt(this.camX, 1.1, 0);
    this.sun.position.set(this.camX + 4, 9, 6); this.sun.target.position.set(this.camX, 0, 0); this.sun.target.updateMatrixWorld();
    this.drawBoxes();
    this.renderer.render(this.scene, c);
    this.updateHud();
  }
  drawBoxes() {
    let n = 0;
    const put = (x, y, z, w, h, d, col) => {
      let m = this.dbgPool[n];
      if (!m) { m = this.dbgPool[n] = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ wireframe: true })); this.dbg.add(m); }
      m.material.color.setHex(col); m.position.set(x, y, z); m.scale.set(w, h, d); m.visible = true; n++;
    };
    if (this.showBoxes) for (const f of this.fighters) {
      put(f.x, f.y + f.def.height / 2, f.z, f.radius * 2, f.def.height, f.radius * 2, 0x44ff66);
      const m = f.move;
      if (f.state === 'attack' && m && f.t >= m.start && f.t <= m.start + m.active)
        put(f.x + f.face * m.reach / 2, f.y + 0.9, f.z, m.radial ? m.reach * 2 : m.reach, (m.height ?? 1) * 2, m.depth * 2, 0xff3355);
    }
    for (let i = n; i < this.dbgPool.length; i++) this.dbgPool[i].visible = false;
  }
  updateHud() {
    const h = this.hud, p = this.player; if (!h.hp) return;
    h.hp.style.width = (100 * p.hp / p.maxhp) + '%'; h.score.textContent = String(Math.round(this.score)).padStart(6, '0');
    h.combo.textContent = this.combo > 1 ? this.combo + ' HITS' : '';
    const e = this.lastHit; h.enemyBox.style.visibility = e ? 'visible' : 'hidden';
    if (e) { h.enemy.style.width = (100 * e.hp / e.maxhp) + '%'; h.enemyName.textContent = e.def.name || e.charId; }
    h.msg.textContent = this.msgT > 0 ? this.msg : '';
  }

  /* ---- swapping a character's body */
  async loadModel(source) {
    let buf;
    if (typeof source === 'string') { const r = await fetch(source); if (!r.ok) throw new Error('model: HTTP ' + r.status); buf = await r.arrayBuffer(); }
    else buf = source instanceof ArrayBuffer ? source : await source.arrayBuffer();
    const gltf = await new Promise((res, rej) => this.loader.parse(buf, '', res, rej));
    const scene = gltf.scene; scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene, true), size = box.getSize(new THREE.Vector3());
    if (!isFinite(size.y) || size.y <= 0) throw new Error('model has no visible geometry');
    // Clips are copied so we can pin the root bone in place: walking is done by the game, not by the clip.
    const clips = gltf.animations.map(c => {
      const k = c.clone();
      for (const t of k.tracks) {
        if (!t.name.endsWith('.position')) continue;
        const node = scene.getObjectByName(t.name.slice(0, -9));
        if (node && node.isBone && !(node.parent && node.parent.isBone)) for (let i = 3; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; }
      }
      return k;
    });
    return { scene, clips, names: clips.map(c => c.name), size: size.y, footY: -box.min.y };
  }
  async setCharacterModel(charId, source) {
    const def = this.chars[charId], m = await this.loadModel(source);
    m.fit = def.height / m.size;
    def.model = m; def.clipMap = { ...autoMap(m.names), ...def.clips };
    this.rebuild(charId); return m;
  }
  clearCharacterModel(charId) { const d = this.chars[charId]; d.model = null; d.clipMap = { ...d.clips }; this.rebuild(charId); }
  rebuild(charId) { for (const f of this.fighters) if (f.charId === charId) f.buildVisual(); }
  replay(charId) { for (const f of this.fighters) if (f.charId === charId && f.act) f.anim(f.act.a, f.act.o); }
}
