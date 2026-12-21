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
  //  Used by other files: deep, WARP_LY, reportSeen, inRange, SKY, DEG, satLon, EQX, EQY, eqDir, fmtLy, starColor,
  //    SYSTEMS, LANDMARKS, SOL, ALL_DEEP, PLACE, LOCAL, distText, planetOf, localShip, setupLocal, measureLocal,
  //    deepDist, relDir, deepFacts, deepSkyCard
  var deep = window.CAT.state; // the one state (see the catalogue), plus what only the game needs:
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
  let LOCAL = [];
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
  // the deep sky's card in Settings: how far out the stars with known planets are drawn
  function deepSkyCard() {
    const dc = document.createElement('div');
    dc.className = 'gCard';
    dc.innerHTML = `<div class="gTop"><span class="rcTitle">DEEP SKY</span><span class="dsVal" style="margin-left:auto;font-size:12px;opacity:.8"></span></div>
        <div class="rcNote">Stars with known planets are drawn as dots out to this distance, fainter the farther they are. You can lock on and jump to the ones within ${WARP_LY} light-years.</div>
        <input type="range" class="dsRange" min="${WARP_LY}" max="170" step="5" style="width:100%;accent-color:#7dffc6;margin:10px 0 4px">
        <div class="rcNote" style="opacity:.6">Data: NASA Exoplanet Archive, ${SKY.planetCount} nearest planets (${SKY.fetched}). Positions: CDS Sesame.</div>`;
    const rg = dc.querySelector('.dsRange'),
      val = dc.querySelector('.dsVal');
    const paint = () => {
      const n = SYSTEMS.filter(o => o.ly <= deep.limit).reduce((a, o) => a + o.planets.length, 0);
      val.textContent = deep.limit + ' LY · ' + n + ' PLANETS';
    };
    deep.limit = Math.max(deep.limit, WARP_LY);
    rg.value = deep.limit;
    paint();
    rg.addEventListener('input', () => {
      deep.limit = +rg.value;
      paint();
      saveDeep();
    });
    return dc;
  }
