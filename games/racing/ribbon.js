import * as T from '../pendulum/vendor/three.module.js';
export const radius = 68,
  loop = 2 * Math.PI * radius;
// Distance is unwrapped. The width axis reverses at one revolution, then
// returns to its original orientation after two. Never flip a mesh normal.
export function metric(s, x) {
  return Math.hypot(1 - (x * Math.cos(s / (2 * radius))) / radius, x / (2 * radius));
}
// On this orthogonal surface the yaw of a freely transported direction
// relative to the road is d(metric)/dx times the centerline advance.
export function freeYaw(s, x, ds) {
  const k = Math.cos(s / (2 * radius)) / radius;
  return (ds * ((x * k - 1) * k + x / (4 * radius * radius))) / metric(s, x);
}
export function frameAt(s, x) {
  const a = s / radius,
    b = a / 2;
  const inward = new T.Vector3(Math.cos(a), 0, Math.sin(a));
  const right = inward.clone().multiplyScalar(Math.cos(b));
  right.y = Math.sin(b);
  const pos = new T.Vector3(radius, 0, 0).addScaledVector(inward, -radius).addScaledVector(right, x);
  const forward = new T.Vector3(Math.sin(a), 0, -Math.cos(a))
    .multiplyScalar(1 - (x * Math.cos(b)) / radius)
    .addScaledVector(inward, (-x * Math.sin(b)) / (2 * radius));
  forward.y = (x * Math.cos(b)) / (2 * radius);
  forward.normalize();
  const up = right.clone().cross(forward);
  return new T.Matrix4().makeBasis(right, up, forward.negate()).setPosition(pos);
}
export function addRibbon(world, w) {
  world.background = new T.Color(0x0b1031);
  world.fog = new T.FogExp2(0x302b65, 0.006);
  const vertices = [],
    colors = [],
    n = 360;
  // Both faces are generated on a single continuous two-turn path.
  function point(i, x, y) {
    return new T.Vector3(0, y, 0).applyMatrix4(frameAt((i * loop) / n, x)).toArray();
  }
  function band(i, x1, x2, y1, y2, col, j = i + 1) {
    const a = point(i, x1, y1),
      b = point(i, x2, y2),
      c = point(j, x2, y2),
      d = point(j, x1, y1);
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    const color = new T.Color(col);
    for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
  }
  for (let i = 0; i < 2 * n; i++) {
    const accent = i < n ? 0x49f6ff : 0xff84cd;
    // Subdivide across the twist so lane paint stays above the triangles.
    for (let lane = -4; lane < 4; lane++)
      band(i, (lane * w) / 4, ((lane + 1) * w) / 4, 0.005, 0.005, i % 12 < 6 ? 0x323856 : 0x343b5b);
    if (i % 6 < 2) band(i, -0.085, 0.085, 0.026, 0.026, 0xbccbe4);
    for (const side of [-1, 1]) {
      band(i, side * 8.5, side * 8.68, 0.024, 0.024, accent);
      band(i, side * 8.68, side * w, 0.023, 0.023, i % 6 < 3 ? 0xebedff : 0x5442ba);
      band(i, side * w, side * w, 0, 0.72, i % 12 === 0 ? accent : 0x17162e);
      band(i, side * w, side * (w + 0.4), 0.72, 0.72, accent);
      band(i, side * (w + 0.4), side * (w + 0.4), 0.72, 0, 0x292858);
      if (i % 18 === 0) {
        const x = side * (w + 0.18);
        band(i, x, x, 0.72, 3.4, accent, i + 0.27);
        band(i, x, x, 3.4, 3.85, 0xffffff, i + 0.27);
      }
    }
  }
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 24; k++)
      band(
        j * 0.6,
        (k - 12) * 0.7,
        (k - 11) * 0.7,
        0.04,
        0.04,
        (j + k) % 2 ? 0xffffff : 0x101629,
        (j + 1) * 0.6,
      );
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  world.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  const stars = [];
  for (let i = 0; i < 3800; i++) {
    const a = i * 2.399963,
      y = 1 - (2 * i) / 3800,
      r = Math.sqrt(1 - y * y);
    stars.push(radius + 285 * r * Math.cos(a), 285 * y, 285 * r * Math.sin(a));
  }
  const sky = new T.BufferGeometry();
  sky.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  world.add(
    new T.Points(
      sky,
      new T.PointsMaterial({ size: 1.5, sizeAttenuation: false, fog: false, color: 0xb5d9ff }),
    ),
  );
  function planet(x, y, z, r, color) {
    const globe = new T.Mesh(
      new T.SphereGeometry(r, 48, 32),
      new T.MeshStandardMaterial({ color, flatShading: true }),
    );
    globe.position.set(x, y, z);
    world.add(globe);
    for (const [a, b] of [
      [1.25, 1.65],
      [1.72, 1.78],
    ]) {
      const ring = new T.Mesh(
        new T.RingGeometry(a * r, b * r, 100),
        new T.MeshBasicMaterial({ color: 0xffdcac, side: T.DoubleSide }),
      );
      ring.rotation.set(1.28, 0.2, 0.1);
      globe.add(ring);
    }
  }
  planet(-30, 32, -122, 26, 0xff9362);
  planet(180, -49, 106, 31, 0x6685ff);
}
