  // ---- arriving somewhere ----
  //  Used by other files: deepJump, warpDeep, warpVeil, updateDeepRoute, arriveAt, saveDeep, destOcc, deepGo,
  //    deepJumpUpdate
  let deepJump = null; // a jump in progress (to a place, or to a planet of the system you're in), else null
  let warpDeep = 0, // a far jump's hold in hyperspace (0..1): more streaks, longer (180-flights draws them)
    warpVeil = 0; // the dark veil over the far layers during a jump (0..1)

  // the route to a far destination: glowing dots from your nose straight out toward it (same look as the flight routes)
  const DEEP_ROUTE_N = 60;
  const deepRoute = new THREE.Group();
  deepRoute.visible = false;
  sysRig.add(deepRoute);
  const deepRouteDots = [];
  for (let i = 0; i < DEEP_ROUTE_N; i++) {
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
    const u = (i + 1) / (DEEP_ROUTE_N + 1);
    sp.userData.u = u;
    sp.scale.setScalar(0.022 * (1 - 0.55 * u));
    deepRoute.add(sp);
    deepRouteDots.push(sp);
  }
  let deepRouteFor = null,
    deepRouteT = 0;
  const drDown = new THREE.Vector3(),
    drDir = new THREE.Vector3();
  function updateDeepRoute() {
    const lockT0 = navLock && navLock.deep && inRange(navLock) && navLock.id !== deep.sys ? navLock : null;
    const tgt = deepJump && !deepJump.swapped ? deepJump.o : lockT0;
    if (!tgt) {
      deepRoute.visible = false;
      deepRouteFor = null;
      return;
    }
    if (deepRouteFor !== tgt) {
      deepRouteFor = tgt;
      deepRouteT = performance.now();
    }
    if (deepJump) drDir.copy(deepJump.dir);
    else relDir(tgt, drDir);
    drDown.set(0, -1, 0).applyQuaternion(qInvTmp.copy(spaceRig.quaternion).invert());
    const now = performance.now(),
      reveal = Math.min(1, (now - deepRouteT) / 450),
      ph = now / 1000;
    const fade = deepJump ? Math.max(0, 1 - Math.max(0, deepJump.t - deepJump.turn) / 0.8) : 1; // gone soon after the punch
    deepRoute.visible = true;
    deepRouteDots.forEach(sp => {
      const u = sp.userData.u,
        d = 3 + Math.pow(u, 2.2) * 900,
        w = Math.pow(1 - u, 2.2);
      sp.position
        .copy(drDir)
        .multiplyScalar(d)
        .addScaledVector(drDown, 3 * w); // starts just below the view, where your nose is
      const pulse = 0.5 + 0.5 * Math.cos((u * 6 - ph * 1.6) * Math.PI);
      sp.material.opacity = (u <= reveal ? 1 : 0) * (0.45 + 0.55 * Math.pow(Math.max(0, pulse), 3)) * fade;
    });
  }
  // arriving: the destination first shows as a far point of light where you're heading, then grows as you slow down
  const deepBeacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: pointTexture('255,255,255'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0
    })
  );
  deepBeacon.scale.setScalar(0.05);
  deepBeacon.visible = false;
  sysRig.add(deepBeacon);
  // the target's sky picture, shown where it'll appear after the warp, cross-fading into the 3D version as you arrive
  const deepPicture = new THREE.Sprite(
    new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })
  );
  deepPicture.visible = false;
  sysRig.add(deepPicture);
  function setDestFade(k) {
    // fade the 3D destination's glowing parts in (0..1)
    if (!dest) return;
    if (!dest.fades) {
      dest.fades = [];
      destGroup.traverse(o => {
        const m = o.material;
        if (!m) return;
        if (m.uniforms && m.uniforms.uFade) dest.fades.push({ m, u: true });
        else if (m.transparent && !(m.uniforms && m.uniforms.sunDir)) dest.fades.push({ m, base: m.opacity });
      });
    }
    dest.fadeK = k;
    dest.fades.forEach(f => {
      if (f.u) f.m.uniforms.uFade.value = k;
      else f.m.opacity = f.base * k;
    });
  }
  function arriveAt(o, dir, planetName) {
    deep.here.copy(o.pos);
    deep.dir = dir.toArray();
    SKY.arrive(o.id, planetName);
    deep.nav = null;
    buildDest(o, dir, deep.planet);
    setupLocal();
    sysWorld.visible = !!o.planets;
    refreshMarkers(); // (setupLocal needs the body scene: it measures from the ship)
  }
  function saveDeep() {
    deep.q = spaceRig.quaternion.toArray();
    SKY.save();
  }
  const destOcc = [0, 1, 2, 3].map(() => {
    const a = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), occMat),
      b = new THREE.Mesh(a.geometry, occMat);
    a.renderOrder = b.renderOrder = -10;
    occluders.add(a);
    nearOcc.add(b);
    a.visible = b.visible = false;
    return [a, b];
  });

  function deepGo(o, planetName) {
    if (o.local) return deepGo(o.host, o.q ? o.q.name : null);
    if (deepJump || travel || !inRange(o)) return;
    const same = o.id === deep.sys,
      q = planetOf(o, planetName);
    planetName = q ? q.name : null; // a planet of that system, or null: its star (a jump to a star lands at the star)
    if (same && (!o.planets || planetName === deep.planet)) return;
    const lb = same ? LOCAL.find(x => x.q === q) : null;
    const dir = lb ? lb.dirLocal.clone() : relDir(o, new THREE.Vector3()); // another planet of this system: its real direction
    // far jumps hold in hyperspace for a while (2 s for the nearest landmarks, up to 4 s for M87): you're travelling far
    const dly = o.pos.distanceTo(deep.here),
      lg = Math.log10;
    const hold =
      same || dly <= WARP_LY ? 0 : THREE.MathUtils.clamp(2 + (2 * (lg(dly) - lg(400))) / (lg(5.5e7) - lg(400)), 2, 4);
    const pxPerRad = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(55 / 2));
    const mark = (lb || o).sprite; // how big it looked before the jump: its picture, or a star's dot
    const a0 = mark
      ? (PIC_FILL * mark.scale.x) / MARK_R
      : (0.6 * (3 + 6 * Math.max(0, 1 - dly / deep.limit))) / pxPerRad;
    deepJump = {
      o,
      planet: planetName || null,
      dir,
      t: 0,
      turn: same ? 0.5 : 1.0,
      warp: same ? 1.6 : 2.6,
      arrive: same ? 2.2 : 3.0,
      hold,
      a0
    };
    hideFacts();
  }
  function deepJumpUpdate(dt) {
    const j = deepJump;
    j.t += dt;
    stopSkySpin();
    const H = j.hold || 0,
      T1 = j.turn,
      T2 = T1 + j.warp + H,
      T3 = T2 + j.arrive,
      tf = T1 + j.warp * 0.55,
      ta = tf + H; // in hyperspace (dark veil, dense streaks) from tf to ta
    faceQuat(j.dir, qFace);
    spaceRig.quaternion.slerp(qFace, Math.min(1, dt * (j.t < T1 ? 4.5 : 8)));
    const charge = j.t < T1 ? Math.max(0, (j.t - (T1 - 0.45)) / 0.45) : 0,
      ch = charge * charge;
    let v = 0;
    if (j.t >= T1 && j.t < T2) {
      const u = (j.t - T1) / j.warp;
      v = u < 0.15 ? Math.pow(u / 0.15, 1.5) : 1;
    } // (u > 1 while holding in hyperspace: still full warp)
    else if (j.t >= T2) v = Math.pow(1 - Math.min(1, (j.t - T2) / j.arrive), 2.2);
    const since = j.t - T1,
      over = since >= 0 ? Math.max(0, 1 - since / 0.6) : 0;
    setMotion(
      j.t < T1 ? 1 - 2.6 * ch : 1 + 70 * v,
      55 + 22 * Math.pow(v, 0.8) + 6 * Math.sin(Math.min(1, Math.max(0, since) / 0.6) * Math.PI) * over - 6 * ch,
      v
    );
    camMove.pitch = 0.035 * ch;
    if (since >= 0 && !j.shook) {
      j.shook = true;
      camMove.shake = 1;
      try {
        window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(35);
      } catch (e) {}
    }
    const fl =
      j.t < tf
        ? Math.pow(Math.max(0, 1 - (tf - j.t) / 0.35), 1.5)
        : j.t < ta
          ? 1 // holding in hyperspace: the veil stays, the streaks rush on
          : Math.pow(Math.max(0, 1 - (j.t - ta) / (H ? 0.6 : 0.35)), 1.5);
    warpVeil = fl;
    warpDeep =
      H && j.t >= tf - 0.35 && j.t < ta + 0.6 ? Math.min(1, (j.t - tf + 0.35) / 0.6, (ta + 0.6 - j.t) / 0.6) : 0;
    if (!j.swapped && j.t >= tf + H / 2) {
      j.swapped = true;
      const q = planetOf(j.o, j.planet);
      if (q) {
        // you come out of the warp at the planet's parking spot, facing it (at a star: straight on, the way you came)
        const fr = bodyFrame(j.o, q);
        j.dir = parkDir(j.dir.clone().negate(), fr.starDir, fr.axis, true).negate();
        faceQuat(j.dir, qFace);
        spaceRig.quaternion.copy(qFace);
      }
      arriveAt(j.o, j.dir, j.planet);
    }
    if (j.swapped) {
      // the destination rushes in from far away, then slows to a stop
      const ga = ta + (H ? 0.45 : 0.25); // start growing once the veil has mostly cleared
      const u = THREE.MathUtils.clamp((j.t - ga) / (T3 - ga), 0, 1),
        e = 1 - Math.pow(1 - u, 3);
      // it starts exactly as big on screen as it looked before you left, and only grows from there
      const ext = dest.ext || 10,
        off = dest.off || 0,
        G = dest.group,
        DEST_D = dest.D;
      const a1 = (2 * ext) / (DEST_D + off),
        a0 = Math.min(j.a0 || a1, a1);
      const a = Math.exp(Math.log(a0) + (Math.log(a1) - Math.log(a0)) * e); // apparent size: smooth, steady growth
      G.position.copy(j.dir).multiplyScalar(DEST_D);
      G.scale.setScalar(Math.min(1, (a * DEST_D) / Math.max(1e-6, 2 * ext - a * off)));
      if (!dest.pts) {
        dest.pts = [];
        G.traverse(o => {
          if (o.isPoints) dest.pts.push({ m: o.material, s: o.material.size });
        });
      }
      dest.pts.forEach(p => (p.m.size = p.s * G.scale.x)); // star dots shrink with the rest while it's far
      if (!j.o.planets && j.o.sprite) {
        // a landmark: its sky picture first, blending into the 3D view
        if (!j.picSet) {
          j.picSet = true;
          deepPicture.material.map = j.o.sprite.material.map;
          deepPicture.material.needsUpdate = true;
        }
        deepPicture.visible = true;
        deepPicture.position.copy(G.position).addScaledVector(j.dir, off * G.scale.x);
        deepPicture.scale.setScalar((a * (DEST_D + off * G.scale.x)) / 0.6);
        deepPicture.material.opacity = 0.9 * (1 - THREE.MathUtils.smoothstep(e, 0.15, 0.7));
        setDestFade(THREE.MathUtils.smoothstep(e, 0.05, 0.55));
      }
      if (j.o.planets) {
        // a star or planet: its dot carries on, then hands over to the planet
        if (!j.beaconSet) {
          j.beaconSet = true;
          deepBeacon.material.color.setHex(starColor(j.o.teff).getHex());
        }
        deepBeacon.visible = true;
        deepBeacon.position.copy(G.position);
        deepBeacon.scale.setScalar((Math.max(j.a0, a) * DEST_D) / 0.45);
        deepBeacon.material.opacity = 1 - THREE.MathUtils.smoothstep(e, 0.35, 0.85);
      }
    }
    if (j.t >= T3) {
      deepJump = null;
      restMotion();
      warpVeil = warpDeep = 0;
      dest.group.scale.setScalar(1);
      deepBeacon.visible = false;
      deepPicture.visible = false;
      setDestFade(1);
      if (dest && dest.pts) dest.pts.forEach(p => (p.m.size = p.s));
      saveDeep();
      showFacts({
        deep: true,
        center: true,
        name: deep.planet ? deep.planet.toUpperCase() : j.o.name,
        facts: deepFacts(j.o, deep.planet)
      });
      try {
        window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(20);
      } catch (e) {}
    }
  }
