export function controls(jump, reset, panel) {
  const keys = new Set(),
    touch = new Map();
  const map = {
    ArrowUp: 'gas',
    KeyW: 'gas',
    ArrowDown: 'brake',
    KeyS: 'brake',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ShiftLeft: 'drift',
    ShiftRight: 'drift',
    Space: 'jump',
    KeyR: 'reset',
  };
  window.addEventListener('keydown', (e) => {
    if (panel.open || !map[e.code] || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'Space') jump();
      if (e.code === 'KeyR') reset();
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  function clear() {
    keys.clear();
    touch.clear();
  }
  window.addEventListener('blur', clear);
  panel.addEventListener('close', clear);
  document.querySelector('#reset').onclick = reset;
  for (const button of document.querySelectorAll('[data-action]')) {
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      touch.set(e.pointerId, button.dataset.action);
      if (button.dataset.action === 'jump') jump();
    };
    button.onlostpointercapture =
      button.onpointercancel =
      button.onpointerup =
        (e) => touch.delete(e.pointerId);
  }
  let jumped = false,
    restarted = false;
  return () => {
    const pad = Array.from(navigator.getGamepads?.() || []).find((g) => g?.connected);
    const value = (i) => pad?.buttons[i]?.value || 0;
    const axis = pad?.axes[0] || 0;
    const stick = (Math.sign(axis) * Math.max(0, Math.abs(axis) - 0.14)) / 0.86;
    const held = new Set([...touch.values(), ...Array.from(keys, (k) => map[k])]);
    const active = (name, i) => Math.max(+held.has(name), value(i));
    if (!panel.open && document.hasFocus()) {
      if (value(0) > 0.5 && !jumped) jump();
      if (value(3) > 0.5 && !restarted) reset();
    }
    jumped = value(0) > 0.5;
    restarted = value(3) > 0.5;
    return {
      gas: active('gas', 7),
      brake: active('brake', 6),
      drift: active('drift', 2) > 0.5,
      steer: active('right', 15) - active('left', 14) || stick,
    };
  };
}
