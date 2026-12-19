  // =========================================================
  //  SETTINGS: sort apps into groups
  // =========================================================
  const settingsEl = document.getElementById('settings');
  const settingsBtn = document.getElementById('settingsBtn');
  const listEl = document.getElementById('groupList');
  const helpEl = document.getElementById('setHelp');
  let picked = null; // { gi, ai } of the app chosen to move; gi = -1 means Unsorted
  const UNS = -1;
  const appsOf = gi => (gi === UNS ? UNSORTED : GROUPS[gi].apps);

  function setHelp() {
    helpEl.textContent = picked
      ? 'Now tap where \u201c' + appsOf(picked.gi)[picked.ai].name + '\u201d should go.'
      : 'Tap an app, then tap the group to move it into.';
  }

  function moveInto(gi) {
    const [app] = appsOf(picked.gi).splice(picked.ai, 1);
    appsOf(gi).push(app);
    picked = null;
    setHelp();
    renderSettings();
  }

  function chipsFor(gi) {
    const apps = appsOf(gi);
    const chips = document.createElement('div');
    chips.className = 'chips';
    if (!apps.length) {
      const em = document.createElement('div');
      em.className = 'empty';
      em.textContent = gi === UNS ? 'All apps are sorted' : 'Empty — tap an app, then tap here';
      chips.append(em);
    }
    apps.forEach((a, ai) => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      if (picked && picked.gi === gi && picked.ai === ai) chip.classList.add('picked');
      const sw = document.createElement('i');
      sw.style.background = a.icon
        ? `center/cover url(${a.icon})`
        : 'linear-gradient(135deg,' + a.c1 + ',' + a.c2 + ')';
      chip.append(sw, document.createTextNode(a.name));
      chip.addEventListener('click', e => {
        e.stopPropagation();
        // an app is already picked from elsewhere: tapping anything in this section moves it here
        if (picked && picked.gi !== gi) {
          moveInto(gi);
          return;
        }
        picked = picked && picked.gi === gi && picked.ai === ai ? null : { gi, ai };
        setHelp();
        renderSettings();
      });
      chips.append(chip);
    });
    return chips;
  }

  function cardFor(gi) {
    const card = document.createElement('div');
    card.className = 'gCard' + (gi === UNS ? ' unsorted' : '') + (picked && picked.gi !== gi ? ' target' : '');
    card.addEventListener('click', () => {
      if (picked && picked.gi !== gi) moveInto(gi);
    });
    return card;
  }

  function renderSettings() {
    listEl.innerHTML = '';

    // --- Unsorted (hidden from the home screen) ---
    const uCard = cardFor(UNS);
    const uTop = document.createElement('div');
    uTop.className = 'gTop';
    const uName = document.createElement('span');
    uName.className = 'gName uName';
    uName.textContent = 'Unsorted';
    const uCount = document.createElement('span');
    uCount.className = 'gCount';
    uCount.textContent = UNSORTED.length + (UNSORTED.length === 1 ? ' app' : ' apps');
    uTop.append(uName, uCount);
    const uNote = document.createElement('div');
    uNote.className = 'uNote';
    uNote.textContent = 'Not shown on the home screen';
    uCard.append(uTop, uNote, chipsFor(UNS));
    listEl.append(uCard);

    // --- Visible groups ---
    GROUPS.forEach((g, gi) => {
      const card = cardFor(gi);
      const top = document.createElement('div');
      top.className = 'gTop';
      const dot = document.createElement('span');
      dot.className = 'gDot';
      dot.style.borderColor = g.tint;
      dot.style.background = g.tint + '33';
      const name = document.createElement('input');
      name.className = 'gName';
      name.value = g.name;
      name.maxLength = 14;
      name.setAttribute('aria-label', 'Group name');
      name.addEventListener('input', () => {
        g.name = name.value || 'Group';
      });
      name.addEventListener('click', e => {
        e.stopPropagation();
        if (picked && picked.gi !== gi) {
          name.blur();
          moveInto(gi);
        } // moving an app: the name counts as part of the card
      });
      const count = document.createElement('span');
      count.className = 'gCount';
      count.textContent = g.apps.length + (g.apps.length === 1 ? ' app' : ' apps');
      const del = document.createElement('button');
      del.className = 'gDel';
      del.textContent = 'Delete';
      del.disabled = GROUPS.length <= 1;
      del.title = 'Delete this group (its apps go to Unsorted)';
      del.addEventListener('click', e => {
        e.stopPropagation();
        UNSORTED.push(...g.apps); // nothing is lost: apps fall back to Unsorted
        GROUPS.splice(gi, 1);
        picked = null;
        setHelp();
        renderSettings();
      });
      top.append(dot, name, count, del);
      card.append(top, chipsFor(gi));
      listEl.append(card);
    });

    if (GROUPS.length < MAX_GROUPS) {
      const add = document.createElement('button');
      add.className = 'chromeBtn';
      add.id = 'addGroup';
      add.textContent = '+ New group';
      add.addEventListener('click', () => {
        const used = GROUPS.map(g => g.tint);
        const tint = TINTS.find(t => !used.includes(t)) || TINTS[GROUPS.length % TINTS.length];
        GROUPS.push({ name: 'Group ' + (GROUPS.length + 1), tint, apps: [] });
        renderSettings();
        listEl.scrollTop = listEl.scrollHeight;
      });
      listEl.append(add);
    }
  }

  function openSettings() {
    if (opening) return;
    if (searchInput.value) {
      searchInput.value = '';
      runSearch();
    }
    showKbd(false);
    leaveGroup();
    selected = null;
    picked = null;
    setHelp();
    renderSettings();
    settingsEl.classList.add('show');
  }
  function closeSettings() {
    GROUPS.forEach(g => {
      g.name = (g.name || '').trim() || 'Group';
    });
    saveGroups();
    settingsEl.classList.remove('show');
    rebuildCubes(); // cubes re-form with the new arrangement
    renderEggs();
  }
  settingsBtn.addEventListener('click', openSettings);
  document.getElementById('doneSettings').addEventListener('click', closeSettings);
  document.getElementById('resetGroups').addEventListener('click', () => {
    if (NATIVE) {
      const d = autoSortNative();
      GROUPS = d.groups;
      UNSORTED = d.unsorted;
    } else {
      GROUPS = copy(DEFAULT_GROUPS);
      UNSORTED = copy(DEFAULT_UNSORTED);
    }
    picked = null;
    setHelp();
    renderSettings();
  });
