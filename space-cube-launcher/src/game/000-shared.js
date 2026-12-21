  // =========================================================
  //  SHARED HELPERS: small tools used by many sections (this file comes first; function declarations are visible everywhere)
  // =========================================================
  // ---- talking to the Android app ----
  //  Each feature has its own methods on window.Launcher: the calendar cal*, the weather wx*, the music mus*, the messages msg*,
  //  the battery test bat*, the restart record app*. appBridge(probe, standIn) gives a feature its three tools:
  //    src()                 the app, if it has this feature (its `probe` method: older apps don't), else the tests' stand-in
  //                          (window[standIn]), else null
  //    call(name, ...args)   ask for something: the answer as JSON (text starting with [ or {), other text as it is (a picture),
  //                          null when the answer is empty or there is none
  //    send(name, ...args)   ask the app to do something: what it returns (true / false, a number) or undefined; never throws
  //  Used by other files: appBridge, two, hm, ymd, hash32, rng, makeEl, safeColor
  function appBridge(probe, standIn) {
    const src = () => (window.Launcher && window.Launcher[probe] ? window.Launcher : window[standIn] || null);
    const send = (name, ...args) => {
      const s = src();
      if (!s || !s[name]) return undefined;
      try {
        return s[name](...args);
      } catch (e) {
        return undefined;
      }
    };
    const call = (name, ...args) => {
      const r = send(name, ...args);
      if (typeof r !== 'string') return r === undefined ? null : r;
      if (!r) return null;
      if (!/^[\[{]/.test(r)) return r;
      try {
        return JSON.parse(r);
      } catch (e) {
        return null;
      }
    };
    return { src, call, send };
  }
  // ---- times and dates as text ----
  const two = n => String(n).padStart(2, '0'); // 7 -> "07"
  const hm = t => {
    const d = new Date(t);
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }; // a time (ms or a Date) -> "07:05"
  const ymd = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); // a Date -> "2026-12-18"
  // ---- from the catalogue (one copy each there, shared with the star map) ----
  //  hash32(name): a number for a name, the same every run; rng(seed): a seeded random source
  const { hash32, rng } = window.CAT;
  // ---- building the page's windows and cards ----
  //  Text that comes from outside (event titles, message text, song names) only ever goes in as textContent, never as markup.
  const makeEl = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const safeColor = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#9fe8c8'); // a colour from outside: only a plain #rrggbb, else the hologram green
