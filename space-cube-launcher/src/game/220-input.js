  // =========================================================
  //  INPUT
  //  Used by other files: spin, selected, active, stopSkySpin, spinSky, dragging
  //  Changed by other files: selected (the cube picked: a tap or an app opening picks it; search, the recent list and Back let go)
  // =========================================================
  const el = renderer.domElement;
  const raycaster = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  function pick(px, py) {
    const items = currentItems().filter(it => it.vis > 0.6);
    ndc.set((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(
      items.map(c => c.mesh),
      false
    );
    return hits.length ? items.find(c => c.mesh === hits[0].object) : null;
  }

  const qx = new THREE.Quaternion(),
    qy = new THREE.Quaternion();
  const AX = new THREE.Vector3(1, 0, 0),
    AY = new THREE.Vector3(0, 1, 0);
  function spin(mesh, dx, dy) {
    qy.setFromAxisAngle(AY, dx);
    qx.setFromAxisAngle(AX, dy);
    mesh.quaternion.premultiply(qy).premultiply(qx);
  }

  // (spin values come from CFG at the top of the script)
  const WINDOW_MS = 100,
    HOLD_MS = 120,
    TAP_MOVE = 10,
    TAP_MS = 280;

  let selected = null,
    active = null;
  let lastX = 0,
    lastY = 0,
    downX = 0,
    downY = 0,
    downT = 0,
    samples = [];
  let skyVelY = 0.015,
    skyVelX = 0;
  // a mover takes over the view (a flight, a jump, driving): the sky stops turning
  function stopSkySpin() {
    skyVelX = skyVelY = 0;
  }
  // every frame the sky is free (you're not dragging it, no flight or jump): it turns on and slows down; parked at a body, or
  // driving, it doesn't drift
  function spinSky(dt) {
    spaceRig.rotation.y += skyVelY * dt;
    spaceRig.rotation.x += skyVelX * dt;
    skyVelY += ((nav.target || !BODY.q || driving() ? 0 : CFG.skyTurnSpeed) - skyVelY) * Math.min(0.6 * dt, 1);
    skyVelX *= Math.pow(0.4, dt);
  }

  el.addEventListener('pointerdown', e => {
    if (opening) return;
    el.setPointerCapture(e.pointerId);
    lastX = downX = e.clientX;
    lastY = downY = e.clientY;
    downT = performance.now();
    samples = [{ x: e.clientX, y: e.clientY, t: downT }];
    const hit = pick(e.clientX, e.clientY);
    active = hit || 'sky';
    if (hit) {
      hit.velX = hit.velY = 0;
    }
    // hold an APP cube still for a moment to pick it up and drag it (e.g. into an egg)
    clearTimeout(liftTimer);
    if (hit)
      liftTimer = setTimeout(() => {
        if (active === hit && Math.hypot(lastX - downX, lastY - downY) < TAP_MOVE) startDrag(hit, lastX, lastY);
      }, LIFT_MS);
  });

  el.addEventListener('pointermove', e => {
    if (dragging) {
      moveDrag(e.clientX, e.clientY);
      return;
    }
    if (!active) return;
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    if (active === 'sky') {
      spaceRig.rotation.y += dx * CFG.skyDragSensitivity;
      spaceRig.rotation.x += dy * CFG.skyDragSensitivity;
    } else spin(active.mesh, dx * CFG.cubeSpinSensitivity, dy * CFG.cubeSpinSensitivity);
    lastX = e.clientX;
    lastY = e.clientY;
    const now = performance.now();
    samples.push({ x: e.clientX, y: e.clientY, t: now });
    while (samples.length > 2 && now - samples[0].t > WINDOW_MS) samples.shift();
  });

  function endPointer(e) {
    clearTimeout(liftTimer);
    if (dragging) {
      endDrag();
      active = null;
      return;
    }
    if (!active) return;
    const now = performance.now();
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    const isTap = moved < TAP_MOVE && now - downT < TAP_MS;

    if (active !== 'sky' && isTap) {
      // 1st tap selects; tapping the selected cube again opens it
      const c = active;
      if (selected === c) openApp(c);
      else selected = c;
      active = null;
      return;
    }
    if (active === 'sky' && isTap) {
      const kbdUp = document.getElementById('kbd').classList.contains('show');
      if (!kbdUp && !selected && navTap(e.clientX, e.clientY)) {
        active = null;
        return;
      } // planets: lock on / go
      selected = null;
      active = null;
      showKbd(false);
      return; // tap on space closes the keyboard
    }

    const last = samples[samples.length - 1],
      first = samples[0];
    let vx = 0,
      vy = 0;
    if (last && samples.length >= 2 && now - last.t <= HOLD_MS) {
      const dt = Math.max((last.t - first.t) / 1000, 0.008);
      vx = (last.x - first.x) / dt;
      vy = (last.y - first.y) / dt;
    }
    if (active === 'sky') {
      skyVelY = vx * CFG.skyDragSensitivity;
      skyVelX = vy * CFG.skyDragSensitivity;
    } else if (recentItems.includes(active) && vy < -900 && Math.abs(vy) > Math.abs(vx) * 1.4) {
      dismissRecent(active); // flicked up: close it, like swiping away in Recents
    } else {
      active.velX = vx * CFG.cubeSpinSensitivity;
      active.velY = vy * CFG.cubeSpinSensitivity;
      selected = active;
    }
    active = null;
  }
  // ---- drag & drop to favourite ----
  const LIFT_MS = 380;
  let liftTimer = null,
    dragging = null;
  const dragGhost = document.getElementById('dragGhost');
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.6); // cube floats a little in front of the grid
  const dragHit = new THREE.Vector3();
  function eggUnder(x, y) {
    return eggs.findIndex(egg => {
      const r = egg.getBoundingClientRect();
      return x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14;
    });
  }
  function startDrag(c, x, y) {
    dragging = c;
    if (selected === c) selected = null; // no selection pop while carrying
    buzz(12);
    eggs.forEach(egg => egg.classList.add('target'));
    dragGhost.style.backgroundImage = `url(${appIconURL(c.data)})`;
    moveDrag(x, y);
  }
  function moveDrag(x, y) {
    const c = dragging;
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
      c.dragPos = c.dragPos || new THREE.Vector3();
      c.dragPos.copy(dragHit);
    }
    c.dragBlend = c.dragBlend || 0; // eases up to 1 in updateItem: the cube glides to your finger
    // over the console the cube would hide behind the chrome, so show a floating icon there
    const overConsole = y > consoleEl.getBoundingClientRect().top + 10;
    dragGhost.style.left = x + 'px';
    dragGhost.style.top = y + 'px';
    dragGhost.classList.toggle('show', overConsole);
    const over = eggUnder(x, y);
    eggs.forEach((egg, i) => egg.classList.toggle('over', i === over));
    c.dragOverEgg = over;
  }
  function endDrag() {
    const c = dragging;
    dragging = null;
    eggs.forEach(egg => egg.classList.remove('target', 'over'));
    if (c.dragOverEgg >= 0) {
      const i = c.dragOverEgg,
        egg = eggs[i],
        swap = egg.querySelector('.swap');
      // 1) the carried icon flies into the egg's centre and shrinks into it
      const r = egg.getBoundingClientRect();
      dragGhost.classList.add('show', 'fly');
      requestAnimationFrame(() => {
        dragGhost.style.left = r.left + r.width / 2 + 'px';
        dragGhost.style.top = r.top + r.height / 2 + 'px';
        dragGhost.style.transform = 'scale(.35)';
        dragGhost.style.opacity = '0';
      });
      // 2) meanwhile the old favourite shrinks away...
      swap.classList.remove('in');
      swap.classList.add('out');
      setTimeout(() => {
        // 3) ...and the new one takes its place, popping in and settling
        FAVS[i] = keyOf(c.data);
        saveGroups();
        renderEggs();
        swap.classList.remove('out');
        void swap.offsetWidth;
        swap.classList.add('in');
        egg.classList.add('press');
        setTimeout(() => egg.classList.remove('press'), 300);
        buzz([10, 40, 18]);
      }, 280);
      setTimeout(() => {
        dragGhost.classList.remove('show', 'fly');
        dragGhost.style.transform = '';
        dragGhost.style.opacity = '';
      }, 340);
      // 4) the cube you carried reappears gradually back in its own spot
      c.dragBlend = 0;
      c.regrow = 0;
    } else {
      dragGhost.classList.remove('show');
      c.dragBlend = Math.min(c.dragBlend, 0.999); // dropped elsewhere: it glides back home
    }
    c.dragOverEgg = -1;
  }

  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);

  document.getElementById('usageAsk').addEventListener('click', () => {
    try {
      window.Launcher.openUsageAccess();
    } catch (e) {}
  });
