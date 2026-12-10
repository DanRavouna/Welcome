// A stand-in for the app's music (window.Launcher.mus*, app 1.8+): same method names, same JSON strings.
// Album ids are TEXT both ways, as on the phone (app 1.10); a number where an id belongs is refused, like the phone's bridge.
// Three albums; the last one has two very short songs so a test can play it to its end. A title made of markup must show as text.
(() => {
  const S = window.__musState = { access: !window.__musNoAccess, asked: 0, played: [], album: '', index: 0, playing: false, ended: false, posAt: 0, base: 0, art: 0,
    albums: [{ id: '11', title: 'Northern Drift', artist: 'Sample Artist', songs: [['Open Water', 214000], ['<img src=x onerror="window.__pwned=1">Low Light', 187000], ['Harbor', 242000]] },
             { id: '22', title: 'Glass Orbit', artist: 'Another Sample', songs: [['Signal', 201000], ['Weightless', 228000]] },
             { id: '33', title: 'Short One', artist: 'Third Sample', songs: [['Blink', 1500], ['Gone', 1500]] }] };
  const J = o => JSON.stringify(o);
  const al = id => S.albums.find(a => a.id === id);
  const isId = id => typeof id === 'string';
  const pos = () => S.playing ? S.base + (Date.now() - S.posAt) : S.base;
  function tick() {                                         // a song ends: the next one, or the album has ended (it stops)
    if (!S.playing) return; const a = al(S.album); const d = a.songs[S.index][1];
    if (pos() >= d) { if (S.index + 1 < a.songs.length) { S.index++; S.base = 0; S.posAt = Date.now(); } else { S.playing = false; S.ended = true; S.base = d; } window.onMusicChanged && window.onMusicChanged(); }
  }
  setInterval(tick, 100);
  window.__musSource = {
    musAccess: () => J({ read: S.access, error: '' }),
    musAsk: () => { S.asked++; S.access = true; setTimeout(() => window.musicAccessChanged && window.musicAccessChanged(), 50); },
    musAlbums: () => J(S.access ? S.albums.map(a => ({ id: a.id, title: a.title, artist: a.artist, songs: a.songs.length })) : []),
    musSongs: id => J(!isId(id) ? [] : (al(id) || { songs: [] }).songs.map((t, j) => ({ id: id + '/' + j, title: t[0], track: j + 1, duration: t[1] }))),
    musArt: id => { S.art++; return id === '11' ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' : ''; },
    musPlay: (id, i) => { if (!isId(id) || !al(id)) return; S.played.push([id, +i]); S.album = id; S.index = +i; S.base = 0; S.posAt = Date.now(); S.playing = true; S.ended = false; },
    musToggle: () => { if (S.playing) { S.base = pos(); S.playing = false; } else if (al(S.album)) { if (S.ended) { S.index = 0; S.base = 0; S.ended = false; } S.posAt = Date.now(); S.playing = true; } },
    musNext: () => { const a = al(S.album); if (a && S.index + 1 < a.songs.length) { S.index++; S.base = 0; S.posAt = Date.now(); } },
    musPrev: () => { if (pos() > 3000 || S.index === 0) { S.base = 0; S.posAt = Date.now(); } else { S.index--; S.base = 0; S.posAt = Date.now(); } },
    musState: () => { const a = al(S.album); return J(a ? { connected: true, playing: S.playing, ended: S.ended, album: S.album, index: S.index, count: a.songs.length,
      position: pos(), duration: a.songs[S.index][1], at: Date.now(), title: a.songs[S.index][0], artist: a.artist, albumTitle: a.title } : { connected: true, playing: false, album: '', count: 0 }); },
  };
})();
