// Shared defaults are read from Pages. Only the owner-confirmed workflow writes them.
(() => {
  const dialog = document.createElement('dialog');
  dialog.id='saveChoices';
  dialog.setAttribute('aria-labelledby','saveHeading');
  dialog.innerHTML=`
    <form method="dialog">
      <div class="row"><strong id="saveHeading">Stormwalker settings</strong><button aria-label="Close" value="cancel">×</button></div>
      <div id="summary"></div>
      <button id="localTune" type="button">Save on this device</button>
      <button id="restoreTune" type="button">Load device save</button>
      <button id="resetTune" type="button">Use shared defaults</button>
      <div id="version" role="status"></div>
      <a id="publishTune" target="_blank" rel="noopener noreferrer">Publish for everyone ↗</a>
      <div class="explain">Owner only · Submit the public issue on GitHub to confirm. It closes after deployment. Reload to see the new defaults.</div>
    </form>`;
  document.body.append(dialog);
  const get=id=>dialog.querySelector('#'+id);
  const localSave=saveButton.onclick;
  let shared=null, edited=false;
  const key='stormwalker.localRevision';
  function valid(s) {
    return s && ['cameraX','cameraY'].every(k=>!Object.hasOwn(s,k)||(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=45))
      && ['walkSpeed','sprintSpeed'].every(k=>!Object.hasOwn(s,k)||validSpeed(s[k]))
      && [s.frames,s.rockMaxHits].every(n=>Number.isInteger(n)&&n>=1&&n<=20)
      && [s.radius,s.distance].every(n=>Number.isInteger(n*4)&&n>=0&&n<=6)
      && s.distance>=.5 && (Object.hasOwn(presets,s.mode)||s.mode==='Custom')
      && Array.isArray(s.curve)&&s.curve.length===4&&s.curve.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
  }
  function apply(s){
    applySpeeds(s);applyCamera(s);
    hpControl.value=s.rockMaxHits;ui.count.value=s.frames;range.value=s.distance;
    radiusInput.value=s.radius;modeName=s.mode;curve=s.curve.slice();
    updateRadius();updateRange();rulerUntil=0;refresh();changeHealth();
    storedConfig=JSON.stringify(settings());markChange();
  }
  function local(){
    try {return JSON.parse(localStorage.getItem(storageKey))} catch{return null}
  }
  function describe(){
    const s=settings();
    get('summary').textContent='Camera X '+s.cameraX+'% · Y '+s.cameraY+'% · Walk '+s.walkSpeed+' px/s · Sprint '+s.sprintSpeed+' px/s · '+s.frames+' frames · '+s.mode+' · '+s.distance+' distance · '+s.radius+' radius · '+s.rockMaxHits+' HP';
    get('restoreTune').disabled=!valid(local());
    get('resetTune').disabled=!shared;
    const link=get('publishTune');
    link.removeAttribute('href');
    if(shared && valid(s)){
      const url=new URL('https://github.com/DanRavouna/Welcome/issues/new');
      url.searchParams.set('title','Stormwalker: publish defaults');
      url.searchParams.set('body',JSON.stringify({revision:shared.revision,settings:s}));
      link.href=url.href;
    }
  }
  for(const event of ['input','pointerdown','keydown']) document.addEventListener(event,e=>{
    if(e.target.closest('header,footer'))edited=true;
  },true);
  saveButton.title='Save locally or publish shared settings';
  saveButton.onclick=()=>{describe();dialog.showModal()};
  // Stop the game's Space and arrow shortcuts while the dialog has focus.
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  get('localTune').onclick=()=>{
    localSave();
    if(saveButton.textContent.includes('✓')){
      try {localStorage.setItem(key,String(shared?.revision??0))} catch{}
      dialog.close();
    }
  };
  get('restoreTune').onclick=()=>{const s=local();if(valid(s))apply(s);dialog.close()};
  get('resetTune').onclick=()=>{
    if(shared){
      apply(shared.settings);
      try {localStorage.setItem(key,'shared')}catch{}
      dialog.close();
    }
  };
  get('version').textContent='Loading shared defaults…';
  fetch('./defaults.json',{cache:'no-store'}).then(r=>{
    if(!r.ok)throw Error();return r.json();
  }).then(data=>{
    if(!valid(data.settings)||!Number.isSafeInteger(data.revision)||data.revision<0)throw Error();
    shared=data;
    let revision=null;
    try {revision=localStorage.getItem(key)}catch{}
    const keep=valid(local())&&Number(revision)===data.revision;
    if(!edited&&!keep&&!strike)apply(data.settings);
    get('version').textContent='Shared defaults · revision '+data.revision;
    describe();
  }).catch(()=>{
    get('version').textContent='Shared settings unavailable. You can still save locally.';
    describe();
  });
})();
