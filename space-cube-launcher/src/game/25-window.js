  // ---- THE WINDOW: one hologram window for the checklists, the calendar, event reminders, messages and the weather ----
  //  It opens from the ship's line (full width, then splitting and narrowing into place), fits what it shows,
  //  and folds back into a line that leaves with sparks. Only one thing at a time: what comes while it is busy waits.
  const rWrap = document.getElementById('rWrap'),
    rLine = document.getElementById('rLine'),
    rFrame = document.getElementById('rFrame');
  const rInner = document.getElementById('rInner'),
    rList = document.getElementById('rList'),
    rDone = document.getElementById('rDone');
  const HOLO_PART = { routine: 'rRoutine', calendar: 'rCal', reminder: 'rRemind', messages: 'rMsg', weather: 'rWx' };
  let holo = null,
    holoBusy = false,
    holoNext = null; // what the window shows; opening or closing; what to open once it has closed
  let routineOpen = null,
    pendingRoutine = null; // routineOpen: which checklist the window shows
  var dash = null; // the ship crossing the screen
  function routineBlocked() {
    return (
      paused ||
      holoBusy ||
      holo ||
      document.body.classList.contains('arriving') ||
      arrivalT < 1 ||
      cfgEl.classList.contains('show') ||
      settingsEl.classList.contains('show') ||
      opening
    );
  }
  function checkRoutines() {
    if (window.tryEventReminder && window.tryEventReminder()) return;
    if (pendingRoutine && !routineBlocked()) {
      const k = pendingRoutine;
      pendingRoutine = null;
      showRoutine(k, true);
      return;
    }
    if (routineBlocked()) return;
    const k = dueRoutine(Date.now());
    if (k) showRoutine(k);
  }
  setInterval(checkRoutines, 15000);
  setTimeout(checkRoutines, 2500);
  // where the window sits for its content: centred a little above the middle, never over the clock
  //  (it never goes over the console: a long list inside it scrolls instead, so its buttons always show)
  const HOLO_SCROLL = ['calEvents', 'calResults', 'msgThread'];
  function holoPlace() {
    // below the clock, and below where the music tray comes to rest (it may still be folding up as the window opens)
    const clockB = Math.max(
      document.getElementById('clock').getBoundingClientRect().bottom,
      window.__musRestBottom ? window.__musRestBottom() : 0
    );
    const room = Math.max(160, innerHeight - consoleEl.offsetHeight - kbdLift() - clockB - 28); // (above the console, and the keyboard when it is up)
    HOLO_SCROLL.forEach(id => {
      document.getElementById(id).style.maxHeight = '';
    });
    let need = rInner.offsetHeight + 4;
    if (need > room) {
      // too tall: the visible list gives up the difference
      const list = HOLO_SCROLL.map(id => document.getElementById(id)).find(e => e.offsetParent);
      if (list) {
        list.style.maxHeight = Math.max(60, list.offsetHeight - (need - room)) + 'px';
        need = rInner.offsetHeight + 4;
      }
    }
    const H = Math.min(room, need);
    const Y = Math.max(H / 2 + clockB + 14, Math.min(innerHeight * 0.46, clockB + 14 + room - H / 2));
    return { H, Y };
  }
  function openHolo(who) {
    holo = who;
    holoBusy = true;
    if (window.musClose) window.musClose(); // one at a time: the music tray folds all the way up, edge included (Dan)
    document.body.classList.add('routine');
    closeEverything();
    Object.entries(HOLO_PART).forEach(([k, id]) => {
      document.getElementById(id).hidden = k !== who;
    });
    rWrap.classList.add('live');
    const { H, Y } = holoPlace();
    rLine.className = '';
    rLine.style.top = Y + 'px';
    rLine.style.width = '0px';
    rFrame.style.transition = 'none';
    rFrame.className = '';
    rFrame.style.top = Y - 2 + 'px';
    rFrame.style.height = '0px';
    void rFrame.offsetWidth;
    rFrame.style.transition = '';
    // 1) a ship dashes across, the line trails behind it
    startDash(Y, () => {
      // 2) the line becomes the frame at the line's full width, then splits and narrows (the closing, in reverse)
      rFrame.style.transition = 'none';
      rFrame.className = 'on collapse';
      void rFrame.offsetWidth;
      rFrame.style.transition = '';
      rLine.classList.remove('on');
      requestAnimationFrame(() => {
        rFrame.classList.remove('collapse');
        rFrame.style.top = Y - H / 2 - 2 + 'px';
        rFrame.style.height = H + 'px';
      });
      // 3) the hologram comes on
      setTimeout(() => {
        rFrame.classList.add('ready');
        holoBusy = false;
      }, 520);
    });
  }
  // what shows in the window, one thing at a time:
  //  holoShow(open)          something else is showing: it closes the way it closes, then open() runs; nothing is: open() runs now
  //  holoToggle(who, open)   a tap that opens a part of the window and closes it again (the clock's calendar and weather, the message badge)
  function holoShow(open) {
    if (holoBusy) return;
    if (holo) {
      holoNext = open;
      closeWindow();
    } else open();
  }
  function holoToggle(who, open) {
    if (holoBusy) return;
    if (holo === who) closeHolo();
    else holoShow(open);
  }
  // the content changed size while open: the frame follows
  function holoRefit() {
    if (!holo || holoBusy) return;
    const { H, Y } = holoPlace();
    rFrame.style.top = Y - H / 2 - 2 + 'px';
    rFrame.style.height = H + 'px';
  }
  function closeHolo() {
    if (!holo || holoBusy) return;
    if (rWrap.contains(kbdTarget)) showKbd(false);
    holoBusy = true;
    rFrame.classList.remove('ready'); // text fades...
    setTimeout(() => {
      // ...top and bottom edges close in and meet in one line...
      const mid = parseFloat(rFrame.style.top) + parseFloat(rFrame.style.height) / 2;
      rFrame.style.top = mid - 2 + 2 + 'px';
      rFrame.style.height = '0px';
      rFrame.classList.add('collapse'); // (and stretch to full width, like the ship's line)
      setTimeout(() => {
        rFrame.classList.add('exit'); // ...which leaves the screen left to right, fading a little
        let finished = false;
        // a few tiny sparks shed from the tail end of the line as it goes
        const sparkY = parseFloat(rFrame.style.top) + 2;
        let lastSpark = 0;
        const shed = now => {
          if (finished) return;
          const x = rFrame.getBoundingClientRect().left;
          if (x < innerWidth - 4 && now - lastSpark > 28) {
            lastSpark = now;
            const sp = document.createElement('i');
            sp.className = 'rSpark';
            sp.style.left = x + Math.random() * 14 + 'px';
            sp.style.top = sparkY + (Math.random() - 0.5) * 3 + 'px';
            sp.style.setProperty('--dx', -6 - Math.random() * 14 + 'px'); // drift back along the trail...
            sp.style.setProperty('--dy', (Math.random() - 0.5) * 12 + 'px'); // ...and a touch up or down
            sp.style.setProperty('--life', 420 + Math.random() * 300 + 'ms');
            sp.addEventListener('animationend', () => sp.remove());
            rWrap.appendChild(sp);
          }
          requestAnimationFrame(shed);
        };
        requestAnimationFrame(shed);
        const finish = () => {
          if (finished) return;
          finished = true;
          rFrame.removeEventListener('transitionend', onEnd);
          rFrame.style.transition = 'none';
          rFrame.className = '';
          void rFrame.offsetWidth;
          rFrame.style.transition = ''; // reset instantly, unseen (no ghost sliding back)
          rLine.className = '';
          rWrap.classList.remove('live');
          document.body.classList.remove('routine');
          holo = null;
          routineOpen = null;
          holoBusy = false;
          const next = holoNext;
          holoNext = null;
          if (next) next();
          else checkRoutines(); // a reminder or a checklist that came due meanwhile
        };
        const onEnd = e => {
          if (e.target === rFrame && e.propertyName === 'left' && rFrame.getBoundingClientRect().left >= innerWidth - 2)
            finish();
        }; // only once the line is really off screen
        rFrame.addEventListener('transitionend', onEnd);
        setTimeout(finish, 1500); // safety net
      }, 500);
    }, 250);
  }
  // whatever the window shows, closed the way that thing closes (a checklist also records that it was closed)
  function closeWindow() {
    if (holo === 'routine') closeRoutine();
    else closeHolo();
  }

  function renderRoutine(kind) {
    const r = ROUTINES[kind],
      st = stateFor(kind, Date.now());
    document.getElementById('rTitle').textContent = RNAMES[kind];
    document.getElementById('rTime').textContent = r.time;
    rList.innerHTML = '';
    r.items.forEach((txt, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.className = 'rItem' + (st.done.includes(i) ? ' done' : '');
      b.innerHTML = '<i class="rBox"></i><span></span>';
      b.querySelector('span').textContent = txt;
      b.addEventListener('click', () => {
        const at = st.done.indexOf(i);
        if (at >= 0) st.done.splice(at, 1);
        else st.done.push(i);
        b.classList.toggle('done', at < 0);
        saveRState();
        try {
          window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(12);
        } catch (e) {}
        if (r.items.every((_, j) => st.done.includes(j))) {
          // all done: say so, then fold away
          rDone.classList.add('show');
          st.closed = true;
          saveRState();
          setTimeout(() => closeRoutine(), 900);
        }
      });
      li.appendChild(b);
      rList.appendChild(li);
    });
    rDone.classList.remove('show');
  }
  function showRoutine(kind, force) {
    if (!ROUTINES[kind]) return;
    if (routineBlocked()) {
      if (force) pendingRoutine = kind;
      return;
    }
    const st = stateFor(kind, Date.now());
    if (force) {
      st.closed = false;
      st.snooze = 0;
      saveRState();
    }
    routineOpen = kind;
    renderRoutine(kind);
    openHolo('routine');
  }
  function closeRoutine(snoozeMin) {
    if (holo !== 'routine' || holoBusy) return;
    const st = stateFor(routineOpen, Date.now());
    if (snoozeMin) st.snooze = Date.now() + snoozeMin * 60e3;
    else st.closed = true;
    saveRState();
    closeHolo();
  }
  window.showRoutine = kind => showRoutine(kind, true);
  document.getElementById('rClose').addEventListener('click', () => closeRoutine());
  document.getElementById('rSnooze').addEventListener('click', () => closeRoutine(10));
