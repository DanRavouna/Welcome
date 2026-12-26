import { loop, metric, freeYaw } from './ribbon.js';
export const halfWidth = 10,
  dt = 1 / 120;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function spawn() {
  return {
    x: 0,
    z: 0,
    y: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    heading: 0,
    transported: 0,
    turn: 0,
    jumps: 0,
    lap: 1,
    elapsed: 0,
    best: 0,
    last: 0,
    progress: 0,
    segment: 0,
    started: false,
  };
}
export function jump(c, p) {
  if (c.jumps >= 2) return;
  c.vy = Math.sqrt(2 * p.gravity * p.height) * (c.jumps ? p.boost : 1);
  c.jumps++;
}
// Project onto the nearby centerline segments. The same samples form the road mesh.
function constrain(c, road) {
  const n = road.length;
  let min = Infinity,
    dx,
    dz,
    at;
  for (let k = -3; k <= 3; k++) {
    const i = (c.segment + k + n) % n,
      a = road[i],
      b = road[(i + 1) % n];
    const u = b.x - a.x,
      v = b.z - a.z;
    const t = clamp(((c.x - a.x) * u + (c.z - a.z) * v) / (u * u + v * v), 0, 1);
    const x = c.x - a.x - u * t,
      z = c.z - a.z - v * t,
      d = x * x + z * z;
    if (d < min) {
      min = d;
      dx = x;
      dz = z;
      at = i;
    }
  }
  // Signed travel prevents reversing over the stripe from awarding a lap.
  c.progress += ((at - c.segment + n * 1.5) % n) - n / 2;
  c.segment = at;
  if (c.progress >= n) {
    c.last = c.elapsed;
    c.best = Math.min(c.best || Infinity, c.last);
    c.elapsed = 0;
    c.lap++;
    c.progress -= n;
  }
  const dist = Math.sqrt(min),
    limit = halfWidth - 1.14;
  if (dist > limit) {
    dx /= dist;
    dz /= dist;
    c.x -= dx * (dist - limit);
    c.z -= dz * (dist - limit);
    const impact = Math.max(0, c.vx * dx + c.vz * dz);
    c.vx -= 1.12 * dx * impact;
    c.vz -= 1.12 * dz * impact;
  }
}
function throttle(forward, p, gas, brake) {
  if (brake > 0)
    forward =
      forward > 0
        ? Math.max(0, forward - brake * p.brake * dt)
        : Math.max(-p.max * 0.32, forward - brake * p.accel * 0.55 * dt);
  else if (gas > 0) forward += p.accel * gas * dt;
  else forward = Math.sign(forward) * Math.max(0, Math.abs(forward) - 4 * dt);

  return forward;
}
export function step(c, p, input, road) {
  const { gas, brake, steer, drift } = input;
  const strip = road === 'mobius';
  c.started ||= gas > 0 || brake > 0;
  if (c.started) c.elapsed += dt;
  const speed = Math.hypot(c.vx, c.vz),
    air = c.jumps > 0;
  const assisted = strip && p.followCurve !== false;
  if (assisted) {
    // Steering selects a lateral velocity, never an accumulated yaw.
    // Neutral input clears the lateral component before integrating position.
    c.heading = 0;
    const inputAxis = clamp(steer, -1, 1);
    const response = air ? p.air * 5 : p.grip;
    c.turn =
      inputAxis === 0 || response === 0
        ? 0
        : c.turn + (inputAxis - c.turn) * (1 - Math.exp(-response * dt));
    const signedSpeed = c.vz > 0 ? -speed : speed;
    const travel = clamp(
      air ? signedSpeed * Math.pow(p.retain, dt) : throttle(signedSpeed, p, gas, brake),
      -p.max,
      p.max,
    );
    const slide = drift && !air && speed > 4 ? p.drift : 0;
    const lateral = clamp(c.turn * p.steer * 0.14 * (air ? p.air : 1 + slide * 0.48), -0.8, 0.8);
    c.vx = Math.abs(travel) * lateral;
    c.vz = -travel * Math.sqrt(1 - lateral * lateral);
  } else {
    const reverse = c.vx * Math.sin(c.heading) - c.vz * Math.cos(c.heading) < -0.1;
    c.turn += (steer - c.turn) * (1 - Math.exp(-16 * dt));
    const slide = drift && !air && speed > 4 ? p.drift : 0;
    c.heading +=
      (c.turn *
        p.steer *
        (1 + slide * 0.48) *
        (air ? p.air : Math.min(1, speed / 4)) *
        (reverse ? -1 : 1) *
        dt) /
      (1 + speed * 0.017);
    const x = Math.sin(c.heading),
      z = -Math.cos(c.heading);
    let forward = c.vx * x + c.vz * z,
      side = -c.vx * z + c.vz * x;
    if (strip) {
      // Apply thrust on the car's tangent axis. Grip redirects velocity
      // without deleting speed every time the steering angle changes.
      const grip = air ? p.air * 5 : p.grip / (1 + slide * 5);
      const slip = Math.atan2(side, Math.abs(forward)) * Math.exp(-grip * dt);
      const magnitude = speed * (air ? Math.pow(p.retain, dt) : 1);
      side = magnitude * Math.sin(slip);
      forward = (forward < 0 ? -1 : 1) * magnitude * Math.cos(slip);
      if (!air) forward = throttle(forward, p, gas, brake);
    } else if (air) {
      const retain = Math.pow(p.retain, dt);
      forward *= retain;
      side *= retain * Math.exp(-p.air * 5 * dt);
    } else {
      if (brake > 0)
        forward = Math.max(
          -p.max * 0.32,
          forward - brake * (forward > 0 ? p.brake : p.accel * 0.55) * dt,
        );
      else if (gas > 0) forward = Math.min(p.max, forward + p.accel * gas * dt);
      else forward = Math.sign(forward) * Math.max(0, Math.abs(forward) - 4 * dt);
      side *= Math.exp((-p.grip * dt) / (1 + slide * 5));
    }
    const cap = Math.min(1, p.max / (Math.hypot(forward, side) || 1));
    c.vx = (forward * x - side * z) * cap;
    c.vz = (forward * z + side * x) * cap;
  }
  if (strip) {
    // Integrate physical speed along the strip, correcting for inner and outer lanes.
    const midX = c.x + (c.vx * dt) / 2;
    const midS = -c.z - (c.vz * dt) / (2 * metric(-c.z, c.x));
    const ds = (-c.vz * dt) / metric(midS, midX);
    const yaw = p.followCurve === false ? freeYaw(midS, midX, ds) : 0;
    const { vx, vz } = c;
    c.x += (vx * Math.cos(yaw / 2) - vz * Math.sin(yaw / 2)) * dt;
    c.z -= ds;
    c.heading += yaw;
    c.transported += yaw;
    c.vx = vx * Math.cos(yaw) - vz * Math.sin(yaw);
    c.vz = vx * Math.sin(yaw) + vz * Math.cos(yaw);
  } else {
    c.x += c.vx * dt;
    c.z += c.vz * dt;
  }
  if (air) {
    // y follows the road normal even upside down. Ease into adhesion
    // after the apex so there is no sudden change in gravity there.
    const descent = clamp(-c.vy / Math.sqrt(2 * p.gravity * p.height), 0, 1);
    const gravity = p.gravity + (strip ? p.adhesion * descent * descent * (3 - 2 * descent) : 0);
    c.y += c.vy * dt - 0.5 * gravity * dt * dt;
    c.vy -= gravity * dt;
    if (c.y <= 0) {
      c.y = c.vy = c.jumps = 0;
    }
  }
  if (!strip) return constrain(c, road);
  // The contact constraint always holds, even at rest on the underside.
  const limit = halfWidth - 1.14;
  if (Math.abs(c.x) > limit) {
    if (assisted) {
      // The rail blocks a lane change without bouncing back or draining speed.
      c.vz = Math.sign(c.vz) * Math.hypot(c.vx, c.vz);
      c.vx = 0;
    } else if (c.vx * c.x > 0) c.vx *= -0.12;
    c.x = clamp(c.x, -limit, limit);
  }
  if (-c.z >= 2 * loop) {
    c.z += 2 * loop;
    c.last = c.elapsed;
    c.best = Math.min(c.best || Infinity, c.last);
    c.elapsed = 0;
    c.lap++;
  }
}
