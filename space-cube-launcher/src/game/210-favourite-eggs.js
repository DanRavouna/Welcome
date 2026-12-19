  // =========================================================
  //  FAVOURITES IN THE EGGS: each egg holds one app, floating as a cube.
  //  Tap = launch. Long-press = choose which app lives there.
  // =========================================================
  const eggs = [...document.querySelectorAll('#console .egg')];
  const iconURLCache = new Map();
  function appIconURL(app) {
    if (app.icon) return app.icon;
    if (!iconURLCache.has(app.name)) iconURLCache.set(app.name, miniTexture(app).image.toDataURL());
    return iconURLCache.get(app.name);
  }
  const appByName = key => allApps().find(a => keyOf(a) === key);
  function renderEggs() {
    eggs.forEach((egg, i) => {
      const app = appByName(FAVS[i]);
      egg.querySelectorAll('.cube i').forEach(f => {
        f.classList.toggle('icon', !!app);
        f.style.backgroundImage = app ? `url(${appIconURL(app)})` : '';
      });
      document.getElementById('eggName' + i).textContent = app ? app.name.toUpperCase() : 'EMPTY';
      egg.setAttribute('aria-label', app ? 'Open ' + app.name : 'Empty favourite');
    });
  }

  // Egg tap: the egg's own cube jumps out of the well into the screen (opens); its slot among the recents is waiting when you come back
  function launchFromEgg(app, eggEl) {
    if (opening) return;
    closeEverything();
    if (homeView !== 'recent') setHomeView('recent');
    const k = keyOf(app),
      had = RECENTS.some(r => r.key === k);
    noteAppUsed(app);
    const c = recentItemFor(app);
    if (!had && c.targetBase) c.base.copy(c.targetBase); // its slot waits in place; the egg's own cube is what jumps (Dan, 2026-12-18)
    c.visTarget = 1;
    openApp(c, !!eggEl);
    if (opening !== c || !eggEl) return;
    const f = eggEl.querySelector('.float'),
      r = f.getBoundingClientRect(),
      cube = f.querySelector('.cube');
    const src = [...eggEl.querySelectorAll('.cube i')];
    [...eggFly.querySelectorAll('.cube i')].forEach((face, n) => {
      // the same faces: the icon over the glass
      face.className = src[n].className;
      face.style.backgroundImage = src[n].style.backgroundImage ? src[n].style.backgroundImage + ', none' : '';
    });
    const tilt = new DOMMatrix(getComputedStyle(eggEl.closest('.tilt')).transform);
    let ang = (Math.atan2(tilt.b, tilt.a) * 180) / Math.PI;
    if (eggEl.closest('.socket.r')) ang = -ang; // the right socket is the left one mirrored (and its egg mirrored back)
    const spin = cube.getAnimations()[0],
      mine = eggFly.querySelector('.cube');
    mine.style.animationDuration = getComputedStyle(cube).animationDuration;
    mine.style.animationDirection = getComputedStyle(cube).animationDirection;
    const fa = mine.getAnimations()[0];
    if (spin && fa) fa.currentTime = spin.currentTime; // it carries on turning from where it was
    const face = f.offsetWidth * (parseFloat(getComputedStyle(f).scale) || 1); // the egg's cube's face, in px on screen
    c.viaEgg = { swap: eggEl.querySelector('.swap'), x: r.left + r.width / 2, y: r.top + r.height / 2, face, ang };
    c.viaEgg.swap.style.visibility = 'hidden';
    placeEggFly();
  }
  // the egg's cube on its jump: straight out of the well at you, on its own spot of the screen (Dan, 2026-12-18: not via the centre). It is a
  // 200 px cube flown along z toward the viewer (perspective EGG_P, vanishing point on the egg), from where it looks the egg's size to where it
  // covers the screen; its tilt eases away. The same openP as every opening, so Back flies it home the same way.
  const eggFly = document.getElementById('eggFly'),
    eggPos = eggFly.querySelector('.pos'),
    EGG_P = 800,
    EGG_FACE = 200;
  function placeEggFly() {
    const e = opening && opening.viaEgg;
    if (!e) return;
    const q = smooth(openP),
      far = Math.hypot(Math.max(e.x, innerWidth - e.x), Math.max(e.y, innerHeight - e.y));
    const end = Math.min(far * 2.4, (EGG_P * EGG_FACE) / (EGG_FACE * 0.62)); // on-screen face size at the end (the front face stays in front of you)
    e.px = e.face * Math.pow(end / e.face, q); // size grows evenly (one ratio per step)
    const z = EGG_P - (EGG_P * EGG_FACE) / e.px;
    eggFly.style.perspectiveOrigin = `${e.x}px ${e.y}px`;
    eggPos.style.transform = `translate3d(${e.x}px, ${e.y}px, ${z}px) rotateZ(${e.ang * (1 - q)}deg)`;
    eggFly.classList.add('show');
  }
  window.__eggFlyDebug = () => {
    // test hook: the flying cube (centre and face size in px on screen), null when none
    const e = opening && opening.viaEgg;
    return e
      ? {
          x: e.x,
          y: e.y,
          px: e.px,
          face: e.face,
          shown: eggFly.classList.contains('show'),
          well: e.swap.style.visibility
        }
      : null;
  };
  window.__eggTwin = () => (opening ? [selected === opening, Math.abs(opening.velY) > 2] : null); // test hook: the flying egg's twin cube [selected, spun]
  function endEggFly(c) {
    if (!c || !c.viaEgg) return;
    c.viaEgg.swap.style.visibility = '';
    c.viaEgg = null;
    eggFly.classList.remove('show');
  }

  const picker = document.getElementById('favPicker');
  let pickingFor = 0;
  function openPicker(i) {
    pickingFor = i;
    showKbd(false);
    document.getElementById('favTitle').textContent = (i === 0 ? 'LEFT' : 'RIGHT') + ' EGG · CHOOSE AN APP';
    const list = document.getElementById('favList');
    list.innerHTML = '';
    allApps()
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(app => {
        const chip = document.createElement('button');
        chip.className = 'chip' + (FAVS[i] === keyOf(app) ? ' current' : '');
        const sw = document.createElement('i');
        sw.style.background = app.icon
          ? `center/cover url(${app.icon})`
          : 'linear-gradient(135deg,' + app.c1 + ',' + app.c2 + ')';
        chip.append(sw, document.createTextNode(app.name));
        chip.addEventListener('click', () => {
          FAVS[i] = keyOf(app);
          saveGroups();
          renderEggs();
          picker.classList.remove('show');
        });
        list.append(chip);
      });
    picker.classList.add('show');
  }
  document.getElementById('favCancel').addEventListener('click', () => picker.classList.remove('show'));
  picker.addEventListener('click', e => {
    if (e.target === picker) picker.classList.remove('show');
  });

  eggs.forEach((egg, i) => {
    let timer = null,
      longPressed = false,
      downAt = 0;
    egg.addEventListener('pointerdown', e => {
      e.preventDefault();
      longPressed = false;
      downAt = performance.now();
      egg.classList.add('press');
      timer = setTimeout(() => {
        longPressed = true;
        egg.classList.remove('press');
        buzz(15);
        openPicker(i);
      }, 550);
    });
    const end = launch => {
      clearTimeout(timer);
      if (!egg.classList.contains('press')) return;
      if (launch && !longPressed && performance.now() - downAt >= 550) {
        // held long enough even if the timer was late
        egg.classList.remove('press');
        openPicker(i);
        return;
      }
      if (launch && !longPressed) {
        const app = appByName(FAVS[i]);
        setTimeout(() => egg.classList.remove('press'), 250);
        if (app) launchFromEgg(app, egg);
        else openPicker(i);
      } else egg.classList.remove('press');
    };
    egg.addEventListener('pointerup', () => end(true));
    egg.addEventListener('pointerleave', () => end(false));
    egg.addEventListener('pointercancel', () => end(false));
    egg.addEventListener('contextmenu', e => e.preventDefault());
  });
  renderEggs();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderEggs);
