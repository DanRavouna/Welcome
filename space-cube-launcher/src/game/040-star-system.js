  // =========================================================
  //  A STAR SYSTEM, AS SEEN FROM A SHIP PARKED NEAR ONE OF ITS PLANETS
  //  Real sizes and distances (from the catalogue) set how big everything looks. From 25 of its
  //  radii away the planet you're at is a clear disk (with its rings, if it has any); the other
  //  planets and the star are so far away they show up as points of light. Where each one is
  //  comes from the catalogue's time model (our planets: where they really are today).
  //  Used by other files: KM_SCENE, PARK_RADII, V, P, N, S, saturnTexture, ringTexture, sunDirU, MAIN_MOON_PERIOD_S,
  //    moonMat, moonTexture, moonGlowTex, hazeGlowTex, updateMoons, pointTexture, KM_AU, orbitPlane, orbitPos
  // =========================================================
  const KM_SCENE = 400; // how far the planet you're at sits from you when you arrive (scene units)
  const PARK_RADII = 25; // ...which stands for 25 of its own radii: a clear disk, rings and all

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = V(-0.05, 0.3, -1).normalize(); // where the home planet sits on a first start (near the top of the screen)
  // Ecliptic (the plane the planets orbit in): tilted a little against the screen
  const N = V(0.15, 1, 0.25).normalize(); // ecliptic "north"
  // Sun direction: ~50° phase angle so the home planet is mostly lit with a visible night edge on a first start
  const toShip = P.clone().negate();
  const side = new THREE.Vector3().crossVectors(N, toShip).normalize();
  const S = toShip.clone().multiplyScalar(Math.cos(0.87)).addScaledVector(side, Math.sin(0.87));
  S.addScaledVector(N, -S.dot(N)).normalize(); // keep the Sun on the ecliptic

  // ---- pictures painted for a planet's `look` (see also solTexture) ----
  function saturnTexture() {
    const W = 1024,
      H = 512,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    const pal = ['#e9dcb4', '#d9c391', '#cfb27a', '#e6d6a8', '#c9a96e', '#efe4c4', '#d4b985', '#bfa36d'];
    let y = 0,
      i = 0;
    while (y < H) {
      // horizontal cloud bands of varying width
      const h = 6 + Math.random() * 26;
      x.fillStyle = pal[(i++ * 3 + ((Math.random() * 2) | 0)) % pal.length];
      x.fillRect(0, y, W, h + 1);
      y += h;
    }
    for (let n = 0; n < 1400; n++) {
      // fine streaks along the bands
      const yy = Math.random() * H;
      x.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.06 + ')';
      x.fillRect(Math.random() * W, yy, 40 + Math.random() * 200, 1 + Math.random() * 2);
    }
    const g = x.createLinearGradient(0, 0, 0, H); // greyer, darker poles
    g.addColorStop(0, 'rgba(110,120,120,0.55)');
    g.addColorStop(0.16, 'rgba(110,120,120,0)');
    g.addColorStop(0.84, 'rgba(110,120,120,0)');
    g.addColorStop(1, 'rgba(110,120,120,0.55)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    return new THREE.CanvasTexture(c);
  }
  function ringTexture(RING) {
    const W = 1024,
      c = document.createElement('canvas');
    c.width = W;
    c.height = 1;
    const x = c.getContext('2d');
    const r0 = RING.C0,
      r1 = RING.A1;
    for (let px = 0; px < W; px++) {
      const km = r0 + (px / W) * (r1 - r0);
      let a, col;
      if (km < RING.C1) {
        a = 0.18;
        col = [150, 140, 125];
      } // C ring: faint, greyish
      else if (km < RING.B1) {
        a = 0.88;
        col = [235, 222, 190];
      } // B ring: densest, brightest
      else if (km < RING.A0) {
        a = 0.06;
        col = [120, 110, 100];
      } // Cassini Division: near-empty gap
      else {
        a = 0.55;
        col = [215, 200, 170];
      } // A ring
      a *= 0.85 + 0.15 * Math.sin(px * 0.21) * Math.sin(px * 0.047 + 1.3); // soft ringlet structure (smooth, no pixel noise)
      x.fillStyle = 'rgba(' + col.join(',') + ',' + Math.min(a, 1) + ')';
      x.fillRect(px, 0, 1, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; // no shimmer when small on screen
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  const sunDirU = { value: S.clone() }; // the light of the star you're near, for every body's shader
  const MAIN_MOON_PERIOD_S = 1800;
  const moonMat = (col, haze, map) =>
    new THREE.ShaderMaterial({
      uniforms: {
        sunDir: sunDirU,
        col: { value: new THREE.Vector3(...col) },
        haze: { value: haze ? 1 : 0 },
        map: { value: map }
      },
      vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
      uniform vec3 sunDir; uniform vec3 col; uniform float haze; uniform sampler2D map; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() {
        float d = dot(normalize(vN), normalize(sunDir));
        float light = smoothstep(-0.05, 0.3, d) + 0.01;
        vec3 c = col * texture2D(map, vUv).rgb * 1.12 * light;
        // Titan's thick orange atmosphere: a glowing rim, even on the night edge
        float rim = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.5);
        c += haze * rim * vec3(0.9, 0.55, 0.2) * (0.25 + 0.75 * smoothstep(-0.4, 0.3, d));
        gl_FragColor = vec4(c, 1.0);
      }`
    });
  // Moon surfaces (only seen up close): craters for most, plus each moon's signature look
  function moonTexture(m) {
    const name = m.name,
      look = m.look;
    const W = 512,
      H = 256,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    let seed = 0;
    for (const ch of name) seed = seed * 31 + ch.charCodeAt(0);
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed & 0xffff) / 0x10000;
    };
    x.fillStyle = '#c8c8c8';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      // soft mottling
      const v = (150 + rnd() * 90) | 0;
      x.fillStyle = `rgba(${v},${v},${v},0.08)`;
      x.beginPath();
      x.arc(rnd() * W, rnd() * H, 2 + rnd() * 14, 0, 7);
      x.fill();
    }
    const crater = (cx, cy, r) => {
      // dark floor, bright rim on the sunward side
      for (const dx of [-W, 0, W]) {
        x.fillStyle = 'rgba(70,70,70,0.30)';
        x.beginPath();
        x.ellipse(cx + dx, cy, r, r * 0.9, 0, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.35)';
        x.lineWidth = Math.max(1, r * 0.18);
        x.beginPath();
        x.ellipse(cx + dx, cy, r, r * 0.9, 0, 3.6, 6.0);
        x.stroke();
        x.strokeStyle = 'rgba(40,40,40,0.30)';
        x.beginPath();
        x.ellipse(cx + dx, cy, r, r * 0.9, 0, 0.5, 2.8);
        x.stroke();
      }
    };
    const many = (n, rmax) => {
      for (let i = 0; i < n; i++) crater(rnd() * W, 20 + rnd() * (H - 40), 1.5 + Math.pow(rnd(), 3) * rmax);
    };
    if (look === 'ice') {
      // bright smooth ice, blue "tiger stripes" near the south pole
      x.fillStyle = 'rgba(255,255,255,0.55)';
      x.fillRect(0, 0, W, H);
      many(90, 6);
      x.strokeStyle = 'rgba(120,180,230,0.75)';
      x.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        x.beginPath();
        x.moveTo(60 + i * 30, H - 40 + i * 6);
        x.bezierCurveTo(160, H - 60 + i * 6, 260, H - 30 + i * 5, 380 + i * 20, H - 45 + i * 6);
        x.stroke();
      }
    } else if (look === 'haze') {
      // haze hides the ground: soft orange bands
      x.fillStyle = '#e7a457';
      x.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) {
        x.fillStyle = `rgba(${(200 + rnd() * 40) | 0},${(120 + rnd() * 40) | 0},60,0.25)`;
        x.fillRect(0, rnd() * H, W, 8 + rnd() * 26);
      }
    } else if (look === 'twotone') {
      // two-tone: one half dark as coal
      many(260, 16);
      const g = x.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(40,28,18,0)');
      g.addColorStop(0.2, 'rgba(40,28,18,0.92)');
      g.addColorStop(0.55, 'rgba(40,28,18,0.92)');
      g.addColorStop(0.7, 'rgba(40,28,18,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    } else if (look === 'bigcrater') {
      // one enormous crater
      many(320, 10);
      crater(W * 0.3, H * 0.45, 38);
      x.fillStyle = 'rgba(200,200,200,0.5)';
      x.beginPath();
      x.arc(W * 0.3, H * 0.45, 5, 0, 7);
      x.fill();
    } else if (look === 'wisps') {
      // bright wispy ice cliffs on one side
      many(240, 12);
      x.strokeStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 30; i++) {
        x.lineWidth = 1 + rnd() * 3;
        x.beginPath();
        const sx = W * 0.6 + rnd() * W * 0.3,
          sy = rnd() * H;
        x.moveTo(sx, sy);
        x.lineTo(sx + (rnd() - 0.5) * 60, sy + (rnd() - 0.5) * 80);
        x.stroke();
      }
    } else if (look === 'canyon') {
      // big crater and a long canyon
      many(280, 12);
      crater(W * 0.7, H * 0.35, 30);
      x.strokeStyle = 'rgba(60,60,60,0.4)';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(W * 0.1, H * 0.2);
      x.bezierCurveTo(W * 0.3, H * 0.5, W * 0.4, H * 0.7, W * 0.5, H * 0.95);
      x.stroke();
    } else many(380, 14); // Rhea: heavily cratered
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  const moonGlowTex = pointTexture('255,245,225');
  const hazeGlowTex = pointTexture('255,175,90'); // a hazy moon glows orange (Titan)
  const tmpQ = new THREE.Vector3();
  function moonLocal(a, th, out) {
    return out.set(Math.cos(th) * a * k, 0, Math.sin(th) * a * k);
  }

  function updateMoons(dt) {
    moonObjs.forEach(o => {
      if (CFG.moonsMove) o.th += o.w * (MAIN_MOON_PERIOD_S / CFG.titanOrbitSec) * dt;
      moonLocal(o.m.a, o.th, o.holder.position);
      // glow sized from distance so it stays a visible point but never swamps the disk
      o.holder.getWorldPosition(tmpQ);
      const dist = tmpQ.distanceTo(camera.position);
      // From inside the planet's system its moons outshine every background star,
      // so their glow is sized to read clearly brighter than the stars (bigger moons = bigger glow)
      const px = dist * 0.0045; // ~2 px at this distance
      const g = Math.max(o.m.r * k * 3.2, px * (2.2 + 1.6 * Math.min(o.m.r / 800, 1)));
      o.glow.scale.set(g, g, 1);
      const diskPx = (((o.m.r * k) / dist) * (innerHeight / 2)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.glow.material.opacity = Math.max(0, Math.min(1, 1 - (diskPx - 3) / 10));
    });
  }

  // ---- The Sun and the other planets: points of light at their real apparent brightness ----
  function pointTexture(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(' + rgb + ',0.95)');
    g.addColorStop(0.45, 'rgba(' + rgb + ',0.18)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  // The frame of our own system: N = ecliptic north, S = the Sun seen from the home planet, T completes it
  const T = new THREE.Vector3().crossVectors(N, S).normalize();
  // Where a planet is around its star (km): its orbit size and its place on the orbit, both from the catalogue.
  // Our system lies on the ecliptic; other systems get a fixed invented tilt (unknown for nearly all of them).
  const KM_AU = window.CAT.KM_AU,
    orbitPlanes = new Map();
  function orbitPlane(sys) {
    // -> { u, v: the plane's axes, n: its north, tilt: the line a planet's spin axis leans around }
    let pl = orbitPlanes.get(sys.id);
    if (!pl) {
      if (sys.ecliptic)
        pl = { u: S.clone().negate(), v: T.clone().negate(), n: N.clone(), tilt: side.clone() }; // angle counted the way the planets move, from the Sun -> home planet line
      else {
        let hsh = 2166136261;
        for (let i = 0; i < sys.id.length; i++) {
          hsh ^= sys.id.charCodeAt(i);
          hsh = Math.imul(hsh, 16777619);
        }
        const f = k => (Math.imul(hsh ^ k, 2654435761) >>> 0) / 4294967296 - 0.5,
          n = new THREE.Vector3(f(1), f(2), f(3)).normalize();
        const u = new THREE.Vector3(1, 0, 0).cross(n);
        if (u.lengthSq() < 1e-3) u.set(0, 1, 0).cross(n);
        u.normalize();
        pl = { u, v: new THREE.Vector3().crossVectors(n, u), n, tilt: u.clone() };
      }
      orbitPlanes.set(sys.id, pl);
    }
    return pl;
  }
  function orbitPos(sys, q) {
    const pl = orbitPlane(sys),
      ph = (q.ph * Math.PI) / 180,
      r = (q.auNow || q.au) * KM_AU; // (q.ph, q.auNow: where it is today, from the catalogue's time model)
    return pl.u
      .clone()
      .multiplyScalar(Math.cos(ph) * r)
      .addScaledVector(pl.v, Math.sin(ph) * r);
  }
