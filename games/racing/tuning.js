export const groups = {
  Driving: [
    ['accel', 'Acceleration', 18, 3, 50, 1, ' m/s²'],
    ['max', 'Top speed', 40, 10, 80, 1, ' m/s'],
    ['brake', 'Braking', 32, 5, 70, 1, ' m/s²'],
    ['steer', 'Steering', 2.5, 0.5, 5, 0.1],
    ['grip', 'Grip', 12, 1, 30, 1],
    ['drift', 'Drift strength', 1, 0, 2, 0.05],
  ],
  Jumping: [
    ['height', 'Jump height', 3, 1, 9, 0.1, ' m'],
    ['boost', 'Double jump', 1, 0.25, 1.8, 0.05, '×'],
    ['gravity', 'Gravity', 24, 8, 55, 1, ' m/s²'],
    ['adhesion', 'Möbius adhesion · descent', 10, 0, 60, 1, ' m/s²'],
    ['air', 'Air steering', 0.7, 0, 2, 0.05],
    ['retain', 'Air momentum / sec', 0.98, 0.1, 1, 0.01],
  ],
  Camera: [
    ['distance', 'Distance', 7, 4, 15, 0.5, ' m'],
    ['heightCam', 'Height', 3.4, 1.8, 8, 0.1, ' m'],
    ['follow', 'Follow smoothing', 0.12, 0, 0.5, 0.01, ' s'],
    ['fov', 'Field of view', 64, 45, 95, 1, '°'],
  ],
};
const all = Object.values(groups).flat();
export const defaults = { followCurve: true, ...Object.fromEntries(all.map(([k, , v]) => [k, v])) };
export function setup(p) {
  const panel = document.querySelector('dialog'),
    slot = document.querySelector('select'),
    msg = document.querySelector('#notice');
  const follow = document.querySelector('#followCurve');
  follow.onchange = () => {
    p.followCurve = follow.checked;
    msg.textContent = 'Unsaved settings';
  };
  const updates = [];
  for (const [title, fields] of Object.entries(groups)) {
    const group = document.createElement('section');
    group.innerHTML = '<h3>' + title + '</h3>';
    for (const [key, label, , min, max, step, unit = ''] of fields) {
      const row = document.createElement('label');
      row.innerHTML = label + '<output></output><input type="range">';
      const el = row.querySelector('input');
      Object.assign(el, { min, max, step, id: key });
      const show = () => {
        el.value = p[key];
        row.querySelector('output').value = el.value + unit;
      };
      updates.push(show);
      el.oninput = () => {
        p[key] = el.valueAsNumber;
        show();
        msg.textContent = 'Unsaved settings';
      };
      group.append(row);
    }
    panel.querySelector('article').append(group);
  }
  function apply(data) {
    p.followCurve = follow.checked = data.followCurve !== false;
    for (const [k, , v, min, max] of all)
      p[k] = Number.isFinite(data[k]) && data[k] >= min && data[k] <= max ? data[k] : v;
    updates.forEach((f) => f());
  }
  const key = () => 'apex-hop:v1:' + slot.value;
  function load() {
    try {
      const saved = localStorage.getItem(key());
      if (saved) apply(JSON.parse(saved));
      msg.textContent = saved ? 'Loaded ' + slot.value : 'Empty slot';
    } catch {
      msg.textContent = 'Load unavailable';
    }
  }
  document.querySelector('#save').onclick = () => {
    try {
      localStorage.setItem(key(), JSON.stringify(p));
      localStorage.setItem('apex-hop:active', slot.value);
      msg.textContent = 'Preset ' + slot.value + ' saved on this device';
    } catch {
      msg.textContent = 'Save unavailable';
    }
  };
  document.querySelector('#load').onclick = load;
  document.querySelector('#defaults').onclick = () => {
    apply(defaults);
    msg.textContent = 'Defaults restored';
  };
  document.querySelector('#tune').onclick = () => panel.showModal();
  document.querySelector('#close').onclick = () => panel.close();
  slot.onchange = () => (msg.textContent = '');
  apply(defaults);
  try {
    slot.value = localStorage.getItem('apex-hop:active') || 'A';
    if (!slot.value) slot.value = 'A';
    load();
  } catch {}
  return panel;
}
