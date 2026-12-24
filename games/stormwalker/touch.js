// Touch input shares v52's keyboard state, direction order and attack logic.
(() => {
  const main = document.querySelector('main');
  main.insertAdjacentHTML('beforeend', `
    <div id="padBar">
      <button id="padTune" aria-expanded="false" aria-controls="tuneDrawer">Tune</button>
      <span id="padState">Stormwalker</span>
      <button id="padSpawn">+ Rock</button>
    </div>
    <div id="pad" aria-label="Touch controls">
      <div id="stick" role="group" aria-label="Drag to move"><span></span></div>
      <button id="dash" aria-label="Hold to sprint">Sprint</button>
      <button id="hit" aria-label="Attack">Attack</button>
    </div>`);
  const el = id => document.getElementById(id);
  const stick = el('stick'), dash = el('dash'), hit = el('hit');
  const drawer = document.createElement('div');
  drawer.id = 'tuneDrawer';
  const header = main.querySelector('header'), footer = main.querySelector('footer');
  main.prepend(drawer);
  drawer.append(header, footer);
  const mobile = matchMedia('(any-pointer: coarse), (max-width: 700px), (max-height: 510px)');
  const groups=[...header.querySelectorAll('.tuneGroup')];
  for(const group of groups)group.addEventListener('toggle',()=>{
    if(!group.open && group.id==='groupCombat')panel(false);
  });
  function collapse(){for(const group of groups)group.open=false}
  document.addEventListener('pointerdown',e=>{
    if(!mobile.matches&&!header.contains(e.target))collapse();
  });
  function tune(open) {
    if(!open)collapse();
    main.classList.toggle('tuning',open);
    el('padTune').textContent = open ? 'Done' : 'Tune';
    el('padTune').setAttribute('aria-expanded',String(open));
    if(!open) panel(false);
    releaseAll();
  }
  el('padTune').onclick = () => tune(!main.classList.contains('tuning'));
  el('padSpawn').onclick = () => el('spawnRock').click();
  let direction = null, keyboardShift = false;
  const held = new Map();
  function steer(next) {
    if(next === direction) return;
    if(direction !== null) keys.delete(direction);
    if(next === null && !keys.size) {
      if(m === 2 && !strike) settleUntil = performance.now()+100;
      m=0; set();
    } else if(direction === null && !keys.size) {
      travel=0; launchAt=sprintHeld ? performance.now() : -Infinity; settleUntil=0;
    }
    direction=next;
    if(next !== null) keys.add(next);
  }
  function move(e) {
    if(held.get(stick)!==e.pointerId) return;
    const box=stick.getBoundingClientRect();
    const ax=e.clientX-box.left-box.width/2, ay=e.clientY-box.top-box.height/2;
    const dist=Math.hypot(ax,ay), scale=Math.min(1,box.width*.29/(dist||1));
    stick.firstElementChild.style.transform='translate('+ax*scale+'px,'+ay*scale+'px)';
    stickVector=dist<box.width*.11 ? null : {vx:ax/dist,vy:ay/dist};
    steer(stickVector?'Stick':null);
  }
  function release(btn) {
    if(!held.delete(btn)) return;
    btn.classList.remove('pressed');
    if(btn===stick){stickVector=null;steer(null);stick.firstElementChild.style.transform='';}
    if(btn===dash) sprintHeld=keyboardShift;
  }
  function releaseAll() {
    keyboardShift=false;
    for(const btn of [stick,dash,hit]) release(btn);
  }
  stick.onpointermove=move;
  for(const btn of [stick,dash,hit]) {
    btn.onpointerdown=e=>{
      if(held.has(btn)||e.button!==0) return;
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      held.set(btn,e.pointerId);btn.classList.add('pressed');
      if(btn===stick) move(e);
      else if(btn===dash) sprintHeld=true;
      else attackNow();
    };
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
      if(held.get(btn)===e.pointerId) release(btn);
    };
    btn.oncontextmenu=e=>e.preventDefault();
  }
  hit.onclick=e=>{if(!e.pointerType&&e.detail===0)attackNow()};
  for(const event of ['keydown','keyup']) window.addEventListener(event,e=>{
    keyboardShift=e.shiftKey;
    if(held.has(dash)) sprintHeld=true;
    if(e.key==='Escape' && main.classList.contains('tuning')) tune(false);
  });
  window.addEventListener('blur',releaseAll);
  window.addEventListener('pagehide',releaseAll);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
  mobile.addEventListener('change',()=>tune(false));
  // Preserve the desktop footer position and original controls.
  function layout(){
    if(mobile.matches) drawer.append(footer);
    else main.querySelector('canvas').after(footer);
  }
  mobile.addEventListener('change',layout);layout();
})();
