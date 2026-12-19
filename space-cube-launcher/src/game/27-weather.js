  // =========================================================
  //  WEATHER (Dan, 2026-12-18): its icon and temperature in the clock's screen, in place of TIME; a tap on that part (the left third)
  //  opens the week in the window, the rest of the clock still opens the calendar. Where: the app's rough location (wx*, app 1.17+;
  //  window.__wxSource in tests), rounded to 2 decimals before it leaves the phone. What: Open-Meteo's forecast, fetched by the page
  //  (free for non-commercial use; CC BY 4.0, credited with a link in the week). The last reading is kept (WX_KEY), refreshed every
  //  30 min and on coming back, and hidden after 3 h without a new one. An app without wx* keeps TIME.
  // =========================================================
  const WX_KEY = 'spaceCube.weather.v1', WX_ASKED = 'spaceCube.weatherAsked', WX_EVERY = 30 * 60e3, WX_STALE = 3 * 3600e3;
  const wxSrc = () => (window.Launcher && window.Launcher.wxWhere) ? window.Launcher : (window.__wxSource || null);
  function wxCall(name) { const s = wxSrc(); if (!s || !s[name]) return null; try { const r = s[name](); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  let wx = null, wxBusy = false;
  try { wx = JSON.parse(localStorage.getItem(WX_KEY) || 'null'); } catch (e) { wx = null; }
  const WX_ICON = {
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
    rain: '<path d="M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 14z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
    snow: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>',
    fog: '<path d="M3 8h18M5 12h14M3 16h18M7 20h10"/>',
    storm: '<path d="M7 13h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 13z"/><path d="M13 14l-3 4h4l-3 4"/>' };
  // the WMO codes Open-Meteo's docs list -> one of the icons (0-1 clear, 2-3 cloud, 45-48 fog, 71-77 and 85-86 snow, 95-99 storm, the rest rain)
  const wxKind = (code, day) => !Number.isFinite(code) ? 'cloud' : code <= 1 ? (day === 0 ? 'moon' : 'sun') : code <= 3 ? 'cloud' : code <= 48 ? 'fog'
    : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain';
  const wxSvg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + WX_ICON[k] + '</svg>';      // our own markup only; numbers go in as text
  const wxDeg = t => { const r = Math.round(+t); return Number.isFinite(r) ? (r === 0 ? 0 : r) + '°' : ''; };   // never "-0°"
  const wxFresh = () => !!(wx && wx.at && Date.now() - wx.at < WX_STALE && wx.data && wx.data.current && wx.data.daily);
  const clockLbl = document.getElementById('clockLbl');
  function wxIcon(el, kind, text) { el.innerHTML = wxSvg(kind); el.appendChild(document.createTextNode(text)); }
  function wxShow() {
    const on = wxFresh();
    document.getElementById('clock').classList.toggle('wx', on);
    if (!on) clockLbl.textContent = 'TIME';
    else { const c = wx.data.current; wxIcon(clockLbl, wxKind(+c.weather_code, +c.is_day), wxDeg(c.temperature_2m)); }
    if (holo === 'weather') wxRender();
  }
  function wxRefresh(force) {
    if (wxBusy) return;
    if (!force && wx && wx.at && Date.now() - wx.at < WX_EVERY) { wxShow(); return; }
    const w = wxCall('wxWhere');
    if (!w || !Number.isFinite(+w.lat) || !Number.isFinite(+w.lon)) { wxShow(); return; }
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + (+w.lat).toFixed(2) + '&longitude=' + (+w.lon).toFixed(2)
      + '&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7';
    wxBusy = true;
    Promise.resolve().then(() => (window.__wxFetch || fetch)(url)).then(r => r && r.ok ? r.json() : null).then(d => {
      if (d && d.current && d.daily) { wx = { at: Date.now(), data: d }; try { localStorage.setItem(WX_KEY, JSON.stringify(wx)); } catch (e) {} }
    }).catch(() => {}).then(() => { wxBusy = false; wxShow(); });
  }
  window.weatherAccessChanged = () => wxRefresh(true);           // the app: location allowed (or not)
  window.weatherWhereChanged = () => wxRefresh(true);            // the app: a newer location
  window.wxRefresh = wxRefresh;
  const WX_DAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const ymdOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function wxRender() {
    const box = document.getElementById('wxDays'), now = document.getElementById('wxNow'), age = document.getElementById('wxAge');
    box.textContent = ''; now.textContent = ''; age.textContent = '';
    if (!wxFresh()) { box.appendChild(calEl('p', 'calMsg', 'No weather reading right now.')); holoRefit(); return; }
    const c = wx.data.current, d = wx.data.daily, today = ymdOf(new Date());
    wxIcon(now, wxKind(+c.weather_code, +c.is_day), wxDeg(c.temperature_2m));
    (Array.isArray(d.time) ? d.time : []).slice(0, 7).forEach((t, i) => {
      const [y, m, dd] = String(t).split('-').map(Number), row = calEl('div', 'wxDay');
      row.appendChild(calEl('span', 'wxD', String(t) === today ? 'TODAY' : WX_DAY[new Date(y, m - 1, dd).getDay()] + ' ' + dd));
      const ic = calEl('span'); ic.innerHTML = wxSvg(wxKind(+(d.weather_code || [])[i], 1)); row.appendChild(ic);
      const tt = calEl('span', 'wxT', wxDeg((d.temperature_2m_max || [])[i]) + ' '); tt.appendChild(calEl('small', null, wxDeg((d.temperature_2m_min || [])[i]))); row.appendChild(tt);
      const pr = +(d.precipitation_probability_max || [])[i];
      row.appendChild(calEl('span', 'wxP', Number.isFinite(pr) ? 'RAIN ' + Math.round(pr) + '%' : ''));
      box.appendChild(row);
    });
    const at = new Date(wx.at);
    age.textContent = ' · ' + String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
    holoRefit();
  }
  function openWeather() { wxRender(); openHolo('weather'); }
  window.toggleWeather = () => {                                 // the same as the calendar's toggle: one window at a time
    if (holoBusy) return;
    if (holo === 'weather') { closeHolo(); return; }
    if (holo) { holoNext = openWeather; closeWindow(); return; }
    openWeather();
  };
  // which part of the clock a tap is on: the weather's (the left third of the screen, only while a reading shows) or the calendar's
  window.wxHit = e => { if (!wxFresh()) return false; const b = document.querySelector('#clock .lcd').getBoundingClientRect(); return e.clientX < b.left + b.width / 3; };
  document.getElementById('wxClose').addEventListener('click', () => closeHolo());
  (function wxStart() {
    const a = wxCall('wxAccess');
    if (a && !a.location) {                                      // ask Android once; after that, the answer stands (Android's settings change it)
      let asked = false; try { asked = !!localStorage.getItem(WX_ASKED); } catch (e) {}
      if (!asked) { try { localStorage.setItem(WX_ASKED, '1'); } catch (e) {} try { wxSrc().wxAsk(); } catch (e) {} }
    }
    wxRefresh();
    setInterval(() => wxRefresh(), 5 * 60e3);
  })();
  window.__wxDebug = () => ({ shown: wxFresh(), at: wx && wx.at, label: clockLbl.textContent, holo });   // test hook
  const askNotify = () => { try { if (NATIVE && window.Launcher.askNotifications) window.Launcher.askNotifications(); } catch (e) {} };   // reminders off screen are notifications (Android 13+ asks)
  window.calendarAccessChanged = () => { if ((calCall('calAccess') || {}).read) askNotify(); if (holo === 'calendar') renderCal(); };
  document.getElementById('calAllow').addEventListener('click', () => { const s = calSrc(); try { s && s.calAsk && s.calAsk(); } catch (e) {} });
  document.getElementById('calBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m != null) { calSel = new Date(calSel.getFullYear(), +b.dataset.m, 1); calView = 'month'; }
    else if (b.dataset.t) calSel = new Date(+b.dataset.t);
    renderCal();
  });
  document.getElementById('calTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { calView = b.dataset.v; renderCal(); } });
  const calShift = n => {
    calSel = calView === 'week' ? addDays(calSel, 7 * n) : calView === 'month' ? new Date(calSel.getFullYear(), calSel.getMonth() + n, 1) : new Date(calSel.getFullYear() + n, calSel.getMonth(), 1);
    renderCal();
  };
  document.getElementById('calPrev').addEventListener('click', () => calShift(-1));
  document.getElementById('calNext').addEventListener('click', () => calShift(1));
