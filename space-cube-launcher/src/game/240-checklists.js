  // =========================================================
  //  SLEEP / WAKE-UP CHECKLISTS
  //  Set in Settings (time + items). At that time the checklist window appears:
  //  a ship dashes across and leaves a line, the line opens into a hologram frame.
  //  On the phone, Android also rings a notification at that time (tap = open it here).
  //  Used by other files: RNAMES, ROUTINES, saveRoutines, saveRState, stateFor, dueRoutine, routineCard
  // =========================================================
  const ROUTINE_KEY = 'spaceCubeRoutines.v1',
    RSTATE_KEY = 'spaceCubeRoutineState.v1';
  const RWINDOW = 3 * 3600e3; // a checklist stays "due" for 3 hours after its time
  const RNAMES = { sleep: 'SLEEP SEQUENCE', wake: 'WAKE-UP SEQUENCE' };
  let ROUTINES = {
    sleep: { on: false, time: '23:00', items: ['Phone on the charger', 'Alarm set for tomorrow', 'Lights off'] },
    wake: { on: false, time: '07:00', items: ['Open the curtains', 'Make the bed'] }
  };
  let RSTATE = {}; // kind -> { key: date of that night/morning, done: [i], closed, snooze }
  try {
    const d = JSON.parse(localStorage.getItem(ROUTINE_KEY));
    if (d)
      ['sleep', 'wake'].forEach(k => {
        if (d[k]) ROUTINES[k] = Object.assign(ROUTINES[k], d[k]);
      });
  } catch (e) {}
  try {
    RSTATE = JSON.parse(localStorage.getItem(RSTATE_KEY)) || {};
  } catch (e) {}
  function saveRoutines() {
    try {
      localStorage.setItem(ROUTINE_KEY, JSON.stringify(ROUTINES));
    } catch (e) {}
    if (NATIVE && window.Launcher.setRoutineAlarms) {
      // let Android ring at these times
      const out = {};
      Object.entries(ROUTINES).forEach(([k, r]) => {
        const [h, m] = r.time.split(':').map(Number);
        out[k] = { on: r.on, h, m };
      });
      try {
        window.Launcher.setRoutineAlarms(JSON.stringify(out));
      } catch (e) {}
    }
  }
  function saveRState() {
    try {
      localStorage.setItem(RSTATE_KEY, JSON.stringify(RSTATE));
    } catch (e) {}
  }
  // The most recent moment this checklist's time came round (today's, or yesterday's if today's is still ahead)
  function lastStart(kind, now) {
    const [h, m] = ROUTINES[kind].time.split(':').map(Number);
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    if (d.getTime() > now) d.setDate(d.getDate() - 1);
    return d;
  }
  const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  function stateFor(kind, now) {
    const key = dayKey(lastStart(kind, now));
    if (!RSTATE[kind] || RSTATE[kind].key !== key) RSTATE[kind] = { key, done: [], closed: false, snooze: 0 };
    return RSTATE[kind];
  }
  // Changing a time or switching a checklist on shouldn't fire a time that has already passed
  function settleRoutine(kind) {
    const now = Date.now();
    const st = stateFor(kind, now);
    if (now - lastStart(kind, now).getTime() < RWINDOW) st.closed = true;
    saveRState();
  }
  function dueRoutine(now) {
    let best = null,
      bestT = -1;
    ['sleep', 'wake'].forEach(k => {
      const r = ROUTINES[k];
      if (!r.on || !r.items.length) return;
      const t0 = lastStart(k, now).getTime();
      const st = stateFor(k, now);
      if (now - t0 < RWINDOW && !st.closed && st.snooze <= now && t0 > bestT) {
        best = k;
        bestT = t0;
      }
    });
    return best;
  }
  // the checklist's card in Settings: its time, on or off, its items (add, move up, delete), and a preview
  function routineCard(k, title, note) {
    const r = ROUTINES[k];
    const card = document.createElement('div');
    card.className = 'gCard';
    card.innerHTML = `<div class="gTop"><span class="rcTitle">${title}</span><input type="time" class="rcTime"><button class="chromeBtn rcOn"></button></div>
        <div class="rcNote">${note}: appears at this time every day</div><div class="rcItems"></div>
        <div class="rcAdd"><input class="gName rcNew" placeholder="Add an item" enterkeyhint="done"><button class="chromeBtn rcPlus">+</button></div>
        <div class="rcFoot"><button class="chromeBtn rcPrev">Preview</button></div>`;
    const time = card.querySelector('.rcTime'),
      on = card.querySelector('.rcOn'),
      items = card.querySelector('.rcItems');
    time.value = r.time;
    time.addEventListener('change', () => {
      if (time.value) {
        r.time = time.value;
        settleRoutine(k);
        saveRoutines();
      }
    });
    const paintOn = () => {
      on.textContent = r.on ? 'ON' : 'OFF';
      on.classList.toggle('off', !r.on);
    };
    paintOn();
    on.addEventListener('click', () => {
      r.on = !r.on;
      paintOn();
      if (r.on) settleRoutine(k);
      saveRoutines();
      if (r.on && NATIVE && window.Launcher.askNotifications)
        try {
          window.Launcher.askNotifications();
        } catch (e) {}
    });
    const paintItems = () => {
      items.innerHTML = r.items.length ? '' : '<div class="empty">No items yet</div>';
      r.items.forEach((txt, i) => {
        const row = document.createElement('div');
        row.className = 'rcRow';
        row.innerHTML =
          '<span></span><button class="rcUp" aria-label="Move up">▲</button><button class="gDel" aria-label="Delete">✕</button>';
        row.querySelector('span').textContent = txt;
        const up = row.querySelector('.rcUp');
        up.disabled = i === 0;
        up.addEventListener('click', () => {
          [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]];
          resetDone(k);
          saveRoutines();
          paintItems();
        });
        row.querySelector('.gDel').addEventListener('click', () => {
          r.items.splice(i, 1);
          resetDone(k);
          saveRoutines();
          paintItems();
        });
        items.appendChild(row);
      });
    };
    paintItems();
    const inp = card.querySelector('.rcNew');
    const add = () => {
      const v = inp.value.trim();
      if (!v) return;
      r.items.push(v);
      inp.value = '';
      saveRoutines();
      paintItems();
    };
    card.querySelector('.rcPlus').addEventListener('click', add);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        add();
        inp.blur();
      }
    });
    inp.addEventListener('focus', () =>
      setTimeout(() => inp.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350)
    ); // keep it above the keyboard
    card.querySelector('.rcPrev').addEventListener('click', () => {
      closeCfg();
      setTimeout(() => showRoutine(k, true), 450);
    });
    return card;
  }
  // items moved or deleted: the ticks already made no longer line up, so they go
  function resetDone(k) {
    if (RSTATE[k]) {
      RSTATE[k].done = [];
      saveRState();
    }
  }
