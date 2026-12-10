// A stand-in for the app's restart record (window.Launcher.appExits, app 1.12+): same method name, same JSON string.
// Times are fixed so the order can be checked; a reason code the page does not know must still show.
(() => {
  const H = 3600000, now = Date.now();
  window.__exitSource = {
    appExits: () => JSON.stringify({
      own: [{ t: now - 5 * H, what: 'start' }, { t: now - 2 * H, what: 'renderer-killed' }, { t: now - 3 * H, what: 'slow-resume', ms: 2400 }, { t: now - 1 * H, what: 'start' }],
      exits: [{ t: now - 1 * H - 60000, reason: 3, description: '' }, { t: now - 6 * H, reason: 99, description: '' }],
    }),
    pageSource: () => 'saved',
    appNote: (what, ms) => (window.__appNotes = window.__appNotes || []).push([what, ms]),
  };
})();
