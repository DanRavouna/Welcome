  // ---- search: by name, through everything the calendars hold; coming up first, then the past ----
  //  Used by other files: nothing
  function calRunSearch() {
    const q = document.getElementById('calQ').value.trim(),
      box = document.getElementById('calResults'),
      hits = document.getElementById('calHits');
    box.textContent = '';
    hits.textContent = '';
    if (!q) {
      box.appendChild(makeEl('p', 'calMsg', 'Type a name to find events.'));
      holoRefit();
      return;
    }
    const now = Date.now(),
      all = calCall('calSearch', q) || [];
    const up = all.filter(e => e.end >= now).sort((a, b) => a.begin - b.begin),
      past = all.filter(e => e.end < now).sort((a, b) => b.begin - a.begin);
    const list = up.concat(past).slice(0, 100),
      names = calNames();
    hits.textContent = all.length + ' FOUND';
    if (!list.length) box.appendChild(makeEl('p', 'calMsg', 'No event with that name.'));
    list.forEach(e => {
      const d = calDayOf(e),
        b = makeEl('button', 'calEv');
      b.dataset.t = d.getTime();
      const when =
        CAL_WD[d.getDay()] +
        ' ' +
        d.getDate() +
        ' ' +
        CAL_MN[d.getMonth()].slice(0, 3) +
        '\n' +
        d.getFullYear() +
        ' · ' +
        (e.allDay ? 'ALL DAY' : hm(e.begin)) +
        (e.repeats ? ' · REPEATS' : '');
      const row = eventRow(e, when, 'calWhen', names);
      [...row.childNodes].forEach(n => b.appendChild(n));
      box.appendChild(b);
    });
    holoRefit();
  }
  document.getElementById('calSearchBtn').addEventListener('click', () => {
    calShow('calSearch');
    calRunSearch();
  });
  document.getElementById('calQ').addEventListener('input', calRunSearch);
  document.getElementById('calBack').addEventListener('click', () => calShow('calMain'));
  document.getElementById('calResults').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    calSel = new Date(+b.dataset.t);
    calView = 'month';
    renderCal();
  });
  // ---- adding an event ----
  let calAllDay = false, // the form's ALL DAY switch
    calPickId = null; // the calendar the new event goes into
  function calPaintAllDay() {
    const t = document.getElementById('calAllDay');
    t.textContent = calAllDay ? 'ON' : 'OFF';
    document.getElementById('calTimes').hidden = calAllDay;
    holoRefit();
  }
  function calOpenAdd() {
    const d = calSel,
      now = new Date();
    document.getElementById('calAddDay').textContent =
      CAL_WD[d.getDay()] + ' ' + d.getDate() + ' ' + CAL_MN[d.getMonth()].slice(0, 3);
    document.getElementById('calTitle').value = '';
    document.getElementById('calDate').value = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    const h = Math.min(22, now.getHours() + 1);
    document.getElementById('calStart').value = two(h) + ':00';
    document.getElementById('calEnd').value = two(h + 1) + ':00';
    calAllDay = false;
    document.getElementById('calAddMsg').textContent = '';
    const pick = document.getElementById('calPick');
    pick.textContent = '';
    const cals = (calCall('calCalendars') || []).filter(c => c.write);
    let last = null;
    try {
      last = (JSON.parse(localStorage.getItem(CAL_KEY)) || {}).lastCal;
    } catch (e) {}
    calPickId = cals.some(c => c.id === last) ? last : cals.length ? cals[0].id : null;
    if (!cals.length) pick.appendChild(makeEl('p', 'calMsg', 'No calendar on this phone takes new events.'));
    cals.forEach(c => {
      const b = makeEl('button', c.id === calPickId ? 'on' : '');
      b.type = 'button';
      b.dataset.id = c.id;
      b.append(dot('', c.color), document.createTextNode((c.name || c.account || 'Calendar').toUpperCase()));
      pick.appendChild(b);
    });
    calPaintAllDay();
    calShow('calAdd');
  }
  document.getElementById('calAddBtn').addEventListener('click', calOpenAdd);
  document.getElementById('calCancel').addEventListener('click', () => calShow('calMain'));
  document.getElementById('calAllDay').addEventListener('click', () => {
    calAllDay = !calAllDay;
    calPaintAllDay();
  });
  document.getElementById('calPick').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    calPickId = +b.dataset.id;
    [...document.getElementById('calPick').children].forEach(x => x.classList.toggle('on', x === b));
  });
  document.getElementById('calSave').addEventListener('click', () => {
    const msg = document.getElementById('calAddMsg'),
      title = document.getElementById('calTitle').value.trim();
    const [Y, M, D] = (document.getElementById('calDate').value || '').split('-').map(Number);
    if (!title) {
      msg.textContent = 'Give the event a name.';
      holoRefit();
      return;
    }
    if (!Y) {
      msg.textContent = 'Choose a day.';
      holoRefit();
      return;
    }
    if (calPickId == null) {
      msg.textContent = 'No calendar to add it to.';
      holoRefit();
      return;
    }
    let begin, end;
    if (calAllDay) {
      begin = Date.UTC(Y, M - 1, D);
      end = Date.UTC(Y, M - 1, D + 1);
    } // the calendar store's rule for all-day events
    else {
      const [sh, sm] = document.getElementById('calStart').value.split(':').map(Number),
        [eh, em] = document.getElementById('calEnd').value.split(':').map(Number);
      begin = new Date(Y, M - 1, D, sh || 0, sm || 0).getTime();
      end = new Date(Y, M - 1, D, eh || 0, em || 0).getTime();
      if (!(end > begin)) {
        msg.textContent = 'The end must be after the start.';
        holoRefit();
        return;
      }
    }
    const id = Number(calSend('calAdd', calPickId, title, begin, end, calAllDay)); // the new event's id, or not a number
    if (!(id >= 0)) {
      msg.textContent = 'The event could not be added. Check that Space Cube may change your calendars.';
      holoRefit();
      return;
    }
    try {
      localStorage.setItem(CAL_KEY, JSON.stringify({ lastCal: calPickId }));
    } catch (e) {}
    calSel = new Date(Y, M - 1, D);
    renderCal();
  });
  // ---- event reminders: the phone buzzes and the event is drawn in, like the wake-up checklist ----
  const pendingReminders = []; // every reminder that has come and not been shown yet, in order
  let remRetry = 0,
    remShowing = ''; // remShowing: the reminder in the window (id:begin:kind)
  const REM_WHEN = { '30': 'IN 30 MIN', '10': 'IN 10 MIN', '0': 'STARTING NOW', day: 'TODAY · ALL DAY' };
  window.showEventReminder = (id, begin, kind) => {
    if (!REM_WHEN[kind]) return;
    const e = calCall('calEvent', id, begin);
    if (!e) return;
    const k = e.id + ':' + e.begin + ':' + kind;
    if (
      !(holo === 'reminder' && remShowing === k) &&
      !pendingReminders.some(r => r.e.id + ':' + r.e.begin + ':' + r.kind === k)
    )
      pendingReminders.push({ e, kind });
    window.tryEventReminder();
  };
  window.tryEventReminder = () => {
    // -> true if one is being shown (or the window is making room for it)
    if (!pendingReminders.length) return false;
    if (holoBusy) return true;
    if (holo === 'calendar') {
      holoShow(window.tryEventReminder); // the calendar closes, then the reminder comes
      return true;
    }
    if (holo === 'reminder') return false; // the one showing stays until GOT IT; the next follows when it closes
    if (routineBlocked()) {
      // a checklist, Settings, the arrival...: it waits, trying again every second
      if (!remRetry)
        remRetry = setTimeout(() => {
          remRetry = 0;
          window.tryEventReminder();
        }, 1000);
      return false;
    }
    const { e, kind } = pendingReminders.shift();
    remShowing = e.id + ':' + e.begin + ':' + kind;
    document.getElementById('remWhen').textContent = REM_WHEN[kind];
    document.getElementById('remAt').textContent = e.allDay ? 'ALL DAY' : hm(e.begin);
    document.getElementById('remTitle').textContent = e.title || '(no title)';
    const meta = document.getElementById('remMeta');
    meta.textContent = '';
    const c = calNames().get(e.cal),
      d = calDayOf(e);
    meta.append(
      dot('', e.color),
      document.createTextNode(
        [
          ((c && (c.name || c.account)) || '').toUpperCase(),
          CAL_WD[d.getDay()] + ' ' + d.getDate() + ' ' + CAL_MN[d.getMonth()].slice(0, 3),
          e.allDay ? '' : hm(e.begin) + '–' + hm(e.end)
        ]
          .filter(Boolean)
          .join(' · ')
      )
    );
    document.getElementById('remOpen').dataset.t = d.getTime();
    [0, 320, 640].forEach(t =>
      setTimeout(() => {
        try {
          window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(180);
        } catch (x) {}
      }, t)
    );
    openHolo('reminder');
    return true;
  };
  document.getElementById('remOk').addEventListener('click', () => closeHolo());
  document.getElementById('remOpen').addEventListener('click', () => {
    calSel = new Date(+document.getElementById('remOpen').dataset.t);
    calView = 'month';
    holoShow(() => {
      renderCal();
      openHolo('calendar');
    });
  });
  window.__calDebug = () => ({
    holo,
    busy: holoBusy,
    view: calView,
    sel: dKey(calSel),
    part: calPart,
    label: document.getElementById('calLabel').textContent,
    pending: pendingReminders.length,
    frame: (() => {
      const b = rFrame.getBoundingClientRect();
      return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)];
    })()
  });
