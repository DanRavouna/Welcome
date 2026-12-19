  // =========================================================
  //  THE MUSIC TRAY (app 1.8+): the phone's music files, album by album, in a CD tray pulled down from the clock.
  //  It hangs from the middle of the clock's bezel, behind it, and floats with it. Pull the clock (or the tray's edge) down
  //  to open it, push it up to close; a tap on the clock still opens the calendar. Only while music plays does the tray's
  //  edge stay out under the clock. Tap the disc: it ejects and your albums fill the tray; an album: its cover springs
  //  into place and its songs drop in; a song: the disc loads out of the edge and the album plays from there, to its end.
  //  Data: window.Launcher.mus* (app 1.8+) or window.__musSource (same methods, same JSON: the tests' stand-in).
  //  Album and song names come from the files' tags: only ever shown as text.
  // =========================================================
  const { src: musSrc, call: musCall, send: musSend } = appBridge('musAlbums', '__musSource');
  const mEl = id => document.getElementById(id);
  const mTray = mEl('mTray'),
    mTrayIn = mEl('mTrayIn'),
    mBezel = document.querySelector('#clock .bezel');
  const M_LIP = 32 + 5; // the hanging edge, and the rim under it
  const mCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M_SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
  let mOpen = false,
    mDrag = null,
    mSwallowClick = false,
    mState = {},
    mAlbums = [],
    mShown = null,
    mBusy = false;
  const mArt = new Map(); // album id -> cover (data URL, or '' for none)
  const mm2 = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 60) + ':' + two(s % 60);
  };
  const mHue = id => {
    let h = 2166136261;
    const k = String(id);
    for (let i = 0; i < k.length; i++) {
      h ^= k.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 360;
  };
  const mSafeArt = u => (typeof u === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : '');
  function mCover(el, id) {
    // the album's own cover, or a colour of its own
    const u = mArt.get(id);
    el.style.background = u
      ? `center / cover no-repeat url("${u}")`
      : `linear-gradient(135deg, hsl(${mHue(id)},60%,45%), hsl(${(mHue(id) + 50) % 360},70%,60%))`;
  }
  let mArtQueue = [],
    mArtBusy = false;
  function mWantArt(id, el) {
    // covers are fetched one at a time, as they are needed
    if (mArt.has(id)) {
      mCover(el, id);
      return;
    }
    mCover(el, id);
    mArtQueue.push([id, el]);
    if (mArtBusy) return;
    mArtBusy = true;
    const next = () => {
      const j = mArtQueue.shift();
      if (!j) {
        mArtBusy = false;
        return;
      }
      if (!mArt.has(j[0])) mArt.set(j[0], mSafeArt(musCall('musArt', String(j[0]))));
      mCover(j[1], j[0]);
      document.querySelectorAll(`[data-mcov="${j[0]}"]`).forEach(e => mCover(e, j[0]));
      setTimeout(next, 16);
    };
    setTimeout(next, 16);
  }
  // ---- the tray's height: from the bezel's middle down; what stays out when closed ----
  const mHidden = () => (mBezel.offsetHeight + INSETS.top) / 2; // the middle of the bezel's own part (it runs up behind the status bar too)
  // h (below) counts from the bezel's top: the tray starts at its middle, so h = the bezel's half + the tray's own height.
  const mFloor = () => {
    const p = document.getElementById('drivePedal'),
      c = consoleEl.getBoundingClientRect().top;
    return p && !document.body.classList.contains('driveHide') && !document.body.classList.contains('driveIn')
      ? Math.min(c, p.getBoundingClientRect().top)
      : c;
  }; // above the console and the drive buttons
  const mFull = () => Math.max(220, Math.min(560, mFloor() - clockEl.getBoundingClientRect().top - mHidden() - 16));
  const mRest = () => (mState.playing && !holo ? mBezel.offsetHeight + M_LIP : 0); // the whole edge out below the bezel; none while the window (calendar...) is open
  function mSetH(h, anim) {
    mTray.style.top = mHidden() + 'px';
    mTrayIn.style.height = mFull() + 'px';
    mTray.style.transition = anim ? 'height .42s cubic-bezier(.25,.9,.3,1)' : 'none';
    mTray.style.height = Math.max(0, Math.min(mFull(), h - mHidden())) + 'px'; // (the part behind the bezel is not drawn)
  }
  window.__musHeight = () => mTray.getBoundingClientRect().height;
  window.__musRestBottom = () => (mRest() ? mBezel.getBoundingClientRect().top + mRest() : 0); // where the tray's edge ends once it has come to rest
  function mOpenTray() {
    if (!musSrc()) {
      mNote(
        NATIVE
          ? 'Update the Space Cube app (1.8 or newer) to play your music here.'
          : 'Your music plays here, on the phone.',
        false
      );
    } else if (!(musCall('musAccess') || {}).read)
      mNote('Space Cube needs access to your music files to play them here.', true);
    else if (mState.count > 0) mShowPlayer();
    else mShowAlbums();
    if (holo) closeWindow(); // one at a time: the window folds away
    driveRelease();
    mOpen = true;
    mSetH(mHidden() + mFull(), true);
  }
  function musClose() {
    mOpen = false;
    mSetH(mRest(), true);
  } // (with the window opening: all the way up)
  window.musClose = musClose;
  // ---- pulling: on the clock (a tap there is still the calendar) or on the tray's edge ----
  function mDown(e) {
    mDrag = {
      y: e.clientY,
      h: mTray.getBoundingClientRect().height + (mTray.getBoundingClientRect().height ? mHidden() : 0),
      moved: false
    };
  }
  function mMove(e) {
    if (!mDrag) return;
    const dy = e.clientY - mDrag.y;
    if (!mDrag.moved && Math.abs(dy) > 8) {
      mDrag.moved = true;
      if (!mOpen && dy > 0) mOpenTrayContent();
    }
    if (mDrag.moved) mSetH((mDrag.h || mHidden()) + dy);
  }
  function mUp() {
    if (!mDrag) return;
    const d = mDrag;
    mDrag = null;
    if (!d.moved) return;
    mSwallowClick = true;
    setTimeout(() => {
      mSwallowClick = false;
    }, 400);
    const h = mTray.getBoundingClientRect().height;
    if (h > mFull() * 0.4) mOpenTray();
    else musClose();
  }
  function mOpenTrayContent() {
    if (!musSrc() || !(musCall('musAccess') || {}).read) return;
    if (mState.count > 0) mShowPlayer();
    else mShowAlbums();
  }
  [mBezel, mEl('mLip')].forEach(el => {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('#mLipPP')) return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch (x) {}
      mDown(e);
    });
    el.addEventListener('pointermove', mMove);
    el.addEventListener('pointerup', mUp);
    el.addEventListener('pointercancel', mUp);
  });
  mTray.addEventListener('click', e => e.stopPropagation()); // taps in the tray never reach the clock's calendar
  window.__musClickGuard = e => {
    if (mSwallowClick) {
      mSwallowClick = false;
      return true;
    }
    return false;
  };
  // ---- the views ----
  const mViews = ['mPlayer', 'mAlbums', 'mSongs', 'mNote'];
  const mView = id =>
    mViews.forEach(v => {
      mEl(v).hidden = v !== id;
    });
  function mNote(text, allow) {
    mEl('mNoteText').textContent = text;
    mEl('mAllow').hidden = !allow;
    mView('mNote');
  }
  mEl('mAllow').addEventListener('click', () => musSend('musAsk'));
  window.musicAccessChanged = () => {
    if (mOpen && (musCall('musAccess') || {}).read) mShowAlbums();
  };
  function mShowAlbums() {
    mAlbums = musCall('musAlbums') || [];
    const g = mEl('mGrid');
    g.textContent = '';
    if (!mAlbums.length) {
      const st = musCall('musAccess') || {};
      mNote('No music files found on this phone.' + (st.error ? ' (' + st.error + ')' : ''), false);
      return;
    }
    mAlbums.forEach(a => {
      const b = makeEl('button', 'mAlb');
      b.dataset.a = a.id;
      const c = makeEl('i', 'mCov');
      c.dataset.mcov = a.id;
      b.append(c, makeEl('div', 'mAN', a.title || '(no album)'));
      g.appendChild(b);
      mWantArt(a.id, c);
    });
    mView('mAlbums');
  }
  function mFillTracks(list, albumId) {
    list.textContent = '';
    (musCall('musSongs', String(albumId)) || []).forEach((t, j) => {
      const r = makeEl('button', 'mRow');
      r.dataset.a = albumId;
      r.dataset.j = j;
      r.append(
        makeEl('span', 'mNo', String(t.track || j + 1)),
        makeEl('span', 'mTt', t.title || '(no title)'),
        makeEl('span', 'mD', mm2(t.duration || 0))
      );
      list.appendChild(r);
    });
    mMarkCur();
  }
  function mShowSongs(albumId) {
    mShown = albumId;
    const a = mAlbums.find(x => String(x.id) === String(albumId)) || {};
    const hc = mEl('mHCov');
    hc.dataset.mcov = albumId;
    mWantArt(albumId, hc);
    mEl('mHN').textContent = a.title || '(no album)';
    mEl('mHA').textContent = [(a.artist || '').toUpperCase(), (a.songs || 0) + ' SONGS'].filter(Boolean).join(' · ');
    mFillTracks(mEl('mSList'), albumId);
    mView('mSongs');
  }
  function mShowPlayer() {
    if (mState.count > 0) {
      mFillTracks(mEl('mTracks'), mState.album);
      mEl('mLbl').textContent = (mState.albumTitle || '').toUpperCase();
    }
    mView('mPlayer');
    mPaint();
  }
  function mMarkCur() {
    document
      .querySelectorAll('#mTray .mRow')
      .forEach(r =>
        r.classList.toggle('cur', String(r.dataset.a) === String(mState.album) && +r.dataset.j === mState.index)
      );
  }
  // ---- what is playing (the app's snapshot; the position runs on between reads) ----
  const PAUSE_P = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
    PLAY_P = '<path d="M7 4v16l13-8z"/>';
  function mRead() {
    const st = musCall('musState');
    if (st) mState = st;
    return mState;
  }
  function mPos() {
    return Math.min(
      mState.duration || 0,
      (mState.position || 0) + (mState.playing ? Date.now() - (mState.at || Date.now()) : 0)
    );
  }
  function mPaint() {
    const st = mState,
      has = st.count > 0;
    mEl('mN').textContent = has ? st.title || '(no title)' : 'Choose an album';
    mEl('mA').textContent = has
      ? [(st.artist || '').toUpperCase(), (st.albumTitle || '').toUpperCase()].filter(Boolean).join(' · ')
      : 'TAP THE DISC';
    const k = st.duration ? mPos() / st.duration : 0;
    mEl('mBar').style.width = (k * 100).toFixed(2) + '%';
    mEl('mLipBar').style.width = (k * 100).toFixed(2) + '%';
    mEl('mCur').textContent = mm2(mPos());
    mEl('mLen').textContent = mm2(st.duration || 0);
    mEl('mPPIcon').innerHTML = st.playing ? PAUSE_P : PLAY_P;
    mEl('mLipPP').querySelector('svg').innerHTML = st.playing ? PAUSE_P : PLAY_P;
    mEl('mDisc').classList.toggle('spin', !!st.playing);
    if (has) {
      [mEl('mLabel'), mEl('mLipArt')].forEach(e => {
        e.dataset.mcov = st.album;
        mWantArt(st.album, e);
      });
    }
    const lt = mEl('mLipT');
    lt.textContent = '';
    if (has) lt.append(document.createTextNode((st.title || '') + ' '), makeEl('span', '', '· ' + (st.artist || '')));
    mMarkCur();
    if (!mOpen && !mDrag) {
      const want = mRest(),
        now = mTray.getBoundingClientRect().height;
      if (Math.abs((now ? now + mHidden() : 0) - want) > 2) mSetH(want, true);
    }
  }
  window.onMusicChanged = () => {
    mRead();
    mPaint();
  };
  let mTick = 0; // twice a second while it shows; every 5 s otherwise (music started from the lock screen, a reload...)
  setInterval(() => {
    if (!musSrc() || paused) return;
    mTick++;
    if (mOpen || mState.playing || mTray.getBoundingClientRect().height || mTick % 10 === 0) {
      mRead();
      mPaint();
    }
  }, 500);
  setTimeout(() => {
    if (musSrc()) {
      mRead();
      mPaint();
    }
  }, 2500);
  // ---- controls ----
  mEl('mPP').addEventListener('click', () => {
    if (!(mState.count > 0)) {
      mShowAlbums();
      return;
    }
    musSend('musToggle');
    setTimeout(window.onMusicChanged, 120);
  });
  mEl('mLipPP').addEventListener('click', e => {
    e.stopPropagation();
    musSend('musToggle');
    setTimeout(window.onMusicChanged, 120);
  });
  mEl('mPrev').addEventListener('click', () => {
    musSend('musPrev');
    setTimeout(window.onMusicChanged, 120);
  });
  mEl('mNext').addEventListener('click', () => {
    musSend('musNext');
    setTimeout(window.onMusicChanged, 120);
  });
  // ---- the animations: an album's cover springs into place and its songs drop in; the disc loads from the edge and ejects into it ----
  const mWait = ms => new Promise(r => setTimeout(r, ms));
  const mParts = () => [
    document.querySelector('#mPlayer .mNp'),
    mEl('mBar').parentElement.parentElement,
    document.querySelector('#mPlayer .mCtl'),
    mEl('mLbl'),
    mEl('mTracks')
  ];
  const mClean = () =>
    [
      mEl('mSongs'),
      mEl('mAlbums'),
      mEl('mSlot'),
      mEl('mHN'),
      mEl('mHA'),
      mEl('mHCov'),
      ...mEl('mSList').children,
      ...mParts()
    ].forEach(el => el && el.getAnimations().forEach(a => a.cancel()));
  const mRise = (els, delay) =>
    els.forEach((el, k) =>
      el.animate(
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 420, delay: delay + 70 * k, easing: 'ease-out', fill: 'backwards' }
      )
    );
  const mToSlot = () =>
    Math.round(mEl('mLip').getBoundingClientRect().bottom - mEl('mSlot').getBoundingClientRect().top + 4);
  const M_LOAD = d => [
    { transform: `translateY(${d}px)`, offset: 0, easing: 'cubic-bezier(.2,.7,.3,1)' },
    { transform: 'translateY(-16px)', offset: 0.5, easing: 'ease-in-out' },
    { transform: 'translateY(7px)', offset: 0.68, easing: 'ease-in-out' },
    { transform: 'translateY(-3px)', offset: 0.84, easing: 'ease-in-out' },
    { transform: 'none', offset: 1 }
  ];
  mEl('mGrid').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || mBusy) return;
    const from = b.querySelector('.mCov').getBoundingClientRect();
    mShowSongs(b.dataset.a);
    if (mCalm()) return;
    const cov = mEl('mHCov'),
      to = cov.getBoundingClientRect();
    cov.animate(
      [
        {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`,
          transformOrigin: 'top left'
        },
        { transform: 'none', transformOrigin: 'top left' }
      ],
      { duration: 560, easing: M_SPRING }
    );
    [mEl('mHN'), mEl('mHA')].forEach((el, k) =>
      el.animate(
        [
          { opacity: 0, transform: 'translateX(-8px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 300, delay: 260 + 60 * k, easing: 'ease-out', fill: 'backwards' }
      )
    );
    [...mEl('mSList').children].forEach((r, k) =>
      r.animate(
        [
          { opacity: 0, transform: 'translateY(-34px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 520, delay: 380 + 70 * Math.min(k, 12), easing: M_SPRING, fill: 'backwards' }
      )
    );
  });
  mEl('mHead').addEventListener('click', mShowAlbums);
  mEl('mTracks').addEventListener('click', e => {
    const r = e.target.closest('button');
    if (r) {
      musSend('musPlay', String(r.dataset.a), +r.dataset.j);
      setTimeout(window.onMusicChanged, 150);
    }
  });
  mEl('mSList').addEventListener('click', async e => {
    const r = e.target.closest('button');
    if (!r || mBusy) return;
    musSend('musPlay', String(r.dataset.a), +r.dataset.j);
    if (mCalm()) {
      mRead();
      mShowPlayer();
      return;
    }
    mBusy = true;
    mEl('mSongs').animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(70px)' }
      ],
      { duration: 300, easing: 'ease-in', fill: 'forwards' }
    );
    await mWait(300);
    mClean();
    mRead();
    mShowPlayer();
    mEl('mSlot').animate(M_LOAD(mToSlot()), { duration: 1500 }); // out of the slot in the edge (the holder moves; the disc keeps spinning)
    mRise(mParts(), 600);
    mBusy = false;
  });
  mEl('mDisc').addEventListener('click', async () => {
    // the disc ejects into the edge, and the albums rise in
    if (mBusy) return;
    if (mCalm()) {
      mShowAlbums();
      return;
    }
    mBusy = true;
    const d = mToSlot();
    mEl('mSlot').animate(
      [
        { transform: 'none' },
        { transform: 'translateY(-12px)', offset: 0.2, easing: 'ease-in' },
        { transform: `translateY(${d}px)` }
      ],
      { duration: 760, fill: 'forwards' }
    );
    mParts().forEach((el, k) =>
      el.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(18px)' }
        ],
        { duration: 300, delay: 40 * k, easing: 'ease-in', fill: 'forwards' }
      )
    );
    await mWait(760);
    mClean();
    mShowAlbums();
    mEl('mAlbums').animate(
      [
        { opacity: 0, transform: 'translateY(70px)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }
    );
    [...mEl('mGrid').children].slice(0, 15).forEach((b, k) =>
      b.animate(
        [
          { opacity: 0, transform: 'translateY(24px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 460, delay: 80 + 45 * k, easing: 'ease-out', fill: 'backwards' }
      )
    );
    mBusy = false;
  });
  window.__musDebug = () => ({
    open: mOpen,
    height: mTray.getBoundingClientRect().height,
    view: mViews.find(v => !mEl(v).hidden),
    state: mState,
    busy: mBusy
  });
