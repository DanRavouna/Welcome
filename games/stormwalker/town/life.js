// Jobs follow residents.png order, starting at the carpet merchant.
// Stops are [activity, place, x, y, seconds]. The first stop uses the home pivot.
function oasisLife(people,terrain,width,height){
  const jobs=[
    ['Showing carpets', ['Haggling','Spice stall',1350,610,14],['Seeking customers','Plaza',1220,916,9]],
    ['Sorting luggage',['Comparing fruit','Fruit stall',1056,652,10],['Inspecting rugs','Carpet stall',1484,846,15],['Resting','Market palms',876,860,18]],
    ['Performing',['Taking a break','Palm shade',1080,1136,12],['Playing to the crowd','Plaza',1200,1000,34]],
    ['Preparing incense',['Delivering incense','Temple steps',1830,722,12],['Sweeping','Garden',1512,942,21]],
    ['Reading signs',['Meditating','Water’s edge',1410,1230,34],['Consulting the priestess','Temple',1950,764,15]],
    ['Standing watch',['Patrolling','Temple east',2050,820,9],['Checking the approach','Garden',1510,864,9]],
    ['Filling jars',['Delivering water','Blue awning',1594,2198,11],['Refilling','Fountain',1264,2040,12],['Delivering water','Stable lane',796,2320,12]],
    ['Fishing',['Checking the catch','West bank',828,1350,21],['Selling fish','Market',1040,896,15]],
    ['Tending herbs',['Gathering leaves','Oasis',1460,1340,19],['Delivering remedies','Inn',1776,1480,12]],
    ['Folding laundry',['Looking for her boy','Fountain',1150,2240,10],['Collecting groceries','South stalls',714,2192,15]],
    ['Practicing swordplay',['Playing hide and seek','Stable lane',775,2410,9],['Racing home','Houses',1410,2210,10],['Playing','Fountain',1050,2120,12]],
    ['Checking her mirror',['Browsing ceramics','East homes',1940,2240,13],['Waiting for friends','Fountain',1310,2050,14]],
    ['Practicing hammer strikes',['Bringing tools','Forge',586,1350,15],['Drinking water','West bank',818,1410,13]],
    ['Shaping clay',['Setting out pots','Blue awning',1658,2204,16],['Delivering jars','Fountain',1320,1992,11]],
    ['Measuring timber',['Collecting nails','Forge',620,1390,15],['Repairing a door','West homes',490,1810,21]],
    ['Checking saddles',['Feeding horses','Stables',350,2350,22],['Checking deliveries','Caravan road',726,2510,12]],
    ['Sweeping straw',['Carrying feed','Stable gate',490,2560,12],['Sneaking away','West lane',744,2300,12]],
    ['Watching the street',['Visiting neighbors','East homes',1888,2216,19],['Resting','South awning',1480,2680,21]],
    ['Watching the gate',['Taking a break','South lane',1310,2600,16],['Inspecting supplies','Stables',742,2524,17]],
    ['Guarding the entrance',['Checking the inn','Inn',1700,1492,8],['Patrolling','East gardens',2072,1020,12]],
    ['Preparing to depart',['Refilling flask','Fountain',1180,2120,14],['Trading supplies','South stalls',620,2206,16]],
    ['Telling stories',['Watching practice','Fountain',1320,2170,20],['Resting','East market',1780,1936,22]],
    ['Dozing',['Yawning','Market palms',835,837,20],['Napping','Watchtower',400,692,27]],
    ['Watching the street',['Observing the crowd','Market edge',899,890,19],['Keeping out of sight','West passage',388,1440,17]]
  ];
  // A scene advances only once its participants arrive. Timed exits prevent deadlocks.
  // IDs here are relative to the 24 moving residents.
  const events=[
    ['Street show',[2,1,0],['Plaza',1184,944,14,'Performing','Watching the act','Applauding']],
    ['Chase',[10,16],['Stable lane',808,2296,2,'Tagging the stable boy','Daring him to race'],['Fountain',1088,2208,4,'Catching up','Catching his breath']],
    ['Incense procession',[4,3,5],['Temple',1820,744,6,'Blessing incense','Offering incense','Standing guard'],['Oasis',1430,1190,12,'Meditating','Offering incense','Guarding the oracle']],
    ['Water delivery',[6,13],['Blue awning',1584,2210,9,'Collecting jars','Handing over jars']],
    ['Lessons',[21,10],['Fountain',1240,2240,14,'Teaching a stance','Practicing a stance']],
    ['Guard inspection',[18,19],['East road',1496,1824,9,'Inspecting the watch','Saluting the veteran']],
    ['At the forge',[12,14],['Forge',548,1410,12,'Collecting tools','Requesting nails']],
    ['Shadowing the nomad',[20,23],['South road',1152,2512,6,'Checking supplies','Watching the nomad'],['Fountain',1032,2200,8,'Refilling flask','Keeping watch']],
    ['Home time',[9,10],['Stable lane',796,2296,5,'Calling her son','Caught playing'],['Houses',1460,2196,9,'Walking her son home','Back home']],
    ['Herbal remedies',[8,11],['Inn',1910,1492,10,'Explaining a remedy','Listening']],
    ['Stable chores',[15,16],['Stables',526,2556,12,'Inspecting the stalls','Reporting to the master']],
    ['Market trade',[7,1],['Market',1088,865,10,'Offering fish','Bargaining']],
    ['Scolding',[17,10,16],['South lane',1224,2470,6,'Scolding the children','Listening sheepishly','Planning an escape'],['South lane',1208,2416,4,'Watching them leave','Running away','Running away']],
    ['Wake up',[6,22],['West bank',803,1550,8,'Waking the sleeper','Startled awake']],
    ['Evening show',[2,11,1],['Plaza',1184,944,16,'Performing','Watching the show','Watching the show']]
  ];
  const stations=['Carpet stall','Market','Plaza','Temple path','Temple','Temple steps','Fountain','West bank','Garden','Houses','Fountain lane','East market','Forge','Pottery stall','Workshop','Stables','Stables','South homes','South gate','East gate','Caravan road','Inn','West homes','West alley'];
  const agents=people.map((o,i)=>({
    i,o,name:o.name,x:o.x+40,y:o.base,home:[o.x+40,o.base],route:[],step:0,
    speed:[48,44,55,50,36,47,56,41,48,46,84,53,61,46,52,42,74,34,43,60,53,40,38,55][i],
    jobs:[[jobs[i][0],stations[i],o.x+40,o.base,i===2?32:18],...jobs[i].slice(1)],
    wait:1+(i*13%29),state:jobs[i][0],place:stations[i],stuck:0,cool:0,notice:0,visits:0
  }));
  const size=16,cols=Math.ceil(width/size),rows=Math.ceil(height/size),n=cols*rows;
  const open=new Uint8Array(n),cost=new Uint16Array(n),prev=new Int32Array(n),busy=new Uint8Array(n);
  const grid=(x,y)=>Math.round(y/size)*cols+Math.round(x/size);
  const xy=id=>[id%cols*size,Math.floor(id/cols)*size];
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const player={x:0,y:0};
  let clock=0,nextEvent=9,eventIndex=0,lastAttack=null,alarm=-10,signals=0;
  const scenes=new Set();
  function init(){
    for(let id=0;id<n;id++){
      const [x,y]=xy(id);
      open[id]=!terrain(x,y)&&!terrain(x-9,y)&&!terrain(x+9,y)&&!terrain(x,y+6)&&!terrain(x,y-6);
    }
    // Precheck all orthogonal edges so paths never jump thin masks.
    for(let id=0;id<n;id++)if(open[id]){
      const [x,y]=xy(id);
      for(const d of [1,cols])if(open[id+d]){
        const dx=d===1?1:0,dy=1-dx;
        if([4,8,12].some(k=>terrain(x+k*dx,y+k*dy)))open[id]=0;
      }
    }
  }
  function clear(ax,ay,bx,by,avoid){
    const steps=Math.ceil(Math.hypot(bx-ax,by-ay)/4);
    for(let k=1;k<=steps;k++){
      const x=ax+(bx-ax)*k/steps,y=ay+(by-ay)*k/steps;
      if(terrain(x,y)||terrain(x-6,y)||terrain(x+6,y)||avoid&&busy[grid(x,y)])return false;
    }
    return true;
  }
  function closest(x,y,start){
    let best=-1,score=Infinity;
    for(let j=grid(x,y),r=0;r<=10;r++){
      for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
        const id=j+dy*cols+dx;
        if(!open[id]||busy[id])continue;
        const [a,b]=xy(id),d=(x-a)**2+(y-b)**2;
        if(d<score&&(!start||clear(x,y,a,b,false)&&safeExit(start,a,b))){best=id;score=d}
      }
      if(best>=0&&r>=2)break;
    }
    return best;
  }
  function safeExit(a,x,y){
    for(let i=1;i<=8;i++){
      const u=a.x+(x-a.x)*i/8,v=a.y+(y-a.y)*i/8;
      if(touch(a,u,v,player,12)||agents.some(b=>b!==a&&touch(a,u,v,b,b.o.r)))return false;
    }
    return true;
  }
  function path(a,x,y){
    busy.fill(0);
    for(const b of [...agents,player])if(b!==a){
      const j=grid(b.x,b.y);
      for(let k=-2;k<=2;k++)for(let h=-3;h<=3;h++){
        const id=j+k*cols+h,[u,v]=xy(id);
        if(((u-b.x)/46)**2+((v-b.y)/26)**2<1)busy[id]=1;
      }
    }
    const start=closest(a.x,a.y,a),end=closest(x,y,false);
    if(start<0||end<0)return [];
    cost.fill(65535);cost[start]=0;
    const queue=[start];let best=start,near=Infinity;
    for(let i=0;i<queue.length;i++){
      const p=queue[i],d=(p%cols-end%cols)**2+(Math.floor(p/cols)-Math.floor(end/cols))**2;
      if(d<near){best=p;near=d}
      if(p===end)break;
      for(const q of [p+1,p-1,p+cols,p-cols]){
        if(!open[q]||cost[q]!==65535||busy[q])continue;
        cost[q]=cost[p]+1;prev[q]=p;queue.push(q);
      }
    }
    if(near>36)return [];
    const nodes=[];
    for(let p=best;p!==start;p=prev[p])nodes.push(xy(p));
    nodes.push(xy(start));
    let route=[],u=a.x,v=a.y;
    for(let j=nodes.length-1;j>=0;){
      let k=j;
      if(j===nodes.length-1&&!safeExit(a,...nodes[j]))return [];
      for(let z=j-1;z>=0;z--)if(clear(u,v,...nodes[z],true)&&(route.length||safeExit(a,...nodes[z])))k=z;else if(j-z>12)break;
      [u,v]=nodes[k];route.push(nodes[k]);j=k-1;
    }
    return route;
  }
  function plan(a){
    const dest=a.detour||a.task;
    a.route=path(a,dest[2],dest[3]);a.stuck=0;
    a.wait=a.route.length?0:1.5;
    a.state=a.route.length?(a.detour?dest[0]:'Heading to '+dest[1]):'Finding a way';
    a.place=dest[1];
  }
  function assign(a,task){
    a.task=task;a.detour=null;a.arrived=false;a.retries=0;plan(a);
  }
  function next(a){
    a.step=(a.step+1)%a.jobs.length;assign(a,a.jobs[a.step]);
  }
  function stage(s){
    const [place,x,y,,...states]=s.event[s.phase+2];
    s.until=0;s.deadline=clock+68;
    s.members.forEach((a,i)=>{
      a.scene=s;
      const gap=s.event[0]==='Scolding'&&s.phase?164:s.event[0]==='Shadowing the nomad'?116:72;
      assign(a,[states[i],place,x+[0,-gap,gap][i],y+(i?32:0),0]);
      if(s.phase&&s.event[0]==='Chase'&&!i)a.wait=1.7;
      if(s.phase&&s.event[0]==='Shadowing the nomad'&&i)a.wait=2.3;
    });
  }
  function end(s){
    scenes.delete(s);s.until=0;
    for(const a of s.members){a.scene=null;assign(a,a.jobs[a.step])}
  }
  function meeting(index){
    const event=events[index],members=event[1].map(i=>agents[i]);
    if(members.some(a=>a.scene||a.detour))return false;
    const s={event,members,phase:0};scenes.add(s);stage(s);return true;
  }
  function react(a,state,x,y,seconds){
    if(a.scene)end(a.scene);
    a.arrived=false;a.detour=[state,'Nearby',x,y,seconds];a.cool=6;a.notice=0;a.retries=0;plan(a);
  }
  function reached(a){
    const task=a.detour||a.task;
    a.state=task[0];a.wait=task[4];a.arrived=true;a.visits++;a.retries=0;
    if(a.scene)a.state='Waiting for company';
  }
  function tick(dt,sprint,attack){
    clock+=dt;
    if(attack){signals=clock-alarm<4?signals+1:1;alarm=clock}
    if(clock>=nextEvent){
      for(let j=0;j<events.length;j++)if(meeting(eventIndex++%events.length))break;
      nextEvent=clock+22;
    }
    for(const s of scenes){
      if(clock>s.deadline){end(s);continue}
      if(s.until){
        if(clock>=s.until){if(++s.phase+2<s.event.length)stage(s);else end(s)}
      }else if(s.members.every(a=>a.arrived)){
        s.until=clock+s.event[2+s.phase][3];
        for(const a of s.members)a.state=a.task[0];
      }
    }
    for(const a of agents){
      if(a.o.walkAtlas)a.o.walking=false;
      a.cool=Math.max(0,a.cool-dt);a.notice=Math.max(0,a.notice-dt);
      const dist=distance(a,player),dx=(a.x-player.x)/(dist||1),dy=(a.y-player.y)/(dist||1);
      if(attack&&dist<=(signals>1?224:148)){
        if([5,18,19].includes(a.i))react(a,'Investigating',player.x+dx*48,player.y+dy*48,5);
        else{
          const far=signals>1||[10,16].includes(a.i);
          react(a,far?'Fleeing':'Recoiling',a.x+dx*(far?172:58),a.y+dy*(far?172:58),far?6:2);
        }
      }else if(!a.cool&&dist<90){
        if(a.i===23||sprint)react(a,a.i===23?'Slipping away':'Stepping aside',a.x+dx*(a.i===23?150:56),a.y+dy*68,1.5);
        else{a.notice=1.65;a.cool=5}
      }
      if(a.notice>0)continue;
      if(a.wait>0){a.wait-=dt;continue}
      if(!a.route.length){
        if(a.scene&&a.arrived)continue;
        if(a.task&&!a.arrived&&a.retries++<3){plan(a);continue}
        if(a.detour)assign(a,a.task||a.jobs[a.step]);
        else if(a.scene)end(a.scene);
        else next(a);
        continue;
      }
      const [tx,ty]=a.route[0],d=Math.hypot(tx-a.x,ty-a.y);
      const escort=a.scene?.phase&&['Home time','Incense procession'].includes(a.scene.event[0]);
      const speed=a.detour?102:escort?a.scene.members[0].speed:a.speed;
      const step=Math.min(1,dt*speed/(d||1));
      const x=a.x+(tx-a.x)*step,y=a.y+(ty-a.y)*step;
      if(terrain(x,y)||touch(a,x,y,player,12)||agents.some(b=>b!==a&&touch(a,x,y,b,b.o.r))){
        a.stuck+=dt;a.state='Giving way';
        if(a.stuck>0.7+a.i*.025){
          if(++a.retries>3){a.route=[];a.arrived=false}
          else plan(a);
        }
        continue;
      }
      if(a.stuck)a.state=a.detour?a.detour[0]:'Heading to '+a.place;
      // S, SE, E, NE, N, NW, W, SW. Only accepted movement advances the stride.
      if(a.o.walkAtlas&&d>0){
        const o=a.o;
        o.walking=true;
        o.walkRow=(Math.round(Math.atan2(x-a.x,y-a.y)*4/Math.PI)+8)%8;
        o.walkDistance=((o.walkDistance||0)+d*step)%60;
      }
      a.stuck=0;a.x=x;a.y=y;
      a.o.x=Math.round(x)-40;a.o.base=Math.round(y);a.o.y=a.o.base-104;
      if(step===1){a.route.shift();if(!a.route.length)reached(a)}
    }
  }
  function touch(a,x,y,b,r){
    const radius=a.o.r+r+2;
    if(Math.abs(x-b.x)>radius||Math.abs(y-b.y)>19)return false;
    const d=((x-b.x)/radius)**2+((y-b.y)/19)**2;
    // A player can stop inside the courtesy gap. Allow the resident to back out.
    return d<1&&d<=((a.x-b.x)/radius)**2+((a.y-b.y)/19)**2;
  }
  function blocked(x,y){return agents.some(a=>((x-a.o.x-40)/(a.o.r+12))**2+((y-a.o.base+3)/10)**2<1)}
  const life={agents,events,scenes,init,blocked,paused:false,rate:1,meeting,
    preview(index){for(const i of events[index][1]){const a=agents[i];if(a.scene)end(a.scene);a.detour=null}return meeting(index)},
    status:a=>a.notice>0?(a.i===2?'Greeting you':'Watching you'):a.state,
    advance(dt,x,y,sprint,strike){
      player.x=x;player.y=y;
      const hit=strike&&strike!==lastAttack;lastAttack=strike;
      if(life.paused||dt<=0)return;
      const duration=Math.min(dt,.1)*life.rate,steps=Math.ceil(duration/.04);
      for(let i=0;i<steps;i++)tick(duration/steps,sprint,hit&&i===0);
    }};
  return life;
}

// Town-only inspector. It never changes the player camera unless Visit is pressed.
function townInspector(life,dialog,enabled){
  const bar=document.createElement('div');
  bar.id='townInspector';
  bar.innerHTML='<select aria-label="Resident"></select><button id="visitNPC">Visit</button><button id="pauseNPC">Pause</button><button id="rateNPC">1×</button><button aria-label="Close inspector" id="closeNPC">×</button>';
  const select=bar.querySelector('select'),agents=life.agents;
  for(const a of agents)select.add(new Option(a.name,a.i));
  select.value='10';
  const current=()=>agents[+select.value];
  let left=0,top=0,following=false;
  function show(on){
    bar.hidden=!on;
    if(!on){following=false;life.paused=false;life.rate=1}
    update();
  }
  function update(){
    bar.querySelector('#pauseNPC').textContent=life.paused?'Play':'Pause';
    bar.querySelector('#rateNPC').textContent=life.rate+'×';
  }
  function visit(){
    following=false;
    const a=current();
    for(const radius of [110,80,144,56])for(let i=0;i<12;i++){
      const u=Math.round(a.x+radius*Math.sin(i*Math.PI/6)),v=Math.round(a.y+radius*Math.cos(i*Math.PI/6));
      if(world.blocked(u,v))continue;
      finish();pendingHits.length=0;keys.clear();x=u;y=v;m=0;travel=0;launchAt=-Infinity;settleUntil=0;
      center();set();return;
    }
  }
  function mount(){
    c.before(bar);show(enabled);
    const focus=new URLSearchParams(location.search).get('follow');
    if(enabled&&focus!==null&&agents[focus]?.o){select.value=focus;following=true}
    bar.onkeydown=e=>e.stopPropagation();
    for(const b of bar.querySelectorAll('button'))b.addEventListener('click',()=>b.blur());
    bar.querySelector('#visitNPC').onclick=visit;
    bar.querySelector('#closeNPC').onclick=()=>show(false);
    bar.querySelector('#pauseNPC').onclick=()=>{life.paused=!life.paused;update()};
    bar.querySelector('#rateNPC').onclick=()=>{life.rate=life.rate===4?1:life.rate*2;update()};
    select.onchange=()=>{select.blur();following=true};
    c.addEventListener('pointerdown',e=>{
      if(bar.hidden||!last)return;
      const rect=c.getBoundingClientRect(),u=left+(e.clientX-rect.left)*c.width/rect.width,v=top+(e.clientY-rect.top)*c.height/rect.height;
      const a=agents.filter(a=>Math.abs(a.x-u)<39&&v>=a.y-104&&v<=a.y+8).sort((a,b)=>b.y-a.y)[0];
      if(a){select.value=a.i;following=true}
    });
  }
  function tools(container){
    const row=document.createElement('nav'),toggle=document.createElement('button');
    toggle.id='townDebug';toggle.textContent=bar.hidden?'Show behavior':'Hide behavior';
    toggle.onclick=()=>{show(bar.hidden);dialog.close()};
    row.append(toggle,container.querySelector('#collisionView'));container.prepend(row);
    if(bar.hidden)return;
    const events=document.createElement('nav'),pick=document.createElement('select'),start=document.createElement('button');
    pick.setAttribute('aria-label','Encounter');
    for(const [i,e] of life.events.entries())pick.add(new Option(e[0],i));
    start.textContent='Start scene';start.id='startScene';
    start.onclick=()=>{
      const id=+pick.value;
      life.preview(id);select.value=life.events[id][1][0];life.paused=false;update();dialog.close();following=true;
    };
    events.append(pick,start);row.after(events);
    const note=document.createElement('small');
    note.textContent='Select or tap a resident to follow. Move to return to your character. Visit takes you there.';
    events.after(note);
  }
  function map(g,scale,l,t,collision){
    for(const a of agents){
      g.fillStyle=collision?'#fb4061':a===current()&&!bar.hidden?'#ffdc72':'#8cfff3';
      g.beginPath();g.ellipse((a.x-l)*scale,(a.y-3-t)*scale,collision?(a.o.r+12)*scale:3,collision?10*scale:3,0,0,Math.PI*2);g.fill();
    }
  }
  function overlay(g,l,t,collisions=false){
    left=l;top=t;
    if(bar.hidden)return;
    const a=current(),w=g.canvas.width,h=g.canvas.height;
    const group=a.scene?.members||[a];
    g.save();g.lineCap='round';g.lineJoin='round';
    for(const b of agents){
      const u=b.x-l,v=b.y-t,selected=b===a,linked=group.includes(b);
      const color=selected?'#ffdc72':linked?'#e5b2ff':b.detour?'#ff846f':'#64f2df';
      if(linked&&b.route.length){
        g.beginPath();g.moveTo(u,v);
        for(const [x,y] of b.route)g.lineTo(x-l,y-t);
        g.lineWidth=4;g.strokeStyle='#152139b0';g.stroke();g.lineWidth=2;g.setLineDash([6,5]);g.strokeStyle=color;g.stroke();g.setLineDash([]);
        const [x,y]=b.route.at(-1);
        g.beginPath();g.arc(x-l,y-t,6,0,Math.PI*2);g.stroke();
      }
      if(u<0||u>w||v<0||v>h)continue;
      g.beginPath();g.ellipse(u,v-2,b.o.r+7,8,0,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=selected?3:1.5;g.stroke();
      if(!selected&&h>240){
        g.font='600 11px system-ui';const label=life.status(b),size=g.measureText(label).width+14;
        const x=Math.max(3,Math.min(w-size-3,u-size/2));
        g.fillStyle='#131b30e6';g.beginPath();g.roundRect(x,v+10,size,20,6);g.fill();g.fillStyle=color;g.fillText(label,x+7,v+24);
      }
    }
    const off=a.x<l||a.y<t||a.x>l+w||a.y>t+h;
    const partner=group.filter(b=>b!==a).map(b=>b.name).join(', ');
    const goal=a.route.at(-1),dist=Math.round(Math.hypot(a.x-x,a.y-y));
    const info=partner?a.scene.event[0]+' · '+partner:goal?'To '+a.place+' · '+Math.round(goal[0])+', '+Math.round(goal[1]):a.wait>0?a.place+' · '+Math.ceil(a.wait/life.rate)+'s left':a.place;
    const label=following?'Following':off?'Visit · '+dist+' px':life.paused?'Paused':agents.filter(p=>p.route.length&&!p.notice&&!p.stuck).length+' moving';
    const detail=life.status(a)+'   /   '+info;
    g.font='12px system-ui';
    const split=g.measureText(detail).width>w-38;
    const panel=split?73:56;
    const py=(a.y-t<154||collisions)&&h>200?h-panel-8:8;
    g.fillStyle='#10182efa';g.beginPath();g.roundRect(8,py,w-16,panel,11);g.fill();
    g.font='bold 13px system-ui';g.fillStyle='#ffda78';g.fillText(a.name,19,py+21,w-125);
    g.textAlign='right';g.fillStyle='#91e8dd';g.font='600 12px system-ui';g.fillText(label,w-19,py+21);
    g.textAlign='left';g.fillStyle='#f3f6ff';g.font='12px system-ui';g.fillText(split?life.status(a):detail,19,py+42,w-38);
    if(split)g.fillText(info,19,py+59,w-38);
    g.restore();
  }
  function camera(moving){
    if(moving)following=false;
    return following?current():null;
  }
  return {mount,tools,map,overlay,camera};
}
