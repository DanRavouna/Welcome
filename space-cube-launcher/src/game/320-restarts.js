  // =========================================================
  //  RESTARTS (Settings): when Space Cube started from scratch, and why Android ended it before (app 1.12+).
  //  Dan saw a freeze coming back to the home screen; this tells which cause it was instead of guessing.
  // =========================================================
  // freezes that are not restarts, written to the same record: the 3D context lost, or a slow first frame on coming back
  //  Used by other files: appNote, exitCard
  const { src: exitSrc, call: exitCall, send: exitSend } = appBridge('appExits', '__exitSource');
  const appNote = (what, ms) => exitSend('appNote', what, Math.round(ms || 0));
  renderer.domElement.addEventListener('webglcontextlost', () => appNote('gl-lost', 0));
  // Android's reason codes (developer.android.com, ApplicationExitInfo), in plain words
  const EXIT_WHY = {
    0: 'reason not known',
    1: 'it closed itself',
    2: 'stopped by Android (a signal; on some phones this is how running out of memory shows)',
    3: 'Android needed the memory',
    4: 'it crashed',
    5: 'it crashed (native code)',
    6: 'it stopped responding',
    7: 'it failed to start',
    8: 'a permission changed',
    9: 'it used too much of the phone',
    10: 'stopped on request',
    11: 'stopped by you',
    12: 'a part it needs ended',
    13: 'other',
    14: 'frozen by Android',
    15: 'its state changed',
    16: 'the app was updated',
    17: 'over its memory limit',
    18: 'Android saw something unusual'
  };
  const EXIT_OWN = {
    start: 'started from scratch',
    'renderer-crash': "the screen's drawing part crashed: rebuilt",
    'renderer-killed': "Android ended the screen's drawing part: rebuilt",
    'gl-lost': 'the 3D picture was lost by the phone',
    'slow-resume': 'slow coming back'
  };
  const exitWhen = t => {
    const d = new Date(t);
    return d.getDate() + ' ' + CAL_MN[d.getMonth()].slice(0, 3) + ' ' + hm(t);
  };
  function exitCard() {
    const card = document.createElement('div');
    card.className = 'gCard';
    card.id = 'exitCard';
    card.innerHTML = '<div class="gTop"><span class="rcTitle">RESTARTS</span></div>';
    const note = t => card.appendChild(makeEl('div', 'rcNote', t));
    const src = exitSrc();
    if (!src) {
      note(
        NATIVE
          ? 'Update the Space Cube app (1.12 or newer) to see when and why it restarted.'
          : 'When and why Space Cube restarted shows here on the phone.'
      );
      return card;
    }
    const d = exitCall('appExits');
    const rows = [
      ...((d && d.own) || []).map(o => ({
        t: o.t,
        text: (EXIT_OWN[o.what] || String(o.what)) + (o.ms ? ': ' + (o.ms / 1000).toFixed(1) + ' s' : '')
      })),
      ...((d && d.exits) || []).map(o => ({ t: o.t, text: 'ended: ' + (EXIT_WHY[o.reason] || 'reason ' + o.reason) }))
    ]
      .filter(r => r.t > 0)
      .sort((a, b) => b.t - a.t)
      .slice(0, 8);
    note(
      'After a freeze, look here (newest on top): a start from scratch, and why Android ended Space Cube just before it; or a slow return. Nothing new after a freeze means it was neither.'
    );
    if (!rows.length) note('Nothing recorded yet.');
    rows.forEach(r => {
      const row = makeEl('div', 'exitRow');
      row.appendChild(makeEl('b', '', exitWhen(r.t)));
      row.appendChild(makeEl('span', '', r.text));
      card.appendChild(row);
    });
    return card;
  }
