  // =========================================================
  //  DATA: groups and their apps (placeholder names + original icons)
  //  Used by other files: NATIVE, keyOf, NATIVE_APPS, reloadNativeApps, saveGroups, GROUPS, UNSORTED, FAVS, buzz
  // =========================================================
  const DEFAULT_GROUPS = [
    {
      name: 'Social',
      tint: '#ff6fa8',
      apps: [
        { name: 'Chat', c1: '#ff8a5c', c2: '#d9367a', glyph: 'bubble' },
        { name: 'Photos', c1: '#ffd25c', c2: '#e0742b', glyph: 'sun' },
        { name: 'Friends', c1: '#ff6fa8', c2: '#8a2bd9', glyph: 'heart' },
        { name: 'Feed', c1: '#6cc8ff', c2: '#2c64c9', glyph: 'wave' }
      ]
    },
    {
      name: 'Media',
      tint: '#9b6bff',
      apps: [
        { name: 'Music', c1: '#9b6bff', c2: '#3a2bb8', glyph: 'note' },
        { name: 'Video', c1: '#ff5c5c', c2: '#a3123a', glyph: 'play' },
        { name: 'Podcasts', c1: '#c46bff', c2: '#5a1d9e', glyph: 'wave' },
        { name: 'Radio', c1: '#ff9f5c', c2: '#c9452c', glyph: 'ring' }
      ]
    },
    {
      name: 'Games',
      tint: '#5ce08a',
      apps: [
        { name: 'Arcade', c1: '#5ce08a', c2: '#1d8f8a', glyph: 'star' },
        { name: 'Puzzle', c1: '#ffd25c', c2: '#2c9e5a', glyph: 'tri' },
        { name: 'Racing', c1: '#ff6b5c', c2: '#e0b02b', glyph: 'play' },
        { name: 'Cards', c1: '#6cffd8', c2: '#1d6f8f', glyph: 'heart' },
        { name: 'Retro', c1: '#b8ff5c', c2: '#3a8f1d', glyph: 'planet' }
      ]
    },
    {
      name: 'Tools',
      tint: '#6cc8ff',
      apps: [
        { name: 'Camera', c1: '#6cc8ff', c2: '#2c64c9', glyph: 'ring' },
        { name: 'Files', c1: '#8aa0ff', c2: '#3a4bb8', glyph: 'tri' },
        { name: 'Calc', c1: '#5cd3e0', c2: '#1d5f8f', glyph: 'plus' },
        { name: 'Weather', c1: '#ffd25c', c2: '#3a8fe0', glyph: 'sun' }
      ]
    },
    {
      name: 'Work',
      tint: '#ffd25c',
      apps: [
        { name: 'Mail', c1: '#5c9eff', c2: '#2b3ab8', glyph: 'bubble' },
        { name: 'Calendar', c1: '#ff7a5c', c2: '#c92c4b', glyph: 'plus' },
        { name: 'Notes', c1: '#ffe15c', c2: '#e09a2b', glyph: 'wave' }
      ]
    },
    {
      name: 'Space',
      tint: '#2fd3c4',
      apps: [
        { name: 'Stars', c1: '#2fd3c4', c2: '#3a5bff', glyph: 'star' },
        { name: 'Moon', c1: '#9b6bff', c2: '#1d1d6f', glyph: 'moon' },
        { name: 'Planets', c1: '#ff9f5c', c2: '#7a2bd9', glyph: 'planet' },
        { name: 'Orbit', c1: '#5ce0d0', c2: '#2c64c9', glyph: 'ring' }
      ]
    }
  ];

  // Apps that aren't in any group yet. Never shown as a cube on the home screen;
  // they only appear in Settings. (In the real launcher, newly installed apps land here.)
  const DEFAULT_UNSORTED = [
    { name: 'Maps', c1: '#5ce08a', c2: '#2c64c9', glyph: 'tri' },
    { name: 'Bank', c1: '#ffd25c', c2: '#2c9e5a', glyph: 'plus' },
    { name: 'Translate', c1: '#6cc8ff', c2: '#9b6bff', glyph: 'bubble' },
    { name: 'Fitness', c1: '#ff6b5c', c2: '#ff9f5c', glyph: 'heart' }
  ];

  // ---- Running inside the Android app? Then use the phone's real apps. ----
  const NATIVE = !!(window.Launcher && window.Launcher.isNative && window.Launcher.isNative());
  const keyOf = app => app.key || app.name; // stable id: package/activity on the phone, name in the browser
  let NATIVE_APPS = new Map(); // key -> app object
  function loadNativeApps() {
    NATIVE_APPS = new Map();
    let list = [];
    try {
      list = JSON.parse(window.Launcher.getApps());
    } catch (e) {}
    list.forEach(a => {
      // work-profile apps: their own key (personal keys stay as before, so saves keep working) and "(Work)" in the name
      const app = {
        key: a.pkg + '/' + a.activity + (a.work ? '@' + a.user : ''),
        pkg: a.pkg,
        activity: a.activity,
        name: a.work ? a.name + ' (Work)' : a.name,
        work: !!a.work,
        user: a.work ? a.user : null,
        icon: a.icon,
        category: a.category,
        c1: '#5fe3f2',
        c2: '#2c64c9'
      };
      app.img = new Image();
      app.img.src = a.icon;
      NATIVE_APPS.set(app.key, app);
    });
  }
  // First launch on the phone: pre-sort by each app's own category; the rest go to Unsorted.
  function autoSortNative() {
    const groups = [
      { name: 'Social', tint: '#ff6fa8', apps: [] },
      { name: 'Media', tint: '#9b6bff', apps: [] },
      { name: 'Games', tint: '#5ce08a', apps: [] },
      { name: 'Tools', tint: '#6cc8ff', apps: [] },
      { name: 'Work', tint: '#ffd25c', apps: [] }
    ];
    const to = { social: 0, audio: 1, video: 1, image: 1, game: 2, maps: 3, news: 3, productivity: 4 };
    const unsorted = [];
    [...NATIVE_APPS.values()]
      .sort((x, y) => x.name.localeCompare(y.name))
      .forEach(app => {
        const gi = to[app.category];
        (gi === undefined ? unsorted : groups[gi].apps).push(app);
      });
    const firstTwo = [...NATIVE_APPS.values()].slice(0, 2).map(keyOf);
    return { groups, unsorted, favs: [firstTwo[0] || '', firstTwo[1] || ''] };
  }

  // Saved arrangement. In the browser it's the placeholder apps; on the phone it's real apps (stored by key).
  const STORE_KEY = NATIVE ? 'spaceCubeGroups.phone.v1' : 'spaceCubeGroups.v2';
  const copy = o => JSON.parse(JSON.stringify(o));
  function loadData() {
    if (NATIVE) {
      loadNativeApps();
      try {
        const d = JSON.parse(localStorage.getItem(STORE_KEY));
        if (d && Array.isArray(d.groups) && d.groups.length) return reconcile(d);
      } catch (e) {}
      return autoSortNative();
    }
    try {
      const d = JSON.parse(localStorage.getItem(STORE_KEY));
      if (d && Array.isArray(d.groups) && d.groups.length && Array.isArray(d.unsorted)) return d;
    } catch (e) {}
    return { groups: copy(DEFAULT_GROUPS), unsorted: copy(DEFAULT_UNSORTED), favs: ['Chat', 'Camera'] };
  }
  // Rebuild real app objects from saved keys: uninstalled apps drop out, new installs land in Unsorted.
  function reconcile(d) {
    const used = new Set();
    const take = k => {
      const a = NATIVE_APPS.get(k);
      if (a && !used.has(k)) {
        used.add(k);
        return a;
      }
      return null;
    };
    const groups = d.groups.map(g => ({ name: g.name, tint: g.tint, apps: (g.keys || []).map(take).filter(Boolean) }));
    const unsorted = (d.unsorted || []).map(take).filter(Boolean);
    [...NATIVE_APPS.values()].forEach(a => {
      if (!used.has(a.key)) unsorted.push(a);
    });
    const favs = (d.favs || ['', '']).map(k => (NATIVE_APPS.has(k) ? k : ''));
    return { groups, unsorted, favs };
  }
  // the phone's app list changed (an install, a removal): keep the current arrangement, then match it to the new list
  function reloadNativeApps() {
    saveGroups();
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(STORE_KEY));
    } catch (e) {}
    loadNativeApps();
    const d = stored ? reconcile(stored) : autoSortNative();
    GROUPS = d.groups;
    UNSORTED = d.unsorted;
    FAVS = d.favs;
  }
  function saveGroups() {
    try {
      const data = NATIVE
        ? {
            groups: GROUPS.map(g => ({ name: g.name, tint: g.tint, keys: g.apps.map(keyOf) })),
            unsorted: UNSORTED.map(keyOf),
            favs: FAVS
          }
        : { groups: GROUPS, unsorted: UNSORTED, favs: FAVS };
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
    } catch (e) {}
  }
  const saved = loadData();
  let GROUPS = saved.groups;
  let UNSORTED = saved.unsorted;
  let FAVS = Array.isArray(saved.favs) && saved.favs.length === 2 ? saved.favs : ['Chat', 'Camera']; // [left egg, right egg] (app keys)
  // one haptic helper for both the phone and the browser
  function buzz(pattern) {
    try {
      if (NATIVE)
        window.Launcher.vibrate(Array.isArray(pattern) ? pattern.reduce((a, b, i) => (i % 2 ? a : a + b), 0) : pattern);
      else if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
  }
