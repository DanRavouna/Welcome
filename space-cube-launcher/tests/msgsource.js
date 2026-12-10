// A stand-in for the app's messages (window.Launcher.msg*, app 1.7+): same method names, same JSON strings.
// Like the app (1.14+): only chats with unread messages are listed, and a chat's messages are forgotten once it is opened.
// One chat can be answered (its notification is up), one can't; a message made of markup must show as text.
(() => {
  const now = Date.now();
  const S = window.__msgState = { access: !window.__msgNoAccess, asked: 0, sent: [], opened: [], seen: [], since: now - 3 * 86400000, chats: {
    'com.instagram.android/a': { title: 'sample_friend', unread: 2, canReply: true, messages: [
      { t: now - 86400000, from: 'sample_friend', text: 'Did you see the match?', me: false }, { t: now - 86300000, from: '', text: 'Yes, crazy ending', me: true },
      { t: now - 120000, from: 'sample_friend', text: '<img src=x onerror="window.__pwned=1">Are you coming tonight?', me: false },
      { t: now - 5000, from: 'sample_friend', text: 'We start at 8', me: false }] },
    'com.instagram.android/b': { title: 'another.sample', unread: 1, canReply: false, messages: [{ t: now - 900000, from: 'another.sample', text: 'Sent you the photos', me: false }] },
    'com.facebook.orca/c': { title: 'Sample Person', unread: 1, canReply: true, messages: [{ t: now - 60000, from: 'Sample Person', text: 'Call me later?', me: false }] },
    'com.whatsapp/d': { title: 'Family (sample)', unread: 0, canReply: true, messages: [{ t: now - 3600000, from: 'Mum (sample)', text: 'Dinner at 7', me: false }] } } };
  const APPS = { 'com.instagram.android': ['Instagram', '#ff7ab8'], 'com.facebook.orca': ['Messenger', '#5aa9ff'], 'com.whatsapp': ['WhatsApp', '#5ee08a'] };
  const app = id => { const p = id.split('/')[0]; return { pkg: p, name: APPS[p][0], color: APPS[p][1] }; };
  const J = o => JSON.stringify(o);
  window.__msgSource = {
    msgAccess: () => J({ access: S.access }),
    msgAsk: () => { S.asked++; },
    msgChats: () => J(Object.entries(S.chats).filter(([id, c]) => c.unread > 0 && c.messages.length).map(([id, c]) => ({ id, title: c.title, app: app(id), last: c.messages[c.messages.length - 1].text,
      t: c.messages[c.messages.length - 1].t, unread: c.unread, canReply: c.canReply })).sort((a, b) => b.t - a.t)),
    msgChat: id => { const c = S.chats[id]; return c ? J({ id, title: c.title, app: app(id), since: S.since, canReply: c.canReply, messages: c.messages }) : ''; },
    msgSeen: id => { S.seen.push(id); if (S.chats[id]) { S.chats[id].unread = 0; S.chats[id].messages = []; } },
    msgReply: (id, text) => { const c = S.chats[id]; if (!c || !c.canReply) return false; S.sent.push([id, text]); c.messages.push({ t: Date.now(), from: '', text, me: true }); return true; },
    msgOpen: id => { S.opened.push(id); },
  };
  window.__msgArrive = (id, text) => { const c = S.chats[id]; c.messages.push({ t: Date.now(), from: c.title, text, me: false }); c.unread++; window.onMessagesChanged && window.onMessagesChanged(true); };
})();
