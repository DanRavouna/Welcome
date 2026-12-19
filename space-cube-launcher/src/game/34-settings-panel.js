  // ---- Settings panel ----
  const cfgEl = document.getElementById('cfg'),
    cfgList = document.getElementById('cfgList');
  function renderCfg() {
    cfgList.innerHTML = '';
    [
      ['sleep', 'SLEEP', 'Bedtime checklist'],
      ['wake', 'WAKE-UP', 'Morning checklist']
    ].forEach(([k, title, note]) => {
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
      cfgList.appendChild(card);
    });
    if (NATIVE && window.Launcher.setLiveWallpaper) {
      // live wallpaper (APK 1.3+)
      const wc = document.createElement('div');
      wc.className = 'gCard';
      let on = false;
      try {
        on = window.Launcher.isLiveWallpaperOn();
      } catch (e) {}
      wc.innerHTML = `<div class="gTop"><span class="rcTitle">WALLPAPER</span><button class="chromeBtn" id="lwBtn"></button></div>
        <div class="rcNote">Flying space on your lock screen and behind recent apps. In the preview, tap Set wallpaper, then Home and lock screens.</div>`;
      const btn = wc.querySelector('#lwBtn');
      btn.textContent = on ? 'ACTIVE' : 'SET';
      btn.addEventListener('click', () => {
        try {
          window.Launcher.setLiveWallpaper();
        } catch (e) {}
      });
      cfgList.appendChild(wc);
    }
    if (SKY) {
      // deep sky: how far out to show exoplanets
      const dc = document.createElement('div');
      dc.className = 'gCard';
      dc.innerHTML = `<div class="gTop"><span class="rcTitle">DEEP SKY</span><span class="dsVal" style="margin-left:auto;font-size:12px;opacity:.8"></span></div>
        <div class="rcNote">Stars with known planets are drawn as dots out to this distance, fainter the farther they are. You can lock on and jump to the ones within ${WARP_LY} light-years.</div>
        <input type="range" class="dsRange" min="${WARP_LY}" max="170" step="5" style="width:100%;accent-color:#7dffc6;margin:10px 0 4px">
        <div class="rcNote" style="opacity:.6">Data: NASA Exoplanet Archive, ${SKY.planetCount} nearest planets (${SKY.fetched}). Positions: CDS Sesame.</div>`;
      const rg = dc.querySelector('.dsRange'),
        val = dc.querySelector('.dsVal');
      const paint = () => {
        const n = SYSTEMS.filter(o => o.ly <= deep.limit).reduce((a, o) => a + o.planets.length, 0);
        val.textContent = deep.limit + ' LY · ' + n + ' PLANETS';
      };
      deep.limit = Math.max(deep.limit, WARP_LY);
      rg.value = deep.limit;
      paint();
      rg.addEventListener('input', () => {
        deep.limit = +rg.value;
        paint();
        saveDeep();
      });
      cfgList.appendChild(dc);
    }
    const rc = document.createElement('div');
    rc.className = 'gCard';
    rc.innerHTML = `<div class="gTop"><span class="rcTitle">SCREEN</span><button class="chromeBtn" id="reloadBtn">RELOAD</button></div>
      <div class="rcNote">Fetch the newest version of this screen.</div>`;
    rc.querySelector('#reloadBtn').addEventListener('click', reloadScreen);
    cfgList.appendChild(rc);
    cfgList.appendChild(msgCard());
    cfgList.appendChild(batCard());
    cfgList.appendChild(exitCard());
    const tag = document.createElement('p');
    tag.className = 'setHelp';
    tag.id = 'buildTag';
    tag.style.cssText = 'opacity:.5;font-size:11px;text-align:center;margin-top:18px';
    tag.textContent = 'SCREEN 2026-12-19 · 97';
    try {
      if (NATIVE && window.Launcher.appVersion) tag.textContent += ' · APP ' + window.Launcher.appVersion();
    } catch (e) {}
    if (NATIVE) tag.textContent += location.hostname.endsWith('github.io') ? ' · LIVE' : ' · BUILT-IN';
    try {
      const s = NATIVE && window.Launcher.pageSource ? window.Launcher.pageSource() : '';
      if (s) tag.textContent += s === 'saved' ? ' (SAVED COPY)' : ' (FROM THE WEBSITE)';
    } catch (e) {}
    cfgList.appendChild(tag);
    const dbg = document.createElement('div');
    dbg.className = 'gCard';
    dbg.id = 'dbgCard';
    dbg.style.display = debugOpen ? '' : 'none';
    dbg.innerHTML = `<div class="gTop"><span class="rcTitle">DEBUG</span></div>
      <div class="dbgTabs"><button data-tab="ships" class="on">SHIPS</button><button data-tab="squads">SQUADRONS</button><button data-tab="whale">WHALE</button></div>
      <div class="dbgPane" data-pane="ships">
        <button class="chromeBtn" data-d="ship">1 ship</button><button class="chromeBtn" data-d="ships">5 ships</button>
        <button class="chromeBtn" data-d="jump">All jump</button><button class="chromeBtn" data-d="paths">${showPaths ? 'Hide paths' : 'Show paths'}</button></div>
      <div class="dbgPane" data-pane="squads" hidden>
        <button class="chromeBtn" data-d="sqchase">Chase from behind</button><button class="chromeBtn" data-d="sqhead">Chase head-on</button><button class="chromeBtn" data-d="sqcross">Chase any angle</button><button class="chromeBtn" data-d="sqfly">Formation</button>
        <button class="chromeBtn" data-d="sqend">Jump out</button></div>
      <div class="dbgPane" data-pane="whale" hidden>
        <button class="chromeBtn" data-d="whaleby">Overtakes</button><button class="chromeBtn" data-d="whalehead">Head-on</button>
        <button class="chromeBtn" data-d="whalecross">Far</button><button class="chromeBtn" data-d="whaleout">Leave</button></div>`;
    dbg.querySelectorAll('.dbgTabs button').forEach(tb =>
      tb.addEventListener('click', () => {
        dbg.querySelectorAll('.dbgTabs button').forEach(x => x.classList.toggle('on', x === tb));
        dbg.querySelectorAll('.dbgPane').forEach(pn => {
          pn.hidden = pn.dataset.pane !== tb.dataset.tab;
        });
      })
    );
    dbg.querySelectorAll('.dbgPane button').forEach(b =>
      b.addEventListener('click', () => {
        const d = b.dataset.d;
        closeCfg();
        setTimeout(() => {
          if (d === 'paths') showPaths = !showPaths;
          if (d === 'ship') spawnShip(true);
          if (d === 'ships') for (let i = 0; i < 5; i++) spawnShip(true);
          if (d === 'jump')
            ships.forEach(sh => {
              if (!sh.phase) sh.life = sh.age;
            });
          if (d === 'sqhead') {
            if (squad) squad.t = squad.life;
            setTimeout(() => spawnSquad(true, 'head'), squad ? 50 : 0);
          }
          if (d === 'sqchase' || d === 'sqfly' || d === 'sqcross') {
            if (squad) squad.t = squad.life;
            setTimeout(
              () => spawnSquad(d !== 'sqfly', d === 'sqcross' ? 'cross' : d === 'sqchase' ? 'by' : undefined),
              squad ? 50 : 0
            );
          }
          if (d === 'sqend' && squad) squad.t = squad.life;
          if (d === 'whaleout' && whale && whale.state !== 'out') {
            whale.state = 'out';
            whale.st = 0;
          }
          const route = { whaleby: 'by', whalehead: 'head', whalecross: 'cross' }[d];
          if (route) {
            // replace any current whale right away
            if (whale) {
              shipLayer.remove(whale.g);
              whale.g.traverse(o => {
                if (o.geometry) o.geometry.dispose();
                if (o.material) o.material.dispose();
              });
              whale = null;
            }
            spawnWhale(route);
          }
        }, 350);
      })
    );
    cfgList.appendChild(dbg);
    let taps = [];
    tag.addEventListener('click', () => {
      // 5 quick taps on the version line
      const now = Date.now();
      taps = taps.filter(x => now - x < 4000);
      taps.push(now);
      if (taps.length >= 5) {
        taps = [];
        debugOpen = !debugOpen;
        dbg.style.display = debugOpen ? '' : 'none';
        if (debugOpen) dbg.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
  let debugOpen = false;
  function resetDone(k) {
    if (RSTATE[k]) {
      RSTATE[k].done = [];
      saveRState();
    }
  } // items moved: old ticks no longer line up
  function openCfg() {
    closeEverything();
    renderCfg();
    cfgEl.classList.add('show');
  }
  function closeCfg() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    cfgEl.classList.remove('show');
  }
  document.getElementById('cfgBtn').addEventListener('click', openCfg);
  document.getElementById('cfgDone').addEventListener('click', closeCfg);
  saveRoutines(); // make sure Android has the current times
