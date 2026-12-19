  // =========================================================
  //  RESTARTS (Settings): when Space Cube started from scratch, and why Android ended it before (app 1.12+).
  //  Dan saw a freeze coming back to the home screen; this tells which cause it was instead of guessing.
  // =========================================================
  // freezes that are not restarts, written to the same record: the 3D context lost, or a slow first frame on coming back
  const appNote = (what, ms) => { try { const s = exitSrc(); s && s.appNote && s.appNote(what, Math.round(ms || 0)); } catch (e) {} };
  renderer.domElement.addEventListener('webglcontextlost', () => appNote('gl-lost', 0));
  const exitSrc = () => (window.Launcher && window.Launcher.appExits) ? window.Launcher : (window.__exitSource || null);
  // Android's reason codes (developer.android.com, ApplicationExitInfo), in plain words
  const EXIT_WHY = { 0: 'reason not known', 1: 'it closed itself', 2: 'stopped by Android (a signal; on some phones this is how running out of memory shows)',
    3: 'Android needed the memory', 4: 'it crashed', 5: 'it crashed (native code)', 6: 'it stopped responding', 7: 'it failed to start',
    8: 'a permission changed', 9: 'it used too much of the phone', 10: 'stopped on request', 11: 'stopped by you', 12: 'a part it needs ended',
    13: 'other', 14: 'frozen by Android', 15: 'its state changed', 16: 'the app was updated', 17: 'over its memory limit', 18: 'Android saw something unusual' };
  const EXIT_OWN = { start: 'started from scratch', 'renderer-crash': 'the screen\'s drawing part crashed: rebuilt', 'renderer-killed': 'Android ended the screen\'s drawing part: rebuilt',
    'gl-lost': 'the 3D picture was lost by the phone', 'slow-resume': 'slow coming back' };
  const exitWhen = t => { const d = new Date(t); return d.getDate() + ' ' + CAL_MN[d.getMonth()].slice(0, 3) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function exitCard() {
    const card = document.createElement('div'); card.className = 'gCard'; card.id = 'exitCard';
    card.innerHTML = '<div class="gTop"><span class="rcTitle">RESTARTS</span></div>';
    const note = t => card.appendChild(calEl('div', 'rcNote', t));
    const src = exitSrc();
    if (!src) { note(NATIVE ? 'Update the Space Cube app (1.12 or newer) to see when and why it restarted.' : 'When and why Space Cube restarted shows here on the phone.'); return card; }
    let d = null; try { d = JSON.parse(src.appExits()); } catch (e) {}
    const rows = [...((d && d.own) || []).map(o => ({ t: o.t, text: (EXIT_OWN[o.what] || String(o.what)) + (o.ms ? ': ' + (o.ms / 1000).toFixed(1) + ' s' : '') })),
                  ...((d && d.exits) || []).map(o => ({ t: o.t, text: 'ended: ' + (EXIT_WHY[o.reason] || 'reason ' + o.reason) }))]
      .filter(r => r.t > 0).sort((a, b) => b.t - a.t).slice(0, 8);
    note('After a freeze, look here (newest on top): a start from scratch, and why Android ended Space Cube just before it; or a slow return. Nothing new after a freeze means it was neither.');
    if (!rows.length) note('Nothing recorded yet.');
    rows.forEach(r => { const row = calEl('div', 'exitRow'); row.appendChild(calEl('b', '', exitWhen(r.t))); row.appendChild(calEl('span', '', r.text)); card.appendChild(row); });
    return card;
  }
  function batCard() {
    const card = document.createElement('div'); card.className = 'gCard'; card.id = 'batCard';
    const paint = () => {
      if (!document.body.contains(card) && card.dataset.painted) { clearInterval(card._iv); return; }
      card.dataset.painted = 1;
      const src = batSrc(), st = batSync();
      const top = (btn) => `<div class="gTop"><span class="rcTitle">BATTERY TEST</span>${btn ? `<button class="chromeBtn" id="batBtn">${btn}</button>` : ''}</div>`;
      if (!src || !st) { card.innerHTML = top('') + `<div class="rcNote">${NATIVE ? 'Update the Space Cube app (1.6 or newer) to run the battery test.' : 'The battery test runs on the phone.'}</div>`; return; }
      if (st.running) {
        const now = batCall('batNow') || {}, S = st.samples || [], first = S[0] || now;
        const withC = S.filter(s => s.charge > 0 && !s.plugged), c2 = withC[withC.length - 1], c1 = withC[withC.length - 2];
        const draw = c1 && c2 && c2.t > c1.t ? (c1.charge - c2.charge) / 1000 / ((c2.t - c1.t) / 3.6e6) : null;
        const m = batFrames[Math.floor(Date.now() / 60000) - 1] || batFrames[Math.floor(Date.now() / 60000)];
        const el = Date.now() - st.start;
        card.innerHTML = top('Stop') + `<div class="batRec"><i></i>RECORDING · ${Math.floor(el / 3.6e6)}:${String(Math.floor(el / 60000) % 60).padStart(2, '0')}</div>
          <div class="batLive">
            <div><div class="batK">BATTERY</div><div class="batV">${now.level != null ? Math.round(now.level) : '—'}<small>%</small></div></div>
            <div><div class="batK">SINCE START</div><div class="batV">${now.level != null && first.level != null ? (Math.round(now.level - first.level) || 0) : '—'}<small>%</small></div></div>
            <div><div class="batK">DRAW LATELY</div><div class="batV">${draw != null && draw > 0 ? Math.round(draw) : '—'}<small>mA</small></div></div>
            <div><div class="batK">FRAME WORK</div><div class="batV">${m ? (m[1] / m[0]).toFixed(1) : '—'}<small>ms</small></div></div>
          </div>
          <div class="rcNote">${now.plugged ? 'Plugged in: charging time is left out of the results.' : 'Unplugged.'} A reading every minute while Space Cube is on screen, every 5 minutes otherwise.</div>`;
        card.querySelector('#batBtn').addEventListener('click', () => { batSave(); try { src.batStop(); } catch (e) {} batRec = false; paint(); });
        return;
      }
      const S = st.samples || [];
      if (st.stop && S.length > 1) {
        const r = batSummary(st, batFrames), f = v => v == null ? '—' : v;
        const day = new Date(r.start).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
        card.innerHTML = top('Start again') + `<div class="rcNote">${day}, ${fmtClock(r.start)} to ${fmtClock(r.end)} · ${fmtH((r.end - r.start) / 3.6e6)} · ${Math.round(r.from)}% → ${Math.round(r.to)}%${r.plugged > 0.05 ? ' · ' + fmtH(r.plugged) + ' plugged in, left out' : ''}</div>
          <div class="batSum">
            <span></span><span class="batH">ON SCREEN</span><span class="batH">OFF SCREEN</span>
            <span class="batR">Time</span><span class="batN on">${fmtH(r.on.hours)}</span><span class="batN">${fmtH(r.off.hours)}</span>
            <span class="batR">Drain per hour</span><span class="batN on">${f(r.on.perHour != null ? r.on.perHour.toFixed(1) + '%' : null)}</span><span class="batN">${f(r.off.perHour != null ? r.off.perHour.toFixed(1) + '%' : null)}</span>
            <span class="batR">Average draw</span><span class="batN on">${f(r.on.mA != null ? Math.round(r.on.mA) + ' mA' : null)}</span><span class="batN">${f(r.off.mA != null ? Math.round(r.off.mA) + ' mA' : null)}</span>
            <span class="batR">Frame work</span><span class="batN on">${f(r.work != null ? r.work.toFixed(1) + ' ms' : null)}</span><span class="batN">—</span>
            <span class="batR">Worst frame</span><span class="batN on">${f(r.worst != null ? Math.round(r.worst) + ' ms' : null)}</span><span class="batN">—</span>
            <span class="batR">Frames a second</span><span class="batN on">${f(r.fps != null ? Math.round(r.fps) : null)}</span><span class="batN">—</span>
          </div>
          <div class="batChart">${batGraph(st, batFrames)}</div>
          <div class="batLegend"><span><i style="background:rgba(95,227,242,.25)"></i>Space Cube on screen</span><span><i style="background:#a6ffd9"></i>Battery %</span><span><i style="background:#ffb36b"></i>Work per frame</span></div>
          <div class="rcNote">${S.some(s => s.charge > 0) ? '' : 'This phone does not report its charge counter, so there is no draw in mA. '}Short tests are rough: the battery level moves in whole percents.</div>`;
      } else card.innerHTML = top('Start') + `<div class="rcNote">Records the battery and the screen's own work until you stop it, so you can see what Space Cube costs. Leave the phone unplugged and use it as usual.</div>`;
      card.querySelector('#batBtn').addEventListener('click', () => { try { src.batStart(); } catch (e) {} batFrames = {}; batSync(); batDirty = true; batSave(); paint(); });
    };
    paint();
    card._iv = setInterval(() => { if (!document.body.contains(card)) { clearInterval(card._iv); return; } if (batRec) paint(); }, 5000);
    return card;
  }

