import { scene, road } from './scene.js';
import { spawn, jump, step, dt } from './physics.js';
import { controls } from './controls.js';
import { setup, defaults } from './tuning.js';
const $ = (s) => document.querySelector(s),
  p = { ...defaults },
  panel = setup(p);
import { loop, radius } from './ribbon.js';
const strip = new URLSearchParams(location.search).get('level') === 'mobius';
document.querySelectorAll('.tracks a')[+strip].setAttribute('aria-current', 'page');
if (strip) {
  $('.assist').hidden = false;
  document.title = 'Apex Hop · Möbius Strip';
  $('.brand small').textContent = 'MÖBIUS STRIP';
  $('#game').setAttribute('aria-label', 'Möbius Strip');
}
const car = spawn();
function reset() {
  Object.assign(car, spawn(), { best: car.best });
}
const inputs = controls(() => jump(car, p), reset, panel);
const render = scene($('#game'), strip);
$('#map path').setAttribute(
  'd',
  strip
    ? 'M0 0a90 90 0 1 1 180 0a90 90 0 1 1 -180 0'
    : 'M' + road.map((r) => r.x + ',' + r.z).join('L') + 'Z',
);
const pad = (n) => String(n).padStart(2, '0');
const time = (t) =>
  pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60)) + '.' + pad(Math.floor(t * 100) % 100);
let previous = performance.now(),
  acc = 0;
function frame(now) {
  const delta = Math.max(0, Math.min(0.15, (now - previous) / 1000));
  previous = now;
  const input = inputs();
  if (!panel.open && !document.hidden) {
    acc += delta;
    while (acc >= dt) {
      step(car, p, input, strip ? 'mobius' : road);
      acc -= dt;
    }
  }
  render(car, p, delta);
  $('#map circle').setAttribute('cx', strip ? 90 - 90 * Math.cos(car.z / radius) : car.x);
  $('#map circle').setAttribute('cy', strip ? 90 * Math.sin(car.z / radius) : car.z);
  $('#speed').textContent = Math.round(Math.hypot(car.vx, car.vz) * 3.6);
  $('#clock').textContent = time(car.elapsed);
  $('#lap').textContent = 'LAP ' + pad(car.lap);
  if (strip) {
    const second = ((-car.z % (loop * 2)) + loop * 2) % (loop * 2) >= loop;
    $('#map circle').style.fill = second ? '#ff84cd' : '#49f6ff';
    $('#best').textContent =
      'PASS ' + (second ? '2' : '1') + '/2' + (car.best ? ' · ' + time(car.best) : '');
  } else if (car.best) $('#best').textContent = 'BEST ' + time(car.best);
  document.querySelectorAll('i').forEach((el, i) => (el.style.opacity = i >= car.jumps ? 1 : 0.2));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export { car, p };
