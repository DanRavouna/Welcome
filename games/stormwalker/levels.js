// Registry entries own the URL, name and world factory. Only the selected world loads art.
const levelList=[
  {id:'sandbox',title:'Sandbox',href:'./'},
  {id:'forest',title:'Forgotten Forest',href:'?forest',create:forgottenForest},
  {id:'town',title:'Oasis Town',href:'?town',create:oasisTown}
];
const levelQuery=new URLSearchParams(location.search);
const activeLevel=levelList.find(l=>l.id===levelQuery.get('level'))||
  levelList.find(l=>levelQuery.has(l.id))||levelList[0];
const world=activeLevel.create?.();
if(world){
  world.width??=world.size;
  world.height??=world.size;
  world.move??=function(x,y,tx,ty){
    const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/4));
    const dx=(tx-x)/steps,dy=(ty-y)/steps;
    for(let i=0;i<steps;i++){
      if(!world.blocked(x+dx,y))x+=dx;
      if(!world.blocked(x,y+dy))y+=dy;
    }
    return [x,y];
  };
}
const levelTools=(()=>{
  const button=document.createElement('button'),dialog=document.createElement('dialog');
  button.id='levels';button.textContent='Levels ▾';button.setAttribute('aria-haspopup','dialog');
  dialog.id='levelMenu';dialog.setAttribute('aria-label','Level tools');
  let debug=false,mask;
  const inspector=world?.life?townInspector(world.life,dialog,levelQuery.has("life")):null;
  function collisionMap(){
    if(mask)return mask;
    mask=document.createElement('canvas');mask.width=Math.ceil(W/8);mask.height=Math.ceil(H/8);
    const ctx=mask.getContext('2d');ctx.fillStyle='#fb4061';
    for(let b=0;b<mask.height;b++)for(let a=0;a<mask.width;a++)
      if((world.terrainBlocked||world.blocked)(a*8+4,b*8+4))ctx.fillRect(a,b,1,1);
    return mask;
  }
  // Draw moving footprints separately from the permanent terrain cache.
  function robots(ctx,l,t,scale){
    if(!world.contact)return;
    ctx.fillStyle='#fb4061';
    for(const p of [world.entranceWatcher,...world.patrols]){
      ctx.beginPath();
      ctx.ellipse((p.x-l)*scale,(p.y-t)*scale,world.contact.rx*scale,world.contact.ry*scale,0,0,2*Math.PI);
      ctx.fill();
    }
  }
  function overlay(ctx,l,t){
    if(!debug){inspector?.overlay(ctx,l,t);return}
    ctx.save();ctx.globalAlpha=.42;ctx.drawImage(collisionMap(),-l,-t,W,H);robots(ctx,l,t,1);inspector?.map(ctx,1,l,t,true);
    ctx.globalAlpha=1;ctx.fillStyle='#131a2c';ctx.fillRect(6,6,140,25);
    ctx.fillStyle='#ffdf8c';ctx.font='bold 13px monospace';
    ctx.fillText('X '+Math.round(x)+'  Y '+Math.round(y),13,23);
    ctx.fillStyle='#62ffcf';ctx.fillRect(Math.round(x-l)-3,Math.round(y-t)-3,7,7);ctx.restore();inspector?.overlay(ctx,l,t,true);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const mode=matchMedia('(any-pointer:coarse),(max-width:700px),(max-height:510px)');
    function layout(){
      if(mode.matches)document.getElementById('padBar').insertBefore(button,document.getElementById('padSpawn'));
      else document.querySelector('header').prepend(button);
    }
    mode.addEventListener('change',layout);layout();
    document.body.append(dialog);inspector?.mount();
    document.getElementById('padState').hidden=true;
    if(world){
      document.title=activeLevel.title+' · Stormwalker';
      for(const id of ['padSpawn','spawnRock','health','zoneControls'])document.getElementById(id).style.display='none';
      button.textContent=activeLevel.title+' ▾';
    }
    dialog.innerHTML='<div><strong>Levels</strong><button id="doneLevels">Close</button></div><nav></nav><section></section>';
    const nav=dialog.querySelector('nav'),tools=dialog.querySelector('section');
    for(const item of levelList){
      const a=document.createElement('a');a.href=item.href;a.textContent=item.title;
      if(item===activeLevel)a.setAttribute('aria-current','page');
      nav.append(a);
    }
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onkeydown=e=>e.stopPropagation();
    button.onclick=()=>{
      button.blur();tools.replaceChildren();dialog.showModal();dialog.scrollTop=0;
      if(!world||!last)return;
      const title=document.createElement('small');
      title.textContent=W+' × '+H+'   ·   X '+Math.round(x)+'   Y '+Math.round(y);
      const toggle=document.createElement('button');toggle.id='collisionView';
      toggle.textContent=debug?'Hide collisions':'Show collisions';
      toggle.onclick=()=>{debug=!debug;dialog.close()};
      const map=document.createElement('canvas');map.id='routeMap';
      map.width=collisionMap().width;map.height=mask.height;
      const ctx=map.getContext('2d');ctx.fillStyle='#234744';ctx.fillRect(0,0,map.width,map.height);
      ctx.drawImage(mask,0,0);robots(ctx,0,0,1/8);inspector?.map(ctx,1/8,0,0,false);ctx.fillStyle='#fff4a5';ctx.beginPath();ctx.arc(x/8,y/8,5,0,7);ctx.fill();
      const hint=document.createElement('small');hint.textContent='Tap green to jump. Red marks obstacles.';
      function jump(a,b){
        if(world.blocked(a,b)){hint.textContent='Blocked. Pick an open spot.';return}
        inspector?.camera(true);finish();pendingHits.length=0;keys.clear();x=a;y=b;m=0;travel=0;launchAt=-Infinity;settleUntil=0;
        center();set();dialog.close();
      }
      map.onclick=e=>{
        const r=map.getBoundingClientRect();
        jump(Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height));
      };
      const stops=document.createElement('nav');
      for(const [name,pt] of Object.entries(world.stops||{Spawn:world.spawn})){
        const b=document.createElement('button');b.textContent=name;b.onclick=()=>{
          if((world.contact||world.life)&&world.blocked(...pt)){
            for(const [dx,dy] of [[0,40],[0,-40],[48,0],[-48,0],[0,64],[0,-64]]){
              const a=pt[0]+dx,b=pt[1]+dy;
              if(!world.blocked(a,b))return jump(a,b);
            }
          }
          jump(...pt);
        };stops.append(b);
      }
      tools.append(title,toggle,map,hint,stops);inspector?.tools(tools);
    };
  });
  return {overlay,camera:moving=>inspector?.camera(moving)};
})();
