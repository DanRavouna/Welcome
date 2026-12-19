  // =========================================================
  //  MESSAGES (app 1.7+): Instagram, Messenger and WhatsApp messages on the home screen (the apps in MessageStore.APPS,
  //  app 1.9+ for the last two), kept from their notifications (MessageStore.kt). Each chat shows its app's own name and colour.
  //  A small cyan screen by the clock counts the conversations with unread messages; tapping it lists them. A new message while
  //  the home screen is idle is drawn in like a reminder. Answer with SEND (through the notification's Reply action, while
  //  it is up), or OPEN to open the chat in its app. An instant answer tool, no history (Dan, 2026-12-10): only unread chats are
  //  listed, and a chat is forgotten once opened here.
  //  Data: window.Launcher.msg* or window.__msgSource (same methods, same JSON: the tests' stand-in). Message text comes
  //  from other people: only ever shown as text.
  // =========================================================
  const msgSrc = () => (window.Launcher && window.Launcher.msgChats) ? window.Launcher : (window.__msgSource || null);
  function msgCall(name, ...args) { const src = msgSrc(); if (!src || !src[name]) return null;
    try { const r = src[name](...args); return typeof r === 'string' ? (r ? JSON.parse(r) : null) : r; } catch (e) { return null; } }
  const msgBadgeEl = document.getElementById('msgBadge'), clockEl = document.getElementById('clock');
  let msgId = null, msgPart = 'msgChat', msgShown = [];   // msgShown: the open chat's messages (the app forgets them once read)
  const msgColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#9fe8c8';
  const msgApp = a => a && typeof a === 'object' ? a : { pkg: a || '', name: 'Instagram', color: '#ff7ab8' };   // (app 1.7 sent only the package: it was Instagram)
  function msgPaintApp(el, a) { a = msgApp(a); el.textContent = (a.name || '').toUpperCase(); el.style.color = msgColor(a.color); el.style.textShadow = '0 0 6px ' + msgColor(a.color); }
  const msgAgo = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'NOW'; if (m < 60) return m + ' MIN AGO';
    const d = new Date(t), td = new Date(); const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return d.toDateString() === td.toDateString() ? hm : CAL_WD[d.getDay()] + ' ' + d.getDate() + ' ' + CAL_MN[d.getMonth()].slice(0, 3) + ' ' + hm; };
  function msgBadge() {
    const acc = msgCall('msgAccess'), chats = acc && acc.access ? (msgCall('msgChats') || []) : [];
    const n = chats.filter(c => c.unread > 0).length;
    msgBadgeEl.textContent = n ? String(n) : ''; msgBadgeEl.hidden = !n;                   // nothing unread: no badge (nothing is kept to look at)
    if (n) { const r = clockEl.getBoundingClientRect(); msgBadgeEl.style.left = (r.right - 18) + 'px'; msgBadgeEl.style.top = (r.top - 4) + 'px'; }
    return chats;
  }
  setInterval(msgBadge, 30000); setTimeout(msgBadge, 2000);
  function msgShow(part) { ['msgChat', 'msgSent', 'msgInbox'].forEach(id => { document.getElementById(id).hidden = id !== part; }); msgPart = part; holoRefit(); }
  function msgFillChat(id) {
    const c = msgCall('msgChat', id); if (!c) return false;
    const key = m => m.t + '|' + m.text;                                   // the same chat again: keep what it showed, add what is new
    const again = id === msgId && holo === 'messages';                    // the open chat redrawn (a notification changed): keep what you're typing
    if (!again) msgShown = [];
    const had = new Set(msgShown.map(key)); (c.messages || []).forEach(m => { if (!had.has(key(m))) msgShown.push(m); });
    msgId = id;
    msgPaintApp(document.getElementById('msgApp'), c.app); msgPaintApp(document.getElementById('msgSentApp'), c.app);
    document.getElementById('msgOpen').textContent = (msgApp(c.app).name || 'OPEN').toUpperCase();
    document.getElementById('msgWho').textContent = c.title || '(no name)';
    const ms = msgShown, last = ms[ms.length - 1];
    document.getElementById('msgWhen').textContent = last ? msgAgo(last.t) : '';
    const th = document.getElementById('msgThread'); th.textContent = '';
    ms.slice(-120).forEach(m => { const d = calEl('div', 'msgItem' + (m.me ? ' me' : ''), m.text || '');
      d.appendChild(calEl('small', '', m.me ? 'YOU · ' + msgAgo(m.t) : msgAgo(m.t))); th.appendChild(d); });
    const can = !!c.canReply, inp = document.getElementById('msgReply'), note = document.getElementById('msgNote');
    inp.hidden = !can; document.getElementById('msgSend').hidden = !can; if (!again) inp.value = '';
    note.hidden = can; note.textContent = 'This chat can be answered here only while its notification is up. ' + (msgApp(c.app).name || 'Its app') + ' opens it.';
    const src = msgSrc(); try { src && src.msgSeen && src.msgSeen(id); } catch (e) {}
    msgBadge(); msgShow('msgChat');
    setTimeout(() => { th.scrollTop = th.scrollHeight; }, 30);
    return true;
  }
  function msgFillInbox() {
    const chats = msgBadge(), box = document.getElementById('msgList'); box.textContent = '';
    const unread = chats.filter(c => c.unread > 0).length;
    document.getElementById('msgNew').textContent = unread ? unread + ' NEW' : '';
    if (!chats.length) box.appendChild(calEl('p', 'calMsg', 'No new messages.'));
    document.getElementById('msgClear').hidden = !chats.length;
    chats.slice(0, 30).forEach(c => {
      const r = calEl('button', 'msgRow'); r.dataset.id = c.id;
      const a = msgApp(c.app), from = calEl('div', 'msgFrom', (a.name || '').toUpperCase()); from.style.color = msgColor(a.color);
      const t = calEl('div', 'msgTxt'); t.append(calEl('div', 'msgN', c.title || '(no name)'), calEl('div', 'msgP', c.last || ''), from);
      const dotEl = calEl('i', ''); if (c.unread > 0) { dotEl.style.background = msgColor(a.color); dotEl.style.boxShadow = '0 0 6px ' + msgColor(a.color); }
      r.append(dotEl, t); box.appendChild(r);
    });
    msgShow('msgInbox');
  }
  function msgOpenWindow(fill) {                          // fill: () => true if there is something to show
    if (holoBusy) return;
    const go = () => { if (fill()) openHolo('messages'); };
    if (holo) { holoNext = go; closeWindow(); } else go();
  }
  msgBadgeEl.addEventListener('click', e => { e.stopPropagation(); if (holo === 'messages') { closeHolo(); return; } msgOpenWindow(() => { msgFillInbox(); return true; }); });
  // CLEAR ALL (Dan, 2026-12-14): every chat in the list is marked read, through the same msgSeen as opening one, and the window closes
  document.getElementById('msgClear').addEventListener('click', () => {
    const src = msgSrc(); (msgCall('msgChats') || []).forEach(c => { try { src && src.msgSeen && src.msgSeen(c.id); } catch (e) {} });
    msgBadge(); closeHolo();
  });
  document.getElementById('msgList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) msgFillChat(b.dataset.id); });
  document.getElementById('msgSend').addEventListener('click', () => {
    const inp = document.getElementById('msgReply'), text = inp.value.trim(); if (!text) { inp.focus(); return; }
    const src = msgSrc(); let ok = false; try { ok = !!(src && src.msgReply && src.msgReply(msgId, text)); } catch (e) {}
    if (!ok) { const n = document.getElementById('msgNote'); n.hidden = false; n.textContent = 'It could not be sent from here. ' + document.getElementById('msgOpen').textContent + ' opens the chat.'; holoRefit(); return; }
    msgShow('msgSent'); setTimeout(() => { if (holo === 'messages' && msgPart === 'msgSent') closeHolo(); }, 1100);
  });
  document.getElementById('msgReply').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('msgSend').click(); });
  ['pointerdown', 'focus'].forEach(ev => document.getElementById('msgReply').addEventListener(ev, () => setTimeout(() => { const th = document.getElementById('msgThread'); th.scrollTop = th.scrollHeight; }, 350)));   // the keyboard shrinks the thread: keep the newest in view
  document.getElementById('msgOpen').addEventListener('click', () => { const src = msgSrc(); try { src && src.msgOpen && src.msgOpen(msgId); } catch (e) {} closeHolo(); });
  document.getElementById('msgLater').addEventListener('click', () => closeHolo());
  document.getElementById('msgClose').addEventListener('click', () => closeHolo());
  // the app calls this when a message comes in (fresh) or a notification goes away
  window.onMessagesChanged = fresh => {
    const chats = msgBadge();
    if (holo === 'messages') {                           // the window is open: redraw what it shows (once it has stopped moving)
      if (holoBusy) { setTimeout(() => window.onMessagesChanged(false), 400); return; }
      if (msgPart === 'msgChat' && msgId) msgFillChat(msgId); else if (msgPart === 'msgInbox') msgFillInbox(); return; }
    if (!fresh || holo || routineBlocked()) return;      // something else is showing: the badge waits for you
    const c = chats.find(x => x.unread > 0); if (!c) return;
    [0, 250].forEach(t => setTimeout(() => { try { window.Launcher && window.Launcher.vibrate && window.Launcher.vibrate(120); } catch (x) {} }, t));
    msgOpenWindow(() => msgFillChat(c.id));
  };
  function msgCard() {                                    // Settings: turn it on (notification access), and what it does
    const card = document.createElement('div'); card.className = 'gCard';
    const src = msgSrc(), acc = msgCall('msgAccess');
    const top = btn => `<div class="gTop"><span class="rcTitle">MESSAGES</span>${btn ? `<button class="chromeBtn" id="msgAllow">${btn}</button>` : ''}</div>`;
    if (!src) card.innerHTML = top('') + `<div class="rcNote">${NATIVE ? 'Update the Space Cube app (1.9 or newer) to answer Instagram, Messenger and WhatsApp messages from the home screen.' : 'Instagram, Messenger and WhatsApp messages show here on the phone.'}</div>`;
    else if (!acc || !acc.access) card.innerHTML = top('ALLOW') + '<div class="rcNote">Answer Instagram, Messenger and WhatsApp messages from the home screen. Space Cube needs notification access: in the page that opens, turn it on for Space Cube.</div>';
    else card.innerHTML = top('') + '<div class="rcNote">On. New Instagram, Messenger and WhatsApp messages are saved and shown by the clock; answer them from the home screen. (Messenger and WhatsApp need app 1.9 or newer.)</div>';
    const b = card.querySelector('#msgAllow'); if (b) b.addEventListener('click', () => { try { src.msgAsk(); } catch (e) {} });
    return card;
  }
  window.__msgDebug = () => ({ holo, part: msgPart, id: msgId, badge: msgBadgeEl.hidden ? 0 : +msgBadgeEl.textContent, shown: !msgBadgeEl.hidden });

