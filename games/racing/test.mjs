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
