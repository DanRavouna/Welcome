import * as T from '../pendulum/vendor/three.module.js';
import { halfWidth as W } from './physics.js';
const curve = new T.CatmullRomCurve3(
  [
    [0, 0],
    [0, -58],
    [14, -90],
    [55, -100],
    [94, -88],
    [117, -49],
    [161, -42],
    [189, -14],
    [186, 44],
    [158, 76],
    [103, 70],
    [64, 97],
    [19, 82],
    [0, 52],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  true,
);
export const road = curve.getSpacedPoints(320).slice(0, -1);
const white = 0xfff8df,
  ink = 0x14243b,
  orange = 0xff5627,
  lime = 0xd4ff42;
import { frameAt, addRibbon } from './ribbon.js';
export function scene(canvas, strip = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.08, 620);
  world.fog = new T.FogExp2(0xfff5da, 0.0062);
  world.add(new T.HemisphereLight(0xfffaff, 0xffe1ca, 1.9));
  const sun = new T.DirectionalLight(0xfff2cc, 2.1);
  sun.position.set(-45, 65, 28);
  world.add(sun);
  const cube = new T.BoxGeometry(),
    cone = new T.ConeGeometry(0.5, 1, 7),
    ball = new T.SphereGeometry(0.5, 10, 7);
  const basic = new T.MeshBasicMaterial(),
    lit = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.78 });
  const batches = new Map(),
    dummy = new T.Object3D();
  function place(x, y, z, w, h, d, color, ry = 0, geo = cube, mat = lit) {
    if (!batches.has(geo)) batches.set(geo, new Map());
    const group = batches.get(geo);
    if (!group.has(mat)) group.set(mat, []);
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    group.get(mat).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  if (strip) addRibbon(world, W);
  else {
    place(90, -0.15, 0, 800, 0.25, 800, 0x83ca64);
    // Track, kerbs and barriers share the same cross sections.
    const pos = [],
      colors = [];
    function point(i, l, y) {
      const n = road.length,
        a = road[(i + n) % n],
        b = road[(i + 1 + n) % n],
        c = road[(i - 1 + n) % n];
      const v = b.clone().sub(c).normalize();
      return [a.x - l * v.z, y, a.z + l * v.x];
    }
    function strip(i, l, r, h, k, color) {
      const a = point(i, l, h),
        b = point(i, r, k),
        c = point(i + 1, r, k),
        d = point(i + 1, l, h);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      const col = new T.Color(color);
      for (let j = 0; j < 6; j++) colors.push(col.r, col.g, col.b);
    }
    for (let i = 0; i < road.length; i++) {
      strip(i, -W, W, 0, 0, 0x485266);
      if (i % 4 === 1) strip(i, -0.09, 0.09, 0.012, 0.012, 0xbec4cc);
      for (const s of [-1, 1]) {
        strip(i, s * 8.6, s * 8.8, 0.015, 0.015, white);
        strip(i, s * 8.8, s * 10, 0.015, 0.015, i % 2 ? white : orange);
        strip(i, s * 10, s * 10, 0, 0.68, i % 8 < 4 ? 0x223550 : 0x30445a);
        strip(i, s * 10, s * 10.5, 0.68, 0.68, i % 8 < 4 ? lime : white);
        strip(i, s * 10.5, s * 10.5, 0.68, 0, ink);
        if (i % 8 === 0) {
          place(...point(i, s * 11, 1.9), 0.12, 3.8, 0.12, ink);
          place(...point(i, s * 11, 3.2), 0.82, 1.75, 0.82, i % 16 ? orange : lime);
        }
      }
    }
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    world.add(new T.Mesh(mesh, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 3; j++)
        place(
          (i - 11.5) * 0.72,
          0.023,
          j * 0.72,
          0.72,
          0.02,
          0.72,
          (i + j) % 2 ? ink : white,
          0,
          cube,
          basic,
        );
    // Start gantry ahead of the grid
    for (const s of [-1, 1]) {
      place(s * 10.8, 4, -25, 1, 8, 1, ink);
      place(s * 10.8, 3, -24.45, 0.35, 5, 0.15, lime);
    }
    place(0, 7.6, -25, 22.8, 2.1, 1, ink);
    const sign = document.createElement('canvas');
    sign.width = 1536;
    sign.height = 144;
    const ctx = sign.getContext('2d');
    ctx.fillStyle = '#14243b';
    ctx.fillRect(0, 0, 1536, 144);
    ctx.fillStyle = '#d4ff42';
    ctx.textAlign = 'center';
    ctx.font = 'italic 1000 114px sans-serif';
    ctx.fillText('APEX   HOP', 768, 113);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 3; j++)
        if ((i < 8 || i >= 24) && (i + j) % 2) ctx.fillRect(i * 48, j * 48, 48, 48);
    const tex = new T.CanvasTexture(sign);
    tex.colorSpace = T.SRGBColorSpace;
    const banner = new T.Mesh(new T.PlaneGeometry(22.8, 2.1), new T.MeshBasicMaterial({ map: tex }));
    banner.position.set(0, 7.6, -24.48);
    world.add(banner);
    let seed = 172;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 92; i++) {
      const a = i * 2.4,
        r = 208 + rand() * 66,
        h = 34 + rand() * 89,
        x = 88 + Math.cos(a) * r,
        z = Math.sin(a) * r;
      place(x, h * 0.44, z, 110, h, 110, i % 2 ? 0x4486a0 : 0x4875a1, a, cone);
      place(x, h * 0.82, z, 27, h * 0.25, 27, white, a, cone);
    }
    for (let i = 0; i < 650; i++) {
      const x = rand() * 425 - 125,
        z = rand() * 400 - 200,
        h = 4 + rand() * 14;
      if (road.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (14 + h * 0.2) ** 2)) continue;
      place(x, h * 0.2, z, h * 0.07, h * 0.4, h * 0.07, 0x795441);
      place(x, h * 0.5, z, h * 0.52, h * 0.7, h * 0.52, 0x127165, 0, cone);
      place(x, h * 0.78, z, h * 0.4, h * 0.64, h * 0.4, i % 2 ? 0x1d9972 : 0x429953, 0, cone);
      place(x, 0.02, z, h * 0.47, 0.04, h * 0.46, 0x56975a, 0, ball, basic);
    }
    for (let i = 0; i < 25; i++) {
      const x = rand() * 360 - 100,
        z = rand() * 360 - 180,
        y = 36 + rand() * 36;
      for (let j = -1; j <= 1; j++) place(x + j * 11, y, z, 26, j ? 8 : 16, 16, white, 0, ball, basic);
    }
    for (const [x, y, z, color] of [
      [-28, 20, -76, orange],
      [33, 28, -118, lime],
      [132, 26, 80, orange],
    ]) {
      place(x, y, z, 10, 12, 10, color, 0, ball);
      place(x, y - 1, z, 10.1, 3, 10.1, white, 0, ball);
      place(x, y - 6, z, 0.25, 3, 0.25, ink);
      place(x, y - 8, z, 2, 1.8, 2, 0x905738);
    }
    for (const [geo, map] of batches)
      for (const [mat, items] of map) {
        const batch = new T.InstancedMesh(geo, mat, items.length);
        items.forEach(([m, c], i) => {
          batch.setMatrixAt(i, m);
          batch.setColorAt(i, c);
        });
        world.add(batch);
      }
  }
  const rig = new T.Group();
  world.add(rig);
  const car = new T.Group(),
    body = new T.Group();
  rig.add(car);
  car.add(body);
  function part(x, y, z, w, h, d, color, geo = cube, glow = false) {
    const m = new T.Mesh(
      geo,
      glow
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color, flatShading: true }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    body.add(m);
    return m;
  }
  const tire = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateZ(Math.PI / 2);
  const wheels = [];
  for (const s of [-1, 1]) {
    for (const z of [-1.04, 1.04]) {
      wheels.push(part(s * 0.93, 0.47, z, 0.52, 0.94, 0.94, 0x182032, tire));
      part(s * 1.2, 0.47, z, 0.04, 0.58, 0.58, white, tire);
      part(s * 1.23, 0.47, z, 0.04, 0.32, 0.32, orange, tire);
    }
    part(s * 0.9, 0.92, 0, 0.41, 0.32, 2.98, orange);
    part(s * 0.68, 1.23, 1.33, 0.11, 0.61, 0.22, ink);
    part(s * 1.18, 1.51, 1.34, 0.11, 0.34, 0.58, orange);
    part(s * 0.63, 0.82, 1.62, 0.53, 0.155, 0.08, 0xff2818, cube, true);
    part(s * 0.62, 0.41, 1.67, 0.38, 0.23, 0.18, 0x091120);
    part(s * 0.62, 0.41, 1.77, 0.25, 0.12, 0.02, 0xf29249, cube, true);
  }
  part(0, 0.59, 0, 1.77, 0.56, 3.18, ink);
  part(0, 0.91, -0.13, 1.76, 0.38, 2.89, orange);
  part(0, 1.14, -0.11, 1.43, 0.88, 1.77, 0x153853, ball);
  part(0, 1.49, -0.08, 1.06, 0.13, 0.97, orange);
  part(0, 1.57, -0.08, 0.32, 0.03, 0.96, white);
  part(0, 1.1, 1.05, 0.34, 0.025, 0.53, white);
  part(0, 1.5, 1.34, 2.4, 0.14, 0.46, ink);
  part(0, 1.52, 1.58, 2.3, 0.06, 0.02, lime);
  part(0, 0.64, 1.61, 0.45, 0.18, 0.04, white);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x08172f, transparent: true, opacity: 0.57 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  rig.add(shadow);
  function resize() {
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  let yaw = 0,
    transported = 0;
  return (c, p, delta) => {
    const cx = strip ? 0 : c.x,
      cz = strip ? 0 : c.z;
    if (strip) frameAt(-c.z, c.x).decompose(rig.position, rig.quaternion, rig.scale);
    car.position.set(cx, c.y, cz);
    car.rotation.y = -c.heading;
    body.rotation.z = -c.turn * Math.min(0.1, Math.hypot(c.vx, c.vz) * 0.005);
    body.rotation.x = c.vy * 0.009;
    for (const w of wheels)
      w.rotation.x -= (delta * (c.vx * Math.sin(c.heading) - c.vz * Math.cos(c.heading))) / 0.47;
    shadow.position.set(cx, 0.062, cz);
    shadow.scale.set(1.45, 2.02, 1);
    shadow.material.opacity = 0.58 / (1 + c.y * 0.3);
    // Only smooth driver steering, not the change of tangent coordinates.
    yaw += c.transported - transported;
    transported = c.transported;
    if (!c.started || (strip && p.followCurve !== false)) yaw = c.heading;
    yaw += (c.heading - yaw) * (p.follow ? 1 - Math.exp(-delta / p.follow) : 1);
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw);
    const dist = p.distance * Math.max(1, 0.68 / camera.aspect);
    camera.position.set(cx - dx * dist, c.y - Math.min(1, c.y * 0.2) + p.heightCam, cz - dz * dist);
    const ahead = Math.min(3, dist * 0.45 * (p.fov / 64) ** 2);
    camera.lookAt(cx + dx * ahead, c.y - Math.min(1.45, c.y * 0.32) + 1.32, cz + dz * ahead);
    if (strip) {
      camera.position.applyQuaternion(rig.quaternion).add(rig.position);
      camera.quaternion.premultiply(rig.quaternion);
    }
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
    renderer.render(world, camera);
  };
}
