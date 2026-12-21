  // =========================================================
  //  THE SPACE WHALE (1 in 20 spawns). An original low-poly whale ~50x a ship's size,
  //  far out, drifting across very slowly. It never warps: after a minute it dissolves into sparkles.
  //  Used by other files: whale, WHALE_SCALE, ourSpeed, spawnWhale, updateWhale, dropWhale
  // =========================================================
  var whale = null;
  const whaleFx = [];
  const WHALE_LIFE = 60,
    WHALE_SCALE = 14;
  // the whale: its model, then the glow drawn around it -> { g, mats, tail, spots, body, rims, haloMat, ripple, ripMat }
  function makeWhale() {
    const w = whaleModel();
    return Object.assign(w, whaleGlow(w.g, w.body));
  }
  // the model: a low-poly body (a lathe), tail flukes on a pivot so they can beat, fins, a ridge, eyes, glow spots on its
  // flanks; every material starts invisible (the body appears as the whale arrives, see updateWhale)
  function whaleModel() {
    const g = new THREE.Group(),
      mats = [];
    const mat = o => {
      const m = new THREE.MeshStandardMaterial(
        Object.assign({ flatShading: true, metalness: 0.1, roughness: 0.75, transparent: true, opacity: 0 }, o)
      );
      mats.push(m);
      return m;
    };
    // body: a lathe (round in section) along +z, tail at -z, head at +z; low segment count for the 90s look
    const prof = [
      [0.05, -3.3],
      [0.22, -2.7],
      [0.5, -1.8],
      [0.82, -0.6],
      [1.0, 0.5],
      [0.97, 1.5],
      [0.78, 2.4],
      [0.42, 3.05],
      [0.08, 3.35]
    ];
    const geo = new THREE.LatheGeometry(
      prof.map(([r, y]) => new THREE.Vector2(r, y)),
      10
    );
    geo.rotateX(Math.PI / 2); // length along z...
    geo.scale(1, 0.82, 1); // ...a little flatter than round
    const pos = geo.attributes.position,
      col = new Float32Array(pos.count * 3);
    const back = new THREE.Color(0x35507a),
      belly = new THREE.Color(0xc4d6e8),
      c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      // dark back, pale belly
      const y = pos.getY(i),
        r = Math.hypot(pos.getX(i), y) || 1;
      c.copy(back).lerp(belly, THREE.MathUtils.smoothstep(-y / r, 0.05, 0.6));
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.add(new THREE.Mesh(geo, mat({ vertexColors: true, color: 0xffffff })));
    const finMat = mat({ color: 0x2c4468 });
    // tail flukes on a pivot so they can beat
    const tail = new THREE.Group();
    tail.position.z = -3.0;
    g.add(tail);
    [false, true].forEach(m => {
      const w = wing(
        [
          [0, 0.25],
          [1.7, -0.55],
          [1.5, -0.95],
          [0.55, -0.55],
          [0, -0.7]
        ],
        0.07,
        finMat,
        m
      );
      tail.add(w);
    });
    // pectoral fins, drooping a little
    [1, -1].forEach(sd => {
      const fg = new THREE.Group();
      fg.position.set(0.62 * sd, -0.42, 1.0);
      fg.rotation.z = -0.45 * sd;
      fg.add(
        wing(
          [
            [0, 0.35],
            [1.25 * sd, -0.45],
            [1.05 * sd, -0.85],
            [0, -0.25]
          ],
          0.05,
          finMat,
          false
        )
      );
      g.add(fg);
    });
    // small dorsal ridge
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 4), finMat);
    ridge.position.set(0, 0.72, -1.4);
    g.add(ridge);
    // eyes
    const eyeM = mat({ color: 0x0b1020, roughness: 0.3 });
    [1, -1].forEach(sd => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), eyeM);
      e.position.set(0.66 * sd, 0.02, 2.35);
      g.add(e);
    });
    // a row of soft glow spots along each flank
    const spots = [];
    const radiusAt = z => {
      for (let i = 1; i < prof.length; i++)
        if (z <= prof[i][1]) {
          const [r0, y0] = prof[i - 1],
            [r1, y1] = prof[i];
          return r0 + ((r1 - r0) * (z - y0)) / (y1 - y0);
        }
      return 0.1;
    };
    for (let i = 0; i < 9; i++) {
      const z = -1.9 + i * 0.48;
      [1, -1].forEach(sd => {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: engineTex,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            opacity: 0
          })
        );
        const r = radiusAt(z) * 0.98;
        sp.position.set(Math.cos(-0.35) * r * sd, Math.sin(-0.35) * r * 0.82, z);
        sp.scale.set(0.32, 0.32, 1);
        g.add(sp);
        spots.push({ sp, ph: i * 0.7 + (sd > 0 ? 0 : 1.3) });
      });
    }
    return { g, mats, tail, spots, body: geo };
  }
  // its glow: a rim light on the silhouette, a soft halo just outside it, and a ripple that runs out once
  function whaleGlow(g, geo) {
    // ---- the glowing OUTLINE: a rim light on the silhouette only (no inner lines) ----
    const rims = [];
    const rimMat = () => {
      const m = new THREE.ShaderMaterial({
        uniforms: { uI: { value: 0 }, uC: { value: new THREE.Color(0x9ff6ff) } },
        vertexShader: `varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uI; uniform vec3 uC; varying vec3 vN; varying vec3 vV;
        void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float rim = pow(f, 4.0) * uI;
          if (rim < 0.004) discard; gl_FragColor = vec4(uC * (0.7 + 0.3 * min(uI, 3.0)), min(rim, 1.0)); }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      rims.push(m);
      return m;
    };
    g.traverse(o => {
      // a rim copy of the body, flukes and fins, moving with them
      if (!o.isMesh || o.geometry.type !== 'LatheGeometry' || o.userData.fx) return; // the body's silhouette (flat fins would light up whole)
      const r = new THREE.Mesh(o.geometry, rimMat());
      r.userData.fx = true;
      r.position.copy(o.position);
      r.rotation.copy(o.rotation);
      r.scale.copy(o.scale);
      r.renderOrder = 6;
      o.parent.add(r);
    });
    // ---- the HALO: a soft ring of light just outside the silhouette (a slightly bigger shell, glowing at its inner edge) ----
    const haloMat = new THREE.ShaderMaterial({
      uniforms: { uI: { value: 0 }, uC: { value: new THREE.Color(0x7fe9ff) } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uI; uniform vec3 uC; varying vec3 vN; varying vec3 vV;
        void main() { float x = abs(dot(normalize(vN), normalize(vV)));
          float ring = smoothstep(0.0, 0.38, x) * (1.0 - smoothstep(0.38, 0.8, x));   // soft, brightest right at the body's edge
          float a = ring * ring * uI * 0.22; if (a < 0.004) discard; gl_FragColor = vec4(uC, min(a, 1.0)); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide
    });
    const halo = new THREE.Mesh(geo, haloMat);
    halo.scale.setScalar(1.08);
    halo.userData.fx = true;
    halo.renderOrder = 5;
    g.add(halo);
    // ---- the RIPPLE: a copy of the outline that expands outward once and fades ----
    const ripMat = rimMat();
    rims.pop(); // (driven separately from the outline)
    const ripple = new THREE.Mesh(geo, ripMat);
    ripple.userData.fx = true;
    ripple.visible = false;
    ripple.renderOrder = 6;
    g.add(ripple);
    return { rims, haloMat, ripple, ripMat };
  }
  // Our own speed through space: how fast the dots stream past us (average)
  const ourSpeed = () => 1.4 * CFG.dotSpeed;
  // Routes: 'by' = overtakes us from behind, passing beside us; 'head' = comes from far ahead and sweeps past us;
  // 'cross' = crosses far away at a random angle. (Speeds are relative to us; at least 3x our speed when it passes us.)
  function spawnWhale(route) {
    const w = makeWhale();
    route = route || (Math.random() < 0.35 ? 'by' : Math.random() < 0.5 ? 'head' : 'cross');
    const cz = camera.position.z,
      v = ourSpeed();
    // close passes go over us (or under us): the portrait screen is tall, so that's where you actually see it go by
    const sx = Math.random() < 0.5 ? 1 : -1,
      side = sx * (6 + Math.random() * 8);
    const lift = (Math.random() < 0.65 ? 1 : -1) * (16 + Math.random() * 4);
    let start, dirC, speed;
    if (route === 'by') {
      // flying our way at ~3x our speed: 2x faster than us, relative
      start = new THREE.Vector3(side, lift, cz + 70);
      dirC = new THREE.Vector3(-sx * 0.06, (Math.random() - 0.5) * 0.04, -1).normalize();
      speed = v * (2 + Math.random() * 0.8);
    } else if (route === 'head') {
      // flying toward us at ~3x our speed: 4x, relative
      start = new THREE.Vector3(side, lift * 1.15, cz - 320);
      dirC = new THREE.Vector3(-sx * 0.03, (Math.random() - 0.5) * 0.03, 1).normalize();
      speed = v * (4 + Math.random());
    } else {
      // far crossing, any angle
      const depth = 170 + Math.random() * 90;
      const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth * camera.aspect;
      const a = Math.random() * Math.PI * 2;
      dirC = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.55, (Math.random() - 0.5) * 0.8).normalize();
      speed = 1.3 + Math.random() * 0.7;
      const centre = new THREE.Vector3(
        (Math.random() - 0.5) * halfW * 0.6,
        (Math.random() - 0.5) * depth * 0.2,
        cz - depth
      );
      start = centre.addScaledVector(dirC, -speed * 25); // crosses the middle of the view about halfway through its stay
    }
    // into space's own frame, so it turns with the stars; keep it upright (its back toward screen-up)
    qInv.copy(spaceRig.quaternion).invert();
    start.sub(spaceRig.position).applyQuaternion(qInv);
    const dir = dirC.applyQuaternion(qInv),
      up = new THREE.Vector3(0, 1, 0).applyQuaternion(qInv);
    const m4 = new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), up); // +z of the model along dir
    w.g.quaternion.setFromRotationMatrix(m4);
    w.base = w.g.quaternion.clone();
    w.g.scale.setScalar(WHALE_SCALE);
    w.g.position.copy(start);
    w.dir = dir;
    w.speed = speed;
    w.route = route;
    w.age = 0;
    w.state = 'in';
    w.st = 0;
    w.emit = 0;
    shipLayer.add(w.g);
    whale = w;
  }
  const whaleTmpV = new THREE.Vector3(),
    whaleQ = new THREE.Quaternion(),
    whaleAxis = new THREE.Vector3(1, 0, 0);
  const smooth01 = x => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  };
  const wN = new THREE.Vector3(),
    wV = new THREE.Vector3(),
    wQ = new THREE.Quaternion(),
    camLocal = new THREE.Vector3();
  // one sparkle leaving the silhouette, drifting outward (scale > 1: from the expanding ripple instead)
  function whaleEdgeSpark(w, scale) {
    const pos = w.body.attributes.position,
      nor = w.body.attributes.normal;
    w.g.getWorldQuaternion(wQ);
    camLocal.copy(camera.position);
    shipLayer.worldToLocal(camLocal);
    for (let tries = 0; tries < 12; tries++) {
      const i = Math.floor(Math.random() * pos.count);
      whaleTmpV.set(pos.getX(i) * scale, pos.getY(i) * scale, pos.getZ(i) * scale);
      w.g.localToWorld(whaleTmpV);
      shipLayer.worldToLocal(whaleTmpV);
      wN.set(nor.getX(i), nor.getY(i), nor.getZ(i)).applyQuaternion(wQ).normalize();
      wV.copy(camLocal).sub(whaleTmpV).normalize();
      const d = wN.dot(wV);
      if (Math.abs(d) > 0.3) continue; // only from the silhouette
      const out = wN.addScaledVector(wV, -d).normalize(); // outward, across the screen
      const v = out
        .multiplyScalar(6 + Math.random() * 10)
        .add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2));
      const sp = glow(1), // (the ships' engine glow; made before its size is drawn, as random ids come first)
        sz = 2.2 + Math.random() * 2.6;
      sp.scale.set(sz, sz, 1);
      sp.position.copy(whaleTmpV);
      shipLayer.add(sp);
      whaleFx.push({ sp, v, t: 0, dur: 1.1 + Math.random() * 1.1, sz });
      return;
    }
  }
  // outline brightness e (1 = normal outline). The halo is always 3x the outline.
  function setGlow(w, e) {
    w.rims.forEach(m => {
      m.uniforms.uI.value = e;
    });
    w.haloMat.uniforms.uI.value = e * 3;
  }
  function updateWhale(dt) {
    for (let i = whaleFx.length - 1; i >= 0; i--) {
      const f = whaleFx[i];
      f.t += dt;
      const k = f.t / f.dur;
      f.sp.position.addScaledVector(f.v, dt);
      f.v.multiplyScalar(Math.exp(-2.4 * dt));
      f.sp.material.opacity = Math.max(0, 1 - k) * (0.65 + 0.35 * Math.sin(f.t * 18 + i));
      const z = f.sz * (1 - 0.6 * k);
      f.sp.scale.set(z, z, 1);
      if (k >= 1) {
        shipLayer.remove(f.sp);
        f.sp.material.dispose();
        whaleFx.splice(i, 1);
      }
    }
    const w = whale;
    if (!w) return;
    w.age += dt;
    w.st += dt;
    w.g.position.addScaledVector(w.dir, w.speed * dt);
    // ARRIVING and LEAVING play the same way:
    //   the outline glows up to 3x (halo 3x the outline), sparkles start leaving the edge as it nears its peak ->
    //   a single ripple pulses outward (a copy of the outline expanding), the body appears (or vanishes), sparkles keep coming
    const BUILD = 2.6,
      RIP = 1.4,
      FAINT = 0.3,
      PEAK = 3;
    let body = w.state === 'in' ? 0 : 1,
      glow = FAINT,
      emitRate = 0;
    if (w.state === 'swim') {
      if (w.st >= WHALE_LIFE) {
        w.state = 'out';
        w.st = 0;
      }
    } else {
      const from = w.state === 'in' ? 0 : FAINT;
      if (w.st < BUILD) {
        const k = w.st / BUILD;
        glow = from + (PEAK - from) * k * k; // rises slowly, then faster
        emitRate = 70 * smooth01((k - 0.45) / 0.55); // sparkles begin as it nears its peak
      } else {
        const r = (w.st - BUILD) / RIP;
        if (!w.rippled) {
          w.rippled = true;
          w.ripple.visible = true;
        }
        w.ripple.scale.setScalar(1 + 0.75 * (1 - Math.pow(1 - Math.min(1, r), 2))); // pulses out, easing off
        w.ripMat.uniforms.uI.value = PEAK * (1 - smooth01(r));
        const settle = smooth01(r / 0.45);
        if (w.state === 'in') {
          body = settle;
          glow = PEAK + (FAINT - PEAK) * settle;
        } // visible now; outline back to a faint rim
        else {
          body = 1 - settle;
          glow = PEAK * (1 - smooth01(r / 0.8));
        } // gone; outline fades away
        emitRate = 70 * (1 - smooth01(r)) + 0.0;
        if (Math.random() < dt * 30 * (1 - r)) whaleEdgeSpark(w, w.ripple.scale.x); // the ripple sheds a few too
        if (r >= 1) {
          w.ripple.visible = false;
          w.rippled = false;
          if (w.state === 'in') {
            w.state = 'swim';
            w.st = 0;
          } else w.done = true;
        }
      }
    }
    setGlow(w, glow);
    w.emit += emitRate * dt;
    while (w.emit >= 1) {
      w.emit -= 1;
      whaleEdgeSpark(w, 1);
    }
    // slow swimming: flukes beat, the body rocks gently (still while it's only an outline)
    const beat = 0.9 * (1 + w.speed / 8); // fast whales beat their flukes harder
    w.tail.rotation.x = Math.sin(w.age * beat) * 0.28 * body;
    whaleQ.setFromAxisAngle(whaleAxis, Math.sin(w.age * beat - 0.8) * 0.035 * body);
    w.g.quaternion.copy(w.base).multiply(whaleQ);
    w.mats.forEach(m => {
      m.opacity = body;
      m.depthWrite = body > 0.95;
    });
    w.spots.forEach(({ sp, ph }) => {
      sp.material.opacity = body * (0.45 + 0.35 * Math.sin(w.age * 1.4 + ph));
    });
    if (w.done) dropWhale();
  }
  // the whale goes (swum off, left behind by a warp, or replaced from Debug): its model and materials are freed
  function dropWhale() {
    shipLayer.remove(whale.g);
    whale.g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    whale = null;
  }
