  // =========================================================
  //  SQUADRONS: 3-5 assault ships (Dart, Needle, Crescent, Trident) in a V.
  //  Sometimes they chase a target that weaves to dodge, firing twin laser bolts at it.
  //  When their time is up the target jumps to lightspeed first, and the squadron follows it in.
  //  Used by other files: squad, bolts, spawnSquad, fireBolt, hitSpark, updateSquad
  // =========================================================
  const ASSAULT = [0, 3, 4, 7]; // indexes in SHIP_MODELS: dart, needle, trident, crescent
  const CIVIL = [1, 2, 5, 6]; // hauler, manta, shuttle, ringer
  var squad = null;
  const bolts = [],
    hitFx = [];
  const boltGeo = new THREE.BoxGeometry(0.05, 0.05, 1.4);
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0x7dff9a,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const boltGlowMat = new THREE.MeshBasicMaterial({
    color: 0x2bff6a,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hitTex = pointTexture('255,190,110');
  function spawnSquad(chase, route) {
    if (chase === undefined) chase = Math.random() < 0.6;
    const n = 3 + Math.floor(Math.random() * 3);
    const cz = camera.position.z;
    route = route || (Math.random() < 0.25 ? 'by' : Math.random() < 0.33 ? 'head' : 'cross'); // from behind, head-on, or any angle
    let start, dirC, speed;
    if (route === 'by') {
      // comes from behind us and races ahead (the target first)
      const sx = Math.random() < 0.5 ? 1 : -1,
        sy = Math.random() < 0.6 ? 1 : -1;
      start = new THREE.Vector3(sx * (1.2 + Math.random() * 1.5), sy * (1.0 + Math.random() * 1.2), cz + 8);
      dirC = new THREE.Vector3(-sx * 0.05, -sy * 0.04, -1).normalize();
      speed = 14 + Math.random() * 6;
    } else if (route === 'head') {
      // comes at us from far ahead and streaks past
      const sx = Math.random() < 0.5 ? 1 : -1,
        sy = Math.random() < 0.6 ? 1 : -1;
      start = new THREE.Vector3(
        sx * (1.5 + Math.random() * 2),
        sy * (1.2 + Math.random() * 1.5),
        cz - 110 - Math.random() * 40
      );
      dirC = new THREE.Vector3(sx * 0.01, sy * 0.008, 1).normalize();
      speed = 13 + Math.random() * 6;
    } else {
      // crosses the view from any side, at any angle (down, up, diagonal, away...)
      const depth = 22 + Math.random() * 35;
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const a = Math.random() * Math.PI * 2;
      dirC = new THREE.Vector3(Math.cos(a), Math.sin(a), (Math.random() - 0.6) * 0.9).normalize();
      speed = 5 + Math.random() * 3;
      const centre = new THREE.Vector3(
        (Math.random() - 0.5) * tanH * depth * camera.aspect,
        (Math.random() - 0.5) * tanH * depth * 0.8,
        cz - depth
      );
      start = centre.addScaledVector(dirC, -speed * 4); // reaches the middle of the view after ~4 s
    }
    qInv.copy(spaceRig.quaternion).invert();
    start.sub(spaceRig.position).applyQuaternion(qInv);
    const dir = dirC.applyQuaternion(qInv);
    const U = new THREE.Vector3(1, 0, 0).applyQuaternion(qInv),
      V0 = new THREE.Vector3(0, 1, 0).applyQuaternion(qInv);
    U.addScaledVector(dir, -U.dot(dir)).normalize();
    const V = new THREE.Vector3().crossVectors(dir, U).normalize();
    if (V.dot(V0) < 0) V.negate();
    const sq = {
      start,
      dir,
      U,
      V,
      speed,
      t: 0,
      life: 12 + Math.random() * 10,
      chase,
      lag: chase ? 0.55 + Math.random() * 0.25 : 0,
      ph1: Math.random() * 6,
      ph2: Math.random() * 6,
      members: [],
      target: null,
      released: false
    };
    const addShip = (g, role, off) => {
      g.scale.setScalar(0.9);
      shipLayer.add(g);
      const sh = {
        g,
        dir: dir.clone(),
        speed,
        life: Infinity,
        age: 0,
        bank: 0,
        base: g.quaternion.clone(),
        wob: Math.random() * 6,
        squad: sq,
        role,
        off,
        prev: null,
        fireIn: 1 + Math.random()
      };
      ships.push(sh);
      return sh;
    };
    const lead = ASSAULT[Math.floor(Math.random() * ASSAULT.length)];
    for (let i = 0; i < n; i++) {
      // V formation: leader in front, wingmen fanning back
      const k = Math.ceil(i / 2),
        side = i === 0 ? 0 : i % 2 ? 1 : -1;
      const model = lead; // a squadron is all the same ship
      sq.members.push(
        addShip(SHIP_MODELS[model](), 'wing', new THREE.Vector3(side * k * 2.1, (Math.random() - 0.5) * 0.5, -k * 2.4))
      );
    }
    if (chase) {
      const pool = Math.random() < 0.5 ? CIVIL : ASSAULT.filter(m => m !== lead);
      sq.target = addShip(SHIP_MODELS[pool[Math.floor(Math.random() * pool.length)]](), 'target', new THREE.Vector3());
    }
    squad = sq;
    updateSquad(0);
  }
  // where the flight path is at time t; amp = how hard it weaves
  const sqP = new THREE.Vector3();
  function squadPath(sq, t, amp, out) {
    out
      .copy(sq.start)
      .addScaledVector(sq.dir, sq.speed * t)
      .addScaledVector(sq.U, Math.sin(t * 1.1 + sq.ph1) * amp)
      .addScaledVector(sq.V, Math.sin(t * 1.7 + sq.ph2) * amp * 0.6);
    return out;
  }
  const sqVel = new THREE.Vector3(),
    sqTmp = new THREE.Vector3(),
    boltDir = new THREE.Vector3();
  function placeSquadShip(sq, sh, pos, dt) {
    if (sh.prev && dt > 0) {
      sqVel.copy(pos).sub(sh.prev);
      sh.vel = (sh.vel || new THREE.Vector3()).copy(sqVel).divideScalar(dt);
      if (sqVel.lengthSq() > 1e-8) {
        sqVel.normalize();
        sh.dir.copy(sqVel);
        sh.base.setFromUnitVectors(FWD, sqVel);
        // bank into turns: lateral velocity along U
        const lat = sqVel.dot(sq.U);
        sh.bank += (-lat * 6 - sh.bank) * Math.min(1, dt * 4);
      }
    }
    sh.prev = (sh.prev || new THREE.Vector3()).copy(pos);
    sh.g.position.copy(pos);
  }
  // spread: a squadron's aim wobbles a little; yours does not. layer: where the bolts fly (space, or your view: aimLayer)
  function fireBolt(from, to, shooterScale, shooterVel, spread = 0.06, layer = shipLayer, shot = 0) {
    boltDir
      .copy(to)
      .sub(from)
      .normalize()
      .add(sqTmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(spread))
      .normalize();
    const aim = from.clone().addScaledVector(boltDir, from.distanceTo(to)); // where both bolts meet (the target, wobble included)
    const wing = sqTmp.set(1, 0, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(FWD, boltDir)).clone();
    [-0.25, 0.25].forEach(side => {
      // twin bolts from both wings, each aimed at the same point
      const g = new THREE.Group();
      const core = new THREE.Mesh(boltGeo, boltMat),
        glowM = new THREE.Mesh(boltGeo, boltGlowMat);
      glowM.scale.set(4, 4, 1.1);
      g.add(core, glowM);
      g.position.copy(from).addScaledVector(wing, side * shooterScale);
      const dir = aim.clone().sub(g.position).normalize();
      g.quaternion.setFromUnitVectors(FWD, dir);
      g.scale.setScalar(shooterScale);
      layer.add(g);
      bolts.push({ g, v: dir.multiplyScalar(70).add(shooterVel || new THREE.Vector3()), life: 0.9, shot }); // shot: yours (both bolts of one pull share it)
    });
  }
  function hitSpark(pos, size, dur = 0.35) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: hitTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    sp.position.copy(pos);
    sp.scale.set(size, size, 1);
    shipLayer.add(sp);
    hitFx.push({ sp, t: 0, dur, size });
  }
  // ---- the squadron, every frame: bolts in flight (yours too: they hit ships, 151-lasers), then its ships and target ----
  function updateSquad(dt) {
    // bolts in flight
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.life -= dt;
      b.g.position.addScaledVector(b.v, dt);
      const tgt = squad && squad.target && !squad.target.phase ? squad.target : null;
      if (b.shot && b.life > 0 && boltHitsShip(b, dt)) b.life = 0;
      if (tgt && b.g.parent === shipLayer && b.g.position.distanceTo(tgt.g.position) < 1.3 * tgt.g.scale.x) {
        hitSpark(b.g.position, 1.4);
        b.life = 0;
      }
      if (b.life <= 0) {
        b.g.parent && b.g.parent.remove(b.g);
        bolts.splice(i, 1);
      }
    }
    for (let i = hitFx.length - 1; i >= 0; i--) {
      const h = hitFx[i];
      h.t += dt;
      const k = h.t / h.dur;
      const z = h.size * (0.6 + 1.2 * k);
      h.sp.scale.set(z, z, 1);
      h.sp.material.opacity = 1 - k;
      if (k >= 1) {
        shipLayer.remove(h.sp);
        h.sp.material.dispose();
        hitFx.splice(i, 1);
      }
    }
    const sq = squad;
    if (!sq) return;
    sq.t += dt;
    const flying = sq.members.concat(sq.target ? [sq.target] : []).filter(sh => !sh.phase && ships.includes(sh));
    if (!flying.length && !bolts.length) {
      squad = null;
      return;
    }
    if (sq.target && sq.target.squad) placeSquadShip(sq, sq.target, squadPath(sq, sq.t, 2.2, sqP), dt);
    sq.members.forEach(sh => {
      if (sh.phase || !sh.squad) return; // released: it flies on by itself now
      squadPath(sq, sq.t - sq.lag, sq.chase ? 1.6 : 0.25, sqP)
        .addScaledVector(sq.U, sh.off.x)
        .addScaledVector(sq.V, sh.off.y)
        .addScaledVector(sq.dir, sh.off.z);
      placeSquadShip(sq, sh, sqP, dt);
      // firing: short twin bursts at the target while it's ahead
      if (sq.chase && sq.target && !sq.target.phase && sq.t > 0.5) {
        sh.fireIn -= dt;
        if (sh.fireIn <= 0) {
          sqTmp.copy(sq.target.g.position).sub(sh.g.position);
          if (sqTmp.dot(sh.dir) > 0 && sqTmp.length() < 40) {
            const lead = sqTmp.length() / 70; // bolt flight time
            const aim = sq.target.g.position.clone(); // bolts carry the shooter's speed, so lead by the difference
            if (sq.target.vel) aim.addScaledVector(sq.target.vel, lead);
            if (sh.vel) aim.addScaledVector(sh.vel, -lead);
            fireBolt(
              sh.g.position.clone().addScaledVector(sh.dir, 0.8 * sh.g.scale.x),
              aim,
              sh.g.scale.x,
              sh.vel && sh.vel.clone()
            );
          }
          sh.fireIn = Math.random() < 0.35 ? 0.12 : 0.45 + Math.random() * 0.9; // sometimes a quick double shot
        }
      }
    });
    // time's up: the target jumps first, the squadron follows it into lightspeed
    if (!sq.released && sq.t >= sq.life) {
      sq.released = true;
      const order = (sq.target ? [sq.target] : []).concat(sq.members);
      order.forEach((sh, i) => {
        if (!sh.phase) {
          sh.squad = null;
          sh.life = sh.age + (sq.target ? 0.35 : 0) * Math.min(i, 1) + i * 0.12;
        }
      });
    }
  }
