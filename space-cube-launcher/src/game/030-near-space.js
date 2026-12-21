  // =========================================================
  //  NEAR SPACE: real floating particles at many depths around the cubes.
  //  Each dot drifts slowly toward you, sways on its own, twinkles, and wraps
  //  around when it passes the camera, so you fly *through* space instead of
  //  looking at a painted dome. Dragging space pushes the whole field sideways.
  // =========================================================
  // The dots fill a full SPHERE around your viewpoint (not just a box in front),
  // so there are dots in every direction you can turn to.
  //  Used by other files: FIELD_N, R, R2, fPos, fPhase, fSpeed, fSway, rnd, fGeo, fBorn, fMat, field
  const FIELD_N = 3000,
    R = 70,
    R2 = R * R;
  const fPos = new Float32Array(FIELD_N * 3);
  const fSize = new Float32Array(FIELD_N),
    fPhase = new Float32Array(FIELD_N),
    fTint = new Float32Array(FIELD_N);
  const fSpeed = new Float32Array(FIELD_N),
    fSway = new Float32Array(FIELD_N);
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < FIELD_N; i++) {
    // uniform random point inside the sphere
    let x, y, z;
    do {
      x = rnd(-R, R);
      y = rnd(-R, R);
      z = rnd(-R, R);
    } while (x * x + y * y + z * z > R2);
    fPos[i * 3] = x;
    fPos[i * 3 + 1] = y;
    fPos[i * 3 + 2] = z;
    fSize[i] = Math.random() < 0.08 ? rnd(2.2, 3.4) : rnd(0.7, 1.7); // a few bigger, brighter specks
    fPhase[i] = rnd(0, 6.283);
    fTint[i] = Math.random();
    fSpeed[i] = rnd(0.6, 2.2);
    fSway[i] = rnd(0.05, 0.25);
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1));
  fGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhase, 1));
  fGeo.setAttribute('aTint', new THREE.BufferAttribute(fTint, 1));
  const fBorn = new Float32Array(FIELD_N).fill(-100); // time each dot appeared (start: long ago = fully visible)
  fGeo.setAttribute('aBorn', new THREE.BufferAttribute(fBorn, 1));
  const fMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uSize: { value: 1 } },
    vertexShader: `
      attribute float aSize; attribute float aPhase; attribute float aTint; attribute float aBorn;
      uniform float uTime; uniform float uPx; uniform float uSize;
      varying float vAlpha; varying vec3 vColor; varying float vNear;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        // grows as it comes at you: far = a tiny speck, close = a big bright star
        gl_PointSize = clamp(aSize * uSize * uPx * (160.0 / max(d, 0.5)), 1.8 * uPx, 30.0 * uPx * uSize);
        vNear = 1.0 - smoothstep(3.0, 32.0, d);
        vAlpha = clamp((uTime - aBorn) / 1.2, 0.0, 1.0);   // fades in once when it appears, then stays fully opaque
        vColor = mix(vec3(0.70, 0.80, 1.0), vec3(1.0, 0.92, 0.80), step(0.75, aTint));
        vColor = mix(vColor, vec3(0.75, 0.65, 1.0), step(0.93, aTint));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vAlpha; varying vec3 vColor; varying float vNear;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        float hot  = 1.0 - smoothstep(0.06, 0.16, r);          // white-hot centre
        float body = 1.0 - smoothstep(0.16, 0.28, r);          // coloured disc
        float glow = exp(-r * r * 22.0) * (0.25 + 0.55 * vNear); // soft halo, stronger up close
        // close stars get a faint 4-point sparkle
        float spikes = (max(0.0, 1.0 - abs(c.x) * 16.0) + max(0.0, 1.0 - abs(c.y) * 16.0))
                       * (1.0 - smoothstep(0.0, 0.5, r)) * vNear * 0.7;
        float a = clamp(body + glow + spikes, 0.0, 1.0) * vAlpha;
        if (a < 0.01) discard;
        vec3 col = mix(vColor, vec3(1.0), max(hot, spikes * 0.8)) * (1.15 + 0.5 * vNear);
        gl_FragColor = vec4(col, a);
      }`
  });
  const field = new THREE.Points(fGeo, fMat);
  field.frustumCulled = false;
  spaceRig.add(field);
