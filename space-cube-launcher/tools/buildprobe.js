// tools/buildprobe.js: the recorder tools/buildprobe.py adds to a scratch copy of src/game (as 999-probe.js, inside the shared
// function, so it sees every section's names). It builds things the same way every time (seeded Math.random, the sky lined up)
// and describes them fully, so two versions of the code can be compared: every arrival view and planet (buildDest, buildBody,
// textures by their pixels), whales and their sparkles, spawned ships, the Milky Way, the route dots, Settings, the calendar's
// views. Values the frame loop changes every frame are left out or marked 'per-frame'. Never part of the built page.
  (function () {
    const fnv = (bytes, h = 2166136261) => {
      for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 16777619);
      return (h >>> 0).toString(16);
    };
    const bytesOf = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    function tex(t) {
      if (!t) return null;
      const img = t.image;
      let pix = null;
      if (img && img.getContext) pix = fnv(img.getContext('2d').getImageData(0, 0, img.width, img.height).data) + '@' + img.width + 'x' + img.height;
      else if (img && img.data) pix = fnv(bytesOf(img.data)) + '@' + img.width + 'x' + img.height;
      return { pix, wrap: [t.wrapS, t.wrapT], rep: t.repeat.toArray(), off: t.offset.toArray(), rot: t.rotation, f: [t.minFilter, t.magFilter], cs: t.encoding };
    }
    function val(v) {
      if (v == null || typeof v !== 'object') return v;
      if (v.isTexture) return tex(v);
      if (v.isColor) return v.getHex();
      if (v.toArray) return v.toArray();
      if (Array.isArray(v)) return v.map(val);
      return String(v);
    }
    const MAT_KEYS = ['color', 'emissive', 'opacity', 'transparent', 'blending', 'depthWrite', 'depthTest', 'side', 'size', 'sizeAttenuation',
      'vertexColors', 'rotation', 'wireframe', 'alphaTest', 'toneMapped', 'fog', 'map', 'alphaMap', 'emissiveMap', 'roughness', 'metalness',
      'shininess', 'specular', 'flatShading', 'visible', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'colorWrite'];
    function mat(m) {
      if (!m) return null;
      if (Array.isArray(m)) return m.map(mat);
      const d = { type: m.type };
      MAT_KEYS.forEach(k => { if (k in m) d[k] = val(m[k]); });
      if (m.uniforms) {
        d.uniforms = {};
        // (sunDir: one light direction shared by every body, set by the frame loop each frame: not decided by a build)
        Object.keys(m.uniforms).sort().forEach(k => (d.uniforms[k] = m.uniforms[k] === sunDirU ? 'per-frame' : val(m.uniforms[k].value)));
      }
      if (m.vertexShader) d.shaders = fnv(new TextEncoder().encode(m.vertexShader + '\n//\n' + m.fragmentShader));
      return d;
    }
    function geo(g) {
      if (!g) return null;
      const d = { type: g.type, params: g.parameters ? JSON.stringify(g.parameters) : null, attrs: {}, groups: JSON.stringify(g.groups), draw: [g.drawRange.start, g.drawRange.count] };
      Object.keys(g.attributes).sort().forEach(k => {
        const a = g.attributes[k];
        d.attrs[k] = a.itemSize + ':' + a.count + ':' + fnv(bytesOf(a.array));
      });
      if (g.index) d.index = fnv(bytesOf(g.index.array));
      return d;
    }
    function obj(o) {
      return {
        type: o.type, name: o.name, pos: o.position.toArray(), quat: o.quaternion.toArray(), scale: o.scale.toArray(),
        visible: o.visible, order: o.renderOrder, cull: o.frustumCulled, layers: o.layers.mask, user: JSON.stringify(o.userData, (k, v) => (v && v.isObject3D ? '[obj]' : v && v.isMaterial ? '[mat]' : v)),
        geo: geo(o.geometry), mat: mat(o.material), light: o.isLight ? [o.color.getHex(), o.intensity, o.distance, o.decay] : undefined,
        kids: o.children.map(obj)
      };
    }
    // a seeded Math.random while something is built, so its random parts come out the same in both builds
    function seeded(seed, fn) {
      const keep = Math.random;
      let s = seed | 0;
      Math.random = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      try { return fn(); } finally { Math.random = keep; }
    }
    window.__probe = {
      places: () => ALL_DEEP.map(o => ({ id: o.id, kind: o.kind || (o.planets ? 'system' : '?'), planets: (o.planets || []).map(q => q.name) })),
      // arrive (the view only: buildDest) at a place, or at one of its planets, and describe everything it built
      dest(id, planet, seed) {
        try {
          return this.dest1(id, planet, seed);
        } catch (e) {
          return 'ERROR ' + String(e && e.stack).split('\n').slice(0, 3).join(' | ');
        }
      },
      dest1(id, planet, seed) {
        const o = PLACE.get(id);
        spaceRig.quaternion.set(0, 0, 0, 1);
        syncSysRig(); // (the far layers follow space's turn; the frame loop does this every frame)
        spaceRig.updateMatrixWorld(true);
        const dir = new THREE.Vector3(0.3, 0.2, -1).normalize();
        seeded(seed || 1, () => buildDest(o, dir, planet));
        const d = dest;
        return JSON.stringify({
          dest: { r: d.r, ext: d.ext, off: d.off, D: d.D, group: d.group === destGroup ? 'destGroup' : d.group === BODY.group ? 'BODY' : '?',
            anim: d.anim.length, solids: d.solids.length, lights: d.lights.length, pts: d.pts ? d.pts.length : null },
          destGroup: obj(destGroup), destStar: obj(destStar), body: obj(BODY.group), k,
          BODY: { eqKm: BODY.eqKm, fitKm: BODY.fitKm, q: BODY.q && BODY.q.name, axis: BODY.axis && BODY.axis.toArray(), starDir: BODY.starDir && BODY.starDir.toArray() },
          nav: NAV.map(n => n.name), tags: HUD_TARGETS.map(t => t.g.textContent), moons: moonObjs.length,
          navOcc: NAV.map(n => [obj(n.occ), obj(n.occNear), n.occ.parent === occluders, n.occNear.parent === nearOcc, n.occNear.geometry === n.occ.geometry])
        });
      },
      settings() {
        renderCfg();
        return cfgList.innerHTML;
      },
      cal(view, t) {
        calView = view;
        calSel = dayOf(new Date(t));
        renderCal();
        return ['calLabel', 'calBody', 'calDay', 'calDayH', 'calEvents', 'calTabs'].map(id => {
          const e = document.getElementById(id);
          return id + (e.hidden ? ' hidden: ' : ': ') + e.innerHTML;
        }).join('\n');
      },
      // the Milky Way as built when the page starts (its gas waves' opacity is set by the frame loop each frame)
      sky() {
        const d = obj(mwGroup);
        mwGroup.children.forEach((c, i) => {
          if (waves.includes(c)) d.kids[i].mat.opacity = 'per-frame';
        });
        return JSON.stringify(d);
      },
      // the routes' dots as built when the page starts (a flight's, a far jump's)
      routes() {
        return JSON.stringify({ flight: routeDots.map(obj), jump: deepRouteDots.map(obj) });
      },
      // a whale's edge sparkles (what flies off its silhouette as it appears or leaves)
      sparks(seed) {
        return JSON.stringify(seeded(seed, () => {
          spaceRig.quaternion.set(0, 0, 0, 1);
          syncSysRig();
          const w = makeWhale();
          w.g.position.set(0, 0, -60);
          shipLayer.add(w.g);
          shipLayer.updateMatrixWorld(true);
          const before = whaleFx.length;
          for (let i = 0; i < 12; i++) whaleEdgeSpark(w, 1);
          const out = whaleFx.slice(before).map(f => ({ sp: obj(f.sp), v: f.v.toArray(), dur: f.dur, sz: f.sz, t: f.t }));
          shipLayer.remove(w.g);
          return out;
        }));
      },
      // the traffic: passing ships (both ways in), a chasing squadron, the lasers' test ship; each record as built
      ships(seed) {
        return JSON.stringify(seeded(seed, () => {
          spaceRig.quaternion.set(0, 0, 0, 1);
          syncSysRig();
          const before = ships.length;
          for (let i = 0; i < 8; i++) spawnShip(true);
          spawnSquad(true);
          window.__shipAhead(30);
          return ships.slice(before).map(sh => Object.keys(sh).map(k => [k, k === 'squad' ? '[squad]' : sh[k] && sh[k].isObject3D ? obj(sh[k]) : val(sh[k])]));
        }));
      },
      whale(seed) {
        return JSON.stringify(seeded(seed, () => {
          const w = makeWhale();
          return { keys: Object.keys(w), g: obj(w.g), mats: w.mats.map(mat), tailIsInG: w.g.getObjectById(w.tail.id) === w.tail,
            spots: w.spots.map(s => [s.ph, s.sp.uuid ? s.sp.type : null]), body: geo(w.body), rims: w.rims.map(mat),
            halo: mat(w.haloMat), ripple: obj(w.ripple), rip: mat(w.ripMat) };
        }));
      }
    };
  })();
