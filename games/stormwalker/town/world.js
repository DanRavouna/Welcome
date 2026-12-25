function oasisTown(){
  const unit=.75,width=2400,height=3000,at=n=>Math.round(n*unit);
  const spawn=[1152,2184];
  const stops={Spawn:spawn,'South gate':[1120,2584],Fountain:[1152,2184],
    'West passage':[480,1456],'East passage':[1840,1472],Market:[1192,832],
    'North gate':[1152,304],Temple:[1808,732],Homes:[1544,2176]};
  const groundArt=new Image(),pieces=new Image(),district=new Image(),bastions=new Image();
  bastions.src="town/bastions.webp?v=1";
  groundArt.src='town/ground.webp?v=4';
  pieces.src='town/pieces.webp?v=1';
  district.src='town/district.webp?v=4';
  const mask=document.createElement('canvas');
  mask.width=width/2;mask.height=height/2;
  const pen=mask.getContext('2d',{willReadFrequently:true});
  pen.scale(.5,.5);
  // Record the same ground contact used by the mask, in world coordinates.
  // Off the sides, use the nearest edge of the footprint.
  function box(x,y,r,b){
    pen.fillRect(x,y,r-x,b-y);
    const {d,f}=pen.getTransform(),bottom=2*(d*b+f);
    return ()=>bottom;
  }
  function oval(x,y,w,h){
    pen.beginPath();pen.ellipse(x,y,w,h,0,0,Math.PI*2);pen.fill();
    const {a,d,e,f}=pen.getTransform();
    return px=>{
      const dx=(px/2-e-a*x)/(a*w);
      return 2*(f+d*(y+h*Math.sqrt(Math.max(0,1-dx*dx))));
    };
  }
  const props=oasisPieces.map(([name,left,top,u,v,sw,sh,factor])=>{
    const x=at(left),y=at(top),scale=factor*unit;
    const w=Math.round(sw*scale),h=Math.round(sh*scale),base=y+h;
    const building=sw>=240;
    // Local footprints move and resize with the sprite. Roof overhangs can obscure the player.
    pen.save();pen.setTransform(scale/2,0,0,scale/2,x/2,y/2);
    let frontAt;
    // House footprints need the decoded atlas to separate pots from doorways.
    if(!building){
      if(name==='palm')frontAt=oval(sw*.29,sh*.92,18,15);
      else if(name==='grove')frontAt=oval(sw*.52,sh*.81,sw*.45,sh*.19);
      else if(name==='cart')frontAt=box(4,sh*.46,sw*.86,sh);
      else if(name==='sign')frontAt=box(4,sh*.7,24,sh);
      else frontAt=oval(sw*.5,sh*.78,sw*.47,sh*.23);
    }
    pen.restore();
    return {name,x,y,u,v,sw,sh,w,h,base,building,frontAt};
  }).sort((a,b)=>a.base-b.base);
  function traceHouses(){
    const strip=document.createElement('canvas');
    strip.width=Math.max(...props.map(o=>o.w));strip.height=28;
    const ctx=strip.getContext('2d',{willReadFrequently:true});
    for(const o of props){
      if(!o.building||o.atlas)continue;
      const {name,x,y,u,v,sw,sh,w,h,base}=o;
      ctx.clearRect(0,0,w,28);
      ctx.drawImage(pieces,u,v,sw,sh,0,28-h,w,h);
      const data=ctx.getImageData(0,0,w,28).data,edge=new Uint16Array(w);
      const wing=name==='03-corner'||name==='05-merchant';
      const left=Math.round((wing?12:name==='02-wide'?20:4)*w/sw);
      const right=wing?w:w-Math.round(4*w/sw);
      for(let i=left;i<right;i++){
        // Only sample the base strip. Roof and window cutouts are never entrances.
        let j=27;
        while(j>=0&&data[4*(j*w+i)+3]<128)j--;
        const bottom=edge[i]=base-(j<0?0:27-j);
        const local=i*sw/w;
        const step=name==='03-corner'&&local>=300?64:name==='05-merchant'&&local>=375?128:0;
        const back=y+Math.round((85+step)*h/sh);
        pen.fillRect(x+i,back,1,bottom-back);
      }
      o.frontAt=px=>edge[Math.max(left,Math.min(right-1,Math.floor(px-x)))];
    }
  }
  // Keep drawing, depth and collision anchored to the same sprite instance.
  function place(name,cx,base){
    const [u,v,sw,sh]=districtAtlas[name];
    const w=sw,h=sh,x=Math.round(cx-w/2),y=base-h;
    let floor=name==="tuft"||name==="thorn",building=false,frontAt;
    if(['temple','tower','stable','hall'].includes(name)){
      building=true;
      if(name==='tower')frontAt=oval(cx,base-h*.28,w*.48,h*.28);
      else frontAt=box(x+6,y+Math.min(95,h*.37),x+w-6,base);
    }else if(name.endsWith('Pillar'))frontAt=box(x+2,base-76,x+w-2,base+3);
    else if(name.endsWith('Stand'))frontAt=box(x+3,base-h*.52,x+w-3,base);
    else if(name==='palmA'||name==='palmB')frontAt=oval(x+w*(name==='palmA'?.53:.26),base-13,26,16);
    else if(name==='pool'){
      floor=true;
      // Trace the bank from the alpha of the pool sprite after decode.
    }else if(name==='spring')frontAt=oval(cx,base-h*.41,w*.51,h*.42);
    else if(name==='garden'||name==='pen')frontAt=box(x+4,y+24,x+w-4,base);
    else if(name==='rail')frontAt=box(x,base-13,x+w,base+3);
    else if(name==='flag')frontAt=oval(x+w*.22,base-5,10,8);
    else if(name!=='tuft'&&name!=='thorn')frontAt=oval(cx,base-h*.20,w*.45,h*.21);
    props.push({name,x,y,u,v,sw,sh,w,h,base,building,floor,frontAt,atlas:district});
  }
  for(const site of districtSites)place(...site);
  verges.forEach(([x,y],i)=>place(i%3?"tuft":"thorn",x,y));
  // Piers mark major turns. Keep the central gates and both narrow exits free.
  for(const [i,k,type] of [[0,2,2],[0,4,1],[1,3,3],[1,5,2],[2,3,0],[2,5,2],[3,2,0],[3,5,1]]){
    const cx=ramparts[i][2*k],base=ramparts[i][2*k+1]+10;
    const frontAt=box(cx-35,base-52,cx+35,base);
    props.push({name:'bastion',frontAt,x:cx-41,y:base-92,w:82,h:92,base,
      u:3+88*type,v:3,sw:82,sh:92,atlas:bastions});
  }
  // Front idle atlas in row order. Coordinates are ground pivots in town pixels.
  const residents=new Image();
  const boyWalk=new Image();
  boyWalk.src="town/boy-walk.png?v=1";
  residents.src="town/residents.png?v=4";
  const sites=[
    ['Spice merchant',1416,598,21],['Fruit seller',986,616,17],
    ['Pickpocket',1280,820,14],['Scholar',1638,732,16],
    ['Basket weaver',988,814,21],['Blacksmith',526,1360,24],
    ['High priestess',1884,714,19],['Local girl',1264,2130,13],
    ['Feline traveler',806,2210,18],['Water keeper',994,2072,16],
    ['Oasis spirit',1130,1778,12],['Guard captain',1238,316,18],
    ['Carpet merchant',1434,808,19],
    ['Traveling merchant',878,563,16],
    ['Street performer',1187,1024,15],
    ['Temple apprentice',1594,587,14],
    ['Oracle',2024,725,21],
    ['Temple guardian',1748,685,24],
    ['Water carrier',1288,1994,18],
    ['Fisherman',869,1600,16],
    ['Herbalist',1590,1018,16],
    ['Mother',1470,2182,20],
    ['Boy',1268,2254,12],
    ['Teenage girl',1800,1904,16],
    ['Smith apprentice',333,1364,17],
    ['Potter',1946,2216,17],
    ['Carpenter',593,1816,17],
    ['Stable master',560,2562,25],
    ['Stable boy',367,2464,13],
    ['Neighborhood grandma',1800,2540,16],
    ['Veteran guard',1016,2684,19],
    ['Rookie guard',2180,1416,15],
    ['Desert nomad',1248,2592,16],
    ['Retired adventurer',1962,1502,17],
    ['Sleepy man',596,572,17],
    ['Mysterious stranger',470,797,15]
  ];
  // Oasis Quiet Idles in atlas order. Four holds and a phase offset, all in ms.
  const timing=[
    [760,480,610,550,0],
    [600,440,530,430,420],
    [600,360,550,490,840],
    [850,480,580,490,1260],
    [640,420,510,430,1680],
    [830,470,580,520,2100],
    [860,640,820,680,2520],
    [660,380,520,440,940],
    [720,510,620,550,960],
    [820,500,580,500,1380],
    [500,500,500,500,200],
    [780,500,620,500,2220],
    [760,480,610,550,190],
    [600,440,530,430,560],
    [660,380,520,440,930],
    [850,480,580,490,1300],
    [860,640,820,680,1670],
    [780,500,620,500,2040],
    [830,470,580,520,10],
    [720,510,620,550,380],
    [850,480,580,490,750],
    [600,440,530,430,1520],
    [600,360,550,490,1890],
    [760,480,610,550,1860],
    [830,470,580,520,2230],
    [720,510,620,550,200],
    [660,380,520,440,1370],
    [780,500,620,500,940],
    [600,360,550,490,110],
    [860,640,820,680,480],
    [760,480,610,550,2050],
    [830,470,580,520,20],
    [720,510,620,550,390],
    [850,480,580,490,760],
    [860,640,820,680,2330],
    [780,500,620,500,1500]
  ];
  function idleFrame(i,time){
    const [a,b,c,d,phase]=timing[i];
    const t=(time+phase)%(a+b+c+d);
    return t<a?0:t<a+b?1:t<a+b+c?2:3;
  }
  sites.forEach(([name,cx,base,r],i)=>{
    if(i<12)oval(cx,base-3,r,9);
    props.push({name,npc:true,idleIndex:i,r,x:cx-40,y:base-104,base,w:80,h:104,
      u:i%6*128+24,v:Math.floor(i/6)*128+8,sw:80,sh:104,atlas:residents,walkAtlas:i===22?boyWalk:null,
      frontAt(){return this.base}});
  });
  const life=oasisLife(props.filter(o=>o.npc&&o.idleIndex>=12),terrainBlocked,width,height);
  let walls;
  props.sort((a,b)=>a.base-b.base);
  let pixels,visible=[],seed=1703;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const terrain=document.createElement('canvas');
  terrain.width=width;terrain.height=height;
  function layRoads(){
    const g=terrain.getContext('2d');
    g.fillStyle=g.createPattern(groundArt,'repeat');g.fillRect(0,0,width,height);
    const roads=[
      'M1120 3010 L1118 2330 Q1120 2230 1020 2100 Q915 1890 824 1660 Q742 1390 930 1070 Q993 940 1190 879',
      'M1118 2310 C1180 2110 1545 1700 1510 1340 Q1480 1010 1190 879 L1190 375 Q1190 320 1150 218 L1150 -10',
      'M-10 1455 Q430 1458 794 1460 M1510 1470 Q1950 1482 2410 1460',
      'M1190 876 Q1525 743 1812 635 M1190 876 Q930 962 650 1000',
      'M1244 2146 Q1475 2171 1805 2160 M951 1945 Q760 1845 489 1836'];
    g.lineJoin='round';g.lineCap='round';
    // Union each road at every width so intersections have no end caps.
    const paths=roads.map(d=>new Path2D(d));
    const trail=document.createElement('canvas');
    trail.width=width;trail.height=height;
    const r=trail.getContext('2d');r.lineCap='round';r.lineJoin='round';
    for(let k=0;k<7;k++){
      r.strokeStyle=['#d29659','#e3ae6f','#eebc84','#f2c68e','#f8ce98','#fdd9a3','#ffe3b2'][k];
      for(const [i,p] of paths.entries()){
        r.lineWidth=(i<2?98:i===2?83:71)-k*6;r.stroke(p);
      }
    }
    g.globalAlpha=.54;g.drawImage(trail,0,0);g.globalAlpha=1;
    const lane=r.getImageData(0,0,width,height).data;
    // Broken sandstone chips instead of a hard-edged border.
    for(let i=0;i<47000;i++){
      const x=rand()*width|0,y=rand()*height|0,j=(y*width+x)*4;
      if(!lane[j+3]||lane[j]>245)continue;
      const size=rand()**3*4+1;
      g.fillStyle=rand()>.48?'#b475424b':'#ffefbf94';
      g.beginPath();g.ellipse(x,y,size,size*.48,rand()*2,0,7);g.fill();
    }
    for(let j=0;j<9000;j++){
      const x=rand()*width,y=rand()*height;
      g.fillStyle=j%3?'#a463342e':'#fff5c780';
      g.fillRect(x,y,rand()*4+.5,rand()*1.7+.5);
    }
    for(const o of props.filter(p=>p.floor)){
      g.drawImage(district,o.u,o.v,o.sw,o.sh,o.x,o.y,o.w,o.h);
      if(o.name==="pool")pen.drawImage(district,o.u,o.v,o.sw,o.sh,o.x,o.y,o.w,o.h);
    }
  }
  const shadows=new Map();
  const ready=Promise.all([groundArt.decode(),pieces.decode(),district.decode(),bastions.decode(),residents.decode(),boyWalk.decode()]).then(()=>{
    traceHouses();
    layRoads();
    walls=buildRamparts(ramparts,district,districtAtlas.block,pen,terrain.getContext("2d"));
    pixels=pen.getImageData(0,0,mask.width,mask.height).data;
    life.init();
    for(const art of [pieces,district,bastions]){
      const sheet=document.createElement('canvas');
      sheet.width=art.width;sheet.height=art.height;
      const ctx=sheet.getContext('2d');
      ctx.drawImage(art,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#4f2735';ctx.fillRect(0,0,art.width,art.height);
      shadows.set(art,sheet);
    }
  });
  function terrainBlocked(x,y){
    if(!pixels||x<30||x>width-30||y<78||y>height-10)return true;
    const i=4*((y>>1)*mask.width+(x>>1))+3;
    return !!(pixels[i-24]||pixels[i]||pixels[i+24]);
  }
  function blocked(x,y){return terrainBlocked(x,y)||life.blocked(x,y)}
  function ground(g,l,t,x,y,time=performance.now()){
    const {width:w,height:h}=g.canvas;
    g.drawImage(terrain,l,t,w,h,0,0,w,h);
    visible=props.filter(o=>!o.floor&&o.x<l+w&&o.y<t+h&&o.x+o.w+28>l&&o.base+18>t).sort((a,b)=>a.base-b.base);
    g.save();g.globalAlpha=.31;
    for(const o of visible){
      if(o.npc){
        // Sample once for both depth passes. Leave the shadow and footprint fixed.
        o.frame=idleFrame(o.idleIndex,time);
        o.walkCell=o.walking?o.walkRow*6+Math.floor(o.walkDistance/10):null;
        g.fillStyle='#543749';
        g.beginPath();g.ellipse(o.x+40-l,o.base-t-2,o.r,5,0,0,Math.PI*2);g.fill();
        continue;
      }
      const n=o.building?18:o.w>110?10:6;
      g.drawImage(shadows.get(o.atlas||pieces),o.u,o.v,o.sw,o.sh,o.x-l+n,o.y-t+Math.round(n*.62),o.w,o.h);
    }
    g.restore();paint(g,l,t,x,y,false);
  }
  function paint(g,l,t,x,y,front=true,opacity=1){
    g.save();g.imageSmoothingEnabled=true;
    // Only the player-sized area behind a wall needs a foreground pass.
    if(front){
      g.save();g.globalAlpha=opacity;
      g.beginPath();g.rect(x-l-48,y-t-80,96,96);g.clip();
      for(const {sprite,left,top,behind} of walls){
        if(x+48>left&&x-48<left+sprite.width&&y+16>top&&y-80<top+sprite.height&&
           pen.isPointInPath(behind,x/2,y/2))
          g.drawImage(sprite,left-l,top-t);
      }
      g.restore();
    }
    for(const o of visible){
      if(front!==(o.frontAt(x)>y))continue;
      if(front&&o.npc){
        const overlap=Math.max(0,Math.abs(o.x+40-x)-o.r,o.y-y);
        g.globalAlpha=opacity+(1-opacity)*Math.min(1,overlap/15);
      }else if(front)g.globalAlpha=opacity+(1-opacity)*Math.min(1,Math.max(0,o.x-x,x-o.x-o.w,o.y-y)/28);
      if(o.npc&&o.walkCell!=null){
        const k=o.walkCell;
        g.drawImage(o.walkAtlas,24+128*(k%6),8+128*Math.floor(k/6),o.sw,o.sh,o.x-l,o.y-t,o.w,o.h);
        continue;
      }
      const v=o.npc?o.v+768*o.frame:o.v;
      g.drawImage(o.atlas||pieces,o.u,v,o.sw,o.sh,o.x-l,o.y-t,o.w,o.h);
    }
    g.restore();
  }
  return {life,terrainBlocked,scenery:props,occlusionOpacity:.28,unit,width,height,spawn,stops,blocked,ground,paint,ready};
}
