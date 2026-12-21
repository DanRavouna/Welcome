  // ---- screen helpers, picking ----
  //  Used by other files: deepScreenOf, qInvTmp, deepPick, deepUpdate
  const dTmp = new THREE.Vector3(),
    dTmp2 = new THREE.Vector3(),
    camF = new THREE.Vector3();
  function deepScreenOf(o) {
    // -> [x, y, radiusPx, inFront, dist]
    if (o.center) {
      (dest ? dest.group : destGroup).getWorldPosition(dTmp);
    } else {
      relDir(o, dTmp).applyQuaternion(spaceRig.quaternion).multiplyScalar(500).add(camera.position);
    }
    camera.getWorldDirection(camF);
    const front = dTmp2.copy(dTmp).sub(camera.position).dot(camF) > 0,
      dist = dTmp2.length();
    dTmp.project(camera);
    const pxPerRad = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const r = o.center && dest ? (dest.r / Math.max(dist, 1)) * pxPerRad : 0;
    return [((dTmp.x + 1) / 2) * innerWidth, ((1 - dTmp.y) / 2) * innerHeight, r, front, dist];
  }
  const fwdLocal = new THREE.Vector3(),
    qInvTmp = new THREE.Quaternion();
  function deepVis(o) {
    // how visible a marker is right now (0..1)
    if (o.id === deep.sys) return 0; // the place you're in
    const c = THREE.MathUtils.smoothstep(relDir(o, dTmp2).dot(fwdLocal), CONE[0], CONE[1]);
    if (o.always || o.local) return 0.35 + 0.65 * c;
    return deepDist(o) > WARP_LY ? 0 : c; // ordinary stars: named and reachable within warp range only
  }
  function deepPick(x, y) {
    let best = null,
      bestD = 34;
    ACTIVE.forEach(o => {
      if (deepVis(o) < (o.sprite ? 0.3 : 0.35)) return;
      const [sx, sy, , front] = deepScreenOf(o);
      if (!front) return;
      const d = Math.hypot(x - sx, y - sy);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    });
    return best ? { o: best, d: bestD } : null;
  }

  // ---- labels near the middle of the view ----
  const deepLabelG = document.createElementNS(SVGNS, 'g');
  hudEl.append(deepLabelG);
  for (let i = 0; i < 6; i++) {
    const L = makeTag({ name: '', minor: true, sx: 1, sy: -1 }, deepLabelG);
    L.g.style.display = 'none';
    DLABELS.push(L);
  }
  function deepLabels() {
    const cx = innerWidth / 2,
      cy = innerHeight / 2,
      R2 = Math.min(innerWidth, innerHeight) * 0.3,
      picks = [];
    const body = dest ? deepScreenOf({ center: true }) : null; // no name tags over the close-up in front of you
    if (!deepJump)
      ACTIVE.forEach(o => {
        if (o.vis < 0.55 || o === navLock) return;
        const [x, y, , front] = deepScreenOf(o);
        if (!front) return;
        if (body && body[3] && Math.hypot(x - body[0], y - body[1]) < body[2] + 6) return;
        const d = Math.hypot(x - cx, y - cy);
        if (d < R2) picks.push({ o, x, y, d });
      });
    picks.sort((a, b) => a.d - b.d);
    const placed = [];
    DLABELS.forEach((L, i) => {
      const p = picks[i];
      if (!p) {
        if (L.key != null) {
          L.g.style.display = 'none';
          L.key = L.o = null;
        }
        return;
      }
      if (L.o !== p.o) {
        L.o = p.o;
        [L.sx, L.sy] = (p.o.q && p.o.q.side) || [1, -1];
        L.txt = null;
        reportSeen(p.o);
      }
      const txt = p.o.name + '  ' + (p.o.distKm != null ? distText(p.o) : fmtLy(deepDist(p.o))); // (the distance counts down as you drive)
      if (txt !== L.txt) {
        L.txt = txt;
        setTagText(L, txt);
      }
      let b = tagBox(L, p.x, p.y, 4, 0);
      for (let n = 1; n < 6 && placed.some(r => Math.abs(r.y - b.y1) < 13 && b.l < r.r && r.l < b.r); n++)
        b = tagBox(L, p.x, p.y, 4, n * 13); // a longer line steps past a tag already there
      placed.push({ y: b.y1, l: b.l, r: b.r });
      const key = p.o.id + '|' + p.x.toFixed(1) + '|' + p.y.toFixed(1) + '|' + b.y1.toFixed(1) + '|' + L.txt;
      if (L.key === key) return; // nothing moved: leave the page alone
      if (L.key == null) L.g.style.display = '';
      L.key = key;
      drawTag(L, p.x, p.y, 4, b, 4);
    });
  }

  // ---- every frame ----
  function deepUpdate(dt) {
    if (!SKY) return;
    if (deepJump) deepJumpUpdate(dt);
    fwdLocal.set(0, 0, -1).applyQuaternion(qInvTmp.copy(spaceRig.quaternion).invert());
    sysMat.uniforms.uFwd.value.copy(fwdLocal);
    sysMat.uniforms.uLimit.value = deep.limit;
    sysMat.uniforms.uPx.value = renderer.getPixelRatio();
    const t = performance.now() / 1000;
    sizeMarkers();
    ACTIVE.forEach(o => {
      o.vis = deepVis(o);
    }); // once per frame, for the pictures and the name tags
    SPRITED.forEach(o => {
      o.sprite.material.opacity = o.vis * 0.9 * (o.faint || 1);
    });
    waves.forEach(
      w => (w.material.opacity = w.userData.base * (0.6 + 0.4 * Math.sin(t * w.userData.sp + w.userData.ph)))
    );
    if (dest) {
      dest.anim.forEach(f => f(dt, t));
      dest.lights.forEach(L => {
        L.u.value.copy(L.local).applyQuaternion(spaceRig.quaternion);
      });
    }
    destOcc.forEach(([a, b], i) => {
      const s = dest && dest.solids[i];
      a.visible = b.visible = !!s;
      if (!s) return;
      const rs = s.r * destGroup.scale.x;
      s.mesh.getWorldPosition(a.position);
      a.scale.setScalar(rs * 0.985);
      occDir.copy(a.position).sub(camera.position);
      const dist = occDir.length();
      b.visible = dist > rs * 1.02;
      b.position.copy(camera.position).addScaledVector(occDir, 0.5 / dist);
      b.scale.setScalar((rs * 0.985 * 0.5) / dist);
    });
    updateDeepRoute();
    deepLabels();
  }
  window.__deepDebug = () => ({
    scale: dest ? dest.group.scale.x : null,
    jumping: !!deepJump,
    veil: +warpVeil.toFixed(3),
    hyper: +warpDeep.toFixed(3),
    at: deep.at,
    sys: deep.sys,
    planet: deep.planet,
    local: LOCAL.map(o => o.id),
    active: ACTIVE.length,
    all: ALL_DEEP.length,
    here: deep.here.toArray().map(v => +v.toFixed(2)),
    limit: deep.limit,
    jumping: !!deepJump,
    systems: SYSTEMS.length,
    landmarks: LANDMARKS.length,
    satLonDeg: +(satLon / DEG).toFixed(2),
    shown: SYSTEMS.filter(o => deepDist(o) <= deep.limit).length
  });
  window.__deepScr = id => {
    const o = PLACE.get(id) || LOCAL.find(x => x.id === id);
    return o ? deepScreenOf(o).map(v => (typeof v === 'number' ? +v.toFixed(1) : v)) : null;
  };
  window.__eqEcl = (ra, de) => {
    const d = eqDir(ra, de);
    return [+(Math.atan2(d.dot(EQY), d.dot(EQX)) / DEG).toFixed(2), +(Math.asin(d.dot(N)) / DEG).toFixed(2)];
  };
  window.__galLB = id => {
    const d = relDir(
      ALL_DEEP.find(x => x.id === id),
      new THREE.Vector3()
    );
    return [+(Math.atan2(d.dot(GY), d.dot(GC)) / DEG).toFixed(1), +(Math.asin(d.dot(GP)) / DEG).toFixed(1)];
  };
  // the star map's JUMP lands here: the normal warp, to a star (or one of its planets)
  window.SpaceJump = (id, planetName) => {
    const o = PLACE.get(id) || LOCAL.find(x => x.id === id);
    if (o) {
      cancelLock();
      deepGo(o, planetName);
    }
  };

  window.__localDebug = () => ({
    shipKm: localShip.length(),
    bodies: LOCAL.map(o => ({
      id: o.id,
      distKm: o.distKm,
      centreKm: o.q ? orbitPos(o.host, o.q).length() : 0,
      ...(o.q ? localLook(o, innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(55 / 2))) : {})
    }))
  });
  window.__deepGo = id => {
    const o = PLACE.get(id) || LOCAL.find(x => x.id === id);
    if (o) deepGo(o);
    return !!o;
  };
  window.__deepFace = id => {
    const o = PLACE.get(id) || LOCAL.find(x => x.id === id);
    if (o) {
      faceQuat(relDir(o, new THREE.Vector3()), qFace);
      spaceRig.quaternion.copy(qFace);
      syncSysRig();
    }
    return !!o;
  };

  // ---- back where you left off ----
  {
    const o = PLACE.get(deep.sys) || SOL,
      was = { q: deep.q, nav: deep.nav, hadDir: !!deep.dir };
    arriveAt(o, deep.dir ? new THREE.Vector3().fromArray(deep.dir) : P.clone(), deep.planet);
    if (!was.hadDir) deep.dir = null; // (a first start is not an arrival)
    if (was.q) spaceRig.quaternion.fromArray(was.q);
    else startInEmptySky();
    syncSysRig();
    const n = was.nav && was.nav.offset && NAV.find(x => x.name === was.nav.target);
    if (n) {
      // you'd flown to a body here: same spot relative to it, facing it
      nav.target = n.name;
      navOffset.fromArray(was.nav.offset);
      deep.nav = was.nav;
      shipPos.copy(navLocal(n, new THREE.Vector3())).add(navOffset);
      sysWorld.position.copy(shipPos).negate();
      syncSysRig();
      faceQuat(navLocal(n, new THREE.Vector3()).sub(shipPos), qFace);
      spaceRig.quaternion.copy(qFace);
      syncSysRig();
    }
    deep.q = was.q || null;
  }

  window.__face = what => {
    const lo = LOCAL.find(o => o.q && o.q.name.toUpperCase() === what); // 'star', 'body', or a planet of this system by name
    const d = lo
      ? lo.dirLocal.clone()
      : what === 'star'
        ? BODY.starDir.clone()
        : navLocal(NAV[0], new THREE.Vector3()).sub(shipPos);
    faceQuat(d, qFace);
    spaceRig.quaternion.copy(qFace);
    syncSysRig();
  };
  window.__navGo = name => {
    const n = NAV.find(x => x.name === name);
    if (n) engage(n);
    return !!n;
  };
  window.__navList = () => NAV.map(n => ({ name: n.name, facts: n.facts, side: [n.t.sx, n.t.sy] }));
  window.__navDebug = () => ({
    target: nav.target,
    lock: navLock && navLock.name,
    travel: !!travel,
    ship: shipPos.toArray().map(v => +v.toFixed(2))
  });
