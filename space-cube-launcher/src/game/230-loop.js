  // =========================================================
  //  LOOP
  // =========================================================
  const clock = new THREE.Clock();
  let prev = performance.now();
  const tmp = new THREE.Vector3();
  const smooth = p => p * p * (3 - 2 * p);

  function updateItem(c, t, dt, f) {
    // visibility transition (0 hidden, 1 shown) for entering/leaving a group
    c.vis += (c.visTarget - c.vis) * Math.min(CFG.groupOpenSpeed * dt, 1);
    if (Math.abs(c.visTarget - c.vis) < 0.002) c.vis = c.visTarget;
    c.holder.visible = c.vis > 0.01 && appFade > 0.01;
    if (!c.holder.visible) return;
    const v = smooth(c.vis);

    if (active !== c) {
      spin(c.mesh, c.velX * dt, c.velY * dt);
      c.velX *= f;
      c.velY *= f;
      if (Math.abs(c.velY) < CFG.cubeIdleSpin) c.velY += (CFG.cubeIdleSpin - c.velY) * Math.min(1.2 * dt, 1);
    }
    c.minis.forEach(m => {
      m.rotation.x += m.userData.spin.x * dt;
      m.rotation.y += m.userData.spin.y * dt;
    });

    const isSel = selected === c;
    // selection runs on a 0..1 timeline with ease-in-out, so growing, moving forward
    // and the glow all start gently, speed up, then settle (no pop)
    c.selP = Math.max(0, Math.min(1, c.selP + ((isSel ? 1 : -1) * dt) / CFG.selectSeconds));
    let e;
    if (isSel) {
      // pressed: react straight away (fast start), overshoot a touch, settle...
      const p = c.selP - 1,
        k = 1.9;
      e = 1 + (k + 1) * p * p * p + k * p * p; // ease-out-back
    } else {
      e = c.selP * c.selP * (3 - 2 * c.selP); // let go: smooth ease-in-out back down
    }
    // ...then keep pulsing gently while it stays selected
    const pulse = isSel && c.selP >= 1 ? Math.sin((t - (c.pulseT0 || t)) * 4.2) * 0.025 : 0;
    if (isSel && c.selP < 1) c.pulseT0 = t + 0.0; // pulse starts right after the settle
    c.scale = 1 + (CFG.selectedScale - 1) * e + pulse;
    if (c.flyOff) {
      // flicked away: shoot up off the screen
      c.base.y += dt * 16;
      if (c.vis < 0.03) {
        c.flyOff = false;
        if (c.targetBase) c.base.copy(c.targetBase);
      }
    } else if (c.targetBase && opening !== c) c.base.lerp(c.targetBase, Math.min(10 * dt, 1)); // glide when the list re-orders (not while it's flying into the screen)
    let s = c.scale * (0.6 + 0.4 * appFade) * (c.sizeMul || 1);

    // position: home cubes recede when hidden; app cubes emerge from their group cube
    tmp.set(
      c.base.x,
      c.base.y + Math.sin(t * CFG.cubeBobSpeed + c.phase) * CFG.cubeBobHeight - (1 - appFade) * 0.6,
      c.base.z + 0.5 * e
    );
    if (c.kind === 'app' && !c.origin && !c.inGroup && recentCache.has(keyOf(c.data))) s *= 0.3 + 0.7 * v; // recent cubes pop in/out
    if (c.kind === 'app' && c.origin) {
      tmp.lerpVectors(c.origin, tmp, v);
      s *= 0.25 + 0.75 * v;
    } else if (c.kind === 'group') {
      const isOpened = openGroupIdx >= 0 && groupItems[openGroupIdx] === c;
      if (isOpened)
        s *= v * v; // opened group shrinks away where it stands
      else tmp.z -= (1 - v) * 3; // the other groups fall back
    }

    // app opening animation
    let others = 1;
    if (opening) {
      if (opening === c && c.viaEgg)
        others = 1 - smooth(openP); // the egg's own cube flies instead (placeEggFly)
      else if (opening === c) {
        tmp.lerp(new THREE.Vector3(0, 0, camera.position.z - 1.4), smooth(openP));
        s *= 1 + smooth(openP) * 1.6;
      } else others = 1 - smooth(openP);
    }
    // scrolling inside a big group: shift the list, fade cubes leaving the visible band
    c.scrollFade = 1;
    if (c.inGroup) {
      tmp.y += groupScroll;
      const band = scrollBand();
      const over = Math.max(0, tmp.y - band.top, band.bottom - tmp.y);
      c.scrollFade = Math.max(0, 1 - over / 0.6);
    }
    // drag & drop: follow the finger, then glide home with ease-in-out
    if (c.dragPos && (c.dragBlend > 0 || dragging === c)) {
      c.dragBlend =
        dragging === c
          ? Math.min(1, c.dragBlend + dt / 0.18) // lift: glide to the finger
          : Math.max(0, c.dragBlend - dt / 0.35); // let go: glide home
      const b = c.dragBlend * c.dragBlend * (3 - 2 * c.dragBlend);
      tmp.lerp(c.dragPos, b);
      s *= 1 - 0.25 * b; // a bit smaller while carried
    }
    if (arrivalT < 1) {
      // arrival: cubes rise and pop into place one after another
      const local = Math.max(0, Math.min(1, (arrivalT - 0.3 - (c.arrIdx || 0) * 0.06) / 0.4));
      s *= Math.max(0, easeOutBack(local));
      tmp.y -= (1 - easeOutCubic(local)) * 1.2;
    }
    if (c.regrow !== undefined && c.regrow < 1) {
      // after a drop into an egg: grow back from nothing
      c.regrow = Math.min(1, c.regrow + dt / 0.7);
      const g = c.regrow * c.regrow * (3 - 2 * c.regrow);
      s *= g;
    }
    c.holder.position.copy(tmp);
    c.holder.scale.set(s, s, s);

    const a = appFade * v * others * (c.scrollFade === undefined ? 1 : c.scrollFade);
    c.mesh.material.opacity = Math.min(1, c.frontOp * CFG.cubeGlassOpacity) * a;
    c.back.material.opacity = Math.min(1, c.backOp * CFG.cubeGlassOpacity) * a;
    c.minis.forEach(m => (m.material.opacity = a));
    c.label.material.opacity = a * (opening ? 1 - smooth(openP) : 1);
    const ge = Math.min(1, Math.max(0, e));
    c.halo.material.opacity = (0.18 + ge * (0.67 + Math.sin(t * 4.2) * 0.15)) * a; // glow pulses in step with the cube
  }

  let oneFrame = false,
    coverPending = 0;
  function requestCoverHide() {
    coverPending = 2;
  } // wait 2 drawn frames so the frame is really on screen
  function drawOneFrame() {
    oneFrame = true;
    try {
      tick();
    } finally {
      oneFrame = false;
    }
  }
  function tick() {
    const tickW0 = performance.now(); // (the battery test measures each frame's work)
    if (resumeAt) {
      const d = tickW0 - resumeAt;
      resumeAt = 0;
      if (d > 400) appNote('slow-resume', d);
    } // Settings > Restarts
    const t = clock.getElapsedTime();
    if (arrivalT < 1) {
      if (!arrivalHeld)
        arrivalT = Math.min(1, arrivalT + Math.min((performance.now() - prev) / 1000, 0.05) / ARRIVAL_S);
      const e = easeOutCubic(arrivalT);
      camera.position.z = camBaseZ + (1 - e) * 9; // start further back, glide forward to the ship
      spaceRig.position.copy(camera.position);
      warp = 1 + Math.pow(1 - e, 2) * 28; // dots rush past at the start, then calm down
    } else warp = navWarp;
    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    const f = Math.pow(Math.pow(CFG.cubeSpinCoast, 60), dt);

    driveUpdate(dt);
    updateField(t, dt);
    updateShips(dt);
    updateDash(dt);
    navUpdate(dt);
    sunDirU.value.copy(BODY.starDir).applyQuaternion(spaceRig.quaternion); // starlight turns with space
    if (BODY.mesh) BODY.mesh.rotation.y += dt * 0.05;
    if (BODY.ringMat) {
      BODY.group.getWorldPosition(BODY.ringMat.uniforms.center.value);
      BODY.ringMat.uniforms.ringN.value.copy(BODY.axis).applyQuaternion(spaceRig.quaternion);
    }
    updateMoons(dt);
    if (active !== 'sky' && !travel && !deepJump) {
      spaceRig.rotation.y += skyVelY * dt;
      spaceRig.rotation.x += skyVelX * dt;
      skyVelY += ((nav.target || !BODY.q || driving() ? 0 : CFG.skyTurnSpeed) - skyVelY) * Math.min(0.6 * dt, 1); // parked at a body, or driving: no slow drift
      skyVelX *= Math.pow(0.4, dt);
    }
    appFade += ((appsVisible ? 1 : 0) - appFade) * Math.min(6 * dt, 1);
    if (openGroupIdx >= 0 && active !== 'sky') {
      // scroll coasting + springing back from the ends
      const max = appItemsFor(openGroupIdx).scrollMax || 0;
      groupScroll += groupScrollVel * dt;
      groupScrollVel *= Math.pow(0.04, dt);
      if (groupScroll < 0) {
        groupScroll += (0 - groupScroll) * Math.min(10 * dt, 1);
        groupScrollVel = 0;
      }
      if (groupScroll > max) {
        groupScroll += (max - groupScroll) * Math.min(10 * dt, 1);
        groupScrollVel = 0;
      }
    }

    if (opening) {
      openP = Math.max(0, Math.min(1, openP + (openDir * dt) / CFG.appOpenSeconds));
      if (openDir > 0 && openP >= 0.85) {
        if (opening.targetBase) opening.base.copy(opening.targetBase); // hidden behind the app: settle into its slot for the return
        if (NATIVE) {
          // hand over to the real app, then reset the animation behind it
          if (!opening.launched) {
            opening.launched = true;
            opening.data.work && window.Launcher.launchAs
              ? window.Launcher.launchAs(opening.data.pkg, opening.data.activity, opening.data.user)
              : window.Launcher.launch(opening.data.pkg, opening.data.activity);
            setTimeout(() => {
              openDir = -1;
            }, 450);
          }
        } else appScreen.classList.add('show');
      }
      placeEggFly();
      if (openDir < 0 && openP <= 0) {
        if (opening) opening.launched = false;
        endEggFly(opening);
        opening = null;
        openDir = 0;
      }
    }

    groupItems.forEach(c => updateItem(c, t, dt, f));
    recentCache.forEach(c => updateItem(c, t, dt, f));
    appItemsByGroup.forEach(list => list.forEach(c => updateItem(c, t, dt, f)));
    resultCache.forEach(c => updateItem(c, t, dt, f));

    // tags are softer while the cubes are showing, hidden while an app or settings is open
    const settingsOpen = settingsEl.classList.contains('show');
    updateHud(opening || settingsOpen || travel || deepJump ? 0 : 1 - (1 - CFG.tagOpacityWithCubes) * appFade);
    navHud();
    syncSysRig();
    updateOccluders();
    deepUpdate(dt);
    updateStreaks(dt);
    updateRoute();
    // 1) far pass: stars, the star and planet you're at, its moons   2) space layer: dots, ships, whale (hidden behind planets)
    // 3) UI layer: your cubes (and the checklist ship), always on top
    renderer.autoClear = false;
    renderer.clear();
    const n0 = camera.near,
      f0 = camera.far,
      fov0 = camera.fov;
    camera.rotation.set(
      camMove.pitch + (Math.random() - 0.5) * 0.012 * camMove.shake,
      (Math.random() - 0.5) * 0.012 * camMove.shake,
      camMove.roll
    );
    camera.updateMatrixWorld();
    camera.fov = worldFov;
    camera.near = 1;
    camera.far = 3000;
    camera.updateProjectionMatrix();
    renderer.render(skyScene, camera); // 0) the starry backdrop
    renderer.clearDepth();
    camera.near = sysNear;
    camera.far = Math.max(3000, 2 * BODY.group.position.distanceTo(shipPos));
    camera.updateProjectionMatrix(); // (driven far from it: it shrinks away, never cut off)
    renderer.render(sysScene, camera);
    if (warpVeil > 0.003) {
      veilMat.uniforms.k.value = warpVeil;
      veilMat.uniforms.aspect.value = innerWidth / innerHeight;
      renderer.render(veilScene, veilCam);
    }
    camera.near = n0;
    camera.far = f0;
    camera.updateProjectionMatrix();
    renderer.clearDepth();
    appLayer.visible = false;
    if (dash) dash.g.visible = false;
    // 2a) the flying dots, hidden wherever a planet covers the screen
    shipLayer.visible = false;
    occluders.visible = false;
    const stV = streaks.visible;
    streaks.visible = false;
    nearOcc.visible = true;
    renderer.render(scene, camera);
    renderer.clearDepth();
    // 2b) ships, whale, squadrons and warp streaks, with true depth against the planets
    field.visible = false;
    nearOcc.visible = false;
    shipLayer.visible = true;
    occluders.visible = true;
    streaks.visible = stV;
    renderer.render(scene, camera);
    field.visible = true;
    camera.fov = fov0;
    camera.updateProjectionMatrix();
    camera.rotation.set(0, 0, 0);
    camera.updateMatrixWorld(); // your cubes stay level
    renderer.clearDepth();
    appLayer.visible = true;
    if (dash) dash.g.visible = true;
    spaceRig.visible = false;
    occluders.visible = false;
    streaks.visible = false;
    renderer.render(scene, camera);
    spaceRig.visible = true;
    occluders.visible = true;
    if (coverPending > 0 && !oneFrame && --coverPending === 0) {
      try {
        if (window.Launcher && window.Launcher.hideCover) window.Launcher.hideCover();
      } catch (e) {}
    }
    batFrame(tickW0);
    if (!paused && !oneFrame && !mapOpen) requestAnimationFrame(tick);
  }
  let paused = false,
    mapOpen = false,
    resumeAt = 0; // resumeAt: back on screen, waiting for the first frame
  function openMap() {
    if (!window.SpaceMap || deepJump || travel) return;
    closeEverything();
    cancelLock();
    mapOpen = true;
    window.SpaceMap.open();
  }
  window.SpaceMapClosed = () => {
    if (!mapOpen) return;
    mapOpen = false;
    prev = performance.now();
    requestAnimationFrame(tick);
  };
  document.getElementById('mapBtn').addEventListener('click', openMap);
  syncPhoneRecents();
  refreshRecents();
  setHomeView('recent');
  playArrival(); // fly in when the launcher starts
