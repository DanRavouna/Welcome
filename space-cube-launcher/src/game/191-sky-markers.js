  // ---- exoplanet markers: one glowing point per star ----
  //  Used by other files: ACTIVE, SPRITED, MARK_R, PIC_FILL, CONE, sysMat, canvasTex, SUN_R_KM, LOCAL_PX, localLook,
  //    sizeMarkers, GP, GC, GY, cloudTex, waves, refreshMarkers
  let ACTIVE = [], // the places in warp range (and every always-reachable one): set by refreshMarkers
    SPRITED = []; // ...of those, the ones drawn as pictures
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
