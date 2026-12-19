  // =========================================================
  //  RECENT APPS: the home screen shows a cube for each app you're using (max 6).
  //  A cube appears when an app is used and stays until you flick it away (upward).
  //  The groups live on a second screen (button at the top right).
  // =========================================================
  let homeView = 'recent'; // 'recent' | 'groups'
  // Slots are made only by launching: the list starts empty, a launch adds a cube in the next slot,
  // re-opening an app keeps its slot, and when all 6 are taken the least recently used one gives up its slot.
  const RECENT_MAX = 6,
    RECENT_KEY = NATIVE ? 'spaceCubeRecents.phone.v2' : 'spaceCubeRecents.v2';
  let RECENTS = [],
    DISMISSED = {},
    SINCE = Date.now(); // RECENTS: [{ key, t }] in slot order; SINCE: phone history read up to here
  try {
    const d = JSON.parse(localStorage.getItem(RECENT_KEY));
    if (d) {
      RECENTS = d.recents || [];
      DISMISSED = d.dismissed || {};
      SINCE = d.since || SINCE;
    }
  } catch (e) {}
  function saveRecents() {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify({ recents: RECENTS, dismissed: DISMISSED, since: SINCE }));
    } catch (e) {}
  }
  saveRecents(); // first run: history before now is never pulled in
  // Put an app in the list: keep its slot if it has one, else take the next slot (evicting the least recently used when full)
  function placeRecent(k, t) {
    const cur = RECENTS.find(r => r.key === k);
    if (cur) {
      cur.t = Math.max(cur.t, t);
      return;
    }
    if (RECENTS.length >= RECENT_MAX) {
      // full: take over the least recently used slot, others stay put
      const oldest = RECENTS.reduce((a, b) => (b.t < a.t ? b : a));
      RECENTS[RECENTS.indexOf(oldest)] = { key: k, t };
    } else RECENTS.push({ key: k, t });
  }
  const recentCache = new Map(); // app key -> its cube
  let recentItems = [];
  const findAppByKey = key => allApps().find(a => keyOf(a) === key);
  function recentItemFor(app) {
    const k = keyOf(app);
    if (!recentCache.has(k)) recentCache.set(k, makeItem('app', app, appTexture(app), 0.95, 0.45));
    return recentCache.get(k);
  }
  function recentsShowing() {
    let s = false;
    try {
      s = searchActive;
    } catch (e) {}
    return homeView === 'recent' && !s;
  } // (search may not exist yet at startup)
  // Rebuild the recent grid from RECENTS; cubes glide to their new spots, new ones pop in, closed ones leave
  function refreshRecents() {
    const apps = RECENTS.map(r => findAppByKey(r.key))
      .filter(Boolean)
      .slice(0, RECENT_MAX);
    const next = apps.map(recentItemFor);
    recentItems.forEach(it => {
      if (!next.includes(it)) {
        it.visTarget = 0;
        try {
          if (selected === it) selected = null;
        } catch (e) {}
      }
    });
    const olds = next.map(it => it.base.clone());
    gridPositions(next); // sets each cube's base to its new spot...
    next.forEach((it, i) => {
      it.targetBase = it.base.clone();
      if (it.vis > 0.05 && !it.flyOff) it.base.copy(olds[i]); // ...then glides there from where it was
      it.visTarget = recentsShowing() ? 1 : 0;
    });
    recentItems = next;
    updateEmptyHint();
  }
  // An app was launched (from here, or reported by the phone)
  function noteAppUsed(app, t) {
    const k = keyOf(app);
    t = t || Date.now();
    placeRecent(k, t);
    delete DISMISSED[k];
    saveRecents();
    refreshRecents();
  }
  // Flicked away: the cube shoots up and off the screen
  function dismissRecent(c) {
    const k = keyOf(c.data);
    RECENTS = RECENTS.filter(r => r.key !== k);
    DISMISSED[k] = Date.now();
    c.flyOff = true;
    c.visTarget = 0;
    saveRecents();
    refreshRecents();
  }
  // On the phone: ask Android which apps were opened since the last check (never before the launcher started counting)
  function syncPhoneRecents() {
    if (!NATIVE || !window.Launcher.getRecentApps) return;
    let list = [];
    const now = Date.now();
    try {
      list = JSON.parse(window.Launcher.getRecentApps(SINCE));
    } catch (e) {
      return;
    }
    SINCE = now;
    list.sort((a, b) => a.t - b.t); // oldest first, so slots fill in launch order
    let changed = false;
    list.forEach(({ pkg, t }) => {
      const app =
        [...NATIVE_APPS.values()].find(a => a.pkg === pkg && !a.work) ||
        [...NATIVE_APPS.values()].find(a => a.pkg === pkg); // usage history is the personal profile's
      if (!app) return;
      const k = keyOf(app);
      if (DISMISSED[k] && DISMISSED[k] >= t) return; // closed after its last use: stays closed
      placeRecent(k, t);
      delete DISMISSED[k];
      changed = true;
    });
    saveRecents();
    if (changed) refreshRecents();
  }

  // Switch between the recent-apps screen and the groups screen
  function setHomeView(v) {
    if (v === homeView && !(v === 'groups' && openGroupIdx >= 0)) return;
    if (openGroupIdx >= 0) leaveGroup();
    homeView = v;
    selected = null;
    groupItems.forEach(it => (it.visTarget = v === 'groups' ? 1 : 0));
    recentItems.forEach(it => (it.visTarget = v === 'recent' ? 1 : 0));
    const viewBtn = document.getElementById('hideBtn');
    viewBtn.textContent = v === 'groups' ? '◈' : '▦';
    viewBtn.setAttribute('aria-label', v === 'groups' ? 'Show open apps' : 'Show groups');
    groupTitle.textContent = v === 'groups' ? 'GROUPS' : '';
    groupTitle.classList.toggle('show', v === 'groups');
    updateEmptyHint();
  }
  function updateEmptyHint() {
    const el = document.getElementById('recentEmpty');
    if (!el) return;
    const show = recentsShowing() && !recentItems.length;
    el.classList.toggle('show', show);
    const ask = document.getElementById('usageAsk');
    if (ask)
      ask.style.display = NATIVE && window.Launcher.hasUsageAccess && !window.Launcher.hasUsageAccess() ? '' : 'none';
  }

  rebuildCubes(); // start on the home screen

  // Lights
  scene.add(new THREE.AmbientLight(0x404a70, 0.9));
  const key = new THREE.DirectionalLight(0xbfd8ff, 1.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rimP = new THREE.PointLight(0xb060ff, 1.2, 30);
  rimP.position.set(-4, -3, -2);
  scene.add(rimP);
  const rimB = new THREE.PointLight(0x7fd4ff, 1.0, 30);
  rimB.position.set(4, -1, 4);
  scene.add(rimB);
