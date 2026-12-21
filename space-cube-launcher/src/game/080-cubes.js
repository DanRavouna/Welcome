  // =========================================================
  //  CUBES
  //  Used by other files: appLayer, makeItem, disposeItem, camBaseZ, arrivalT, arrivalHeld, easeOutCubic, easeOutBack,
  //    holdArrival, releaseArrival, advanceArrival, playArrival, INSETS, gridPositions, layout
  // =========================================================
  function roundedBox(size, radius, seg) {
    const g = new THREE.BoxGeometry(size, size, size, seg, seg, seg);
    const pos = g.attributes.position,
      nor = g.attributes.normal;
    const inner = size / 2 - radius;
    const v = new THREE.Vector3(),
      c = new THREE.Vector3(),
      n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      c.set(
        Math.max(-inner, Math.min(inner, v.x)),
        Math.max(-inner, Math.min(inner, v.y)),
        Math.max(-inner, Math.min(inner, v.z))
      );
      n.subVectors(v, c).normalize();
      v.copy(c).addScaledVector(n, radius);
      pos.setXYZ(i, v.x, v.y, v.z);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    pos.needsUpdate = nor.needsUpdate = true;
    return g;
  }
  const CUBE = 0.95;
  const geo = roundedBox(CUBE, CUBE * 0.14, 20);
  const haloTex = glowTexture('rgba(110,190,255,0.6)');
  const appLayer = new THREE.Group();
  scene.add(appLayer);

  // Builds one app cube "item". Opacity values are the item's full-visibility levels.
  // Inside walls of an app cube: plain glass only. Showing the icons on the inside walls
  // made dark, mirrored "shadow" copies of the icons visible through the front.
  function glassBackTexture() {
    const S = 256,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,255,255,0.144)';
    x.fillRect(0, 0, S, S); // tinted clock-cyan via material colour
    return new THREE.CanvasTexture(c);
  }
  const appBackTex = glassBackTexture();

  function makeItem(data, tex, frontOp, backOp) {
    const glass = {
      map: tex,
      transparent: true,
      depthWrite: false,
      metalness: 0.1,
      roughness: 0.1,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.4
    };
    const front = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial(Object.assign({ side: THREE.FrontSide, opacity: frontOp }, glass))
    );
    const backTex = appBackTex;
    const back = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial(
        Object.assign({}, glass, {
          side: THREE.BackSide,
          opacity: backOp,
          map: backTex,
          emissiveMap: backTex,
          color: new THREE.Color(GLASS),
          emissive: new THREE.Color(GLASS)
        })
      )
    );
    front.renderOrder = 3;
    back.renderOrder = 1;
    front.add(back);
    front.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0));

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0
      })
    );
    halo.scale.set(2.6, 2.6, 1);
    halo.position.z = -0.6;
    const label = labelSprite(data.name);
    label.position.y = -0.85;

    const holder = new THREE.Group();
    holder.add(halo, front, label);
    holder.visible = false;
    appLayer.add(holder);

    return {
      data,
      holder,
      mesh: front,
      back,
      halo,
      label,
      frontOp,
      backOp,
      velX: (Math.random() - 0.5) * 0.4,
      velY: 0.15 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      base: new THREE.Vector3(),
      scale: 1,
      selP: 0,
      vis: 0,
      visTarget: 0,
      origin: null
    };
  }

  function disposeItem(it) {
    liveLabels.delete(it.label);
    it.holder.traverse(o => {
      if (o.material) {
        if (o.material.map && o.material.map !== haloTex && o.material.map !== appBackTex) o.material.map.dispose();
        o.material.dispose();
      }
    });
    appLayer.remove(it.holder);
  }
  // Grid layout: 2 columns in portrait, 3 in landscape. Camera fits a 6-cube grid.
  // ---- Arrival: the fly-in played on unlock (and when the launcher first starts) ----
  let camBaseZ = 0,
    arrivalT = 1,
    arrivalHeld = false; // arrivalT: 0 -> 1 over the fly-in; 1 = done
  const ARRIVAL_S = 1.7;
  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeOutBack = x => {
    const k = 1.6,
      p = x - 1;
    return 1 + (k + 1) * p * p * p + k * p * p;
  };
  // the screen goes off: the next unlock plays the fly-in from its first frame (drawn now, held until then)
  function holdArrival() {
    arrivalT = 0;
    arrivalHeld = true;
    document.body.classList.add('arriving');
  }
  // unlocked (or back on screen after it was prepared): the held fly-in plays
  function releaseArrival() {
    if (!arrivalHeld) return;
    arrivalHeld = false;
    restartClock();
    requestCoverHide();
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('arriving')));
  }
  // every frame: the fly-in moves on (not while it is held); seconds: the time since the last frame
  function advanceArrival(seconds) {
    if (!arrivalHeld) arrivalT = Math.min(1, arrivalT + Math.min(seconds, 0.05) / ARRIVAL_S);
  }
  function playArrival() {
    arrivalT = 0;
    if (typeof requestCoverHide === 'function') requestCoverHide();
    document.body.classList.add('arriving'); // tuck the clock, buttons and console away instantly...
    void document.body.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('arriving'))); // ...then slide them in
  }
  // system bars (Android app only): CSS px covered by the status bar / gesture bar
  const INSETS = { top: 0, bottom: 0 };
  const CLOCK_BASE = 1.4;
  let CLOCK_SPACE = CLOCK_BASE;
  const CONSOLE_BASE = 2.2;
  let CONSOLE_SPACE = CONSOLE_BASE; // empty band kept at the bottom for the Saturn-style console (coming next)
  function gridPositions(items) {
    const aspect = innerWidth / innerHeight;
    const cols = aspect < 1 ? 2 : 3;
    const n = items.length;
    const gx = 1.7,
      gy = 1.75;
    const rows6 = Math.ceil(6 / cols);
    const topY = ((rows6 - 1) / 2) * 1.75 + 0.1 - CLOCK_SPACE / 2 + CONSOLE_SPACE / 2;
    const usedRows = Math.ceil(n / cols);
    items.forEach((c, i) => {
      const row = Math.floor(i / cols),
        inRow = Math.min(cols, n - row * cols),
        col = i % cols;
      c.sizeMul = c.sizeMul || 1;
      c.arrIdx = i;
      c.base.set((col - (inRow - 1) / 2) * gx, ((usedRows - 1) / 2 - row) * gy + topY - ((rows6 - 1) / 2) * 1.75, 0);
    });
  }
  function layout() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const most = 6; // fixed zoom: the grid of 6 recent apps
    const cols = aspect < 1 ? 2 : 3,
      rows = Math.ceil(most / cols);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // fit the grid, then widen the top/bottom reserves by the system bars and fit again
    const fitZ = () => {
      const w = (cols - 1) * 1.7 + 1.8,
        h = (rows - 1) * 1.75 + 2.2 + CLOCK_SPACE + CONSOLE_SPACE;
      return Math.max(h / (2 * tanH), w / (2 * tanH * aspect)) + 0.6;
    };
    CLOCK_SPACE = CLOCK_BASE;
    CONSOLE_SPACE = CONSOLE_BASE;
    for (let k = 0; k < 2; k++) {
      const wpp = (2 * tanH * fitZ()) / innerHeight; // world units per screen pixel
      CLOCK_SPACE = CLOCK_BASE + INSETS.top * wpp;
      CONSOLE_SPACE = CONSOLE_BASE + INSETS.bottom * wpp;
    }
    camera.position.set(0, 0, fitZ());
    spaceRig.position.copy(camera.position);
    syncSysRig();
    camBaseZ = camera.position.z;
    try {
      if (recentItems.length) {
        gridPositions(recentItems);
        recentItems.forEach(it => (it.targetBase = it.base.clone()));
      }
    } catch (e) {} // (not created yet at first layout)
  }
