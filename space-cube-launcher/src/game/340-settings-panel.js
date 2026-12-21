  // ---- Settings panel ----
  //  Used by other files: cfgEl, closeCfg
  const cfgEl = document.getElementById('cfg'),
    cfgList = document.getElementById('cfgList');
  // Settings: its cards, in order. A section with a card of its own builds it there (routineCard in 240-checklists,
  // deepSkyCard in 190-deep-sky, msgCard, batCard, exitCard); the others are built below.
  function renderCfg() {
    cfgList.innerHTML = '';
    [
      ['sleep', 'SLEEP', 'Bedtime checklist'],
      ['wake', 'WAKE-UP', 'Morning checklist']
    ].forEach(([k, title, note]) => cfgList.appendChild(routineCard(k, title, note)));
    if (NATIVE && window.Launcher.setLiveWallpaper) cfgList.appendChild(wallpaperCard()); // (APK 1.3+)
    if (SKY) cfgList.appendChild(deepSkyCard());
    cfgList.appendChild(screenCard());
    cfgList.appendChild(msgCard());
    cfgList.appendChild(batCard());
    cfgList.appendChild(exitCard());
    const tag = versionLine();
    cfgList.appendChild(tag);
    const dbg = debugCard();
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
  // the live wallpaper: whether it is on, and a button that opens Android's preview to set it
  function wallpaperCard() {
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
    return wc;
  }
  // the screen: RELOAD fetches the newest version of this page
  function screenCard() {
    const rc = document.createElement('div');
    rc.className = 'gCard';
    rc.innerHTML = `<div class="gTop"><span class="rcTitle">SCREEN</span><button class="chromeBtn" id="reloadBtn">RELOAD</button></div>
      <div class="rcNote">Fetch the newest version of this screen.</div>`;
    rc.querySelector('#reloadBtn').addEventListener('click', reloadScreen);
    return rc;
  }
  // the version line at the bottom: the build tag (bump it with every change), the app's version, where the page came from
  function versionLine() {
    const tag = document.createElement('p');
    tag.className = 'setHelp';
    tag.id = 'buildTag';
    tag.style.cssText = 'opacity:.5;font-size:11px;text-align:center;margin-top:18px';
    tag.textContent = 'SCREEN 2026-12-21 · 100';
    try {
      if (NATIVE && window.Launcher.appVersion) tag.textContent += ' · APP ' + window.Launcher.appVersion();
    } catch (e) {}
    if (NATIVE) tag.textContent += location.hostname.endsWith('github.io') ? ' · LIVE' : ' · BUILT-IN';
    try {
      const s = NATIVE && window.Launcher.pageSource ? window.Launcher.pageSource() : '';
      if (s) tag.textContent += s === 'saved' ? ' (SAVED COPY)' : ' (FROM THE WEBSITE)';
    } catch (e) {}
    return tag;
  }
  let debugOpen = false;
  // the debug card (5 quick taps on the version line open it): ships, squadrons and whales on demand, the ships' paths
  function debugCard() {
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
          if (d === 'paths') togglePaths();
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
            if (whale) dropWhale();
            spawnWhale(route);
          }
        }, 350);
      })
    );
    return dbg;
  }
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
