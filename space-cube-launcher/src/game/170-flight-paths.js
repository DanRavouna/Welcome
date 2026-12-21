  // =========================================================
  //  FLIGHT PATHS: every ship (and each squadron as a whole) looks 3 s ahead along its line,
  //  checks it against where the whale and the other ships will be, and bends its line around them.
  //  The whale is too big to dodge anything: everyone else goes around it.
  //  Debug > Ships > Show paths draws those lines.
  //  Used by other files: showPaths, togglePaths, updateShips, startInEmptySky, updateHud
  // =========================================================
  let nextShipIn = 2; // seconds until the next passing ship (counted down in updateShips)
  const AV_T = 3,
    AV_STEP = 0.2,
    WHALE_R = 1.5 * WHALE_SCALE,
    WHALE_HALF = 2.4 * WHALE_SCALE;
  const avA = new THREE.Vector3(),
    avB = new THREE.Vector3(),
    avC = new THREE.Vector3(),
    avPush = new THREE.Vector3(),
    avTmp = new THREE.Vector3();
  function moverList() {
    const L = [];
    if (whale)
      L.push({
        kind: 'whale',
        pos: whale.g.position,
        vel: whale.dir.clone().multiplyScalar(whale.speed),
        r: WHALE_R,
        axis: whale.dir,
        half: WHALE_HALF
      });
    ships.forEach(sh => {
      if (sh.phase === 'jump' || sh.squad) return; // squadron members move as one formation (below)
      L.push({
        kind: 'ship',
        sh,
        pos: sh.g.position,
        vel: sh.dir.clone().multiplyScalar(sh.phase === 'charge' ? sh.speed * 0.3 : sh.speed),
        r: 1.5 * sh.g.scale.x
      });
    });
    const sq = squad;
    if (sq && !sq.released) {
      const mem = sq.members
        .concat(sq.target ? [sq.target] : [])
        .filter(sh => sh.squad && !sh.phase && ships.includes(sh));
      if (mem.length) {
        const c = new THREE.Vector3();
        mem.forEach(sh => c.add(sh.g.position));
        c.divideScalar(mem.length);
        let r = 0;
        mem.forEach(sh => (r = Math.max(r, sh.g.position.distanceTo(c))));
        sq.avV = sq.avV || new THREE.Vector3();
        L.push({ kind: 'squad', sq, pos: c, vel: sq.dir.clone().multiplyScalar(sq.speed).add(sq.avV), r: r + 1.5 });
      }
    }
    return L;
  }
  function moverAt(m, t, near, out) {
    // where mover m will be at time t (closest point of the whale's body to `near`)
    out.copy(m.pos).addScaledVector(m.vel, t);
    if (m.axis)
      out.addScaledVector(m.axis, THREE.MathUtils.clamp(avTmp.copy(near).sub(out).dot(m.axis), -m.half, m.half));
    return out;
  }
  function steerAway(a, L) {
    avPush.set(0, 0, 0);
    const v2 = Math.max(a.vel.lengthSq(), 1e-6);
    for (const b of L) {
      if (b === a) continue;
      const T = b.kind === 'whale' ? 6 : AV_T; // the whale is huge: start going round it sooner
      for (let t = 0; t <= T; t += AV_STEP) {
        avA.copy(a.pos).addScaledVector(a.vel, t);
        moverAt(b, t, avA, avB);
        avC.copy(avA).sub(avB);
        const d = avC.length(),
          need = a.r + b.r + 0.8;
        if (d >= need) continue;
        avC.addScaledVector(a.vel, -avC.dot(a.vel) / v2); // only sideways: it keeps flying, just bends its line
        if (avC.lengthSq() < 1e-6)
          avC
            .set(0, 1, 0)
            .applyQuaternion(spaceRig.quaternion.clone().invert())
            .addScaledVector(a.vel, -avC.dot(a.vel) / v2);
        avPush.addScaledVector(avC.normalize(), (1 - d / need) * (1 - (0.6 * t) / T) * (b.kind === 'whale' ? 3 : 1));
        break; // the first conflict with this one is what matters
      }
    }
    return avPush;
  }
  let showPaths = false;
  // Settings > debug: show or hide the planned paths
  function togglePaths() {
    showPaths = !showPaths;
  }
  const pathLines = [];
  function updateAvoid(dt) {
    if (window.__noAvoid) return;
    const L = moverList();
    L.forEach(a => {
      if (a.kind === 'whale') return;
      const push = steerAway(a, L);
      if (a.kind === 'ship') {
        const sh = a.sh;
        if (sh.phase || push.lengthSq() < 1e-8) return;
        const before = sh.dir.clone();
        sh.dir.addScaledVector(push, dt * 2.2).normalize();
        sh.base.setFromUnitVectors(FWD, sh.dir);
        const turn = avTmp
          .crossVectors(before, sh.dir)
          .dot(new THREE.Vector3(0, 0, 1).applyQuaternion(spaceRig.quaternion.clone().invert()));
        sh.bank += (THREE.MathUtils.clamp((-turn / Math.max(dt, 1e-3)) * 2, -0.7, 0.7) - sh.bank) * Math.min(1, dt * 3); // lean into the swerve
      } else if (a.kind === 'squad') {
        const sq = a.sq;
        sq.avV.addScaledVector(push, dt * sq.speed * 0.9);
        sq.avV.multiplyScalar(Math.exp(-1.2 * dt));
        sq.start.addScaledVector(sq.avV, dt); // the whole formation's line shifts; the ships turn with it
      }
    });
    // debug: draw each line, 4 s ahead
    pathLines.forEach(l => (l.visible = false));
    if (!showPaths) return;
    L.forEach((m, i) => {
      let ln = pathLines[i];
      if (!ln) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(21 * 3), 3));
        ln = new THREE.Line(g, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }));
        ln.userData.pathLine = true;
        ln.frustumCulled = false;
        shipLayer.add(ln);
        pathLines.push(ln);
      }
      ln.visible = true;
      ln.material.color.set(m.kind === 'whale' ? 0xffa05a : m.kind === 'squad' ? 0x7dff9a : 0x7fe6ff);
      const arr = ln.geometry.attributes.position.array;
      for (let k = 0; k <= 20; k++) {
        avA.copy(m.pos).addScaledVector(m.vel, k * 0.2);
        arr.set([avA.x, avA.y, avA.z], k * 3);
      }
      ln.geometry.attributes.position.needsUpdate = true;
    });
  }
  function updateShips(dt) {
    leaveBehind(dt);
    updateWhale(dt);
    updateSquad(dt);
    updateDebris(dt);
    updateAvoid(dt);
    nextShipIn -= dt * (cruising() ? Math.sqrt(warp) : 1); // driving, you pass ships faster, so more come
    if (warping()) nextShipIn = Math.max(nextShipIn, 1.5); // nothing arrives mid-warp, and not right as we stop
    if (nextShipIn <= 0 && ships.length < 9) {
      spawnShip();
      nextShipIn = 2 + Math.random() * 4;
    } // avg every 4 s; up to 9 at once now that they stay 10-30 s
    flyShips(dt);
    updateJumpFx(dt);
  }
  // every ship, every frame: it cruises; when its time is up it charges (slows, engines swell, a shiver), then jumps to
  // lightspeed (stretching away, leaving a streak); all the while it banks a little, like it is piloted
  function flyShips(dt) {
    for (let i = ships.length - 1; i >= 0; i--) {
      const sh = ships[i];
      sh.age += dt;
      const phase = sh.phase || 'cruise';
      if (phase === 'cruise') {
        if (!sh.squad) sh.g.position.addScaledVector(sh.dir, sh.speed * dt);
        if (sh.age > sh.life) {
          sh.phase = 'charge';
          sh.ct = 0;
          sh.glows = [];
          sh.g.traverse(o => {
            if (o.isSprite) sh.glows.push([o, o.scale.x]);
          });
          // the jump heads into the distance (away from you), so its flash shows up where the ship vanished
          const away = sh.g.position.clone().normalize(); // you sit at the centre of space's frame
          sh.jdir = away.multiplyScalar(1).addScaledVector(sh.dir, 0.45).normalize();
          sh.base0 = sh.base.clone();
          sh.baseJ = new THREE.Quaternion().setFromUnitVectors(FWD, sh.jdir);
        }
      } else if (phase === 'charge') {
        // slows down, engines swell, a little shiver
        sh.ct += dt;
        const c = Math.min(1, sh.ct / CHARGE_S);
        sh.g.position.addScaledVector(sh.dir, sh.speed * (1 - 0.8 * c) * dt);
        sh.glows.forEach(([o, s0]) => {
          const k = s0 * (1 + 2.5 * c * c);
          o.scale.set(k, k, 1);
        });
        sh.base.copy(sh.base0).slerp(sh.baseJ, c * c * (3 - 2 * c)); // swings its nose round to the jump line
        sh.g.position.x += (Math.random() - 0.5) * 0.02 * c * sh.g.scale.x;
        if (c >= 1) startJump(sh);
      } else if (phase === 'jump') {
        // blasts away, stretching, leaving a streak
        sh.jt += dt;
        const j = Math.min(1, sh.jt / JUMP_S),
          d = JUMP_DIST * j * j;
        sh.g.position.copy(sh.from).addScaledVector(sh.jdir, d);
        sh.g.scale.z = sh.g.scale.x * (1 + 4 * j);
        placeTrail(sh, sh.from, sh.g.position);
        if (j >= 1) {
          const end = sh.g.position.clone();
          sparkleAt(end, 4 + end.length() * 0.075);
          jumpFx.push({
            kind: 'trail',
            meshes: sh.trail,
            from: sh.from.clone(),
            to: end,
            dir: sh.dir,
            w: sh.g.scale.x,
            t: 0,
            dur: 0.9
          });
          disposeShip(sh.g);
          ships.splice(i, 1);
          continue;
        }
      }
      // gentle banking roll so they feel piloted
      shipTmp.set(0, 0, 1);
      sh.g.quaternion
        .copy(sh.base)
        .multiply(new THREE.Quaternion().setFromAxisAngle(shipTmp, sh.bank + Math.sin(sh.age * 0.8 + sh.wob) * 0.15));
    }
  }
  // what a lightspeed jump leaves: the streak (it thins and fades, its tail catching up) and the sparkle (a quick swell,
  // specks drifting out and twinkling away)
  function updateJumpFx(dt) {
    for (let i = jumpFx.length - 1; i >= 0; i--) {
      const fx = jumpFx[i];
      fx.t += dt;
      const k = Math.min(1, fx.t / fx.dur),
        fade = 1 - k * k * (3 - 2 * k);
      if (fx.kind === 'trail') {
        // the streak thins and fades, its tail catching up
        const from = fx.from.clone().lerp(fx.to, k * k);
        fx.meshes.forEach((m, n) => {
          m.position.copy(from).add(fx.to).multiplyScalar(0.5);
          m.scale.z = Math.max(0.001, from.distanceTo(fx.to));
          m.scale.x = m.scale.y = 0.05 * fx.w * (n ? 5 : 1) * (0.4 + 0.6 * fade);
          m.material.opacity = (n ? 0.25 : 0.9) * fade;
        });
        if (k >= 1) {
          fx.meshes.forEach(m => {
            shipLayer.remove(m);
            m.material.dispose();
          });
          jumpFx.splice(i, 1);
        }
      } else {
        // sparkle: quick swell, specks drift out and twinkle away
        const pop = Math.min(1, fx.t / 0.1),
          flash = pop * Math.max(0, 1 - fx.t / 0.5); // bright burst for the first half-second
        const cs = fx.size * (0.4 + 0.9 * pop) * (1 - 0.5 * k);
        fx.core.scale.set(cs, cs, 1);
        fx.core.material.opacity = fade;
        fx.core2.material.opacity = flash;
        fx.flareH.scale.set(fx.size * 3.2 * (0.3 + 0.7 * pop) * (1 - 0.6 * k), fx.size * 0.12, 1);
        fx.flareH.material.opacity = fade;
        fx.flareV.scale.set(fx.size * 0.12, fx.size * 2.2 * (0.3 + 0.7 * pop) * (1 - 0.6 * k), 1);
        fx.flareV.material.opacity = fade;

        fx.specks.forEach(({ sp, v }, n) => {
          sp.position.copy(v).multiplyScalar(k);
          sp.material.opacity = fade * (0.6 + 0.4 * Math.sin(fx.t * 30 + n * 2.1));
        });
        if (k >= 1) {
          shipLayer.remove(fx.g);
          fx.g.traverse(o => {
            if (o.material) o.material.dispose();
          });
          jumpFx.splice(i, 1);
        }
      }
    }
  }

  // ---- Start looking at an empty patch of sky ----
  // Test ~4000 evenly spread directions and pick the one farthest from every
  // planet, moon and the star (a ringed planet counts with its rings). Then turn space so
  // that direction is straight ahead. Bodies drift into view later as space turns.
  function startInEmptySky() {
    spaceRig.updateMatrixWorld(true);
    syncSysRig();
    const bodies = [...HUD_TARGETS, ...LOCAL.map(o => ({ dirRig: o.dirLocal })), { dirRig: BODY.starDir }].map(t => {
      if (t.dirRig) return { dir: t.dirRig.clone().normalize(), extra: 0 };
      const w = new THREE.Vector3();
      t.obj.getWorldPosition(w);
      const local = spaceRig.worldToLocal(w.clone()); // rig space (camera at origin)
      const extra = t.obj === BODY.group && BODY.q.rings ? THREE.MathUtils.degToRad(6) : 0; // ring span
      return { dir: local.normalize(), extra };
    });
    const N = 4000,
      golden = Math.PI * (3 - Math.sqrt(5));
    let best = null,
      bestScore = -1;
    const d = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2,
        r = Math.sqrt(1 - y * y),
        th = golden * i;
      d.set(Math.cos(th) * r, y, Math.sin(th) * r);
      let score = Infinity;
      for (const b of bodies) score = Math.min(score, d.angleTo(b.dir) - b.extra);
      if (score > bestScore) {
        bestScore = score;
        best = d.clone();
      }
    }
    spaceRig.quaternion.setFromUnitVectors(best, new THREE.Vector3(0, 0, -1));
  }
  // re-measure once the font has loaded so the underline matches the word exactly
  const remeasure = () => {
    HUD_TARGETS.forEach(t => (t.w = tagW(t.name, t.minor)));
    DLABELS.forEach(L => (L.w = tagW(L.text.textContent, true)));
  };
  remeasure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

  const hp = new THREE.Vector3(),
    camFwd = new THREE.Vector3();
  const hudOcc = new THREE.Vector3();
  function updateHud(fade) {
    hudEl.style.opacity = fade;
    if (fade < 0.02) return;
    if (deepJump && deepJump.swapped) {
      HUD_TARGETS.forEach(t => (t.g.style.display = 'none'));
      return;
    } // arriving: the scene is still rushing in
    const W = innerWidth,
      H = innerHeight;
    const pxPerRad = H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.getWorldDirection(camFwd);
    HUD_TARGETS.forEach(t => {
      t.obj.getWorldPosition(hp);
      const toObj = hp.clone().sub(camera.position),
        dist = toObj.length();
      hp.project(camera);
      const x = ((hp.x + 1) / 2) * W,
        y = ((1 - hp.y) / 2) * H;
      if (toObj.dot(camFwd) <= 0) {
        t.g.style.display = 'none';
        return;
      } // behind you
      if (
        NAV.some(n => {
          // hidden behind a nearer planet or moon
          if (n.t === t) return false;
          n.t.obj.getWorldPosition(hudOcc);
          const dn = hudOcc.distanceTo(camera.position);
          if (dn >= dist) return false;
          return toObj.angleTo(hudOcc.sub(camera.position)) < Math.asin(Math.min(1, n.bodyR / dn));
        })
      ) {
        t.g.style.display = 'none';
        return;
      }
      const rPx = t.rKm ? Math.max(((t.rKm * k) / dist) * pxPerRad, 3) : 4;
      const b = tagBox(t, x, y, rPx);
      // hide only once the WHOLE tag (object, line and name) has left the screen,
      // so it slides off the edge together with its object instead of popping away
      const l = Math.min(x - 8, b.x2),
        r = Math.max(x + 8, b.x2),
        top = Math.min(y - 8, b.y1 - 16),
        bot = Math.max(y + 8, b.y1 + 3);
      if (r < 0 || l > W || bot < 0 || top > H) {
        t.g.style.display = 'none';
        return;
      }
      t.g.style.display = '';
      drawTag(t, x, y, rPx, b, t.rKm && rPx > 6 ? 0 : t.minor ? 4 : 6); // small target ring on point-like bodies
    });
  }
