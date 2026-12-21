  // =========================================================
  //  PASSING SHIPS: 8 original low-poly craft (flat-shaded, 90s style).
  //  Most cross far away; now and then one sweeps past close beside you.
  //  They fly in space's own frame, so they turn with the stars.
  //  Used by other files: shipLayer, aimLayer, engineTex, wing, glow, SHIP_MODELS, ships, shipRecord, qInv, shipTmp,
  //    FWD, spawnShip, CHARGE_S, JUMP_S, JUMP_DIST, jumpFx, disposeShip, startJump, placeTrail, sparkleAt
  // =========================================================
  const shipLayer = new THREE.Group();
  spaceRig.add(shipLayer);
  const aimLayer = new THREE.Group();
  scene.add(aimLayer); // your view's own frame (the camera never turns: space turns around it): your lasers fly here
  const M = (color, extra) =>
    new THREE.MeshStandardMaterial(
      Object.assign({ color, flatShading: true, metalness: 0.35, roughness: 0.55 }, extra || {})
    );
  const HULL = M(0xe7ebf0),
    PANEL = M(0x9aa3b0),
    DARK = M(0x3a4352),
    ACCENT = M(0xff6a3d),
    ACC2 = M(0xffc84a),
    CANOPY = M(0x5fe3f2, { emissive: 0x1aa6c0, emissiveIntensity: 0.6, roughness: 0.2 });
  const engineTex = pointTexture('120,230,255');
  function box(w, h, d, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  }
  function cone(r, h, seg, mat, x = 0, y = 0, z = 0, rx = Math.PI / 2) {
    // points along +z by default
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
    m.rotation.x = rx;
    m.position.set(x, y, z);
    return m;
  }
  function cyl(r1, r2, h, seg, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    return m;
  }
  function wing(pts, thick, mat, mirror) {
    // flat polygon wing in the x/z plane
    const sh = new THREE.Shape();
    pts.forEach((p, i) => (i ? sh.lineTo(p[0] * (mirror ? -1 : 1), p[1]) : sh.moveTo(p[0] * (mirror ? -1 : 1), p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false });
    const m = new THREE.Mesh(g, mat);
    m.rotation.x = Math.PI / 2;
    m.position.y = thick / 2;
    return m;
  }
  const pair = (pts, thick, mat) => [wing(pts, thick, mat, false), wing(pts, thick, mat, true)];
  function glow(size, x = 0, y = 0, z = 0) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: engineTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    sp.scale.set(size, size, 1);
    sp.position.set(x, y, z);
    return sp;
  }

  // Every model faces +z (nose forward). Roughly 1.5 units long.
  const SHIP_MODELS = [
    function dart() {
      // slim arrow fighter with long swept wings
      const g = new THREE.Group();
      g.add(
        cone(0.16, 1.0, 5, HULL, 0, 0, 0.45),
        box(0.3, 0.18, 0.7, HULL, 0, 0, -0.2),
        cone(0.09, 0.3, 4, CANOPY, 0, 0.12, 0.2, Math.PI / 2)
      );
      g.add(
        ...pair(
          [
            [0.1, 0.25],
            [0.95, -0.45],
            [0.85, -0.55],
            [0.1, -0.45]
          ],
          0.03,
          PANEL
        )
      );
      g.add(box(0.05, 0.22, 0.25, ACCENT, 0, 0.18, -0.45), glow(0.5, 0, 0, -0.62));
      return g;
    },
    function hauler() {
      // chunky cargo tug with twin engine pods
      const g = new THREE.Group();
      g.add(
        box(0.55, 0.38, 1.1, HULL),
        box(0.5, 0.12, 0.6, PANEL, 0, 0.25, -0.1),
        box(0.3, 0.14, 0.25, CANOPY, 0, 0.12, 0.5)
      );
      g.add(cyl(0.14, 0.17, 0.7, 8, DARK, 0.42, -0.06, -0.25), cyl(0.14, 0.17, 0.7, 8, DARK, -0.42, -0.06, -0.25));
      g.add(box(0.6, 0.04, 0.12, ACC2, 0, 0.2, 0.3), glow(0.45, 0.42, -0.06, -0.65), glow(0.45, -0.42, -0.06, -0.65));
      return g;
    },
    function manta() {
      // flat wing-body glider
      const g = new THREE.Group();
      g.add(
        wing(
          [
            [0, 0.7],
            [0.85, -0.35],
            [0.4, -0.25],
            [0, -0.45],
            [-0.4, -0.25],
            [-0.85, -0.35]
          ],
          0.08,
          HULL
        )
      );
      g.add(
        cone(0.1, 0.35, 4, CANOPY, 0, 0.08, 0.25),
        box(0.5, 0.05, 0.08, ACCENT, 0, 0.06, -0.15),
        glow(0.55, 0, 0, -0.45)
      );
      return g;
    },
    function needle() {
      // long interceptor on twin booms
      const g = new THREE.Group();
      g.add(
        cyl(0.07, 0.11, 1.3, 6, HULL, 0, 0, 0.1),
        cone(0.07, 0.35, 6, PANEL, 0, 0, 0.9),
        cone(0.06, 0.2, 4, CANOPY, 0, 0.08, 0.5)
      );
      g.add(
        cyl(0.05, 0.05, 0.9, 6, PANEL, 0.35, 0, -0.15),
        cyl(0.05, 0.05, 0.9, 6, PANEL, -0.35, 0, -0.15),
        box(0.7, 0.03, 0.18, HULL, 0, 0, -0.1)
      );
      g.add(glow(0.35, 0.35, 0, -0.62), glow(0.35, -0.35, 0, -0.62), glow(0.4, 0, 0, -0.58));
      return g;
    },
    function trident() {
      // three forward prongs around a core
      const g = new THREE.Group();
      g.add(box(0.32, 0.32, 0.6, HULL, 0, 0, -0.15), cone(0.1, 0.25, 4, CANOPY, 0, 0.18, 0.05));
      [
        [0, 0.22],
        [0.26, -0.12],
        [-0.26, -0.12]
      ].forEach(([x, y]) => g.add(box(0.07, 0.07, 0.9, PANEL, x, y, 0.35), box(0.08, 0.08, 0.08, ACCENT, x, y, 0.82)));
      g.add(glow(0.55, 0, 0, -0.5));
      return g;
    },
    function shuttle() {
      // rounded shuttle with stubby wings
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), HULL);
      body.scale.set(1, 0.8, 2);
      g.add(body);
      g.add(
        box(0.36, 0.1, 0.22, CANOPY, 0, 0.17, 0.35),
        ...pair(
          [
            [0.25, 0.1],
            [0.62, -0.2],
            [0.62, -0.32],
            [0.25, -0.35]
          ],
          0.05,
          PANEL
        )
      );
      g.add(box(0.22, 0.28, 0.05, ACC2, 0, 0.3, -0.45), glow(0.5, 0, 0, -0.68));
      return g;
    },
    function ringer() {
      // hull threaded through a big engine ring
      const g = new THREE.Group();
      g.add(
        cyl(0.12, 0.14, 1.1, 6, HULL, 0, 0, 0.05),
        cone(0.12, 0.3, 6, PANEL, 0, 0, 0.75),
        cone(0.07, 0.2, 4, CANOPY, 0, 0.1, 0.35)
      );
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 5, 10), DARK);
      ring.position.z = -0.3;
      g.add(ring);
      [0, 1, 2].forEach(i => {
        const a = (i * Math.PI * 2) / 3;
        g.add(box(0.04, 0.38, 0.06, PANEL, Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.3));
      });
      g.add(glow(0.7, 0, 0, -0.35));
      return g;
    },
    function crescent() {
      // fighter with forward-curving blade wings
      const g = new THREE.Group();
      g.add(
        box(0.22, 0.2, 0.9, HULL, 0, 0, 0.05),
        cone(0.13, 0.4, 4, HULL, 0, 0, 0.7),
        cone(0.07, 0.22, 4, CANOPY, 0, 0.13, 0.3)
      );
      g.add(
        ...pair(
          [
            [0.1, -0.1],
            [0.45, -0.25],
            [0.8, 0.05],
            [0.9, 0.45],
            [0.7, 0.0],
            [0.4, -0.05],
            [0.1, 0.15]
          ],
          0.03,
          PANEL
        )
      );
      g.add(box(0.3, 0.05, 0.05, ACCENT, 0, 0.11, -0.25), glow(0.45, 0, 0, -0.45));
      return g;
    }
  ];

  const ships = [];
  // a ship of the traffic: what every one of them has (its model, heading, speed, seconds to live, age, how much it banks,
  // its resting turn and a wobble phase). A squadron's ships add their place in it; the lasers' test ship is marked.
  function shipRecord(g, dir, speed, life, bank, wob) {
    return { g, dir, speed, life, age: 0, bank, base: g.quaternion.clone(), wob };
  }
  const qInv = new THREE.Quaternion(),
    shipTmp = new THREE.Vector3(),
    FWD = new THREE.Vector3(0, 0, 1);
  function spawnShip(noWhale) {
    if (!noWhale && !whale && Math.random() < 0.05) return spawnWhale(); // 1 in 20: a space whale instead of a ship
    if (!noWhale && !squad && Math.random() < 0.1) return spawnSquad(); // 1 in 10: a squadron
    const g = SHIP_MODELS[Math.floor(Math.random() * SHIP_MODELS.length)]();
    const roll = Math.random();
    if (roll < 0.35) return spawnOvertaker(g); // ~1 in 3: overtakes you, flying your way but faster
    const close = roll < 0.55; // ~1 in 5: crosses right beside you
    // path in screen-aligned (camera) space: cross from one side to the other
    const dirSign = Math.random() < 0.5 ? 1 : -1;
    const z = close ? camera.position.z - (0.7 + Math.random() * 1.3) : camera.position.z - (18 + Math.random() * 60);
    const depth = camera.position.z - z;
    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth * camera.aspect;
    const y = (Math.random() - 0.3) * depth * 0.55 + (close ? (Math.random() < 0.5 ? 1.6 : -1.8) : 0);
    const start = new THREE.Vector3(-dirSign * (halfW + 3), y, z + (Math.random() - 0.5) * 4);
    const end = new THREE.Vector3(
      dirSign * (halfW + 3),
      y + (Math.random() - 0.5) * depth * 0.3,
      z + (close ? 6 : (Math.random() - 0.5) * 30)
    );
    // convert to space's own frame so the ship turns with the stars
    qInv.copy(spaceRig.quaternion).invert();
    [start, end].forEach(v => v.sub(spaceRig.position).applyQuaternion(qInv));
    const speed = close ? 5 + Math.random() * 3 : 4 + Math.random() * 6;
    const dir = end.clone().sub(start).normalize();
    g.quaternion.setFromUnitVectors(FWD, dir);
    const s = close ? 0.8 + Math.random() * 0.3 : 1 + Math.random() * 0.6;
    g.scale.setScalar(s);
    g.position.copy(start);
    shipLayer.add(g);
    ships.push(shipRecord(g, dir, speed, 10 + Math.random() * 20, (Math.random() - 0.5) * 0.6, Math.random() * 6)); // leaves after 10-30 s
  }
  // A ship coming from behind you, flying the same way you are (into the screen) but faster:
  // it appears big at a screen edge, then shrinks away toward the distance.
  function spawnOvertaker(g) {
    const sx = Math.random() < 0.5 ? -1 : 1,
      sy = Math.random() < 0.6 ? 1 : -1;
    const start = new THREE.Vector3(
      sx * (0.7 + Math.random() * 1.2),
      sy * (0.5 + Math.random() * 1.2),
      camera.position.z + 2
    ); // starts just beside/over your shoulder
    const end = new THREE.Vector3(
      start.x * 0.35 + (Math.random() - 0.5) * 6,
      start.y * 0.35 + (Math.random() - 0.5) * 4,
      camera.position.z - 160
    );
    qInv.copy(spaceRig.quaternion).invert();
    [start, end].forEach(v => v.sub(spaceRig.position).applyQuaternion(qInv));
    const speed = 16 + Math.random() * 14; // much faster than the dots drifting by
    const dir = end.clone().sub(start).normalize();
    g.quaternion.setFromUnitVectors(FWD, dir); // nose points where it's going (away from you)
    g.scale.setScalar(0.8 + Math.random() * 0.3);
    g.position.copy(start);
    shipLayer.add(g);
    ships.push(shipRecord(g, dir, speed, 10 + Math.random() * 20, (Math.random() - 0.5) * 0.5, Math.random() * 6)); // leaves after 10-30 s
  }
  // Ships never just vanish: at the end of their run they charge up, jump to lightspeed
  // leaving a streak, and flash into a sparkle far away (like slipping through a portal).
  const CHARGE_S = 0.7,
    JUMP_S = 0.4,
    JUMP_DIST = 140;
  const jumpFx = []; // streaks and sparkles still fading out
  const trailGeo = new THREE.BoxGeometry(1, 1, 1);
  function disposeShip(g) {
    shipLayer.remove(g);
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.isSpriteMaterial) o.material.dispose();
    });
  }
  function startJump(sh) {
    sh.phase = 'jump';
    sh.jt = 0;
    sh.from = sh.g.position.clone();
    const mk = (op, col) =>
      new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: op,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
    sh.trail = [mk(0.9, 0xd8fbff), mk(0.25, 0x6fd8ff)]; // bright core + soft wide glow
    sh.trail.forEach(m => shipLayer.add(m));
  }
  function placeTrail(sh, from, to) {
    const len = Math.max(0.001, from.distanceTo(to)),
      w = 0.05 * sh.g.scale.x;
    sh.trail.forEach((m, k) => {
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(FWD, sh.jdir);
      m.scale.set(w * (k ? 5 : 1), w * (k ? 5 : 1), len);
    });
  }
  function sparkleAt(pos, size) {
    // the portal flash: core + star flare + ring + sparks
    const g = new THREE.Group();
    g.position.copy(pos);
    const mkS = (sx, sy, tex) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex || engineTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      sp.scale.set(sx, sy || sx, 1);
      g.add(sp);
      return sp;
    };
    const core = mkS(size),
      core2 = mkS(size * 0.5);
    const flareH = mkS(size * 3, size * 0.12),
      flareV = mkS(size * 0.12, size * 2.2);
    const specks = [];
    for (let i = 0; i < 22; i++) {
      const sp = mkS(size * 0.16);
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(size * (0.9 + Math.random() * 1.2));
      specks.push({ sp, v });
    }
    shipLayer.add(g);
    jumpFx.push({ kind: 'spark', g, core, core2, flareH, flareV, specks, t: 0, dur: 1.3, size });
  }
