  // =========================================================
  //  CUBES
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
  const MINI = 0.24;
  const miniGeo = roundedBox(MINI, MINI * 0.18, 6);
  const haloTex = glowTexture('rgba(110,190,255,0.6)');
  const appLayer = new THREE.Group();
  scene.add(appLayer);

  // Builds one cube "item" (group or app). Opacity values are the item's full-visibility levels.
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

  function makeItem(kind, data, tex, frontOp, backOp) {
    const glass = {
      map: tex,
      transparent: true,
      depthWrite: false,
      metalness: 0.1,
      roughness: 0.1,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: kind === 'group' ? 0.25 : 0.4
    };
    const front = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial(Object.assign({ side: THREE.FrontSide, opacity: frontOp }, glass))
    );
    const backTex = kind === 'app' ? appBackTex : tex;
    const back = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial(
        Object.assign({}, glass, {
          side: THREE.BackSide,
          opacity: backOp,
          map: backTex,
          emissiveMap: backTex,
          color: kind === 'app' ? new THREE.Color(GLASS) : new THREE.Color(0xffffff),
          emissive: kind === 'app' ? new THREE.Color(GLASS) : new THREE.Color(0xffffff)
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
      kind,
      data,
      holder,
      mesh: front,
      back,
      halo,
      label,
      frontOp,
      backOp,
      minis: [],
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

  // Small app cubes floating inside each group cube (up to 4, arranged like a tetrahedron)
  const MINI_SPOTS = [
    [-1, -1, -1],
    [1, 1, -1],
    [1, -1, 1],
    [-1, 1, 1]
  ].map(p => new THREE.Vector3(...p).multiplyScalar(0.16));
  let groupItems = [];
  const appItemsByGroup = new Map(); // built the first time a group is opened
  function buildGroupItem(g) {
    const it = makeItem('group', g, groupTexture(g.tint), 0.55, 0.3);
    g.apps.slice(0, 4).forEach((app, k) => {
      const tex = miniTexture(app);
      const m = new THREE.Mesh(
        miniGeo,
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: 0.35,
          metalness: 0.2,
          roughness: 0.4,
          transparent: true,
          opacity: 1
        })
      );
      m.position.copy(MINI_SPOTS[k]);
      m.renderOrder = 2; // between the group's back and front glass
      m.userData.spin = new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.8);
      it.mesh.add(m);
      it.minis.push(m);
    });
    return it;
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
  // Rebuild every cube from GROUPS (called after the settings menu changes things)
  function rebuildCubes() {
    groupItems.forEach(disposeItem);
    appItemsByGroup.forEach(list => list.forEach(disposeItem));
    appItemsByGroup.clear();
    groupItems = GROUPS.map(buildGroupItem);
    let hv = 'groups';
    try {
      hv = homeView;
    } catch (e) {}
    groupItems.forEach(it => {
      it.visTarget = hv === 'groups' ? 1 : 0;
      it.vis = 0;
    });
    layout();
    try {
      recentCache.forEach(disposeItem);
      recentCache.clear();
      recentItems = [];
      refreshRecents();
    } catch (e) {}
  }
  function appItemsFor(gi) {
    if (!appItemsByGroup.has(gi)) {
      appItemsByGroup.set(
        gi,
        GROUPS[gi].apps.map(a => {
          const it = makeItem('app', a, appTexture(a), 0.95, 0.45);
          it.inGroup = true;
          return it;
        })
      );
      layout();
    }
    return appItemsByGroup.get(gi);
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
    const cols6 = aspect < 1 ? 2 : 3;
    const n = items.length;
    const big = n > 6 && items[0] && items[0].inGroup; // a group with lots of apps
    // up to 6: the normal big cubes. More: 3 or 4 per row, smaller, and the list scrolls.
    const cols = big ? (n <= 12 ? cols6 + 1 : cols6 + 2) : cols6;
    const size = big ? (cols === cols6 + 1 ? 0.72 : 0.56) : 1;
    const gx = ((1.7 * (cols6 + 0.15)) / (cols + 0.15)) * (big ? 1 : 1),
      gy = big ? 1.75 * size + 0.18 : 1.75;
    const rows6 = Math.ceil(6 / cols6);
    const topY = ((rows6 - 1) / 2) * 1.75 + 0.1 - CLOCK_SPACE / 2 + CONSOLE_SPACE / 2;
    const usedRows = Math.ceil(n / cols);
    items.forEach((c, i) => {
      const row = Math.floor(i / cols),
        inRow = Math.min(cols, n - row * cols),
        col = i % cols;
      c.sizeMul = c.inGroup ? size : c.sizeMul || 1;
      c.arrIdx = i;
      if (big) c.base.set((col - (inRow - 1) / 2) * gx, topY - row * gy, 0);
      else
        c.base.set((col - (inRow - 1) / 2) * gx, ((usedRows - 1) / 2 - row) * gy + topY - ((rows6 - 1) / 2) * 1.75, 0);
    });
    if (items[0] && items[0].inGroup) items.scrollMax = big ? Math.max(0, (usedRows - 1) * gy - (rows6 - 1) * 1.75) : 0;
  }
  // visible band for a scrolling group (cubes outside it fade out under the clock / console)
  function scrollBand() {
    const rows6 = 3,
      topY = ((rows6 - 1) / 2) * 1.75 + 0.1 - CLOCK_SPACE / 2 + CONSOLE_SPACE / 2;
    return { top: topY + 0.75, bottom: topY - (rows6 - 1) * 1.75 - 0.75 };
  }
  let groupScroll = 0,
    groupScrollVel = 0;
  function layout() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const most = 6; // fixed zoom; big groups scroll instead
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
    gridPositions(groupItems);
    appItemsByGroup.forEach(list => gridPositions(list));
    try {
      if (recentItems.length) {
        gridPositions(recentItems);
        recentItems.forEach(it => (it.targetBase = it.base.clone()));
      }
    } catch (e) {} // (not created yet at first layout)
  }
