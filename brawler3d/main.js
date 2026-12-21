import { Game, ACTIONS } from './engine.js';
const $ = id => document.getElementById(id);
const config = await (await fetch('characters.json')).json();
const game = window.BRAWLER = new Game($('c'), config, { hp: $('hp'), score: $('score'), combo: $('combo'), enemyBox: $('enemyBox'), enemy: $('enemy'), enemyName: $('enemyName'), msg: $('msg') });
let sel = game.playerId;
const status = {};

async function assign(id, src, label) {
  try { const m = await game.setCharacterModel(id, src); status[id] = `${label}: ${m.names.length} clip(s)`; }
  catch (e) { status[id] = 'failed: ' + e.message; console.error(e); }
  draw();
}
// ?hero=url.glb&grunt=url.glb&brute=url.glb, or a "model" path in characters.json
for (const id of Object.keys(game.chars)) {
  const u = new URLSearchParams(location.search).get(id) || game.chars[id].modelUrl;
  if (u) await assign(id, u, u.split('/').pop());
}

function draw() {
  const d = game.chars[sel], p = $('panel'), names = d.model ? d.model.names : [];
  p.innerHTML = `<h4>Character</h4><label>Slot <select id="sel">${Object.keys(game.chars).map(i => `<option ${i === sel ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
  <label>Model <input id="file" type="file" accept=".glb,.gltf"></label>
  <div>${status[sel] || (d.model ? 'model loaded' : 'placeholder body')} <button id="reset">use placeholder</button></div>
  <label>Height (m) <input id="h" type="number" step="0.05" value="${d.height}"></label>
  <label>Faces (deg) <select id="yaw">${[0, 90, 180, 270].map(v => `<option ${v === (d.faceYaw || 0) ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <h4>Animations ${d.model ? '(clip per action)' : '(placeholder poses)'}</h4>
  ${d.model ? ACTIONS.map(a => `<label><span class="${d.clipMap[a] ? 'ok' : 'fb'}">${a}${d.clipMap[a] ? '' : ' (fallback)'}</span><select data-a="${a}"><option value="">- none -</option>${names.map(n => `<option ${d.clipMap[a] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('') : '<div>Load a .glb to map its clips.</div>'}
  <h4>Test</h4>
  <label>Slow motion <input id="ts" type="range" min="0.1" max="1" step="0.05" value="${game.timeScale}"></label>
  <label>Show hitboxes <input id="hb" type="checkbox" ${game.showBoxes ? 'checked' : ''}></label>
  <label>Player invincible <input id="god" type="checkbox" ${game.god ? 'checked' : ''}></label>
  <div><button id="sg">+ grunt</button> <button id="sb">+ brute</button> <button id="rs">restart</button></div>`;
  $('sel').onchange = e => { sel = e.target.value; draw(); };
  $('file').onchange = e => e.target.files[0] && assign(sel, e.target.files[0], e.target.files[0].name);
  $('reset').onclick = () => { game.clearCharacterModel(sel); status[sel] = ''; draw(); };
  $('h').onchange = e => { d.height = +e.target.value || 1.8; if (d.model) d.model.fit = d.height / d.model.size; game.rebuild(sel); };
  $('yaw').onchange = e => { d.faceYaw = +e.target.value; game.rebuild(sel); };
  p.querySelectorAll('select[data-a]').forEach(s => s.onchange = () => { if (s.value) d.clipMap[s.dataset.a] = s.value; else delete d.clipMap[s.dataset.a]; game.replay(sel); draw(); });
  $('ts').oninput = e => game.timeScale = +e.target.value;
  $('hb').onchange = e => game.showBoxes = e.target.checked;
  $('god').onchange = e => game.god = e.target.checked;
  const sp = id => () => game.spawn(id, 'enemy', game.camX + game.halfW, 0);
  $('sg').onclick = sp('grunt'); $('sb').onclick = sp('brute'); $('rs').onclick = () => game.restart();
}
draw();
$('toggle').onclick = () => $('panel').classList.toggle('on');
addEventListener('dragover', e => { e.preventDefault(); $('drop').style.display = 'flex'; });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').style.display = 'none'; });
addEventListener('drop', e => {
  e.preventDefault(); $('drop').style.display = 'none';
  const f = e.dataTransfer.files[0]; if (f) assign(sel, f, f.name);
});
