  // =========================================================
  //  FLIGHTS: tap the planet you're at or one of its moons (or its label) to lock on, tap again to go there.
  //  The ship turns to face it, warps across, and parks with it lit in front of you.
  //  You stay there (remembered across restarts).
  //  Used by other files: shipPos, nav, navOffset, NAV, navLocal, navLock, travel, navWarp, sysNear, saveNav,
  //    resetFlights, cancelLock, navTap, engage, routeTex, updateRoute, qFace, faceQuat, worldFov, setMotion,
  //    restMotion, camMove, navUpdate, showFacts, hideFacts, navHud, occluders, occMat, nearOcc, occDir,
  //    updateOccluders, streaks, updateStreaks, veilScene, veilCam, veilMat
  // =========================================================
  const shipPos = new THREE.Vector3(); // where the ship is, in the frame of the planet's system (0 = where you arrived)
  const nav = { target: null }; // name of the body we're parked at (null = the original spot)
  const navOffset = new THREE.Vector3(); // ship position relative to that body (moons start at random spots each launch)
  let NAV = []; // flight targets: the planet you're at and its moons (filled by buildBody)
  const navTmp = new THREE.Vector3(),
    navTmp2 = new THREE.Vector3();
  function navLocal(n, out) {
    // a body's centre in the system frame
    n.t.obj.getWorldPosition(out);
    return sysWorld.worldToLocal(out);
  }
  let navLock = null,
    lockT = 0,
    travel = null,
    navWarp = 1,
    sysNear = 0.1,
    factsT = -1,
    factsFor = null;
  function saveNav() {
    deep.nav = nav.target ? { target: nav.target, offset: navOffset.toArray() } : null;
    deep.q = spaceRig.quaternion.toArray();
    window.CAT.save();
  }

  // ---- lock-on reticle (Star Fox style corner brackets) ----
  const lockG = document.createElementNS(SVGNS, 'g');
  lockG.setAttribute('class', 'lock');
  lockG.style.display = 'none';
  const lockCorners = [0, 1, 2, 3].map(() => {
    const pth = document.createElementNS(SVGNS, 'path');
    lockG.append(pth);
    return pth;
  });
  const lockName = document.createElementNS(SVGNS, 'text'),
    lockHint = document.createElementNS(SVGNS, 'text');
  lockHint.setAttribute('class', 'hint');
  lockG.append(lockName, lockHint);
  const factsG = document.createElementNS(SVGNS, 'g');
  factsG.setAttribute('class', 'facts');
  factsG.style.display = 'none';
  const factLines = [0, 1, 2, 3, 4, 5, 6].map(() => {
    const tx = document.createElementNS(SVGNS, 'text');
    factsG.append(tx);
    return tx;
  });
  hudEl.append(lockG, factsG);
  const fmtKm = km =>
    km >= 1e6
      ? (km / 1e6).toFixed(1) + 'M KM'
      : km >= 1e4
        ? Math.round(km / 1e3) + 'K KM'
        : Math.round(km).toLocaleString('en-US') + ' KM';
  function screenOf(n, out) {
    // -> [x, y, radiusPx, inFront, distScene]
    if (n.deep) return deepScreenOf(n);
    n.t.obj.getWorldPosition(navTmp);
    const dist = navTmp.distanceTo(camera.position);
    camera.getWorldDirection(navTmp2);
    const front = navTmp.clone().sub(camera.position).dot(navTmp2) > 0;
    navTmp.project(camera);
    const pxPerRad = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return [
      ((navTmp.x + 1) / 2) * innerWidth,
      ((1 - navTmp.y) / 2) * innerHeight,
      (n.bodyR / dist) * pxPerRad,
      front,
      dist
    ];
  }
  function lockOn(n) {
    if (n.deep) reportSeen(n);
    navLock = n;
    lockT = performance.now();
    try {
      window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(14);
    } catch (e) {}
  }
  // the planet scene is being rebuilt (clearBody): its flight targets go, any flight under way ends, the ship is at the centre
  function resetFlights() {
    NAV.forEach(n => {
      occluders.remove(n.occ);
      nearOcc.remove(n.occNear);
      n.occ.geometry.dispose();
    });
    NAV = [];
    if (navLock && !navLock.deep) cancelLock();
    travel = null;
    nav.target = null;
    navOffset.set(0, 0, 0);
    shipPos.set(0, 0, 0);
    sysWorld.position.set(0, 0, 0);
    routePlan = null;
  }
  function cancelLock() {
    navLock = null;
    lockG.style.display = 'none';
  }
  // A tap on empty space: lock on / engage / cancel. Returns true if it used the tap.
  function navTap(x, y) {
    if (travel || deepJump) return true;
    let best = null,
      bestD = Infinity;
    NAV.forEach(n => {
      const [sx, sy, r, front] = screenOf(n);
      if (!front) return;
      const d = Math.hypot(x - sx, y - sy);
      let hit = d < Math.max(r + 14, 28);
      if (!hit && n.t.g && n.t.g.style.display !== 'none') {
        // or its label
        const b = n.t.text.getBoundingClientRect();
        hit = x > b.left - 10 && x < b.right + 10 && y > b.top - 12 && y < b.bottom + 12;
      }
      if (hit && d < bestD) {
        best = n;
        bestD = d;
      }
    });
    const dp = deepPick(x, y);
    if (dp && (!best || dp.d < bestD * 0.6)) best = dp.o;
    if (best) {
      if (navLock === best) engage(best);
      else if (nav.target === best.name && !travel) {
        lockOn(best);
      } else lockOn(best);
      return true;
    }
    if (navLock) {
      cancelLock();
      return true;
    }
    return false;
  }
  function engage(n) {
    if (n.deep) {
      if (!inRange(n)) {
        lockT = performance.now();
        try {
          window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(60);
        } catch (e) {}
        return;
      } // out of range: the lock pulses, nothing happens
      cancelLock();
      deepGo(n);
      return;
    }
    const plan = routePlan && routePlan.n === n ? routePlan : planRoute(n);
    cancelLock();
    if (nav.target === n.name) return; // already here
    const { p0, p1, ctrl, ctrl2 } = plan;
    const len = p0.distanceTo(p1);
    const fly = 2.4 + 0.5 * Math.log10(1 + len);
    travel = { n, p0, p1, ctrl, ctrl2, t: 0, turn: 0.8, fly, dur: 0.8 + fly, settle: 0.6, plan };
    nav.target = null;
    hideFacts();
    routeShowT = performance.now();
  }
  // The route to a body: parking spot ~50 degrees off the Sun, a curve that leaves heading at it,
  // swings wide of the planet if needed, and ends with a straight run in.
  function planRoute(n) {
    const tp = navLocal(n, new THREE.Vector3());
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const d = Math.max(n.fitR / (tanH * 0.7), n.bodyR * 2.2);
    const dir = parkDir(shipPos.clone().sub(tp).normalize(), BODY.starDir, BODY.axis, !n.moon);
    const p1 = tp.clone().addScaledVector(dir, d),
      p0 = shipPos.clone();
    const len0 = p0.distanceTo(p1);
    // a curved route: leave heading at the target, arrive flying straight in (so the view doesn't swing at the end)
    const ctrl = p0.clone().addScaledVector(tp.clone().sub(p0).normalize(), len0 * 0.35);
    const ctrl2 = p1.clone().addScaledVector(dir, len0 * 0.4);
    if (n.moon) {
      // don't fly through the planet or its rings
      const sc = BODY.group.position,
        seg = p1.clone().sub(p0),
        u = Math.max(0, Math.min(1, sc.clone().sub(p0).dot(seg) / seg.lengthSq()));
      const close = p0.clone().addScaledVector(seg, u),
        clear = BODY.fitKm * k * 1.4;
      if (close.distanceTo(sc) < clear) {
        const out = close.clone().addScaledVector(close.clone().sub(sc).normalize(), clear * 1.6);
        ctrl.copy(out).addScaledVector(out.clone().sub(p0).normalize(), len0 * 0.1); // swing wide early; the end stays a straight run in
      }
    }
    return { n, p0, p1, ctrl, ctrl2, len0 };
  }
  // ---- the route on screen: a line of glowing dots from the ship's nose to the target ----
  const ROUTE_N = 64;
  const routeTex = pointTexture('125,255,198');
  const routeGroup = new THREE.Group();
  sysWorld.add(routeGroup);
  routeGroup.visible = false;
  const routeDots = [];
  for (let i = 0; i < ROUTE_N; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: routeTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: false,
        opacity: 0
      })
    );
    sp.scale.set(0.022, 0.022, 1);
    routeGroup.add(sp);
    routeDots.push(sp);
  }
  let routePlan = null,
    routeLockT = 0,
    routeShowT = 0;
  const bez = (pl, u, out) => {
    const a = 1 - u,
      b = u;
    return out
      .set(0, 0, 0)
      .addScaledVector(pl.p0, a * a * a)
      .addScaledVector(pl.ctrl, 3 * a * a * b)
      .addScaledVector(pl.ctrl2, 3 * a * b * b)
      .addScaledVector(pl.p1, b * b * b);
  };
  function layRoute(pl) {
    // start just below the view (where the ship's nose would be), blending into the true route
    const inv = spaceRig.quaternion.clone().invert();
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(inv),
      fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(inv);
    const lift = Math.min(pl.len0 * 0.05, 6);
    routeDots.forEach((sp, i) => {
      const u = (i + 1.5) / (ROUTE_N + 1);
      bez(pl, u, sp.position);
      const w = Math.pow(1 - u, 2.2); // offset fades out along the route
      sp.position.addScaledVector(down, lift * w).addScaledVector(fwd, lift * 0.6 * w);
      sp.userData.u = u;
    });
  }
  function updateRoute() {
    const now = performance.now();
    if (navLock && !navLock.deep && nav.target !== navLock.name && !travel) {
      if (!routePlan || routePlan.n !== navLock) {
        routePlan = planRoute(navLock);
        layRoute(routePlan);
        routeLockT = now;
      }
      routeGroup.visible = true;
      const reveal = Math.min(1, (now - routeLockT) / 450),
        ph = now / 1000;
      routeDots.forEach((sp, i) => {
        const u = sp.userData.u;
        const shown = u <= reveal ? 1 : 0;
        const pulse = 0.5 + 0.5 * Math.cos((((u * 6 - ph * 1.6) * Math.PI * 2) / 6) * 3); // pulses flowing toward the target
        sp.material.opacity = shown * (0.5 + 0.5 * Math.pow(Math.max(0, pulse), 3));
      });
    } else if (travel && travel.plan) {
      if (routePlan !== travel.plan) {
        routePlan = travel.plan;
        layRoute(routePlan);
      }
      routeGroup.visible = true;
      const u = Math.max(0, Math.min(1, (travel.t - travel.turn) / travel.fly)),
        e = prof(PROFILE.e, u);
      const fade = Math.max(0, 1 - (now - routeShowT) / 1000 / (travel.dur * 0.8));
      routeDots.forEach(sp => {
        sp.material.opacity = sp.userData.u > e + 0.02 ? 0.6 * fade : 0;
      }); // passed dots vanish
    } else {
      routeGroup.visible = false;
      routePlan = null;
    }
  }
  const qFace = new THREE.Quaternion(),
    mBasis = new THREE.Matrix4();
  function faceQuat(fwdLocal, out) {
    // the turn of space that puts fwdLocal straight ahead, keeping "up" roughly as it is
    const upL = new THREE.Vector3(0, 1, 0).applyQuaternion(spaceRig.quaternion.clone().invert());
    const z = fwdLocal.clone().normalize().negate();
    const y = upL.addScaledVector(z, -upL.dot(z)).normalize(),
      xx = new THREE.Vector3().crossVectors(y, z);
    mBasis.makeBasis(xx, y, z);
    out.setFromRotationMatrix(mBasis).invert();
    return out;
  }
  // Speed over the trip: a hard punch (12% of the time), full warp, then a long, gentle slow-down
  const PROFILE = (() => {
    const N = 400,
      A = 0.12,
      B = 0.42,
      v = [],
      e = [0];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      v.push(u < A ? Math.pow(u / A, 1.6) : u < B ? 1 : Math.pow(1 - (u - B) / (1 - B), 2.2));
    }
    for (let i = 1; i <= N; i++) e.push(e[i - 1] + (v[i] + v[i - 1]) / 2);
    const tot = e[N];
    return { N, v, e: e.map(x => x / tot) };
  })();
  const prof = (arr, u) => {
    const f = Math.max(0, Math.min(1, u)) * PROFILE.N,
      i = Math.min(PROFILE.N - 1, Math.floor(f)),
      r = f - i;
    return arr[i] * (1 - r) + arr[i + 1] * r;
  };
  let worldFov = 55,
    travelV = 0; // wider view for the far/space layers while warping
  // the motion effects, set by whichever mover owns the ship (a flight here, a far jump, driving): how fast space rushes
  // past (navWarp, 1 at rest), the far layers' field of view (worldFov, 55 at rest), the warp streaks (travelV, 0 at rest)
  function setMotion(w, fov, v) {
    navWarp = w;
    worldFov = fov;
    travelV = v;
  }
  function restMotion() {
    setMotion(1, 55, 0);
  }
  // camera "body language" for the space layers only (your cubes stay level): bank into turns, nose lift, shake
  const camMove = { roll: 0, pitch: 0, shake: 0, prevFwd: null };
  function navUpdate(dt) {
    if (travel) {
      const tr = travel;
      tr.t += dt;
      const tp = navLocal(tr.n, navTmp.set(0, 0, 0)).clone();
      const u = Math.max(0, Math.min(1, (tr.t - tr.turn) / tr.fly));
      const e = prof(PROFILE.e, u),
        v = tr.t < tr.turn ? 0 : prof(PROFILE.v, u);
      const a = 1 - e,
        b = e;
      shipPos
        .set(0, 0, 0)
        .addScaledVector(tr.p0, a * a * a)
        .addScaledVector(tr.ctrl, 3 * a * a * b)
        .addScaledVector(tr.ctrl2, 3 * a * b * b)
        .addScaledVector(tr.p1, b * b * b);
      // charge: in the last moments of the turn the dots slow and drift back... then the punch
      const charge = tr.t < tr.turn ? Math.max(0, (tr.t - (tr.turn - 0.4)) / 0.4) : 0;
      const ch = charge * charge;
      // anticipation: the ship pulls back a touch, nose lifts, view squeezes, dots rush backward...
      if (charge > 0) {
        const back = tr.p0
          .clone()
          .sub(tr.ctrl)
          .normalize()
          .multiplyScalar(Math.min(tr.plan.len0 * 0.01, 2.5) * ch);
        shipPos.add(back);
      }
      const sinceGo = tr.t - tr.turn;
      if (sinceGo >= 0 && sinceGo < 0.5) {
        // ...release: ease the pull-back out over the first moments
        const k = 1 - THREE.MathUtils.smoothstep(sinceGo, 0, 0.5);
        shipPos.add(
          tr.p0
            .clone()
            .sub(tr.ctrl)
            .normalize()
            .multiplyScalar(Math.min(tr.plan.len0 * 0.01, 2.5) * k)
        );
      }
      // punch: the view snaps wide (a little past, then settles) and shakes for a moment
      const over = sinceGo >= 0 ? Math.max(0, 1 - sinceGo / 0.6) : 0;
      setMotion(
        tr.t < tr.turn ? 1 - 2.6 * ch : 1 + 70 * v,
        55 + 20 * Math.pow(v, 0.8) + 6 * Math.sin(Math.min(1, sinceGo / 0.6) * Math.PI) * over - 6 * ch,
        v
      );
      camMove.pitch = 0.035 * ch;
      if (sinceGo >= 0 && sinceGo < 0.05 && !tr.shook) {
        tr.shook = true;
        camMove.shake = 1;
        try {
          window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(35);
        } catch (e) {}
      }
      // look where the ship is going: along the route (a little ahead on the curve);
      // the route starts heading at the target and ends with a straight run in, so start and end still face it
      // look INTO the turn: aim at a point well ahead on the curve (where the turn is taking you), not just the tangent
      const ahead = bez(tr, Math.min(1, e + 0.22), navTmp2).sub(shipPos);
      const toT = tp.sub(shipPos);
      const w = THREE.MathUtils.smoothstep(e, 0.9, 1); // last moments: settle onto the target
      const look =
        ahead.lengthSq() > 1e-10
          ? ahead
              .normalize()
              .multiplyScalar(1 - w)
              .addScaledVector(toT.normalize(), w)
          : toT;
      faceQuat(look, qFace);
      spaceRig.quaternion.slerp(qFace, Math.min(1, dt * (tr.t < tr.turn ? 5 : 7)));
      // bank into the turn: roll with how fast the heading swings left/right
      const fwdNow = new THREE.Vector3(0, 0, -1).applyQuaternion(spaceRig.quaternion.clone().invert());
      if (camMove.prevFwd && dt > 0) {
        const upL = new THREE.Vector3(0, 1, 0).applyQuaternion(spaceRig.quaternion.clone().invert());
        const yawRate = new THREE.Vector3().crossVectors(camMove.prevFwd, fwdNow).dot(upL) / dt; // + = turning left
        const want = THREE.MathUtils.clamp(yawRate * 0.55, -0.5, 0.5);
        camMove.roll += (want - camMove.roll) * Math.min(1, dt * 4);
      }
      camMove.prevFwd = fwdNow;
      stopSkySpin();
      if (tr.t >= tr.dur) {
        // there: hold still, finish turning smoothly
        shipPos.copy(tr.p1);
        if (tr.t >= tr.dur + tr.settle) {
          faceQuat(navLocal(tr.n, new THREE.Vector3()).sub(shipPos), qFace);
          if (spaceRig.quaternion.angleTo(qFace) < 0.002) spaceRig.quaternion.copy(qFace);
        }
      }
      if (tr.t >= tr.dur + tr.settle) {
        nav.target = tr.n.name;
        travel = null;
        restMotion();
        camMove.prevFwd = null;
        navOffset.copy(shipPos).sub(navLocal(tr.n, new THREE.Vector3()));
        saveNav();
        showFacts(tr.n);
        try {
          window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(20);
        } catch (e) {}
      }
    }
    if (!travel) {
      // not flying: bank, nose and shake ease back to level
      camMove.roll *= Math.pow(0.02, dt);
      camMove.pitch *= Math.pow(0.02, dt);
    }
    camMove.shake *= Math.pow(0.003, dt);
    if (!travel && nav.target) {
      const n = NAV.find(x => x.name === nav.target);
      if (n) {
        sysWorld.position.copy(shipPos).negate();
        syncSysRig();
        shipPos.copy(navLocal(n, navTmp2)).add(navOffset);
      }
    }
    sysWorld.position.copy(shipPos).negate();
    syncSysRig();
    // near plane for the far pass: close to the nearest surface, so a moon right in front of you isn't clipped
    let nearest = Infinity;
    NAV.forEach(n => {
      n.t.obj.getWorldPosition(navTmp2);
      nearest = Math.min(nearest, navTmp2.distanceTo(camera.position) - n.bodyR);
    });
    sysNear = BODY.q ? Math.max(0.0005, Math.min(0.1, nearest * 0.25)) : 0.5; // (at a landmark there is no planet scene)
  }
  // the facts card about where you arrived (a body here, a place after a jump): shown for a while, then it fades
  function showFacts(about) {
    factsFor = about;
    factsT = performance.now();
  }
  function hideFacts() {
    factsT = -1;
    factsG.style.display = 'none';
  }
  function navHud() {
    if (navLock) {
      const [x, y, r, front, dist] = screenOf(navLock);
      if (!front) {
        lockG.style.display = 'none';
        return;
      }
      lockG.style.display = '';
      const k01 = Math.min(1, (performance.now() - lockT) / 350),
        e = 1 - Math.pow(1 - k01, 3);
      const fin = Math.max(r * 1.25, 20),
        sz = fin + (1 - e) * 110,
        L = Math.max(7, fin * 0.35);
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ].forEach(([sx, sy], i) => {
        const cx = x + sx * sz,
          cy = y + sy * sz;
        lockCorners[i].setAttribute(
          'd',
          `M${(cx - sx * L).toFixed(1)},${cy.toFixed(1)} L${cx.toFixed(1)},${cy.toFixed(1)} L${cx.toFixed(1)},${(cy - sy * L).toFixed(1)}`
        );
      });
      const here = navLock.deep ? deep.sys === navLock.id : nav.target === navLock.name;
      lockName.textContent =
        navLock.name +
        (here
          ? ''
          : '  ' +
            (navLock.local
              ? distText(navLock)
              : navLock.deep
                ? fmtLy(deepDist(navLock))
                : fmtKm(Math.max(0, dist - navLock.bodyR) / k)));
      lockName.setAttribute('x', (x - sz).toFixed(1));
      lockName.setAttribute('y', (y + sz + 16).toFixed(1));
      lockHint.textContent = here
        ? 'YOU ARE HERE'
        : navLock.deep
          ? inRange(navLock)
            ? 'TAP AGAIN TO JUMP'
            : 'OUT OF RANGE · MAX ' + WARP_LY + ' LY'
          : 'TAP AGAIN TO ENGAGE';
      lockHint.setAttribute('x', (x - sz).toFixed(1));
      lockHint.setAttribute('y', (y + sz + 30).toFixed(1));
    } else lockG.style.display = 'none';
    if (factsFor && factsT > 0) {
      // arrival readout, ~7 s
      const age = (performance.now() - factsT) / 1000;
      if (age > 7.5) {
        factsT = -1;
        factsG.style.display = 'none';
        return;
      }
      const [, y, r, front] = screenOf(factsFor);
      if (!front) {
        factsG.style.display = 'none';
        return;
      }
      factsG.style.display = '';
      factsG.style.opacity = Math.min(1, age / 0.5, (7.5 - age) / 0.8);
      const lines = [factsFor.name, ...factsFor.facts],
        fx = 18,
        dockTop = innerHeight - (INSETS.bottom || 0) - 150,
        fy = Math.min(dockTop - lines.length * 16, y + r + 34); // all lines stay above the dock
      factLines.forEach((tx, i) => {
        tx.textContent = lines[i] || '';
        tx.setAttribute('x', fx);
        tx.setAttribute('y', fy + i * 16);
        tx.setAttribute('class', i ? '' : 'big');
      });
    }
  }
  // Invisible stand-ins for the bodies, drawn in the near "space" layer: dots, ships and the whale
  // behind a planet are hidden by it (the planets themselves are drawn in the far pass).
  const occluders = new THREE.Group();
  scene.add(occluders);
  const occMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  // Near copies: the same outline on screen, placed just in front of you. They hide the flying dots
  // wherever a planet covers the screen (the dots read as stars, so none should show on a planet).
  const nearOcc = new THREE.Group();
  scene.add(nearOcc);
  nearOcc.visible = false;
  const occQ = new THREE.Quaternion(),
    occDir = new THREE.Vector3();
  function updateOccluders() {
    NAV.forEach(n => {
      const src = n.moon ? n.moon.body : BODY.mesh;
      src.getWorldPosition(n.occ.position);
      src.getWorldQuaternion(occQ);
      n.occ.quaternion.copy(occQ);
      src.getWorldScale(n.occ.scale);
      n.occ.scale.multiplyScalar(n.bodyR * 0.985); // a hair smaller: no dark fringe
      occDir.copy(n.occ.position).sub(camera.position);
      const dist = occDir.length(),
        nearD = 0.5;
      n.occNear.visible = dist > n.bodyR * 1.02; // (not when you're inside it)
      n.occNear.position.copy(camera.position).addScaledVector(occDir, nearD / dist);
      n.occNear.quaternion.copy(occQ);
      n.occNear.scale.copy(n.occ.scale).multiplyScalar(nearD / dist);
    });
  }
  // Warp streaks: blue-white lines rushing past, each with a bright head and a tail fading to nothing.
  // While a far jump holds in hyperspace (warpDeep 0..1) there are more of them, longer, over a dark veil (no white light).
  const STREAK_N = 260,
    STREAK_DEEP_N = 900;
  const streakGeo = new THREE.BufferGeometry(),
    streakPos = new Float32Array(STREAK_DEEP_N * 6),
    streakCol = new Float32Array(STREAK_DEEP_N * 6),
    streakSeed = [];
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  streakGeo.setAttribute('color', new THREE.BufferAttribute(streakCol, 3));
  const streakMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false;
  scene.add(streaks);
  const seedStreak = s => {
    const a = Math.random() * Math.PI * 2,
      r = 1.5 + Math.pow(Math.random(), 0.6) * 22;
    s.x = Math.cos(a) * r;
    s.y = Math.sin(a) * r;
    return s;
  };
  for (let i = 0; i < STREAK_DEEP_N; i++) {
    const s = seedStreak({ z: -Math.random() * 90, b: 0.45 + 0.55 * Math.pow(Math.random(), 2) }); // b: how bright this one is
    const c = [0.62 + 0.38 * s.b, 0.75 + 0.25 * s.b, 1].map(v => v * s.b); // blue-white, the brightest nearly white
    streakCol.set([...c, 0, 0, 0.12 * s.b], i * 6);
    streakSeed.push(s); // head bright, tail fading out
  }
  function updateStreaks(dt) {
    streakMat.opacity = Math.min(0.9, Math.max(travelV * 1.2, warpVeil));
    streaks.visible = streakMat.opacity > 0.01;
    if (!streaks.visible) return;
    streaks.position.copy(camera.position);
    streaks.quaternion.copy(camera.quaternion);
    const v = Math.max(travelV, warpVeil),
      n = Math.round(STREAK_N + (STREAK_DEEP_N - STREAK_N) * warpDeep);
    const sp = (140 + 110 * warpDeep) * v * dt,
      len = 2 + (26 + 34 * warpDeep) * v;
    for (let i = 0; i < n; i++) {
      const s = streakSeed[i];
      s.z += sp;
      if (s.z > 0) {
        s.z -= 90;
        seedStreak(s);
      }
      streakPos.set([s.x, s.y, s.z, s.x, s.y, s.z - len * (0.6 + 0.8 * s.b)], i * 6);
    }
    streakGeo.setDrawRange(0, n * 2);
    streakGeo.attributes.position.needsUpdate = true;
  }
  // the veil: deep blue-black over the sky while you are in hyperspace, a small blue-white glow where you're heading
  const veilScene = new THREE.Scene(),
    veilCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const veilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { k: { value: 0 }, aspect: { value: 1 } },
    vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform float k, aspect; varying vec2 vP;
      void main() { float r = length(vec2(vP.x * aspect, vP.y)), g = exp(-r * r * 90.0) + 0.35 * exp(-r * r * 9.0);
        vec3 c = mix(vec3(0.012, 0.025, 0.07), vec3(0.6, 0.78, 1.0), clamp(g, 0.0, 1.0));
        gl_FragColor = vec4(c, k * clamp(0.93 + g, 0.0, 1.0)); }`
  });
  veilScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat));
