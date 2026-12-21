  // =========================================================
  //  ROTATING SPACE BACKGROUND
  // =========================================================
  // One rig, centred on the camera, holds BOTH the far stars and the near dots.
  // Turning space rotates the rig, so everything turns together like looking around
  // from a ship; the near dots also fly toward you along the rig's own forward axis.
  //  Used by other files: spaceRig, sysScene, sysRig, sysWorld, skyScene, skyRig, syncSysRig, glowTexture
  const spaceRig = new THREE.Group();
  scene.add(spaceRig);
  // The far things (the stars, the star you're near, the planet you're at and its moons) live in their own scene, drawn first:
  // so when you travel right up to a moon it still sits BEHIND the dots, the ships and your cubes.
  // sysRig always copies spaceRig (same place, same turn); sysWorld is where the ship is in the system of the planet you're at.
  const sysScene = new THREE.Scene();
  const sysRig = new THREE.Group();
  sysScene.add(sysRig);
  const sysWorld = new THREE.Group();
  sysRig.add(sysWorld);
  // The starry sky is a pure backdrop, drawn before everything: planets always cover it
  const skyScene = new THREE.Scene();
  const skyRig = new THREE.Group();
  skyScene.add(skyRig);
  function syncSysRig() {
    sysRig.position.copy(spaceRig.position);
    sysRig.quaternion.copy(spaceRig.quaternion);
    sysRig.updateMatrixWorld(true);
    skyRig.position.copy(spaceRig.position);
    skyRig.quaternion.copy(spaceRig.quaternion);
    skyRig.updateMatrixWorld(true);
  }
  const sky = new THREE.Group();
  sky.rotation.x = 0.35;
  skyRig.add(sky);

  function makeStars(count, rMin, rMax, size, color) {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = rMin + Math.random() * (rMax - rMin);
      const t = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(ph) * Math.cos(t);
      p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(t);
      p[i * 3 + 2] = r * Math.cos(ph);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color,
        size,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      })
    );
  }
  sky.add(makeStars(3000, 500, 900, 1.8, 0x8899ff));
  sky.add(makeStars(1500, 200, 450, 1.3, 0xffffff));
  sky.add(makeStars(400, 80, 180, 0.8, 0xffe9c4));

  function glowTexture(inner) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }
