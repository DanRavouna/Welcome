  // =========================================================
  //  DRIVING THE SHIP: hold the pedal (above the left pod) to fly forward; the fire button (above the right pod) shoots twin
  //  lasers like the chase squadrons' (fireBolt), and shows a reticle in the middle until 10 s after the last shot.
  //  While you drive (pedal or fire in use, and 10 s after), turning the phone turns the ship: the gyro's turns are applied
  //  the opposite way in the camera's own frame, so space stays put while the phone moves, like looking through a window.
  //  Untouched, nothing changes: no gyro listening, no drift, no movement.
  //  The pedal flies through the planet scene you're at (never into a body); at a landmark there is no scene to fly
  //  through, so it only gives the feeling of thrust. A free position is not saved: a reload brings you back to where you
  //  last arrived or flew to.
  // =========================================================
  const DRIVE_HOLD_MS = 10000; // driving (gyro, reticle) lasts this long after the last use
  // Which motion value turns space about each of the camera's axes, and which way (space turns opposite to the phone).
  // From Dan's phone (2026-11-27/28): turning it right came in as beta (positive), tilting it up or down as alpha (it rolled
  // the view when read as roll). So his phone sends alpha, beta, gamma about its x, y, z axes in that order, each turning the
  // way beta does: alpha = up/down, beta = left/right, gamma = roll. Then, on Dan's word (2026-11-28), up/down and
  // left/right each felt reversed: both flipped. Roll is untouched.
  const GYRO = { gain: 1, x: ['alpha', -1], y: ['beta', -1], z: ['gamma', 1] };
  const drive = {
    tucked: true,
    outAt: 0,
    thr: 0,
    lev: 0,
    pid: null,
    spd: 0,
    held: false,
    firing: false,
    last: 0,
    owning: false,
    listening: false,
    gyroT: 0,
    gyroSeen: false,
    since: 0,
    shotUntil: 0,
    fireTimer: 0,
    shots: 0
  };
  const pedalEl = document.getElementById('drivePedal'),
    fireEl = document.getElementById('driveFire');
  const reticleEl = document.getElementById('reticle'),
    gyroNoteEl = document.getElementById('gyroNote');
  const driving = () =>
    drive.held || drive.firing || (drive.last > 0 && performance.now() - drive.last < DRIVE_HOLD_MS);
  const gyroQ = new THREE.Quaternion(),
    gyroE = new THREE.Euler();
  function onGyro(e) {
    const r = e.rotationRate;
    if (!r || ![r.alpha, r.beta, r.gamma].some(v => typeof v === 'number')) return; // (events without numbers: no gyro)
    const now = performance.now(),
      dt = drive.gyroT ? Math.min(0.1, Math.max(0, (now - drive.gyroT) / 1000)) : 0;
    drive.gyroT = now;
    drive.gyroSeen = true;
    if (!dt || travel || deepJump || holo || mapOpen || paused || active === 'sky') return;
    const k = THREE.MathUtils.DEG2RAD * dt * GYRO.gain;
    const rate = a => GYRO[a][1] * (r[GYRO[a][0]] || 0) * k;
    gyroE.set(rate('x'), rate('y'), rate('z'), 'XYZ');
    spaceRig.quaternion.premultiply(gyroQ.setFromEuler(gyroE));
    skyVelX = skyVelY = 0;
    syncSysRig();
  }
  function gyroListen(on) {
    if (on === drive.listening) return;
    drive.listening = on;
    if (on) {
      drive.gyroT = 0;
      drive.gyroSeen = false;
      drive.since = performance.now();
      addEventListener('devicemotion', onGyro);
    } else {
      removeEventListener('devicemotion', onGyro);
      gyroNoteEl.hidden = true;
      saveNav();
    } // (keeps the way you're facing)
  }
  function driveUse() {
    drive.last = performance.now();
    gyroListen(true);
  }
  function driveRelease() {
    // nothing flies or fires on its own (pause, screen off, a window or the map opening...)
    drive.held = drive.firing = false;
    clearInterval(drive.fireTimer);
    drive.fireTimer = 0;
    setThrottle(0);
    fireEl.classList.remove('on');
  }
  // Your lasers fly in your view's frame, with no wobble: both meet exactly in the reticle's centre however the phone turns
  // (Dan, 2026-12-10: "always target the reticle precisely"). They meet where they fade, AIM_AT ahead.
  const AIM_AT = 60;
  function shoot() {
    const from = camera.position.clone().add(shipTmp.set(0, -0.6, -3));
    const to = camera.position.clone().add(shipTmp.set(0, 0, -AIM_AT));
    fireBolt(from, to, 0.35, null, 0, aimLayer, drive.shots + 1);
    drive.shots++;
    drive.shotUntil = performance.now() + DRIVE_HOLD_MS;
    reticleEl.classList.add('on');
    try {
      window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(12);
    } catch (e) {}
  }
  const hold = (el, down, up) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      try {
        el.setPointerCapture(e.pointerId);
      } catch (x) {}
      down();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t =>
      el.addEventListener(t, e => {
        e.stopPropagation();
        up();
      })
    );
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  // The throttle: drag along it; it stays where you leave it (Dan, 2026-12-10). 0 = stopped, 0.1 = the old full speed, 1 = 10x that.
  const thrFill = document.getElementById('thrFill'),
    thrKnob = document.getElementById('thrKnob'),
    thrRead = document.getElementById('thrRead');
  function setThrottle(v) {
    v = Math.max(0, Math.min(1, v));
    if (v < 0.02) v = 0;
    drive.lev = v;
    drive.held = v > 0;
    pedalEl.classList.toggle('on', v > 0);
    const h = pedalEl.clientHeight || 210,
      y = v * (h - 58); // vertical (Dan, 2026-12-10): STOP at the bottom, x10 at the top
    thrKnob.style.transform = `translateY(${-y}px)`;
    thrFill.style.height = y + 29 + 'px';
    thrRead.textContent = v ? '×' + (10 * v).toFixed(1) : 'STOP';
    pedalEl.setAttribute('aria-valuenow', (10 * v).toFixed(1));
  }
  function thrAt(e) {
    const r = pedalEl.getBoundingClientRect();
    setThrottle((r.bottom - e.clientY - 29) / Math.max(1, r.height - 58));
    driveUse();
  }
  pedalEl.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (drive.pid !== null) return;
    drive.pid = e.pointerId;
    try {
      pedalEl.setPointerCapture(e.pointerId);
    } catch (x) {}
    thrAt(e);
  });
  pedalEl.addEventListener('pointermove', e => {
    e.stopPropagation();
    if (e.pointerId === drive.pid) thrAt(e);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t =>
    pedalEl.addEventListener(t, e => {
      e.stopPropagation();
      if (e.pointerId === drive.pid) {
        drive.pid = null;
        driveUse();
      }
    })
  );
  pedalEl.addEventListener('contextmenu', e => e.preventDefault());
  setThrottle(0);
  // The throttle and FIRE stay tucked in the console until you pull them up from it; pulling down puts them back (and stops you).
  function driveTuck(tuck) {
    drive.tucked = tuck;
    document.body.classList.toggle('driveIn', tuck);
    if (tuck) driveRelease();
    else drive.outAt = performance.now();
  }
  document.body.classList.add('driveIn');
  (() => {
    const deck = consoleEl.querySelector('.deck');
    let y0 = null,
      id = null;
    deck.addEventListener('pointerdown', e => {
      e.stopPropagation();
      y0 = e.clientY;
      id = e.pointerId;
      try {
        deck.setPointerCapture(id);
      } catch (x) {}
    });
    deck.addEventListener('pointermove', e => {
      if (e.pointerId !== id || y0 === null) return;
      e.stopPropagation();
      const dy = e.clientY - y0;
      if (dy < -30 && drive.tucked) {
        driveTuck(false);
        y0 = null;
      } else if (dy > 30 && !drive.tucked) {
        driveTuck(true);
        y0 = null;
      }
    });
    ['pointerup', 'pointercancel'].forEach(t =>
      deck.addEventListener(t, e => {
        e.stopPropagation();
        if (e.pointerId === id) {
          y0 = null;
          id = null;
        }
      })
    );
  })();
  hold(
    fireEl,
    () => {
      // a tap fires once; holding keeps firing
      if (drive.firing) return;
      drive.firing = true;
      fireEl.classList.add('on');
      driveUse();
      shoot();
      drive.fireTimer = setInterval(() => {
        if (drive.firing) {
          shoot();
          driveUse();
        }
      }, 180);
    },
    () => {
      if (drive.firing) {
        drive.firing = false;
        fireEl.classList.remove('on');
        clearInterval(drive.fireTimer);
        drive.fireTimer = 0;
        driveUse();
      }
    }
  );
  // every frame, before the flights: the pedal moves the ship; the gyro and reticle switch off when driving ends
  function driveUpdate(dt) {
    const now = performance.now();
    if (drive.listening && !driving()) gyroListen(false);
    if (drive.listening) gyroNoteEl.hidden = drive.gyroSeen || now - drive.since < 2000;
    reticleEl.classList.toggle('on', now < drive.shotUntil);
    const hide = openGroupIdx >= 0 || kbdOpen || !!searchInput.value || homeView === 'groups'; // only on the plain home view: never over app cubes
    if (hide !== document.body.classList.contains('driveHide')) {
      document.body.classList.toggle('driveHide', hide);
      if (hide) {
        driveRelease();
        driveTuck(true);
      }
    }
    if (!drive.tucked && !driving() && now - drive.outAt > DRIVE_HOLD_MS) driveTuck(true); // unused for 10 s (throttle at STOP, not firing): back into the console
    drive.thr += (drive.lev - drive.thr) * Math.min(1, dt * (drive.lev > drive.thr ? 2.5 : 4));
    if (drive.thr < 0.003) {
      drive.thr = 0;
      if (drive.owning) {
        drive.owning = false;
        navWarp = 1;
        travelV = 0;
        worldFov = 55;
      }
      return;
    }
    if (travel || deepJump) {
      drive.owning = false;
      if (drive.lev) setThrottle(0);
      return;
    } // a flight or a warp owns the ship and the view (and stops the throttle: you arrive and stay)
    drive.owning = true;
    const vis = Math.min(2, Math.sqrt(10 * drive.thr)); // the dots and the view: as before up to the old full speed, a little more beyond
    navWarp = 1 + 5 * vis;
    travelV = 0.35 * vis;
    worldFov = 55 + 6 * vis;
    if (!BODY.q) return; // a landmark: no scene to fly through
    if (nav.target) {
      nav.target = null;
      navOffset.set(0, 0, 0);
    } // leaving the spot you flew to
    const fwd = navTmp2.set(0, 0, -1).applyQuaternion(qInvTmp.copy(spaceRig.quaternion).invert());
    // Speed comes from what you're heading for (Dan, 2026-12-10): a body of this scene, or a far planet of the system, that lies
    // on your path; heading for nothing, from the nearest body (as before, at most 2000). Every step stays well short of any surface.
    let nearest = Infinity,
      ahead = null;
    const onPath = (c, r) => {
      const v = c.clone().sub(shipPos),
        along = v.dot(fwd);
      if (along <= 0) return;
      const off = v.clone().addScaledVector(fwd, -along).length(),
        d = v.length() - r;
      if (off < Math.max(3 * r, 0.06 * along) && (!ahead || d < ahead.d)) ahead = { d };
    };
    const bodies = NAV.map(n => {
      const c = navLocal(n, new THREE.Vector3());
      nearest = Math.min(nearest, c.distanceTo(shipPos) - n.bodyR);
      onPath(c, n.bodyR);
      return { c, r: n.bodyR };
    });
    measureLocal();
    // a far planet near the reticle (within FAR_CONE): you fly straight at it, however slightly off you're aiming (at these distances
    // a tenth of a degree misses it by millions of km), unless something of this scene is on your path first
    let far = null,
      farA = FAR_CONE;
    LOCAL.forEach(o => {
      if (!o.q) return;
      const a = o.dirLocal.angleTo(fwd);
      if (a < farA) {
        farA = a;
        far = o;
      }
    });
    if (far) {
      const d = far.distKm * k - (far.diamKm / 2) * k;
      if (!ahead || d < ahead.d) {
        ahead = { d };
        fwd.copy(far.dirLocal);
      } else far = null;
    }
    const base = ahead ? 0.45 * ahead.d : Math.min(2000, Math.max(0.15, 0.45 * nearest));
    const speed = Math.max(0.15, base) * 10 * drive.thr; // 10x the old top speed at the end of the throttle
    drive.spd = speed;
    drive.near = ahead ? ahead.d : nearest;
    drive.far = far ? far.id : null;
    const next = shipPos
      .clone()
      .addScaledVector(fwd, Math.min(speed * dt, Math.max(0.01, 0.3 * Math.min(nearest, ahead ? ahead.d : Infinity)))); // never more than a third of the way to a surface in one frame
    if (bodies.some(b => next.distanceTo(b.c) < b.r * 1.08 && next.distanceTo(b.c) < shipPos.distanceTo(b.c))) return; // never into a planet or moon
    shipPos.copy(next);
    // close enough that the far planet shows at its real size: it becomes the planet you're at, at the distance it really is
    if (
      far &&
      ((far.diamKm / far.distKm) * (innerHeight / 2)) / Math.tan(THREE.MathUtils.degToRad(worldFov / 2)) >= LOCAL_PX[1]
    )
      driveArrive(far); // (its real size, not its marker's)
  }
  const FAR_CONE = 0.1; // rad, about 6 deg
  function driveArrive(o) {
    measureLocal();
    const dir = o.dirLocal.clone(),
      dKm = o.distKm;
    arriveAt(o.host, dir, o.q.name); // the one way to be at a place (the same a warp uses at its swap)
    shipPos.copy(dir).multiplyScalar(KM_SCENE - dKm * k);
    sysWorld.position.copy(shipPos).negate();
    syncSysRig();
    measureLocal();
    saveDeep();
  }
  window.__driveDebug = () => ({
    thr: +drive.thr.toFixed(3),
    held: drive.held,
    firing: drive.firing,
    driving: driving(),
    listening: drive.listening,
    shots: drive.shots,
    reticle: reticleEl.classList.contains('on'),
    gyroNote: !gyroNoteEl.hidden,
    hidden: document.body.classList.contains('driveHide'),
    tucked: drive.tucked,
    navWarp,
    owning: drive.owning,
    ship: shipPos.toArray(),
    target: nav.target,
    bolts: bolts.length,
    lev: drive.lev,
    spd: drive.spd,
    near: drive.near,
    far: drive.far,
    read: thrRead.textContent,
    aim: bolts
      .filter(b => b.g.parent === aimLayer)
      .map(b => {
        const v = b.g.getWorldPosition(new THREE.Vector3()).project(camera);
        return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
      }),
    /* your lasers on screen, px */ q: spaceRig.quaternion.toArray(),
    fwd: new THREE.Vector3(0, 0, -1).applyQuaternion(spaceRig.quaternion.clone().invert()).toArray(),
    up: new THREE.Vector3(0, 1, 0).applyQuaternion(spaceRig.quaternion.clone().invert()).toArray(),
    bodyDist: BODY.q
      ? (() => {
          const v = new THREE.Vector3();
          BODY.group.getWorldPosition(v);
          return v.distanceTo(camera.position) - BODY.eqKm * k;
        })()
      : null
  });

  // The dashing ship: one of the passing-ship models, flown across just in front of the cubes
  function startDash(yPx, done) {
    const g = SHIP_MODELS[Math.floor(Math.random() * SHIP_MODELS.length)]();
    const z = 1.6,
      depth = camera.position.z - z;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = tanH * depth * camera.aspect,
      wy = (1 - (2 * yPx) / innerHeight) * tanH * depth;
    g.scale.setScalar((2 * halfW * 0.2) / 1.5); // about a fifth of the screen wide
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); // nose to the right
    g.rotateZ(0.25); // banked a little, like it's swooping in
    g.traverse(o => {
      o.renderOrder = 50;
    });
    scene.add(g);
    dash = { g, t: 0, dur: 0.55, x0: -halfW - 1.5, x1: halfW + 1.5, y: wy, z, done };
    rLine.classList.add('on');
  }
  const dashV = new THREE.Vector3();
  function updateDash(dt) {
    if (!dash) return;
    dash.t += dt;
    const p = Math.min(1, dash.t / dash.dur),
      e = p * p * (3 - 2 * p) * 0.25 + p * 0.75; // fast, nearly even
    dash.g.position.set(dash.x0 + (dash.x1 - dash.x0) * e, dash.y, dash.z);
    dashV.copy(dash.g.position);
    dashV.x -= 0.5 * dash.g.scale.x; // the line starts at the ship's tail
    dashV.project(camera);
    rLine.style.width = Math.max(0, Math.min(innerWidth, ((dashV.x + 1) / 2) * innerWidth)) + 'px';
    if (p >= 1) {
      rLine.style.width = '100%';
      scene.remove(dash.g);
      dash.g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.isSpriteMaterial) o.material.dispose();
      });
      const cb = dash.done;
      dash = null;
      cb();
    }
  }
