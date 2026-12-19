  // =========================================================
  //  SQUADRONS: 3-5 assault ships (Dart, Needle, Crescent, Trident) in a V.
  //  Sometimes they chase a target that weaves to dodge, firing twin laser bolts at it.
  //  When their time is up the target jumps to lightspeed first, and the squadron follows it in.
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
  // ---- your lasers against the ships (Dan, 2026-12-10): 3 hits and a ship breaks apart, its polygons flying off.
  // Ships only (never a whale). One trigger pull fires two bolts: they count as one hit. Life comes later: SHIP_HITS for now.
  const SHIP_HITS = 3,
    HIT_R = 1.3; // HIT_R x the ship's scale: the same reach the squadrons' bolts use
  const DEBRIS_MAX = 140,
    DEBRIS_HOLD = [3, 5],
    DEBRIS_FADE = 1; // pieces per ship at most; each flies 3-5 s (Dan, 2026-12-10), then shrinks away in 1 s
  const debris = [];
  let kills = 0;
  const hitW = new THREE.Vector3(),
    hitA = new THREE.Vector3(),
    hitB = new THREE.Vector3(),
    hitInv = new THREE.Matrix4();
  function boltHitsShip(b, dt) {
    // the bolt's path this frame, against every ship still flying
    b.g.getWorldPosition(hitB);
    hitA.copy(b.v).multiplyScalar(-dt).add(hitB);
    for (const sh of ships) {
      if (sh.phase === 'jump' || sh.phase === 'gone' || sh.hitBy === b.shot) continue;
      sh.g.getWorldPosition(hitW);
      const ab = hitB.clone().sub(hitA),
        t = Math.max(0, Math.min(1, hitW.clone().sub(hitA).dot(ab) / Math.max(1e-9, ab.lengthSq())));
      const near = hitA.clone().addScaledVector(ab, t);
      if (near.distanceTo(hitW) < HIT_R * sh.g.scale.x) {
        sh.hitBy = b.shot;
        sh.hits = (sh.hits || 0) + 1;
        hitInv.copy(shipLayer.matrixWorld).invert();
        hitSpark(near.applyMatrix4(hitInv), 0.9 * sh.g.scale.x);
        if (sh.hits >= SHIP_HITS) explodeShip(sh);
        return true;
      }
    }
    return false;
  }
  // Every triangle of the ship's meshes, in space's frame, grouped into up to DEBRIS_MAX pieces; all the pieces are one
  // geometry and one fading material (one draw, nothing shared with the living ships is touched).
  function explodeShip(sh) {
    const g = sh.g;
    g.updateMatrixWorld(true);
    shipLayer.updateMatrixWorld(true);
    hitInv.copy(shipLayer.matrixWorld).invert();
    const tris = [];
    g.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const m = new THREE.Matrix4().multiplyMatrices(hitInv, o.matrixWorld);
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        p = geo.attributes.position;
      const col = ((Array.isArray(o.material) ? o.material[0] : o.material) || {}).color || new THREE.Color(0xffffff);
      for (let i = 0; i + 2 < p.count; i += 3)
        tris.push({ o, col, v: [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, i + k).applyMatrix4(m)) });
      if (geo !== o.geometry) geo.dispose();
    });
    const centre = g.position.clone(),
      s = g.scale.x;
    const vel = sh.vel && sh.squad ? sh.vel.clone() : sh.dir.clone().multiplyScalar(sh.speed || 0);
    const per = Math.max(1, Math.ceil(tris.length / DEBRIS_MAX)),
      pieces = [];
    for (let i = 0; i < tris.length; ) {
      // neighbouring triangles of the same part stay together
      const part = [tris[i++]];
      while (part.length < per && i < tris.length && tris[i].o === part[0].o) part.push(tris[i++]);
      const c = new THREE.Vector3();
      part.forEach(t => t.v.forEach(v => c.add(v)));
      c.divideScalar(part.length * 3);
      const out = c.clone().sub(centre);
      if (out.lengthSq() < 1e-6) out.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      out.normalize();
      pieces.push({
        part,
        c,
        local: part.flatMap(t => t.v.map(v => v.clone().sub(c))),
        v: out
          .multiplyScalar((1.5 + Math.random() * 3.5) * s)
          .add(vel.clone().multiplyScalar(0.6))
          .add(
            new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.2 * s)
          ),
        axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        spin: 2 + Math.random() * 7,
        q: new THREE.Quaternion(),
        end: DEBRIS_HOLD[0] + Math.random() * (DEBRIS_HOLD[1] - DEBRIS_HOLD[0]),
        f: 1
      });
    }
    const n = pieces.reduce((a, pc) => a + pc.local.length, 0),
      pos = new Float32Array(n * 3),
      cols = new Float32Array(n * 3);
    let k = 0;
    pieces.forEach(pc =>
      pc.part.forEach(t =>
        t.v.forEach(() => {
          cols.set([t.col.r, t.col.g, t.col.b], k * 3);
          k++;
        })
      )
    );
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      metalness: 0.35,
      roughness: 0.55,
      transparent: true,
      side: THREE.DoubleSide,
      emissive: 0xff7a2a,
      emissiveIntensity: 0.9
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    shipLayer.add(mesh); // a child of shipLayer: a warp leaves it behind with the rest
    const fx = { mesh, pieces, t: 0 };
    placeDebris(fx);
    debris.push(fx);
    hitSpark(centre, 5 * s, 0.6);
    hitSpark(centre, 2.2 * s, 0.25); // the blast: a wide slow glow and a quick hot core
    sh.phase = 'gone';
    sh.squad = null;
    kills++;
    disposeShip(g);
    ships.splice(ships.indexOf(sh), 1);
    try {
      window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(40);
    } catch (e) {}
  }
  const dbV = new THREE.Vector3();
  function placeDebris(fx) {
    // each piece: its centre drifts, the piece turns about it
    const a = fx.mesh.geometry.attributes.position;
    let k = 0;
    fx.pieces.forEach(pc =>
      pc.local.forEach(v => {
        dbV.copy(v).multiplyScalar(pc.f).applyQuaternion(pc.q).add(pc.c);
        a.setXYZ(k++, dbV.x, dbV.y, dbV.z);
      })
    );
    a.needsUpdate = true;
  }
  const dbQ = new THREE.Quaternion();
  function updateDebris(dt) {
    for (let i = debris.length - 1; i >= 0; i--) {
      const fx = debris[i];
      fx.t += dt;
      fx.pieces.forEach(pc => {
        pc.f = Math.max(0, Math.min(1, 1 - (fx.t - pc.end) / DEBRIS_FADE));
        pc.c.addScaledVector(pc.v, dt);
        pc.v.multiplyScalar(Math.max(0, 1 - 0.35 * dt));
        pc.q.premultiply(dbQ.setFromAxisAngle(pc.axis, pc.spin * dt));
      });
      placeDebris(fx);
      fx.mesh.material.emissiveIntensity = 0.9 * Math.max(0, 1 - fx.t / 0.5); // glowing hot, then cooling
      if (fx.pieces.every(pc => pc.f <= 0)) {
        shipLayer.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        debris.splice(i, 1);
      }
    }
  }
  // test hook: a ship on the view's line, d ahead, still (so a test can shoot it)
  window.__shipAhead = (d = 30) => {
    const g = SHIP_MODELS[0]();
    g.scale.setScalar(1);
    const at = camera.position.clone().add(new THREE.Vector3(0, 0, -d)),
      qI = spaceRig.quaternion.clone().invert();
    at.sub(spaceRig.position).applyQuaternion(qI);
    shipLayer.updateMatrixWorld(true);
    g.position.copy(at.applyMatrix4(new THREE.Matrix4().copy(shipLayer.matrix).invert()));
    const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(qI);
    g.quaternion.setFromUnitVectors(FWD, dir);
    shipLayer.add(g);
    ships.push({ g, dir, speed: 0, life: 600, age: 0, bank: 0, base: g.quaternion.clone(), wob: 0, test: true });
    return ships.length;
  };
  window.__clearTestShips = () => {
    for (let i = ships.length - 1; i >= 0; i--)
      if (ships[i].test) {
        disposeShip(ships[i].g);
        ships.splice(i, 1);
      }
  };
  window.__shipsDebug = () => ({
    ships: ships.length,
    test: ships.filter(sh => sh.test).map(sh => sh.hits || 0),
    testDist: ships
      .filter(sh => sh.test)
      .map(sh => sh.g.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position)),
    kills,
    debris: debris.length,
    left: debris.map(fx => fx.pieces.filter(pc => pc.f > 0).length),
    spread: debris.map(fx => Math.max(...fx.pieces.map(pc => pc.c.distanceTo(fx.pieces[0].c))))
  });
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
