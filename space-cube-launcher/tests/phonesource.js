// A stand-in for the Android app's bridge around the home screen (window.Launcher, LauncherBridge.kt): the same method names and
// the same JSON as the app, so the page runs its phone path (NATIVE). Features with their own stand-in (calendar, music, messages,
// battery, weather, restarts) are not here: load those stand-ins next to this one when a test needs them.
// window.__phone records what the page asked for (launches, usage access...); a test changes window.__phone.apps or .recent and
// calls window.onAppsChanged() the way the app does after an install or removal.
(() => {
  const icon = c => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="${c}"/></svg>`);
  const app = (pkg, name, category, color, extra) => Object.assign({ pkg, activity: pkg + '.Main', name, icon: icon(color), category }, extra || {});
  const P = window.__phone = {
    apps: [
      app('com.example.chat', 'Chat', 'social', '#ff6fa8'),
      app('com.example.photos', 'Photos', 'image', '#9b6bff'),
      app('com.example.tunes', 'Tunes', 'audio', '#7a5cff'),
      app('com.example.quest', 'Quest', 'game', '#5ce08a'),
      app('com.example.maps', 'Maps', 'maps', '#6cc8ff'),
      app('com.example.notes', 'Notes', 'productivity', '#ffd25c'),
      app('com.example.clock', 'Clock', 'other', '#c0c6d4'),
      app('com.example.mail', 'Mail', 'productivity', '#4c8dff', { work: true, user: 10 })
    ],
    recent: [],                       // [{pkg, t}] newest first: what Android's usage history would say
    usage: false,                     // "Usage access" granted?
    launched: [], launchedAs: [], appInfo: [], usageAsked: 0, covers: 0, vibrations: 0, alarms: null, reloads: 0
  };
  window.Launcher = {
    isNative: () => true,
    getApps: () => JSON.stringify(P.apps),
    launch: (pkg, activity) => { P.launched.push(pkg + '/' + activity); return true; },
    launchAs: (pkg, activity, serial) => { P.launchedAs.push(pkg + '/' + activity + '@' + serial); return true; },
    appInfo: pkg => { P.appInfo.push(pkg); },
    hasUsageAccess: () => P.usage,
    openUsageAccess: () => { P.usageAsked++; },
    getRecentApps: since => JSON.stringify(P.recent.filter(r => r.t >= since)),
    setCover: () => { P.covers++; },
    hideCover: () => {},
    vibrate: ms => { P.vibrations++; },
    setRoutineAlarms: json => { P.alarms = json; },
    askNotifications: () => {},
    isLiveWallpaperOn: () => false,
    setLiveWallpaper: () => {},
    reloadLive: () => { P.reloads++; },
    appVersion: () => '1.17 (test)',
    pageSource: () => 'website'
  };
})();
