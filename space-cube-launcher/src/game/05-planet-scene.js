  // =========================================================
  //  THE PLANET YOU'RE AT: one real-scale scene, built from the catalogue for whichever planet it is
  //  (body, rings and moons if its data has them). You arrive PARK_RADII radii away from it.
  //  Its name tags and flight targets (HUD_TARGETS, NAV) are rebuilt with it.
  // =========================================================
  const BODY = {
    sys: null,
    q: null,
    group: new THREE.Group(),
    mesh: null,
    ringMat: null,
    axis: new THREE.Vector3(0, 1, 0),
    starDir: S.clone(),
    eqKm: 1,
    fitKm: 1
  };
  sysWorld.add(BODY.group);
  function bodyFrame(sys, q) {
    // a planet's star, in the star's real direction, and its spin axis (also its ring plane)
    const pl = orbitPlane(sys);
    return {
      starDir: orbitPos(sys, q).negate().normalize(),
      axis: pl.n
        .clone()
        .applyAxisAngle(pl.tilt, THREE.MathUtils.degToRad(q.tiltDeg || 0))
        .normalize()
    };
  }
  // Where you park beside a body (the direction from it to you): ~50 degrees off its star, on the side you came from,
  // so it's mostly lit with a visible night edge. A planet is seen a little from above its equator (its rings, if any).
  function parkDir(away, starDir, axis, planet) {
    let perp = away.clone().addScaledVector(starDir, -away.dot(starDir));
    if (perp.lengthSq() < 1e-6) perp = axis.clone().addScaledVector(starDir, -axis.dot(starDir));
    perp.normalize();
    const ph = THREE.MathUtils.degToRad(50),
      dir = starDir.clone().multiplyScalar(Math.cos(ph)).addScaledVector(perp, Math.sin(ph));
    if (planet) dir.addScaledVector(axis, 0.3);
    return dir.normalize();
  }
  // A star seen close: a disk in its own colour, darker toward its edge, inside a soft glow that scales with it
  function starMesh(q, r) {
    const col = new THREE.Color(...q.col);
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 64, 40),
      new THREE.ShaderMaterial({
        uniforms: { col: { value: col } },
        vertexShader: `varying vec3 vN, vV; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 col; varying vec3 vN, vV; void main() { float mu = max(0.0, dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(mix(col, vec3(1.0), 0.55 * mu) * (0.55 + 0.45 * sqrt(mu)), 1.0); }`
      })
    );
    const rgb = q.col.map(v => Math.round(v * 255)).join(',');
    [
      [2.6, 0.9],
      [7, 0.35]
    ].forEach(([s, op]) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: pointTexture(rgb),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: op
        })
      );
      sp.scale.set(r * s * 2, r * s * 2, 1);
      m.add(sp);
    });
    return m;
  }
  function bodyTexture(q) {
    return q.look === 'saturn' ? saturnTexture() : q.look ? solTexture(q.look) : null;
  }
  function clearBody() {
    const g = BODY.group;
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      if (m) {
        const t = m.map || (m.uniforms && m.uniforms.map && m.uniforms.map.value);
        if (t) t.dispose();
        m.dispose();
      }
    });
    while (g.children.length) g.remove(g.children[0]);
    HUD_TARGETS.forEach(t => t.g.remove());
    HUD_TARGETS = [];
    NAV.forEach(n => {
      occluders.remove(n.occ);
      nearOcc.remove(n.occNear);
      n.occ.geometry.dispose();
    });
    NAV = [];
    moonObjs = [];
    BODY.sys = BODY.q = BODY.mesh = BODY.ringMat = null;
    if (navLock && !navLock.deep) cancelLock();
    travel = null;
    nav.target = null;
    navOffset.set(0, 0, 0);
    shipPos.set(0, 0, 0);
    sysWorld.position.set(0, 0, 0);
    routePlan = null;
  }
  function buildBody(sys, q, dir) {
    clearBody();
    const eqKm = q.eqRKm || q.diamKm / 2,
      polKm = q.polRKm || eqKm,
      pl = orbitPlane(sys),
      g = BODY.group;
    k = KM_SCENE / (PARK_RADII * eqKm);
    BODY.sys = sys;
    BODY.q = q;
    BODY.eqKm = BODY.fitKm = eqKm;
    const fr = q.star
      ? { starDir: dir.clone().negate().normalize(), axis: orbitPlane(sys).n.clone() }
      : bodyFrame(sys, q); // a star: its own light, its system's north
    BODY.starDir.copy(fr.starDir);
    BODY.axis.copy(fr.axis);
    g.position.copy(dir).normalize().multiplyScalar(KM_SCENE);
    g.scale.setScalar(1);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), BODY.axis);
    const mesh = q.star
      ? starMesh(q, eqKm * k)
      : planetMesh(Object.assign({}, q, { tex: bodyTexture(q) }), eqKm * k, sunDirU);
    mesh.scale.y = polKm / eqKm; // flattened at the poles, where the data says so
    g.add(mesh);
    BODY.mesh = mesh;
    if (q.rings) {
      const RING = q.rings;
      BODY.fitKm = RING.A1;
      BODY.ringMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: ringTexture(RING) },
          sunDir: sunDirU,
          r0: { value: RING.C0 * k },
          r1: { value: RING.A1 * k },
          center: { value: new THREE.Vector3() },
          pR: { value: eqKm * k },
          ringN: { value: BODY.axis.clone() }
        },
        vertexShader: `
          varying vec2 vP; varying vec3 vW;
          void main() { vP = position.xy; vW = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform sampler2D map; uniform vec3 sunDir; uniform float r0; uniform float r1;
          uniform vec3 center; uniform float pR; uniform vec3 ringN;
          varying vec2 vP; varying vec3 vW;
          void main() {
            float t = (length(vP) - r0) / (r1 - r0);
            vec4 c = texture2D(map, vec2(t, 0.5));
            vec3 s = normalize(sunDir);
            float lit = 0.35 + 0.65 * abs(dot(normalize(ringN), s));
            // the planet's shadow falling across the rings
            vec3 q = vW - center; float along = dot(q, s);
            if (along < 0.0 && length(q - along * s) < pR) lit *= 0.12;
            gl_FragColor = vec4(c.rgb * lit, c.a);
          }`
      });
      const rings = new THREE.Mesh(new THREE.RingGeometry(RING.C0 * k, RING.A1 * k, 256, 1), BODY.ringMat);
      rings.rotation.x = -Math.PI / 2; // ring plane = the planet's equator
      g.add(rings);
    }
    // moons: on circles in the planet's equator plane. Time is sped up a lot when they're set to move:
    // the main moon goes round in ~30 min, the others faster or slower by Kepler's law.
    const moons = (q.moons || []).map(m => ({
      name: m.name,
      ph: m.ph,
      a: m.aKm,
      r: m.rKm,
      col: m.col,
      haze: m.haze,
      look: m.look,
      major: m.major,
      side: m.side,
      retro: m.retro
    }));
    const main = moons.find(m => m.major) || moons[0];
    moonObjs = moons.map(m => {
      const body = new THREE.Mesh(new THREE.SphereGeometry(m.r * k, 64, 40), moonMat(m.col, m.haze, moonTexture(m)));
      // a small glow so far-away moons still read as points of light (never smaller than ~2 px)
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: m.haze ? hazeGlowTex : moonGlowTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 1
        })
      );
      const holder = new THREE.Group();
      holder.add(body, glow);
      g.add(holder);
      const period = MAIN_MOON_PERIOD_S * Math.pow(m.a / main.a, 1.5);
      const th0 = (m.ph * Math.PI) / 180; // where it is today (the catalogue's time model)
      return { m, holder, glow, body, th: th0, w: ((m.retro ? -2 : 2) * Math.PI) / period };
    });
    // name tags and flight targets: the planet, its main moon, then the rest
    const km = v => Math.round(v).toLocaleString('en-US') + ' KM';
    const add = (name, obj, mo, side, minor) => {
      const t = {
        name,
        obj,
        rKm: mo ? mo.m.r : eqKm * 1.12,
        minor,
        sx: (side || [1, -1])[0],
        sy: (side || [1, -1])[1]
      }; // (the planet's line starts just off its edge)
      makeTag(t, hudEl);
      hudEl.prepend(t.g);
      HUD_TARGETS.push(t);
      const n = {
        t,
        name,
        moon: mo,
        bodyR: (mo ? mo.m.r : eqKm) * k, // the solid body
        fitR: (mo ? mo.m.r : BODY.fitKm) * k, // what has to fit on screen (a ringed planet: its rings)
        facts: mo
          ? ['DIAMETER ' + km(2 * mo.m.r), 'ORBIT ' + km(mo.m.a) + ' FROM ' + q.name.toUpperCase()]
          : q.facts || ['DIAMETER ' + km(2 * eqKm), ...(q.rings ? ['RINGS ' + km(2 * q.rings.A1) + ' ACROSS'] : [])]
      };
      n.occ = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), occMat);
      n.occ.renderOrder = -10;
      occluders.add(n.occ);
      n.occNear = new THREE.Mesh(n.occ.geometry, occMat);
      n.occNear.renderOrder = -10;
      nearOcc.add(n.occNear);
      NAV.push(n);
    };
    add(q.name.toUpperCase(), g, null, q.side, false);
    moonObjs.filter(o => o.m.major).forEach(o => add(o.m.name.toUpperCase(), o.holder, o, o.m.side, false));
    moonObjs.filter(o => !o.m.major).forEach(o => add(o.m.name.toUpperCase(), o.holder, o, o.m.side, true));
    updateMoons(0);
    g.updateMatrixWorld(true);
  }

  // Flight direction = straight at the screen, whatever way space has been turned.
  // The dots live inside the rotating rig, so each frame the screen's "toward you" axis
  // is converted into the rig's own coordinates.
  const flyDir = new THREE.Vector3(),
    flyU = new THREE.Vector3(),
    flyV = new THREE.Vector3();
  const invRig = new THREE.Quaternion(),
    helper = new THREE.Vector3();
  let bornDirty = false,
    warp = 1;
  function updateField(t, dt) {
    invRig.copy(spaceRig.quaternion).invert();
    flyDir.set(0, 0, 1).applyQuaternion(invRig); // toward the camera, in rig space
    helper.set(0, 1, 0).applyQuaternion(invRig); // screen "up", in rig space
    flyU.crossVectors(helper, flyDir).normalize(); // two axes across the screen
    flyV.crossVectors(flyDir, flyU).normalize();
    const p = fPos;
    for (let i = 0; i < FIELD_N; i++) {
      const k = i * 3;
      const sp = fSpeed[i] * CFG.dotSpeed * warp * dt;
      const swU = Math.sin(t * 0.3 + fPhase[i]) * fSway[i] * CFG.dotSway * dt; // gentle individual sway
      const swV = Math.cos(t * 0.25 + fPhase[i]) * fSway[i] * CFG.dotSway * dt;
      p[k] += flyDir.x * sp + flyU.x * swU + flyV.x * swV;
      p[k + 1] += flyDir.y * sp + flyU.y * swU + flyV.y * swV;
      p[k + 2] += flyDir.z * sp + flyU.z * swU + flyV.z * swV;
      // passed behind you and left the sphere: re-enter far ahead, at the matching spot
      if (p[k] * p[k] + p[k + 1] * p[k + 1] + p[k + 2] * p[k + 2] > R2) {
        let a, b;
        do {
          a = rnd(-R, R);
          b = rnd(-R, R);
        } while (a * a + b * b > R2 * 0.98);
        const back = -Math.sqrt(R2 - a * a - b * b) + 0.5;
        p[k] = flyU.x * a + flyV.x * b + flyDir.x * back;
        p[k + 1] = flyU.y * a + flyV.y * b + flyDir.y * back;
        p[k + 2] = flyU.z * a + flyV.z * b + flyDir.z * back;
        fBorn[i] = t;
        bornDirty = true;
      }
    }
    fGeo.attributes.position.needsUpdate = true;
    if (bornDirty) {
      fGeo.attributes.aBorn.needsUpdate = true;
      bornDirty = false;
    }
    fMat.uniforms.uTime.value = t;
    fMat.uniforms.uSize.value = CFG.dotSize;
  }
