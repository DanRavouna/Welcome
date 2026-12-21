  // =========================================================
  //  SEARCH: type in the console; matching apps appear as cubes (max 8, 4 x 2)
  //  Used by other files: searchInput, consoleEl, searchActive, resultItems, searchFocused, resultCache, clearResults,
  //    allApps, resultSpot, runSearch, placeConsole, kbdOpen, kbdTarget, kbdLift, showKbd, opening, openP,
  //    stepOpening, openApp
  // =========================================================
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const searchStatus = document.getElementById('searchStatus');
  const consoleEl = document.getElementById('console');
  const MAX_RESULTS = 8,
    RESULT_SIZE = 0.68;
  let searchActive = false,
    resultItems = [],
    searchFocused = false,
    resultsCount = 0;
  const resultCache = new Map(); // app object -> its result cube (built once)
  // the phone's app list changed: the result cubes go (the next search builds them from the new list)
  function clearResults() {
    resultCache.forEach(disposeItem);
    resultCache.clear();
    resultItems = [];
  }

  function allApps() {
    const list = [];
    GROUPS.forEach(g => g.apps.forEach(a => list.push(a)));
    UNSORTED.forEach(a => list.push(a));
    return list;
  }
  function findApps(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const rank = a => {
      const n = a.name.toLowerCase();
      if (n.startsWith(q)) return 0; // "te" -> "Teams" first
      if (n.split(/[\s\-_.]+/).some(w => w.startsWith(q))) return 1; // start of a later word
      if (n.includes(q)) return 2; // anywhere in the name
      return -1;
    };
    return allApps()
      .map(a => ({ a, r: rank(a) }))
      .filter(x => x.r >= 0)
      .sort((x, y) => x.r - y.r || x.a.name.localeCompare(y.a.name))
      .slice(0, MAX_RESULTS)
      .map(x => x.a);
  }

  // 4 columns x 2 rows, placed just under the clock so they stay visible above the keyboard
  // 4 columns x 2 rows, sitting just above the console (and above the keyboard when it's open)
  function resultSpot(i, out) {
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfH = tanH * camera.position.z,
      halfW = halfH * camera.aspect;
    const H = innerHeight,
      toWorldY = py => halfH * (1 - (2 * py) / H),
      pxPerUnit = H / (2 * halfH);
    const consoleTop = H - 150 - INSETS.bottom - kbdLift(); // top of the console on screen
    const cols = 4,
      gx = Math.min(1.25, (2 * halfW - 0.3) / cols),
      gy = 1.3;
    const bottomRowPy = consoleTop - 0.95 * pxPerUnit; // leaves room for the names
    const col = i % cols,
      row = Math.floor(i / cols),
      rows = Math.min(2, Math.ceil(resultsCount / cols));
    const py = bottomRowPy - (rows - 1 - row) * gy * pxPerUnit;
    return out.set((col - (cols - 1) / 2) * gx, toWorldY(py), 0);
  }

  function resultItemFor(app) {
    if (!resultCache.has(app)) {
      const it = makeItem(app, appTexture(app), 0.95, 0.45);
      it.sizeMul = RESULT_SIZE;
      it.targetBase = new THREE.Vector3();
      resultCache.set(app, it);
    }
    return resultCache.get(app);
  }

  function runSearch() {
    const q = searchInput.value;
    searchClear.classList.toggle('show', q.length > 0);
    const found = findApps(q);
    const wasActive = searchActive;
    searchActive = q.trim().length > 0;

    if (searchActive && !wasActive) {
      // entering search: the recent apps step aside
      recentItems.forEach(it => (it.visTarget = 0));
      selected = null;
    }
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfH0 = tanH * camera.position.z;
    const emerge = new THREE.Vector3(
      0,
      halfH0 * (1 - (2 * (innerHeight - 75 - INSETS.bottom - kbdLift())) / innerHeight),
      0.5
    ); // cubes rise out of the search bar
    const next = found.map(resultItemFor);
    resultsCount = next.length;
    resultItems.forEach(it => {
      if (!next.includes(it)) {
        it.visTarget = 0;
        if (selected === it) selected = null;
      }
    });
    next.forEach((it, i) => {
      resultSpot(i, it.targetBase);
      if (it.vis < 0.05) {
        it.base.copy(it.targetBase);
        it.origin = emerge.clone();
        it.velY = 6 + Math.random() * 3;
      }
      it.visTarget = 1;
    });
    resultItems = next;
    if (!searchActive) {
      // cleared: the recent apps come back
      recentItems.forEach(it => (it.visTarget = 1));
    }
    updateEmptyHint();

    searchStatus.textContent = !searchActive
      ? ''
      : found.length
        ? found.length + (found.length === 1 ? ' MATCH' : ' MATCHES')
        : 'NO MATCH';
    searchStatus.classList.toggle('show', searchActive);
  }

  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('focus', () => {
    searchFocused = true;
  });
  searchInput.addEventListener('blur', () => {
    searchFocused = false;
    setTimeout(fitViewport, 300);
  });
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && resultItems[0]) {
      searchInput.blur();
      selected = resultItems[0];
      openApp(resultItems[0]);
    }
    if (e.key === 'Escape') {
      searchInput.value = '';
      runSearch();
      searchInput.blur();
    }
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    runSearch();
    showKbd(true);
  });

  // Keep the console sitting right above the on-screen keyboard
  function placeConsole() {
    const vv = window.visualViewport;
    const covered = vv ? Math.max(0, window.innerHeight - (vv.height + vv.offsetTop)) : 0;
    const lift = Math.max(covered, kbdLift());
    consoleEl.style.transform = lift ? `translateY(${-lift}px)` : '';
  }

  // ---- Custom keyboard: the one keyboard for every text box (search, the message reply, the calendar's fields; Dan
  //  2026-12-10: "make me use the keyboard of the app"). A letters page and a ?123 page of symbols. It types into the box
  //  last touched; GO is that box's Enter (its label comes from the box's enterkeyhint: SEND, DONE, else GO). ----
  const kbd = document.getElementById('kbd');
  // build letter keys
  kbd.querySelectorAll('.row').forEach(row => {
    row.innerHTML = row.innerHTML.replace(/\$\{'([^']*)'\}/, (m, keys) =>
      [...keys]
        .map(k => `<button data-k="${k}"${/[0-9]/.test(k) ? ' class="num"' : ''}>${k.toUpperCase()}</button>`)
        .join('')
    );
  });
  // the symbols page: one row for each letters row (made as elements: these keys are not safe inside markup)
  const KBD_SYM = ['-/:;()€&@"', ".,?!'#%*+", '=_~<>[]{}'];
  const kbdAbc = [...kbd.querySelectorAll('.row')].slice(1, 4);
  KBD_SYM.forEach((keys, i) => {
    const r = document.createElement('div');
    r.className = 'row sym';
    [...keys].forEach(k => {
      const b = document.createElement('button');
      b.dataset.k = k;
      b.textContent = k;
      r.appendChild(b);
    });
    if (i === KBD_SYM.length - 1) r.appendChild(kbd.querySelector('[data-k="back"]').cloneNode(true));
    kbdAbc[i].classList.add('abc');
    kbdAbc[i].after(r);
  });
  const kbdSymKey = kbd.querySelector('[data-k="sym"]'),
    kbdGoKey = kbd.querySelector('[data-k="go"]');
  const KBD_GO = { send: 'SEND', done: 'DONE' };
  let kbdOpen = false,
    kbdTarget = searchInput;
  function kbdLift() {
    return kbdOpen ? kbd.offsetHeight : 0;
  }
  function kbdPage(sym) {
    kbd.classList.toggle('symbols', sym);
    kbdSymKey.textContent = sym ? 'ABC' : '?123';
  }
  function showKbd(on) {
    if (kbdOpen === on) return;
    kbdOpen = on;
    kbd.classList.toggle('show', on);
    if (!on) kbdPage(false);
    placeConsole();
    resultItems.forEach((it, i) => resultSpot(i, it.targetBase)); // results glide up/down with it
    try {
      holoRefit();
    } catch (e) {} // the window moves up above it
  }
  function kbdField(el) {
    // a text box that types with this keyboard, never the phone's
    el.setAttribute('inputmode', 'none');
    const take = () => {
      kbdTarget = el;
      kbdGoKey.textContent = KBD_GO[el.getAttribute('enterkeyhint')] || 'GO';
      showKbd(true);
    };
    el.addEventListener('pointerdown', take);
    el.addEventListener('focus', take);
  }
  function typeKey(k) {
    const el = kbdTarget;
    if (k === 'hide') {
      showKbd(false);
      return;
    }
    if (k === 'sym') {
      kbdPage(!kbd.classList.contains('symbols'));
      return;
    }
    if (k === 'go') {
      showKbd(false);
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return;
    }
    if (k === 'back') el.value = el.value.slice(0, -1);
    else if (el.value.length < (el.maxLength > 0 ? el.maxLength : 1000)) el.value += k;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  let repeatTimer = null;
  kbd.addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault(); // keep focus/caret in the search bar
    b.classList.add('down');
    setTimeout(() => b.classList.remove('down'), 110);
    clearTimeout(repeatTimer); // any key stops a held backspace (it must never keep deleting what you type)
    typeKey(b.dataset.k);
    if (b.dataset.k === 'back') {
      // hold backspace to keep deleting
      clearTimeout(repeatTimer);
      repeatTimer = setTimeout(function rep() {
        typeKey('back');
        repeatTimer = setTimeout(rep, 70);
      }, 380);
    }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev =>
    kbd.addEventListener(ev, () => clearTimeout(repeatTimer))
  );
  ['pointerup', 'pointercancel', 'blur'].forEach(ev =>
    window.addEventListener(ev, () => clearTimeout(repeatTimer), true)
  ); // the finger lifted anywhere: stop
  ['searchInput', 'msgReply', 'calQ', 'calTitle'].forEach(id => kbdField(document.getElementById(id)));
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', placeConsole);
    visualViewport.addEventListener('scroll', placeConsole);
  }

  // ---- Opening an app (stand-in screen; the real launcher starts the actual app) ----
  const appScreen = document.getElementById('appScreen');
  let opening = null,
    openP = 0,
    openDir = 0;
  // every frame: an app opening runs on (its cube flies at you, the app starts), or comes back (it settles into its slot)
  function stepOpening(dt) {
    if (!opening) return;
    openP = Math.max(0, Math.min(1, openP + (openDir * dt) / CFG.appOpenSeconds));
    if (openDir > 0 && openP >= 0.85) {
      if (opening.targetBase) opening.base.copy(opening.targetBase); // hidden behind the app: settle into its slot for the return
      if (NATIVE) {
        // hand over to the real app, then reset the animation behind it
        if (!opening.launched) {
          opening.launched = true;
          opening.data.work && window.Launcher.launchAs
            ? window.Launcher.launchAs(opening.data.pkg, opening.data.activity, opening.data.user)
            : window.Launcher.launch(opening.data.pkg, opening.data.activity);
          setTimeout(() => {
            openDir = -1;
          }, 450);
        }
      } else appScreen.classList.add('show');
    }
    placeEggFly();
    if (openDir < 0 && openP <= 0) {
      if (opening) opening.launched = false;
      endEggFly(opening);
      opening = null;
      openDir = 0;
    }
  }
  function openApp(c, fromEgg) {
    if (opening) return;
    noteAppUsed(c.data);
    opening = c;
    openDir = 1;
    openP = 0;
    if (!fromEgg) {
      selected = c;
      c.velY = 14;
    } // the tapped cube spins and grows; from an egg the egg's own cube flies and its twin here stays still
    appScreen.style.background = 'linear-gradient(160deg,' + c.data.c1 + ',' + c.data.c2 + ')';
    document.getElementById('appName').textContent = c.data.name;
  }
  document.getElementById('backBtn').addEventListener('click', () => {
    if (!opening) return;
    openDir = -1;
    appScreen.classList.remove('show');
  });
