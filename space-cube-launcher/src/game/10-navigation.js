  // =========================================================
  //  NAVIGATION: home (groups) <-> inside a group (apps)
  // =========================================================
  let openGroupIdx = -1;                         // -1 = home screen
  const groupBackBtn = document.getElementById('groupBack');
  const groupTitle = document.getElementById('groupTitle');

  function currentItems() {
    if (searchActive) return resultItems;
    if (homeView === 'recent') return recentItems;
    return openGroupIdx < 0 ? groupItems : appItemsFor(openGroupIdx);
  }

  function enterGroup(gi) {
    const g = groupItems[gi];
    openGroupIdx = gi; selected = null; groupScroll = 0; groupScrollVel = 0;
    groupItems.forEach(it => it.visTarget = 0);
    appItemsFor(gi).forEach(it => {
      it.origin = g.base.clone();              // apps burst out of the group cube
      it.vis = 0; it.visTarget = 1;
      it.velY = 6 + Math.random() * 4;          // spin as they emerge
    });
    g.velY = 10;
    groupTitle.textContent = g.data.name.toUpperCase();
    groupTitle.classList.add('show'); groupBackBtn.classList.add('show'); settingsBtn.classList.add('hidden');
  }
  function leaveGroup() {
    if (openGroupIdx < 0) return;
    appItemsFor(openGroupIdx).forEach(it => it.visTarget = 0);   // fly back into the group cube
    groupItems.forEach(it => it.visTarget = 1);
    selected = groupItems[openGroupIdx];
    openGroupIdx = -1;
    groupBackBtn.classList.remove('show'); settingsBtn.classList.remove('hidden');
    groupTitle.textContent = homeView === 'groups' ? 'GROUPS' : ''; groupTitle.classList.toggle('show', homeView === 'groups');
  }
  groupBackBtn.addEventListener('click', leaveGroup);


