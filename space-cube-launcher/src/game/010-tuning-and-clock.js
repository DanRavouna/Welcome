  // =========================================================
  //  TUNABLE VALUES (one place to adjust the feel)
  //  Used by other files: CFG, reloadScreen, renderer, scene, camera
  // =========================================================
  const CFG = {
    cubeSpinSensitivity: 0.008,
    cubeSpinCoast: 0.99,
    cubeIdleSpin: 0.09,
    cubeBobHeight: 0.08,
    cubeBobSpeed: 0.9,
    selectedScale: 1.18,
    cubeGlassOpacity: 1,
    cubeShowSpeed: 5, // how fast a cube comes into the recent apps or the search results, or leaves them
    appOpenSeconds: 0.5,
    selectSeconds: 0.3, // how long a cube takes to jump up and settle when selected
    skyTurnSpeed: 0.015,
    skyDragSensitivity: 0.003,
    dotSpeed: 2, // particles fly toward you twice as fast as before
    dotSway: 1,
    dotSize: 1,
    moonsMove: false, // real moons take days to orbit, so to the eye they hold still
    titanOrbitSec: 1800,
    tagOpacityWithCubes: 0.5,
    tagLineLength: 24
  };

  // ---- Clock (uses the phone's own time and time zone) ----
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const MONS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function updateClock() {
    const d = new Date();
    document.getElementById('hh').textContent = two(d.getHours());
    document.getElementById('mm').textContent = two(d.getMinutes());
    document.getElementById('date').textContent = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONS[d.getMonth()];
  }
  updateClock();
  setInterval(updateClock, 1000);
  // Settings > Reload: pick up the newest version of this screen (a new address skips GitHub's 10-minute cache)
  function reloadScreen() {
    if (window.Launcher && window.Launcher.reloadLive)
      window.Launcher.reloadLive(); // phone: fetch the newest from the website
    else if (location.protocol === 'https:' && location.hostname.endsWith('github.io'))
      location.replace(location.pathname + '?v=' + Date.now());
    else location.reload();
  }
  // the clock: tap to open the calendar, tap again to close it
  document.getElementById('clock').addEventListener('click', e => {
    if (e.target.closest('#mTray')) return; // (the music tray hangs inside the clock)
    if (window.__musClickGuard && window.__musClickGuard(e)) return; // a pull on the clock is not a tap
    if (window.wxHit && window.wxHit(e)) {
      window.toggleWeather();
      return;
    } // the weather's part of the clock opens the week
    if (window.toggleCalendar) window.toggleCalendar();
  });

  if (!window.THREE) {
    document.getElementById('err').style.display = 'flex';
    return;
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2000);
