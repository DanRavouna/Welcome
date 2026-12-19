  // =========================================================
  //  DEEP SKY: the real sky around you.
  //  - The 1000 nearest known exoplanets (NASA Exoplanet Archive, pscomppars, fetched 2026-11-23),
  //    one marker per star, in their real directions. They show out to the distance set in Settings,
  //    fainter with distance, and only near the middle of the view.
  //  - Black holes, nebulae, galaxies and a star cluster at their real positions (CDS Sesame).
  //  - The Milky Way band along the real galactic plane, with slow coloured waves of gas.
  //  The sky is turned so the Sun sits where it really is against those stars, from the home planet's real
  //  place on its orbit today (the catalogue's time model).
  //  Tap to lock on, tap again to jump there. A jump to a star lands at the star; from there you jump on to its planets.
  //  Landmark close-ups and planet surfaces are artist's impressions built from each object's real numbers.
  // =========================================================
  // Where you are: a place (a star system or a landmark) and, in a star system, the planet you're at.
  // Home is simply the home planet of our system: a place like any other.
  var deep = window.CAT.state,
    deepJump = null; // the one state (see the catalogue), plus what only the game needs:
  Object.defineProperties(deep, {
    atHome: { get: window.CAT.atHome },
    at: {
      get() {
        return window.CAT.atHome() ? null : this.sys;
      }
    }
  });
  deep.here = new THREE.Vector3(); // where you are among the stars (ly, in the sky's frame)
  // Warp range: you can see stars farther out, but only jump to stars within 20 ly of where you are.
  // Places marked `always` (our own system, and the far landmarks) can be seen and reached from anywhere; so can the planets of the system you're in.
  const WARP_LY = window.CAT.warpLy;
  deep.limit = Math.max(deep.limit, WARP_LY); // star dots are always drawn at least as far as you can jump
  // the star map records a place as seen (???) only when its name tag shows on your screen, or you lock on to it
  const reportSeen = o => window.CAT.saw(o.id);
  const inRange = o => !o.deep || o.local || window.CAT.inReach(window.CAT.byId.get(o.id));
  const SKY = window.CAT; // the one catalogue (see the top of the page)
  const DEG = Math.PI / 180;
  const satLon = SKY.homeLon; // the home planet's real longitude today (the catalogue's time model)
  // From the home planet the Sun sits at ecliptic longitude satLon + 180 deg: that fixes where longitude 0 (the March equinox) is
  const EQX = S.clone()
    .applyAxisAngle(N, -(satLon + Math.PI))
    .normalize();
  const EQY = new THREE.Vector3().crossVectors(N, EQX);
  const OBL = 23.43928 * DEG; // obliquity of the ecliptic at J2000 (JPL)
  function eqDir(raDeg, decDeg, out = new THREE.Vector3()) {
    // RA/Dec (J2000) -> direction in the scene
    const ra = raDeg * DEG,
      de = decDeg * DEG;
    const x = Math.cos(de) * Math.cos(ra),
      y = Math.cos(de) * Math.sin(ra),
      z = Math.sin(de);
    const ye = y * Math.cos(OBL) + z * Math.sin(OBL),
      ze = -y * Math.sin(OBL) + z * Math.cos(OBL);
    return out.set(0, 0, 0).addScaledVector(EQX, x).addScaledVector(EQY, ye).addScaledVector(N, ze).normalize();
  }
  const fmtLy = SKY.fmtLy,
    starColor = teff => new THREE.Color(...SKY.starRGB(teff));
  const hash = s => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const rng = seed => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---- the catalogue ----
  const SYSTEMS = [],
    LANDMARKS = [];
  const SOL = { ...SKY.sol, deep: true, kind: 'system', pos: new THREE.Vector3() }; // our own system: one more star system
  SKY.systems.forEach(s => {
    if (s !== SKY.sol) SYSTEMS.push({ ...s, deep: true, kind: 'system', pos: eqDir(s.ra, s.dec).multiplyScalar(s.ly) });
  });
  SKY.landmarks.forEach(l =>
    LANDMARKS.push({ ...l, look: l.look || {}, deep: true, pos: eqDir(l.ra, l.dec).multiplyScalar(l.ly) })
  );
  const ALL_DEEP = [...SYSTEMS, ...LANDMARKS, SOL];
  const PLACE = new Map(ALL_DEEP.map(o => [o.id, o]));
  const curPlace = () => PLACE.get(deep.sys);
  // ---- inside a star system: its bodies (the star and every planet on its orbit, orbitPos), so from where you are you see the others
  //      in their true directions and sizes, and can lock on and jump between them. The same for every system, ours included.
  //      `local`: a body of the system you're in (q: its planet, or null for the star).
  let LOCAL = [],
    ACTIVE = [],
    SPRITED = [];
  const distText = o => (o.distKm / KM_AU).toFixed(o.distKm < 10 * KM_AU ? 2 : 1) + ' AU';
  const planetOf = SKY.planetOf; // (the named planet, or null: the star)
  const localShip = new THREE.Vector3(); // where the ship is parked in the system you're in (km from its star)
  function setupLocal() {
    LOCAL.forEach(o => {
      const i = ALL_DEEP.indexOf(o);
      if (i >= 0) ALL_DEEP.splice(i, 1);
      if (o.sprite) {
        skyRig.remove(o.sprite);
        o.sprite.material.dispose();
      }
    });
    LOCAL = [];
    const s = curPlace();
    if (!s.planets) return;
    const here = planetOf(s, deep.planet); // the body you're at (none: the star)
    const P = shipKm(localShip); // the ship (km from the star): every body is seen from here
    if (here) {
      // the star: its glow is drawn by buildDest, so it needs no dot of its own
      const o = {
        deep: true,
        local: true,
        kind: 'star',
        id: 'star:' + s.id,
        name: SKY.byId.get(s.id).name,
        host: s,
        q: null,
        pos: s.pos,
        ly: s.ly,
        distKm: P.length(),
        dirLocal: P.clone().negate().normalize(),
        facts: deepFacts(s)
      };
      ALL_DEEP.push(o);
      LOCAL.push(o);
    }
    s.planets.forEach(q => {
      if (q === here) return;
      const v = orbitPos(s, q).sub(P),
        cls = q.cls;
      const o = {
        deep: true,
        local: true,
        kind: 'planet',
        id: q.id,
        name: q.name.toUpperCase() + (q.home ? ' · HOME' : ''),
        host: s,
        q,
        pos: s.pos,
        ly: s.ly,
        distKm: v.length(),
        dirLocal: v.normalize(),
        diamKm: q.diamKm,
        facts: deepFacts(s, q.name)
      };
      o.sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: pointTexture(
            q.rgb || (cls === 'giant' ? '255,225,180' : cls === 'rocky' ? '230,200,170' : '170,210,255')
          ),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0
        })
      );
      skyRig.add(o.sprite);
      ALL_DEEP.push(o);
      LOCAL.push(o);
    });
  }
  // where the ship is in its system (km from the star): beside the body you're at, plus however far you've driven
  var lmTmp = new THREE.Vector3();
  function shipKm(out) {
    const s = curPlace(),
      here = s.planets ? planetOf(s, deep.planet) : null;
    return out
      .copy(here ? orbitPos(s, here) : out.set(0, 0, 0))
      .addScaledVector(lmTmp.copy(shipPos).sub(BODY.group.position), 1 / k);
  }
  function measureLocal() {
    // while driving: every body's distance and direction from where you are now
    const P = shipKm(localShip);
    LOCAL.forEach(o => {
      const v = (o.q ? orbitPos(o.host, o.q) : lmTmp.set(0, 0, 0)).sub(P);
      o.distKm = v.length();
      o.dirLocal.copy(v.normalize());
    });
  }
  const deepDist = o => o.pos.distanceTo(deep.here);
  const relDir = (o, out) => (o.dirLocal ? out.copy(o.dirLocal) : out.copy(o.pos).sub(deep.here).normalize());
  function deepFacts(o, planetName) {
    const q = planetOf(o, planetName);
    return q ? [...SKY.placeFacts(o), ...SKY.planetFacts(q)] : SKY.placeFacts(o);
  }
  ALL_DEEP.forEach(o => (o.facts = deepFacts(o)));

  // ---- exoplanet markers: one glowing point per star ----
  const SHELL = 950; // the sky shells (scene units): star dots at 950, pictures and planet dots just outside
  const MARK_R = 980,
    PIC_FILL = 0.6; // a picture's glow fills about 60% of its square
  const sysGeo = new THREE.BufferGeometry();
  const sysPos = new Float32Array(SYSTEMS.length * 3),
    sysCol = new Float32Array(SYSTEMS.length * 3),
    sysDist = new Float32Array(SYSTEMS.length);
  SYSTEMS.forEach((o, i) => {
    const c = starColor(o.teff);
    sysCol.set([c.r, c.g, c.b], i * 3);
  });
  sysGeo.setAttribute('position', new THREE.BufferAttribute(sysPos, 3));
  sysGeo.setAttribute('aCol', new THREE.BufferAttribute(sysCol, 3));
  sysGeo.setAttribute('aDist', new THREE.BufferAttribute(sysDist, 1));
  const CONE = [Math.cos(38 * DEG), Math.cos(12 * DEG)]; // fully shown inside 12 deg of the centre, gone past 38 deg
  const sysMat = new THREE.ShaderMaterial({
    uniforms: {
      uFwd: { value: new THREE.Vector3(0, 0, -1) },
      uLimit: { value: 50 },
      uPx: { value: 1 },
      uCone: { value: new THREE.Vector2(CONE[0], CONE[1]) }
    },
    vertexShader: `attribute vec3 aCol; attribute float aDist; uniform vec3 uFwd; uniform float uLimit, uPx; uniform vec2 uCone;
      varying vec3 vC; varying float vA;
      void main() {
        float c = smoothstep(uCone.x, uCone.y, dot(normalize(position), uFwd));
        float near = clamp(1.0 - aDist / uLimit, 0.0, 1.0);
        vA = step(aDist, uLimit) * step(0.01, aDist) * c * (0.3 + 0.7 * near); vC = aCol;
        gl_PointSize = uPx * (3.0 + 6.0 * near) * (0.55 + 0.45 * c);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p);
        if (r > 1.0 || vA < 0.004) discard;
        float core = exp(-r * 9.0), halo = exp(-r * 2.4) * 0.5;
        gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.65) * (core + halo) * vA, 1.0); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sysPoints = new THREE.Points(sysGeo, sysMat);
  sysPoints.frustumCulled = false;
  skyRig.add(sysPoints);

  // ---- landmark pictures on the sky ----
  function canvasTex(size, draw, soft) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    draw(x, size);
    if (soft) {
      // fade to nothing before the edge, so a glow is never cut off in a straight line
      const g = x.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-in';
      x.fillStyle = g;
      x.fillRect(0, 0, size, size);
      x.globalCompositeOperation = 'source-over';
    }
    return new THREE.CanvasTexture(c);
  }
  const blob = (x, cx, cy, r, rgb, a) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  };
  const landmarkTex = o => new THREE.CanvasTexture(SKY.picture(o)); // the catalogue's picture of a place (the map shows the same one)
  // Real sizes come from the catalogue (diamLy). Black holes are far too small to see, so they show at the minimum dot size.
  const MIN_PX = 9; // nothing is drawn smaller than this (a small dot)
  const SUN_R_KM = 695700; // the Sun's volumetric mean radius (NASA NSSDC Sun fact sheet, updated 2024-05-09)
  const SUN_DIAM_LY = (2 * SUN_R_KM) / 9.4607e12; // ...its diameter in light-years
  // The bodies of the system you're in (Dan, 2026-11-24, "D"): nearly all are far under a pixel, so a plain floor made them all alike.
  //  size: their real size in the sky, compressed. 0.001 px or less -> 6 px, 0.1 px -> 84 px (log scale between); past 84 px, the real size.
  //  (Calibrated by Dan: Jupiter seen from Saturn, really 0.056 px, is drawn about 74 px, five times the first try: a close target must really show.)
  //  brightness: the light they really send you, from the star's light (radius^2 x temperature^4), their distance from it, their size,
  //  their albedo (NASA for ours; 0.3, an assumption, for the rest) and their distance from you. On a log scale, 1e2 -> 0.35, 1e6 -> 1.
  const LOCAL_PX = [6, 84],
    ALBEDO_GUESS = 0.3;
  function localLook(o, pxPerRad) {
    const tp = (o.diamKm / Math.max(o.distKm, 1)) * pxPerRad,
      cl = THREE.MathUtils.clamp;
    const px = tp >= LOCAL_PX[1] ? tp : LOCAL_PX[0] + (LOCAL_PX[1] - LOCAL_PX[0]) * cl((Math.log10(tp) + 3) / 2, 0, 1);
    const s = o.host,
      q = o.q,
      lum = Math.pow(s.strad || 1, 2) * Math.pow((s.teff || 5772) / 5772, 4);
    const rs = q.auNow || q.au,
      d = o.distKm / KM_AU,
      R = o.diamKm / 2;
    const flux = (lum * (q.albedo || ALBEDO_GUESS) * R * R) / (rs * rs * d * d);
    return { px, bright: 0.35 + 0.65 * cl((Math.log10(flux) - 2) / 4, 0, 1) };
  }
  function sizeMarkers() {
    // every sky picture at its true size as seen from where you are
    const pxPerRad = innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(worldFov / 2)),
      minA = MIN_PX / pxPerRad;
    SPRITED.forEach(o => {
      if (o.local) {
        const L = localLook(o, pxPerRad);
        o.sprite.scale.setScalar(((L.px / pxPerRad) * MARK_R) / PIC_FILL);
        o.faint = L.bright;
        return;
      } // inside a star system: see localLook
      const d = deepDist(o);
      if (d < 1e-6) return; // (the place you're in)
      const diam = o.diamLy || 0;
      const ang = diam / d,
        a = Math.max(ang, minA);
      o.sprite.scale.setScalar((a * MARK_R) / PIC_FILL);
      o.faint = ang > 3 * minA ? 0.55 : 1; // big, spread-out things (galaxies, nebulae) are faint, not bright
    });
  }
  ALL_DEEP.forEach(o => {
    if (!o.always) return; // (ordinary stars are drawn together as one cloud of points)
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: landmarkTex(o),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0
      })
    );
    o.sprite = sp;
    skyRig.add(sp); // (sized every frame: sizeMarkers)
  });
  // "MILKY WAY" seen from outside it (from Andromeda, the LMC or M87)
  const mwTex = landmarkTex({ id: 'mw', kind: 'galaxy' });

  // ---- the Milky Way band, along the real galactic plane, with drifting coloured gas ----
  const GP = eqDir(192.85948, 27.12825),
    GC = eqDir(266.405, -28.936); // north galactic pole, galactic centre (J2000)
  GC.addScaledVector(GP, -GC.dot(GP)).normalize();
  const GY = new THREE.Vector3().crossVectors(GP, GC); // galactic longitude 90 deg (toward Cygnus)
  const galDir = (l, b, out = new THREE.Vector3()) =>
    out
      .set(0, 0, 0)
      .addScaledVector(GC, Math.cos(b) * Math.cos(l))
      .addScaledVector(GY, Math.cos(b) * Math.sin(l))
      .addScaledVector(GP, Math.sin(b));
  const mwGroup = new THREE.Group();
  skyRig.add(mwGroup);
  {
    const R = rng(7),
      Nmw = 9000,
      pos = new Float32Array(Nmw * 3),
      col = new Float32Array(Nmw * 3),
      v = new THREE.Vector3();
    const gauss = () => {
      let u = 0;
      for (let i = 0; i < 4; i++) u += R();
      return (u - 2) / 0.58;
    };
    for (let i = 0; i < Nmw; i++) {
      let l = R() < 0.4 ? gauss() * 35 * DEG : (R() * 2 - 1) * Math.PI;
      const bulge = Math.exp(-Math.pow(l / (25 * DEG), 2));
      let b = gauss() * (2.4 + 9 * bulge) * DEG;
      if (Math.abs(b) < 1.2 * DEG && bulge > 0.3 && R() < 0.6) b += (b < 0 ? -1 : 1) * 2 * DEG; // the dark dust lane
      galDir(l, b, v).multiplyScalar(1000);
      pos.set([v.x, v.y, v.z], i * 3);
      const w = bulge * (0.6 + 0.4 * R()),
        br = 0.35 + 0.65 * R();
      col.set([br * (0.78 + 0.22 * w), br * (0.8 + 0.08 * w), br * (1 - 0.3 * w)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    mwGroup.add(
      new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: 3.2,
          vertexColors: true,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          map: pointTexture('255,255,255')
        })
      )
    );
  }
  const cloudTex = [0, 1, 2].map(n =>
    canvasTex(
      256,
      (x, s) => {
        const R = rng(99 + n);
        for (let i = 0; i < 14; i++)
          blob(
            x,
            s / 2 + (R() - 0.5) * s * 0.5,
            s / 2 + (R() - 0.5) * s * 0.35,
            s * (0.15 + R() * 0.25),
            '255,255,255',
            0.35
          );
      },
      true
    )
  );
  const WAVE_HUES = ['150,90,255', '60,200,210', '255,90,170', '90,140,255', '255,150,90', '120,255,200'];
  const waves = [];
  for (let i = 0; i < 46; i++) {
    // the diffuse glow of the band itself (brightest toward the centre)
    const R = rng(500 + i),
      l = (i / 46) * Math.PI * 2 - Math.PI + (R() - 0.5) * 0.1,
      bulge = Math.exp(-Math.pow(l / (30 * DEG), 2));
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex[i % 3],
        color: new THREE.Color(0.85, 0.85 - 0.1 * bulge, 1 - 0.3 * bulge),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.07 + 0.12 * bulge
      })
    );
    galDir(l, (R() - 0.5) * 3 * DEG, sp.position).multiplyScalar(1080);
    const s = 200 + 160 * bulge;
    sp.scale.set(s * 1.4, s * (0.5 + 0.5 * bulge), 1);
    mwGroup.add(sp);
  }
  for (let i = 0; i < 18; i++) {
    const R = rng(300 + i),
      l = (R() * 2 - 1) * Math.PI * (i < 8 ? 0.35 : 1),
      b = (R() - 0.5) * 9 * DEG;
    const hue = WAVE_HUES[i % WAVE_HUES.length].split(',').map(v => v / 255);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloudTex[i % 3],
        color: new THREE.Color(hue[0], hue[1], hue[2]),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0
      })
    );
    galDir(l, b, sp.position).multiplyScalar(1050);
    const s = 220 + R() * 260;
    sp.scale.set(s * 1.6, s, 1);
    sp.material.rotation = R() * Math.PI;
    sp.userData = { ph: R() * 6.28, sp: 0.15 + R() * 0.2, base: 0.07 + R() * 0.07 };
    mwGroup.add(sp);
    waves.push(sp);
  }

  function refreshMarkers() {
    const v = new THREE.Vector3();
    SYSTEMS.forEach((o, i) => {
      const d = deepDist(o);
      relDir(o, v).multiplyScalar(SHELL);
      sysPos.set([v.x, v.y, v.z], i * 3);
      sysDist[i] = d;
    });
    sysGeo.attributes.position.needsUpdate = true;
    sysGeo.attributes.aDist.needsUpdate = true;
    const outside = deep.here.length() > 60000; // far outside our galaxy
    ALL_DEEP.forEach(o => {
      if (!o.sprite) return;
      relDir(o, o.sprite.position).multiplyScalar(MARK_R);
    });
    // the few things worth checking every frame: what can be seen and reached from anywhere, this system's planets, and the stars within warp range
    ACTIVE = ALL_DEEP.filter(o => o.always || o.local || deepDist(o) <= WARP_LY);
    SPRITED = ACTIVE.filter(o => o.sprite);
    mwGroup.visible = !outside;
    SOL.name = outside ? 'MILKY WAY · SOL' : 'SOL';
    SOL.diamLy = outside ? 100000 : SUN_DIAM_LY; // from outside the galaxy, home is the Milky Way
    SOL.sprite.material.map = outside
      ? mwTex
      : SOL.sprite.userData.tex || (SOL.sprite.userData.tex = SOL.sprite.material.map);
    // (sizes are set every frame by sizeMarkers)
  }

  // ---- what you see where you arrive (artist's impressions from the real numbers) ----
  const destGroup = new THREE.Group();
  sysRig.add(destGroup);
  const destStar = new THREE.Group();
  sysRig.add(destStar); // the star of the system you're at: fixed in its real direction
  const DEST_D = 60,
    STAR_D = 400; // how far the close-up (and its star's glow) sit from you, in scene units
  const SUN_FROM_EARTH = (2 * SUN_R_KM) / KM_AU; // the Sun's size in Earth's sky (radians)
  let dest = null; // { solids: [{mesh, r}], tick(dt, t), lights: [{u, local}] , center radius}
  function planetTexture(cls, eqt, seed) {
    const R = rng(seed),
      W = 512,
      H = 256,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    const T = eqt || 300;
    if (cls === 'giant' || cls === 'neptune' || cls === 'subneptune') {
      const pal =
        cls === 'giant'
          ? T > 1000
            ? ['#3a1a14', '#6b2a18', '#a1401e', '#2b1410', '#83301a']
            : T > 350
              ? ['#d8b48a', '#b8865a', '#e8cfa8', '#9c6c44', '#c99a6a']
              : ['#d9c8a8', '#bfa07a', '#e9dcc0', '#a8865e', '#cbb48c']
          : T > 800
            ? ['#9f8fc4', '#b7a6d6', '#8574ae', '#c7bce0']
            : ['#6fa8d8', '#4f86c0', '#8cc0e6', '#5d97cc'];
      let y = 0,
        i = 0;
      while (y < H) {
        const h = (cls === 'giant' ? 5 : 14) + R() * (cls === 'giant' ? 24 : 40);
        x.fillStyle = pal[(i++ + ((R() * 2) | 0)) % pal.length];
        x.fillRect(0, y, W, h + 1);
        y += h;
      }
      for (let n = 0; n < 900; n++) {
        x.fillStyle = `rgba(255,255,255,${R() * (cls === 'giant' ? 0.06 : 0.04)})`;
        x.fillRect(R() * W, R() * H, 30 + R() * 200, 1 + R() * 2);
      }
      if (cls === 'giant' && R() < 0.6) {
        x.fillStyle = 'rgba(180,80,50,0.5)';
        x.beginPath();
        x.ellipse(R() * W, H * (0.3 + R() * 0.4), 26, 12, 0, 0, Math.PI * 2);
        x.fill();
      }
    } else {
      const base = T > 700 ? '#2a2422' : T > 260 ? '#8a6a4e' : '#c9ced4';
      x.fillStyle = base;
      x.fillRect(0, 0, W, H);
      const spots =
        T > 700
          ? ['#3a302c', '#1c1716']
          : T > 260
            ? ['#a5835f', '#6e5440', '#b99873', '#5a4636']
            : ['#e8edf2', '#aeb6bf', '#9aa3ad'];
      for (let n = 0; n < 700; n++) {
        x.fillStyle = spots[n % spots.length];
        x.globalAlpha = 0.25;
        x.beginPath();
        x.arc(R() * W, R() * H, 2 + R() * 22, 0, Math.PI * 2);
        x.fill();
      }
      x.globalAlpha = 1;
      if (T > 700) {
        x.strokeStyle = 'rgba(255,120,30,0.85)';
        x.lineWidth = 1.5;
        for (let n = 0; n < 60; n++) {
          x.beginPath();
          let px = R() * W,
            py = R() * H;
          x.moveTo(px, py);
          for (let k2 = 0; k2 < 6; k2++) {
            px += (R() - 0.5) * 40;
            py += (R() - 0.5) * 20;
            x.lineTo(px, py);
          }
          x.stroke();
        }
      }
    }
    return new THREE.CanvasTexture(c);
  }
  function solTexture(look) {
    // well-known looks, painted (a planet's `look` in the catalogue)
    const R = rng(hash(look)),
      W = 512,
      H = 256,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    const bands = (pal, min, max) => {
      let y = 0,
        i = 0;
      while (y < H) {
        const hh = min + R() * (max - min);
        x.fillStyle = pal[(i++ + ((R() * 2) | 0)) % pal.length];
        x.fillRect(0, y, W, hh + 1);
        y += hh;
      }
    };
    const blobs = (cols, n, rmin, rmax, a) => {
      for (let k = 0; k < n; k++) {
        x.globalAlpha = a;
        x.fillStyle = cols[k % cols.length];
        x.beginPath();
        x.ellipse(
          R() * W,
          H * (0.12 + R() * 0.76),
          rmin + R() * (rmax - rmin),
          (rmin + R() * (rmax - rmin)) * 0.6,
          R() * 3,
          0,
          Math.PI * 2
        );
        x.fill();
      }
      x.globalAlpha = 1;
    };
    const caps = col => {
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, col);
      g.addColorStop(0.07, col);
      g.addColorStop(0.13, 'rgba(255,255,255,0)');
      g.addColorStop(0.87, 'rgba(255,255,255,0)');
      g.addColorStop(0.93, col);
      g.addColorStop(1, col);
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    };
    if (look === 'jupiter') {
      bands(['#e8d8bc', '#c99a6b', '#f2e6d0', '#a8774f', '#d9b48c', '#efe0c6'], 6, 22);
      x.fillStyle = '#b5523a';
      x.globalAlpha = 0.85;
      x.beginPath();
      x.ellipse(W * 0.62, H * 0.64, 34, 15, 0, 0, Math.PI * 2);
      x.fill();
      x.globalAlpha = 1;
    } else if (look === 'earth') {
      x.fillStyle = '#1f4f8f';
      x.fillRect(0, 0, W, H);
      blobs(['#3f7a3a', '#6b8a46', '#9c8a5a', '#4d7f3e'], 26, 18, 70, 0.95);
      caps('#f2f6fa');
      blobs(['#ffffff'], 40, 10, 50, 0.38);
    } else if (look === 'mars') {
      x.fillStyle = '#b5532e';
      x.fillRect(0, 0, W, H);
      blobs(['#7e3a22', '#c8693c', '#8f4428'], 40, 10, 60, 0.6);
      caps('#f4ede6');
    } else if (look === 'venus') {
      bands(['#efdcae', '#e6cf98', '#f6e8c4', '#dcc187'], 14, 40);
      blobs(['#fff5dc'], 20, 30, 90, 0.18);
    } else if (look === 'cratered' || look === 'moon') {
      x.fillStyle = look === 'moon' ? '#9a9a96' : '#8c8580';
      x.fillRect(0, 0, W, H);
      for (let k = 0; k < 260; k++) {
        const cx = R() * W,
          cy = R() * H,
          rr = 2 + Math.pow(R(), 3) * 26;
        x.fillStyle = 'rgba(40,36,34,0.35)';
        x.beginPath();
        x.arc(cx, cy, rr, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(220,215,210,0.25)';
        x.beginPath();
        x.arc(cx - 1, cy - 1, rr, 0, 7);
        x.stroke();
      }
    } else if (look === 'uranus') {
      bands(['#b8e6ea', '#acdfe5', '#c4ecef'], 30, 60);
    } else if (look === 'neptune') {
      bands(['#3f63d6', '#3557c4', '#4a70e0', '#2f4fb5'], 12, 34);
      x.fillStyle = 'rgba(20,30,90,0.7)';
      x.beginPath();
      x.ellipse(W * 0.4, H * 0.62, 26, 12, 0, 0, 7);
      x.fill();
    }
    return new THREE.CanvasTexture(c);
  }
  function planetMesh(p, r, lightU) {
    const cls = p.cls,
      hot = THREE.MathUtils.smoothstep(p.eqt || 0, 800, 2000);
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 64, 40),
      new THREE.ShaderMaterial({
        uniforms: {
          map: { value: p.tex || planetTexture(cls, p.eqt, hash(p.name)) },
          sunDir: lightU,
          hot: { value: hot }
        },
        vertexShader: `varying vec2 vUv; varying vec3 vN; void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; uniform float hot; varying vec2 vUv; varying vec3 vN;
        void main() { vec3 t = texture2D(map, vUv).rgb; float d = dot(normalize(vN), normalize(sunDir));
          float light = smoothstep(-0.08, 0.35, d) * 1.05 + 0.02;
          vec3 glow = vec3(1.0, 0.35, 0.08) * hot * (1.0 - light) * 0.55 * (0.4 + t.r);
          gl_FragColor = vec4(t * light + glow, 1.0); }`
      })
    );
    const tint =
      cls === 'rocky'
        ? p.eqt > 700
          ? [1, 0.5, 0.25]
          : [0.6, 0.75, 1]
        : cls === 'giant'
          ? p.eqt > 1000
            ? [1, 0.45, 0.2]
            : [1, 0.85, 0.6]
          : [0.45, 0.75, 1];
    const atm = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.06, 48, 32),
      new THREE.ShaderMaterial({
        uniforms: { tint: { value: new THREE.Color(...tint) }, sunDir: lightU },
        vertexShader: `varying vec3 vN, vV; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 tint, sunDir; varying vec3 vN, vV; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
        float lit = smoothstep(-0.3, 0.4, dot(normalize(vN), normalize(sunDir))); gl_FragColor = vec4(tint * f * lit * 0.9, 1.0); }`,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    m.add(atm);
    return m;
  }
  function glowSprite(rgb, size, op) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: pointTexture(rgb),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: op
      })
    );
    sp.scale.set(size, size, 1);
    return sp;
  }
  function clearDest() {
    destGroup.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    while (destGroup.children.length) destGroup.remove(destGroup.children[0]);
    destStar.traverse(o => {
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    while (destStar.children.length) destStar.remove(destStar.children[0]);
    dest = null;
  }
  function buildDest(o, dir, planetName) {
    clearDest();
    const q0 = planetOf(o, planetName);
    const R = rng(hash(o.id));
    const fw = dir.clone().normalize();
    const upL = new THREE.Vector3(0, 1, 0).applyQuaternion(spaceRig.quaternion.clone().invert());
    const rt = new THREE.Vector3().crossVectors(fw, upL).normalize(),
      up = new THREE.Vector3().crossVectors(rt, fw);
    const at = (x, y, z, out = new THREE.Vector3()) =>
      out.set(0, 0, 0).addScaledVector(rt, x).addScaledVector(up, y).addScaledVector(fw, z);
    dest = { solids: [], lights: [], anim: [], r: 10, group: destGroup, D: DEST_D }; // group, D: what rushes in on arrival, and how far it ends up
    if (q0) {
      // a planet, lit by its star from the star's real direction, at the star's true size
      const col = starColor(o.teff),
        rgb = [col.r, col.g, col.b].map(v => Math.round(v * 255)).join(',');
      const starDir = orbitPos(o, q0).negate().normalize();
      const starAng = (2 * (o.strad || 1) * SUN_R_KM) / ((q0.auNow || q0.au) * KM_AU),
        kSun = starAng / SUN_FROM_EARTH; // compared with our Sun seen from Earth
      const g = Math.min(kSun, 3); // glare: a far star is a small, intense point with a soft halo
      const st = glowSprite('255,255,255', Math.max((STAR_D * starAng) / 0.36, 7), 1);
      const g1 = glowSprite(rgb, 200 * Math.max(Math.sqrt(g), 0.3), 0.75 * THREE.MathUtils.clamp(g, 0.35, 1)),
        g2 = glowSprite(rgb, 600 * Math.sqrt(g), 0.25 * Math.min(g, 1));
      [st, g1, g2].forEach(sp => sp.position.copy(starDir).multiplyScalar(STAR_D));
      destStar.add(g2, g1, st);
      buildBody(o, q0, fw); // the planet itself, with its rings and moons: the one real-scale scene
    } else if (o.planets) {
      // at the star itself: the same scene, with the star as the body (no radius in the catalogue: drawn as the Sun's)
      const c = starColor(o.teff);
      buildBody(
        o,
        {
          star: true,
          name: SKY.byId.get(o.id).name,
          eqRKm: (o.strad || 1) * SUN_R_KM,
          col: [c.r, c.g, c.b],
          facts: SKY.placeFacts(o)
        },
        fw
      );
    } else clearBody();
    if (o.planets) {
      dest.group = BODY.group;
      dest.D = KM_SCENE;
      dest.r = BODY.eqKm * k;
      dest.ext = BODY.fitKm * k;
      dest.off = 0;
    }
    destGroup.position.copy(fw).multiplyScalar(DEST_D);
    destGroup.scale.setScalar(1);
    if (o.planets) {
    } // (a star system: its body scene is built above)
    else if (o.kind === 'blackhole') {
      const bh = new THREE.Group();
      bh.position.copy(at(0, 0, 90));
      destGroup.add(bh);
      const hole = new THREE.Mesh(
        new THREE.SphereGeometry(7, 48, 32),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      bh.add(hole);
      dest.solids.push({ mesh: hole, r: 7 });
      dest.r = 14;
      dest.ext = 34;
      dest.off = 90;
      const tU = { value: 0 };
      const disk = new THREE.Mesh(
        new THREE.RingGeometry(8.5, 34, 160, 1),
        new THREE.ShaderMaterial({
          uniforms: { uT: tU, uFade: { value: 1 } },
          vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `uniform float uT, uFade; varying vec3 vP;
          void main() { float r = length(vP.xy), a = atan(vP.y, vP.x), x = (r - 8.5) / 25.5;
            float n = 0.5 + 0.5 * sin(a * 6.0 - uT * 1.4 + r * 0.9); n = mix(n, 0.5 + 0.5 * sin(a * 13.0 + uT * 2.1 - r * 1.7), 0.5);
            vec3 c = mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.55, 0.15), smoothstep(0.0, 0.4, x)); c = mix(c, vec3(0.55, 0.1, 0.04), smoothstep(0.4, 1.0, x));
            float b = pow(1.0 - x, 1.5) * (0.55 + 0.45 * n) * (1.0 + 0.75 * sin(a)) * smoothstep(0.0, 0.05, x) * (1.0 - smoothstep(0.8, 1.0, x));
            gl_FragColor = vec4(c * b * 1.7 * uFade, 1.0); }`,
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      const n = up
        .clone()
        .multiplyScalar(Math.cos(14 * DEG))
        .addScaledVector(fw, -Math.sin(14 * DEG))
        .normalize();
      disk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      bh.add(disk);
      const ring = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: canvasTex(256, (x, s) => {
            x.lineWidth = 7;
            x.strokeStyle = 'rgba(255,215,160,0.95)';
            x.shadowColor = 'rgba(255,160,70,1)';
            x.shadowBlur = 22;
            x.beginPath();
            x.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2);
            x.stroke();
          }),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      ring.scale.set(31, 31, 1);
      bh.add(ring);
      bh.add(glowSprite('255,140,60', 160, 0.22));
      dest.anim.push(dt => (tU.value += dt));
      if (o.look.jet) {
        // a jet
        const jet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 1.6, 160, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x6fa8ff,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        jet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        jet.position.addScaledVector(n, 82);
        bh.add(jet);
      }
      if (o.look.companion) {
        // the bright star it pulls gas from
        const sAt = at(-30, 15, 10),
          s1 = glowSprite('200,220,255', 26, 1),
          s2 = glowSprite('120,160,255', 120, 0.35);
        s1.position.copy(sAt);
        s2.position.copy(sAt);
        bh.add(s2, s1);
        const Ns = 240,
          pp = new Float32Array(Ns * 3);
        for (let i = 0; i < Ns; i++) {
          const u = i / Ns;
          const v = sAt
            .clone()
            .multiplyScalar(1 - u)
            .addScaledVector(at(0, 0, 0), u)
            .add(at(Math.sin(u * 9) * 6 * (1 - u), (R() - 0.5) * 2, 0));
          pp.set([v.x, v.y, v.z], i * 3);
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
        bh.add(
          new THREE.Points(
            sg,
            new THREE.PointsMaterial({
              size: 1.6,
              color: 0x9fc0ff,
              map: pointTexture('255,255,255'),
              transparent: true,
              opacity: 0.6,
              blending: THREE.AdditiveBlending,
              depthWrite: false
            })
          )
        );
      }
      if (o.look.crowd) {
        // crowded stars around it
        const Ns = 400,
          pp = new Float32Array(Ns * 3);
        for (let i = 0; i < Ns; i++) {
          const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5)
            .normalize()
            .multiplyScalar(30 + Math.pow(R(), 0.5) * 160);
          pp.set([v.x, v.y, v.z], i * 3);
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
        bh.add(
          new THREE.Points(
            sg,
            new THREE.PointsMaterial({
              size: 3,
              color: 0xfff0d8,
              map: pointTexture('255,255,255'),
              transparent: true,
              opacity: 0.9,
              blending: THREE.AdditiveBlending,
              depthWrite: false
            })
          )
        );
      }
    } else if (o.kind === 'galaxy') {
      const lmc = !!o.look.irregular; // (an irregular galaxy: a bar and loose clouds, no spiral arms)
      dest.r = 60;
      dest.ext = lmc ? 110 : 150;
      dest.off = lmc ? 380 : 430;
      const Ng = 9000,
        pp = new Float32Array(Ng * 3),
        cc = new Float32Array(Ng * 3);
      for (let i = 0; i < Ng; i++) {
        let x, y;
        const r0 = R();
        if (lmc) {
          const g = () => (R() + R() + R() + R() - 2) / 0.58;
          if (r0 < 0.35) {
            x = g() * 40;
            y = g() * 9 + x * 0.15;
          } else if (r0 < 0.42) {
            x = -55 + g() * 8;
            y = 35 + g() * 8;
          } else {
            x = g() * 75;
            y = g() * 58;
          }
        } else if (r0 < 0.45) {
          const rr = (150 * -Math.log(1 - R() * 0.95)) / 3,
            a = R() * Math.PI * 2;
          x = Math.cos(a) * rr;
          y = Math.sin(a) * rr;
        } else {
          const arm = i % 2,
            rr = 8 + Math.pow(R(), 0.75) * 145,
            a = arm * Math.PI + Math.log(rr / 8) * 2.0 + (R() - 0.5) * 1.1;
          x = Math.cos(a) * rr + (R() - 0.5) * 12;
          y = Math.sin(a) * rr + (R() - 0.5) * 12;
        }
        const z = (R() - 0.5) * 6,
          rr2 = Math.hypot(x, y) / 150;
        pp.set([x, y, z], i * 3);
        const pink = lmc && r0 >= 0.35 && r0 < 0.42 ? true : R() < 0.05,
          core = Math.max(0, 1 - rr2 * 3);
        cc.set(pink ? [1, 0.45, 0.7] : [0.75 + 0.25 * core, 0.78 + 0.12 * core, 1 - 0.35 * core], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pp, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      const gal = new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: 3,
          vertexColors: true,
          map: pointTexture('255,255,255'),
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      const tilt = (o.look.tilt || 45) * DEG; // how tilted we see it (catalogue; Andromeda about 77 deg, NASA)
      gal.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          rt,
          up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(fw, Math.sin(tilt)),
          up.clone().multiplyScalar(-Math.sin(tilt)).addScaledVector(fw, Math.cos(tilt))
        )
      );
      const holder = new THREE.Group();
      holder.position.copy(at(0, 0, lmc ? 380 : 430));
      holder.add(gal);
      destGroup.add(holder);
      const coreG = glowSprite('255,230,190', lmc ? 120 : 170, 0.8);
      coreG.position.copy(holder.position);
      destGroup.add(coreG);
      dest.anim.push(dt => gal.rotateZ(dt * 0.01));
    } else {
      // nebulae and the Pleiades
      dest.r = 40;
      const pal = o.pal || ['200,120,255'],
        ring = !!o.look.ring,
        cl = o.kind === 'cluster';
      dest.ext = ring ? 30 : cl ? 120 : 130;
      dest.off = ring ? 150 : cl ? 150 : 210;
      const nC = cl ? 22 : ring ? 70 : 60;
      for (let i = 0; i < nC; i++) {
        const hue = pal[ring ? (i % 3 === 0 ? 0 : 1) : i % pal.length].split(',').map(v => v / 255);
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: cloudTex[i % 3],
            color: new THREE.Color(hue[0], hue[1], hue[2]),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            opacity: cl ? 0.12 : (o.look.dim || 0.2) + R() * 0.16
          })
        );
        if (ring) {
          const a = R() * Math.PI * 2,
            rr = (i % 3 === 0 ? 8 : 22) + (R() - 0.5) * 5;
          sp.position.copy(at(Math.cos(a) * rr * 1.1, Math.sin(a) * rr * 0.9, 150 + (R() - 0.5) * 6));
        } else sp.position.copy(at((R() - 0.5) * 260, (R() - 0.5) * 200, 90 + R() * 240));
        const s = (ring ? 16 : 70) + R() * (ring ? 16 : 100);
        sp.scale.set(s, s, 1);
        sp.material.rotation = R() * 6.28;
        sp.userData = { ph: R() * 6.28, base: sp.material.opacity };
        destGroup.add(sp);
        dest.anim.push(
          (dt, t) =>
            (sp.material.opacity =
              sp.userData.base *
              (0.8 + 0.2 * Math.sin(t * 0.4 + sp.userData.ph)) *
              (dest.fadeK == null ? 1 : dest.fadeK))
        );
      }
      const nS = cl ? 9 : ring ? 1 : 30;
      for (let i = 0; i < nS; i++) {
        const st = glowSprite(cl ? '170,200,255' : '255,245,230', cl ? 22 + R() * 14 : ring ? 6 : 3 + R() * 6, 1);
        st.position.copy(
          ring
            ? at(0, 0, 150)
            : cl
              ? at((R() - 0.5) * 120, (R() - 0.5) * 70, 40 + R() * 80)
              : at((R() - 0.5) * 240, (R() - 0.5) * 180, 90 + R() * 220)
        );
        destGroup.add(st);
      }
      if (cl)
        for (let i = 0; i < 140; i++) {
          const st = glowSprite('200,220,255', 2 + R() * 3, 0.8);
          st.position.copy(at((R() - 0.5) * 260, (R() - 0.5) * 180, 30 + R() * 200));
          destGroup.add(st);
        }
      if (o.look.pulsar) {
        // a pulsar at its heart
        const pu = glowSprite('190,215,255', 14, 1);
        pu.position.copy(at(0, 0, 160));
        destGroup.add(pu);
        dest.anim.push(
          (dt, t) =>
            (pu.material.opacity =
              (0.35 + 0.65 * (Math.sin(t * 40) > 0.6 ? 1 : 0.2)) * (dest.fadeK == null ? 1 : dest.fadeK))
        );
      }
    }
  }

  // ---- arriving somewhere ----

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
    factsT = -1;
    factsG.style.display = 'none';
  }
  function deepJumpUpdate(dt) {
    const j = deepJump;
    j.t += dt;
    skyVelX = skyVelY = 0;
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
    navWarp = j.t < T1 ? 1 - 2.6 * ch : 1 + 70 * v;
    travelV = v;
    const since = j.t - T1,
      over = since >= 0 ? Math.max(0, 1 - since / 0.6) : 0;
    worldFov =
      55 + 22 * Math.pow(v, 0.8) + 6 * Math.sin(Math.min(1, Math.max(0, since) / 0.6) * Math.PI) * over - 6 * ch;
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
      navWarp = 1;
      worldFov = 55;
      travelV = 0;
      warpVeil = warpDeep = 0;
      dest.group.scale.setScalar(1);
      deepBeacon.visible = false;
      deepPicture.visible = false;
      setDestFade(1);
      if (dest && dest.pts) dest.pts.forEach(p => (p.m.size = p.s));
      saveDeep();
      factsFor = {
        deep: true,
        center: true,
        name: deep.planet ? deep.planet.toUpperCase() : j.o.name,
        facts: deepFacts(j.o, deep.planet)
      };
      factsT = performance.now();
      try {
        window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(20);
      } catch (e) {}
    }
  }

  // ---- screen helpers, picking ----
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
    if (!BODY.q) sysNear = 0.5; // (no body scene: a landmark)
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
