  // =========================================================
  //  THE CALENDAR: the phone's calendars (Google, Samsung... through Android's calendar store), in the window above.
  //  Tap the clock to open it (Month, today), again to close it. Week / Month / Year, search by name, add events.
  //  Event reminders (30 and 10 min before, at the start; all-day events at the wake-up time) are set by the app and
  //  drawn here when the launcher is on screen (else Android shows a notification, which opens them here).
  //  Data: window.Launcher.cal* (app 1.5+), or window.__calSource (same methods, same JSON: the tests' stand-in).
  //  Event titles come from anyone who sends an invite: they only ever go into the page as text.
  //  Used by other files: CAL_KEY, CAL_MN, CAL_WD, calCall, calSend, dot, dKey, calDayOf, calView, calSel, calPart,
  //    calShow, renderCal, calNames, eventRow
  // =========================================================
  const CAL_KEY = 'spaceCubeCalendar.v1'; // { lastCal }: the calendar new events go into by default
  const CAL_MN = [
    'JANUARY',
    'FEBRUARY',
    'MARCH',
    'APRIL',
    'MAY',
    'JUNE',
    'JULY',
    'AUGUST',
    'SEPTEMBER',
    'OCTOBER',
    'NOVEMBER',
    'DECEMBER'
  ];
  const CAL_WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const DAY_MS = 86400000;
  const { src: calSrc, call: calCall, send: calSend } = appBridge('calEvents', '__calSource');
  const dot = (cls, color) => {
    const i = makeEl('i', cls);
    i.style.background = safeColor(color);
    i.style.boxShadow = '0 0 5px ' + safeColor(color);
    return i;
  };
  const dayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
  const dKey = d => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  // the days an event covers (all-day events are stored at midnight UTC, the end being the day after)
  function eventDays(e) {
    const out = [];
    if (e.allDay) {
      const a = new Date(e.begin),
        b = new Date(Math.max(e.end, e.begin + DAY_MS));
      for (
        let t = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
        t < b.getTime() && out.length < 400;
        t += DAY_MS
      ) {
        const u = new Date(t);
        out.push(new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()));
      }
    } else {
      for (
        let d = dayOf(new Date(e.begin));
        d.getTime() <= Math.max(e.begin, e.end - 1) && out.length < 400;
        d = addDays(d, 1)
      )
        out.push(d);
    }
    return out;
  }
  const calDayOf = e => eventDays(e)[0] || dayOf(new Date(e.begin));
  let calView = 'month',
    calSel = dayOf(new Date()),
    calByDay = new Map(),
    calPart = 'calMain';
  function calLoad(from, to) {
    // events between two days, filed by day
    calByDay = new Map();
    (calCall('calEvents', from.getTime(), to.getTime()) || []).forEach(e => {
      eventDays(e).forEach(d => {
        const k = dKey(d);
        if (!calByDay.has(k)) calByDay.set(k, []);
        calByDay.get(k).push(e);
      });
    });
    calByDay.forEach(list => list.sort((a, b) => b.allDay - a.allDay || a.begin - b.begin));
  }
  const evOn = d => calByDay.get(dKey(d)) || [];
  function dotsFor(d) {
    const s = makeEl('span', 'calDots');
    evOn(d)
      .slice(0, 3)
      .forEach(e => s.appendChild(dot('', e.color)));
    return s;
  }
  function calShow(part) {
    ['calMain', 'calSearch', 'calAdd', 'calNote'].forEach(id => {
      document.getElementById(id).hidden = id !== part;
    });
    calPart = part;
    holoRefit();
  }
  // no calendars to read here: an old app, a browser, or access not given yet
  function calBlocked() {
    const note = document.getElementById('calNoteText'),
      allow = document.getElementById('calAllow');
    if (!calSrc()) {
      note.textContent = NATIVE
        ? 'Update the Space Cube app (1.5 or newer) to see your calendars here.'
        : "Your phone's calendars show here, on the phone.";
      allow.hidden = true;
      return true;
    }
    const acc = calCall('calAccess') || {};
    if (!acc.read) {
      note.textContent = 'Space Cube needs access to your calendars to show them here.';
      allow.hidden = false;
      return true;
    }
    return false;
  }
  function renderCal() {
    if (calBlocked()) {
      calShow('calNote');
      return;
    }
    const today = dayOf(new Date()),
      y = calSel.getFullYear(),
      m = calSel.getMonth();
    const body = document.getElementById('calBody'),
      label = document.getElementById('calLabel');
    body.textContent = '';
    if (calView === 'month') calMonthView(body, label, today, y, m);
    else if (calView === 'week') calWeekView(body, label, today);
    else calYearView(body, label, today, y, m);
    calDayView();
    [...document.getElementById('calTabs').children].forEach(b => b.classList.toggle('on', b.dataset.v === calView));
    calShow('calMain');
  }
  // the month: six weeks from the Monday before the 1st; its days with their events' dots, other months' days greyed
  function calMonthView(body, label, today, y, m) {
    const first = mondayOf(new Date(y, m, 1));
    calLoad(first, addDays(first, 42));
    label.textContent = CAL_MN[m].slice(0, 3) + ' ' + y;
    const wd = makeEl('div', 'calWd');
    ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach(w => wd.appendChild(makeEl('div', '', w)));
    const g = makeEl('div', 'calGrid');
    for (let i = 0; i < 42; i++) {
      const d = addDays(first, i),
        out = d.getMonth() !== m;
      const b = makeEl(
        'button',
        (out ? 'calOut ' : '') +
          (dKey(d) === dKey(calSel) ? 'calSel ' : '') +
          (dKey(d) === dKey(today) ? 'calToday' : ''),
        String(d.getDate())
      );
      b.dataset.t = d.getTime();
      if (!out) b.appendChild(dotsFor(d));
      g.appendChild(b);
    }
    body.append(wd, g);
  }
  // the week, Monday to Sunday: each day's events in one line
  function calWeekView(body, label, today) {
    const mo = mondayOf(calSel),
      su = addDays(mo, 6);
    calLoad(mo, addDays(mo, 7));
    label.textContent =
      mo.getDate() +
      ' ' +
      CAL_MN[mo.getMonth()].slice(0, 3) +
      ' – ' +
      su.getDate() +
      ' ' +
      CAL_MN[su.getMonth()].slice(0, 3);
    const w = makeEl('div', 'calWeek');
    for (let i = 0; i < 7; i++) {
      const d = addDays(mo, i),
        ev = evOn(d);
      const b = makeEl('button', dKey(d) === dKey(calSel) ? 'calSel' : '');
      b.dataset.t = d.getTime();
      b.append(
        makeEl('span', 'calDn', CAL_WD[d.getDay()]),
        makeEl('span', 'calNum' + (dKey(d) === dKey(today) ? ' calToday' : ''), String(d.getDate())),
        dotsFor(d),
        makeEl(
          'span',
          'calSum',
          ev.length ? ev.map(e => (e.allDay ? '' : hm(e.begin) + ' ') + e.title).join(' · ') : '—'
        )
      );
      w.appendChild(b);
    }
    body.appendChild(w);
  }
  // the year: twelve small months, today and the days with events marked
  function calYearView(body, label, today, y, m) {
    calLoad(new Date(y, 0, 1), new Date(y + 1, 0, 1));
    label.textContent = String(y);
    const yr = makeEl('div', 'calYear');
    for (let mm = 0; mm < 12; mm++) {
      const b = makeEl('button', mm === m ? 'calCur' : '');
      b.dataset.m = mm;
      b.appendChild(makeEl('div', 'calMn', CAL_MN[mm].slice(0, 3)));
      const mini = makeEl('div', 'calMini'),
        first = mondayOf(new Date(y, mm, 1));
      for (let i = 0; i < 42; i++) {
        const d = addDays(first, i);
        mini.appendChild(
          makeEl(
            'i',
            d.getMonth() !== mm ? 'calOut' : dKey(d) === dKey(today) ? 'calNow' : evOn(d).length ? 'calHas' : ''
          )
        );
      }
      b.appendChild(mini);
      yr.appendChild(b);
    }
    body.appendChild(yr);
  }
  // under the month and the week: the selected day and its events
  function calDayView() {
    document.getElementById('calDay').hidden = calView === 'year';
    document.getElementById('calDayH').textContent =
      CAL_WD[calSel.getDay()] + ' ' + calSel.getDate() + ' ' + CAL_MN[calSel.getMonth()];
    const list = document.getElementById('calEvents');
    list.textContent = '';
    const ev = evOn(calSel),
      st = calCall('calStatus');
    if (st && !st.calendars) list.appendChild(makeEl('p', 'calMsg', 'No calendars found on this phone.'));
    else if (!ev.length) list.appendChild(makeEl('p', 'calMsg', 'Nothing on this day.'));
    if (st && st.error) list.appendChild(makeEl('p', 'calMsg', 'Calendar error: ' + st.error));
    ev.forEach(e => list.appendChild(eventRow(e, e.allDay ? 'ALL DAY' : hm(e.begin) + '\n' + hm(e.end), 'calT')));
  }
  const calNames = () => {
    const m = new Map();
    (calCall('calCalendars') || []).forEach(c => m.set(c.id, c));
    return m;
  };
  function eventRow(e, when, whenCls, names) {
    const row = makeEl('div', 'calEv'),
      t = makeEl('div', whenCls);
    t.style.whiteSpace = 'pre-line';
    t.textContent = when;
    const bar = makeEl('i', 'calBar');
    bar.style.background = safeColor(e.color);
    const nm = makeEl('div', 'calName', e.title || '(no title)');
    const c = (names || calNames()).get(e.cal);
    if (c) nm.appendChild(makeEl('div', 'calC', (c.name || c.account || '').toUpperCase()));
    row.append(bar, t, nm);
    return row;
  }
  function openCalendar() {
    calView = 'month';
    calSel = dayOf(new Date()); // always opens on Month, today
    renderCal();
    if ((calCall('calAccess') || {}).read) askNotify();
    openHolo('calendar');
  }
  window.toggleCalendar = () => holoToggle('calendar', openCalendar);
  const askNotify = () => {
    try {
      if (NATIVE && window.Launcher.askNotifications) window.Launcher.askNotifications();
    } catch (e) {}
  }; // reminders off screen are notifications (Android 13+ asks)
  window.calendarAccessChanged = () => {
    if ((calCall('calAccess') || {}).read) askNotify();
    if (holo === 'calendar') renderCal();
  };
  document.getElementById('calAllow').addEventListener('click', () => calSend('calAsk'));
  document.getElementById('calBody').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.m != null) {
      calSel = new Date(calSel.getFullYear(), +b.dataset.m, 1);
      calView = 'month';
    } else if (b.dataset.t) calSel = new Date(+b.dataset.t);
    renderCal();
  });
  document.getElementById('calTabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) {
      calView = b.dataset.v;
      renderCal();
    }
  });
  const calShift = n => {
    calSel =
      calView === 'week'
        ? addDays(calSel, 7 * n)
        : calView === 'month'
          ? new Date(calSel.getFullYear(), calSel.getMonth() + n, 1)
          : new Date(calSel.getFullYear() + n, calSel.getMonth(), 1);
    renderCal();
  };
  document.getElementById('calPrev').addEventListener('click', () => calShift(-1));
  document.getElementById('calNext').addEventListener('click', () => calShift(1));
