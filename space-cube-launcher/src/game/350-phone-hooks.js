  // =========================================================
  //  PHONE HOOKS (called by the Android app)
  // =========================================================
  function closeEverything() {
    driveRelease();
    if (window.musClose) window.musClose();
    if (window.SpaceMap && window.SpaceMap.isOpen) window.SpaceMap.close();
    if (typeof cfgEl !== 'undefined' && cfgEl.classList.contains('show')) closeCfg();
    picker.classList.remove('show');
    if (settingsEl.classList.contains('show')) closeSettings();
    showKbd(false);
    if (searchInput.value) {
      searchInput.value = '';
      runSearch();
    }
    leaveGroup();
    selected = null;
  }
  // Back: close the top-most thing that's open, one step at a time
  window.handleBack = () => {
    if (window.SpaceMap && window.SpaceMap.isOpen) {
      window.SpaceMap.back();
      return true;
    }
    if (navLock) {
      cancelLock();
      return true;
    }
    if (holo) {
      closeWindow();
      return true;
    }
    if (window.__musDebug && window.__musDebug().open) {
      window.musClose();
      return true;
    }
    if (cfgEl.classList.contains('show')) {
      closeCfg();
      return true;
    }
    if (picker.classList.contains('show')) {
      picker.classList.remove('show');
      return true;
    }
    if (settingsEl.classList.contains('show')) {
      closeSettings();
      return true;
    }
    if (kbdOpen) {
      showKbd(false);
      return true;
    }
    if (searchInput.value) {
      searchInput.value = '';
      runSearch();
      return true;
    }
    if (openGroupIdx >= 0) {
      leaveGroup();
      return true;
    }
    if (homeView === 'groups') {
      setHomeView('recent');
      return true;
    }
    if (selected) {
      selected = null;
      return true;
    }
    return false;
  };
  // Home pressed while already home: back to the groups
  window.goHome = () => {
    closeEverything();
    appsVisible = true;
    setHomeView('recent');
  };
  // Another app is in front: stop drawing (saves battery). Back home: start again.
  window.setInsets = (top, bottom) => {
    INSETS.top = top || 0;
    INSETS.bottom = bottom || 0;
    document.documentElement.style.setProperty('--inset-top', INSETS.top + 'px');
    document.documentElement.style.setProperty('--inset-bottom', INSETS.bottom + 'px');
    layout();
    resultItems.forEach((it, i) => resultSpot(i, it.targetBase));
    placeConsole();
  };
  if (window.__pendingInsets) window.setInsets(...window.__pendingInsets);
  // Unlock: the Android app calls this when the phone is unlocked (newer app builds).
  // Screen turned off: get the fly-in's starting pose ready NOW (empty space, everything tucked away)
  // and draw it, so the first thing you see after unlocking is the start of the fly-in, not the old screen.
  window.onScreenOff = () => {
    driveRelease();
    closeEverything();
    arrivalT = 0;
    arrivalHeld = true;
    document.body.classList.add('arriving');
    drawOneFrame();
    // hand the app an exact picture of this frame, so its cover matches the live screen pixel for pixel
    // (read right after drawing, in the same task, while the frame is still in the canvas)
    try {
      if (window.Launcher && window.Launcher.setCover)
        window.Launcher.setCover(renderer.domElement.toDataURL('image/jpeg', 0.9));
    } catch (e) {}
  };
  // Unlocked (or back on screen after it was prepared): release the fly-in.
  function releaseArrival() {
    if (!arrivalHeld) return;
    arrivalHeld = false;
    prev = performance.now();
    requestCoverHide();
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('arriving')));
  }
  window.onUnlock = () => {
    if (arrivalHeld) releaseArrival();
    else playArrival();
  };
  let pausedAt = 0;
  window.setPaused = p => {
    if (!p && paused) resumeAt = performance.now(); // back on screen: how long until the first frame (Settings > Restarts)
    if (!p) {
      try {
        syncPhoneRecents();
        updateEmptyHint();
        msgBadge();
        window.onMusicChanged && window.onMusicChanged();
        wxRefresh();
      } catch (e) {}
    }
    if (p) {
      pausedAt = Date.now();
      driveRelease();
    } else if (arrivalHeld)
      releaseArrival(); // came back after the screen was off
    // older app builds have no screen/unlock signals: treat "back after 20 s or more away" as an unlock
    else if (!window.__hasUnlockHook && pausedAt && Date.now() - pausedAt > 20000) playArrival();
    if (p === paused) return;
    paused = p;
    if (!p) {
      prev = performance.now();
      requestAnimationFrame(tick);
      setTimeout(checkRoutines, 900);
    }
  };
  // An app was installed, removed or updated
  window.onAppsChanged = () => {
    if (!NATIVE) return;
    saveGroups(); // keep the current arrangement...
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(STORE_KEY));
    } catch (e) {}
    loadNativeApps();
    const d = stored ? reconcile(stored) : autoSortNative(); // ...then match it to the new app list
    GROUPS = d.groups;
    UNSORTED = d.unsorted;
    FAVS = d.favs;
    if (openGroupIdx >= 0) leaveGroup();
    rebuildCubes();
    renderEggs();
    resultCache.forEach(disposeItem);
    resultCache.clear();
    resultItems = [];
    if (searchInput.value) runSearch();
  };
  tick();

  let lastW = innerWidth,
    lastH = innerHeight;
  function fitViewport() {
    // ignore height-only shrinks while typing (that's the keyboard), so cubes don't jump
    if (searchFocused && innerWidth === lastW && innerHeight < lastH) {
      placeConsole();
      return;
    }
    lastW = innerWidth;
    lastH = innerHeight;
    renderer.setSize(innerWidth, innerHeight);
    layout();
    resultItems.forEach((it, i) => resultSpot(i, it.targetBase));
    placeConsole();
  }
  addEventListener('resize', fitViewport);
