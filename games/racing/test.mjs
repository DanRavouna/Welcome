import assert from 'node:assert/strict';
import { spawn, jump, step, dt, halfWidth } from './physics.js';
import { defaults as p } from './tuning.js';
import { road } from './scene.js';
const drive = { gas: 1, brake: 0, steer: 0, drift: false };
const tick = (c, input = drive, tune = p) => step(c, tune, input, road);
const c = spawn();
for (let i = 0; i < 240; i++) tick(c);
assert.ok(-c.z > 35 && -c.vz > 35);
tick(c, { ...drive, brake: 1 });
assert.ok(-c.vz < 36);
jump(c, p);
for (let i = 0; i < 60; i++) tick(c);
assert.ok(Math.abs(c.y - 3) < 0.01);
jump(c, p);
tick(c);
const vy = c.vy;
jump(c, p);
assert.equal(c.vy, vy);
assert.equal(c.jumps, 2);
for (let i = 0; i < 180; i++) tick(c);
assert.equal(c.jumps, 0);
assert.equal(c.y, 0);
for (const sign of [-1, 1]) {
  const side = spawn();
  side.heading = (sign * Math.PI) / 2;
  for (let i = 0; i < 200; i++) tick(side);
  assert.ok(sign * side.x > 8 && sign * side.x < halfWidth - 1);
}
const skid = spawn(),
  grip = spawn();
for (let i = 0; i < 120; i++) {
  tick(skid);
  tick(grip);
}
for (let i = 0; i < 35; i++) {
  tick(skid, { ...drive, steer: 1, drift: true });
  tick(grip, { ...drive, steer: 1 });
}
assert.ok(skid.heading > grip.heading && grip.x > 0);
const lap = spawn();
for (let i = 0; i < 60; i++) tick(lap, { ...drive, gas: 0, brake: 1 });
for (let i = 0; i < 120; i++) tick(lap);
assert.equal(lap.lap, 1);
// Steer around the course using the same controls available to the player.
for (let t = 0; t < 60 / dt && lap.lap === 1; t++) {
  const a = road[(lap.segment + 6) % road.length];
  const error = Math.atan2(a.x - lap.x, lap.z - a.z) - lap.heading;
  tick(lap, { ...drive, steer: Math.max(-1, Math.min(1, Math.sin(error) * 3)) });
}
assert.equal(lap.lap, 2);
assert.ok(lap.best > 10);
console.log('Driving, braking, jump, drift, walls, reversing and lap passed', lap.best);

import { frameAt, loop } from './ribbon.js';
import { Vector3 } from '../pendulum/vendor/three.module.js';
const pos = (s, x, h = 0) => new Vector3(0, h, 0).applyMatrix4(frameAt(s, x));
for (const x of [-8, 0, 8]) {
  assert.ok(pos(loop, x).distanceTo(pos(0, -x)) < 1e-8);
  assert.ok(pos(2 * loop, x, 2).distanceTo(pos(0, x, 2)) < 1e-8);
  for (let i = 0; i < 720; i++) {
    const s = (i * loop) / 360;
    assert.ok(Math.abs(frameAt(s, x).determinant() - 1) < 1e-8);
    assert.ok(pos(s + 0.01, x, 1).distanceTo(pos(s, x, 1)) < 0.02);
  }
}
const mob = spawn();
for (let i = 0; i < 4000 && mob.lap === 1; i++) {
  step(mob, p, drive, 'mobius');
  assert.equal(mob.y, 0);
  assert.equal(mob.x, 0);
  if (-mob.z > loop) assert.equal(mob.lap, 1);
}
assert.equal(mob.lap, 2);
assert.ok(mob.best > (2 * loop) / p.max);
function land(adhesion) {
  const c = { ...spawn(), z: -loop };
  const idle = { ...drive, gas: 0 };
  for (let i = 0; i < 500; i++) step(c, p, idle, 'mobius');
  assert.equal(c.y, 0);
  jump(c, p);
  for (let i = 0; i < 50; i++) step(c, p, idle, 'mobius');
  assert.ok(pos(-c.z, c.x, c.y).y < -2);
  jump(c, p);
  let ticks = 0;
  while (c.jumps && ticks++ < 500) step(c, { ...p, adhesion }, idle, 'mobius');
  assert.equal(c.y, 0);
  assert.equal(c.jumps, 0);
  return ticks;
}
assert.ok(land(50) < land(0));
console.log('Möbius continuity, contact, lap, inverted double jump and adhesion passed');

const manual = { ...p, followCurve: false };
assert.equal(p.followCurve, true);
for (const pass of [0, 1]) {
  const s = pass * loop;
  const free = { ...spawn(), z: -s };
  const assisted = { ...free };
  for (let i = 0; i < 120; i++) {
    step(free, manual, drive, 'mobius');
    step(assisted, p, drive, 'mobius');
  }
  const sign = pass ? -1 : 1;
  assert.ok(free.x * sign < -0.5);
  assert.equal(assisted.x, 0);
  assert.equal(assisted.heading, 0);
  // On either face, a free car starts tangent and doesn't turn with the road.
  const nose = new Vector3(Math.sin(free.heading), 0, -Math.cos(free.heading)).transformDirection(
    frameAt(-free.z, free.x),
  );
  assert.ok(Math.abs(nose.x) < 0.001);
  assert.ok(Math.abs(Math.hypot(free.vx, free.vz) - p.accel) < 1e-8);
  // Enabling assistance aligns forward without moving to another lane.
  const before = free.x;
  step(free, p, drive, 'mobius');
  assert.equal(free.heading, 0);
  assert.equal(free.x, before);
  assert.ok(free.x * sign < -0.5);
}
for (const s of [0, loop / 2, loop, 1.5 * loop]) {
  for (const heading of [-0.5, 0, 0.5]) {
    const c = { ...spawn(), heading, x: 4, z: -s };
    const start = pos(s, c.x);
    const expected = new Vector3(Math.sin(heading), 0, -Math.cos(heading)).transformDirection(
      frameAt(s, c.x),
    );
    step(c, manual, drive, 'mobius');
    const actual = pos(-c.z, c.x).sub(start);
    assert.ok(Math.abs(actual.length() - p.accel * dt * dt) < 1e-8);
    assert.ok(actual.normalize().dot(expected) > 0.999999);
  }
}
const turning = spawn();
for (let i = 0; i < 60; i++) step(turning, p, { ...drive, steer: 0.5 }, 'mobius');
assert.ok(turning.x > 0);
const falling = { ...spawn(), y: 3, vy: -0.001, jumps: 1 };
step(falling, p, drive, 'mobius');
assert.ok(Math.abs(falling.vy + 0.001 + p.gravity * dt) < 1e-7);
console.log(
  'Assisted and manual axes, acceleration on both faces, mode switching and smooth gravity passed',
);
// Hold the line manually using steering input, with no automatic curvature.
const pilot = spawn();
for (let i = 0; i < 5000 && pilot.lap === 1; i++) {
  const speed = Math.hypot(pilot.vx, pilot.vz);
  const bend = (Math.cos((Math.PI * pilot.z) / loop) * speed * 2 * Math.PI) / loop;
  const steer = ((bend - 3 * pilot.heading - 0.12 * pilot.x) * (1 + 0.017 * speed)) / p.steer;
  step(pilot, manual, { ...drive, steer: Math.max(-1, Math.min(1, steer)) }, 'mobius');
  assert.ok(Math.abs(pilot.x) < 2);
}
assert.equal(pilot.lap, 2);
console.log('Manually steered two-pass lap completed', pilot.best);

// Reproduce a short steering input followed by gas alone. Check every step
// so transient drift cannot disappear behind a later correction.
for (const sign of [-1, 1]) {
  const laneCar = spawn();
  for (let i = 0; i < 180; i++) {
    step(laneCar, p, { ...drive, steer: i >= 150 ? 0.5 * sign : 0 }, 'mobius');
    assert.equal(laneCar.heading, 0);
  }
  const lane = laneCar.x;
  assert.ok(lane * sign > 0 && Math.abs(lane) < 4);
  for (let i = 0; i < 3600; i++) {
    if (i === 0 || i === 50 || i === 1350) jump(laneCar, p);
    step(laneCar, p, drive, 'mobius');
    assert.equal(laneCar.x, lane);
    assert.equal(laneCar.vx, 0);
    assert.equal(laneCar.turn, 0);
    assert.equal(laneCar.heading, 0);
  }
  assert.ok(laneCar.lap >= 2);
  const edge = { ...drive, steer: sign, drift: true };
  for (let i = 0; i < 120; i++) step(laneCar, p, edge, 'mobius');
  assert.equal(laneCar.x, sign * (halfWidth - 1.14));
  for (let i = 0; i < 120; i++) step(laneCar, p, drive, 'mobius');
  assert.equal(laneCar.x, sign * (halfWidth - 1.14));
  jump(laneCar, p);
  for (let i = 0; i < 30; i++) step(laneCar, p, { ...drive, steer: -sign }, 'mobius');
  const airborneLane = laneCar.x;
  assert.ok(airborneLane * sign < halfWidth - 1.14);
  for (let i = 0; i < 180; i++) {
    step(laneCar, p, drive, 'mobius');
    assert.equal(laneCar.x, airborneLane);
  }
}
console.log('Assisted lane hold passed on both sides, at walls and in the air');
