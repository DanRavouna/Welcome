// Coordinates in the route and landmark tables are tile centres. North = 1, east = 2, south = 4, west = 8.
function forgottenForest() {
  const tile=128, side=24, size=tile*side, px=n=>Math.round((n+.5)*tile);
  const spawn=[px(11),px(22)];
  // Fixed foot position. Clockwise from south in screen coordinates.
  const entranceWatcher={x:spawn[0],y:spawn[1]-96,facing:0};
  function facePlayer(x,y){
    const dx=x-entranceWatcher.x,dy=y-entranceWatcher.y;
    if(dx||dy)entranceWatcher.facing=Math.round(Math.atan2(-dx,dy)*4/Math.PI)&7;
  }
  const regions=['Deepwood','Ancient Grove','Robot Graveyard','Rocky Passage','Crossroads','Flower Creek','Mechanical Ruins','South Entrance','Quiet Glade'];
  const paths=new Uint8Array(side*side), river=new Uint8Array(side*side);
  const index=(i,j)=>j*side+i;
  function trail(grid,coords) {
    let [x,y]=coords;
    for(let k=2;k<coords.length;k+=2) {
      const a=coords[k],b=coords[k+1],dx=Math.sign(a-x),dy=Math.sign(b-y);
      if(dx&&dy)throw Error('Diagonal tile connection');
      while(x!==a||y!==b) {
        grid[index(x,y)]|=dx>0?2:dx<0?8:dy>0?4:1;
        x+=dx;y+=dy;
        grid[index(x,y)]|=dx>0?8:dx<0?2:dy>0?1:4;
      }
    }
  }
  // The south trail splits around the grove. The two banks rejoin at both bridges.
  const routes=[
    [11,23,11,18,12,18,12,16,10,16,10,14,11,14,11,11,12,11,12,9,11,9,11,7,12,7,12,6],
    [12,6,9,6,9,5,8,5,8,3,9,3,9,2,13,2,13,3,15,3,15,5,14,5,14,6,12,6],
    [15,5,17,5,17,4,19,4,19,3,21,3],
    [17,5,17,6,19,6,19,8,20,8,22,8,22,10,23,10,23,12,22,12,22,15,18,15,18,14,16,14,16,12,15,12,15,10,16,10,16,9,19,9,19,8,20,8],
    [18,15,17,15,17,17,16,17,16,18,17,18,17,20,18,20,18,21,20,21],
    [12,9,14,9,14,10,15,10],
    [11,11,13,11,13,12,15,12],
    [12,16,13,16,13,14,14,14,14,13,15,13,15,12],
    [11,19,11,18,14,18,14,16,17,16],
    [11,14,12,14,12,13,13,13,13,12],
    [11,11,9,11,9,10,7,10,7,11,6,11,6,12,4,12,4,13,3,13,3,14,2,14,2,15,4,15,4,16,6,16,6,15,8,15,8,14,10,14],
    [7,10,7,8,6,8,6,7,4,7,4,6,2,6,2,5,3,5,3,3,4,3,4,2,3,2,3,1],
    [4,3,6,3,6,4,8,4],
    [6,16,6,17,4,17,4,18,3,18,3,19,2,19,2,21,4,21,4,20,6,20,6,19,7,19,7,17,10,17,10,16],
    [6,12,7,12,7,13,8,13,8,14]
  ];
  routes.forEach(route=>trail(paths,route));
  trail(river,[22,0,22,4,21,4,21,6,20,6,20,10,21,10,21,12,20,12,20,13,19,13,19,16,20,16,20,18,21,18,21,23]);
  river[22]|=1;river[index(21,23)]|=4; paths[index(11,23)]|=4;
  const bridges=[[20,8],[19,15]];
  const woods=new Uint8Array(side*side);
  const assets={},props=[],bins=Array.from(paths,()=>[]);
  const trees=['ancient','elder','shadow','crooked','Trees-ash','Trees-lean','Trees-fork','Trees-twist'];
  let seed=8302;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  function place(name,i,j,scale=1,solid=false,radius){
    const x=px(i),y=px(j),img=assets[name],tree=trees.includes(name);
    const w=Math.round(img.width*scale),h=Math.round(img.height*scale);
    const p={name,x,y,img,w,h,tree,left:x-Math.round(w/2),top:y-Math.round(h*(tree ? 0.85:name==='bridge' ? 0.52:.72))};
    if(solid||tree){
      p.rx=radius??Math.round(w*(tree ? 0.15:.34))+9;p.ry=Math.round(p.rx*.49)+4;
      for(let a=Math.floor((x-p.rx)/128);a<=Math.floor((x+p.rx)/128);a++)
        for(let b=Math.floor((y-p.ry)/128);b<=Math.floor((y+p.ry)/128);b++)
          if(a>=0&&b>=0&&a<side&&b<side)bins[index(a,b)].push(p);
    }
    props.push(p);
  }
  // Major silhouettes stay hand placed. Smaller plants use a fixed seed.
  // Optional fifth field preserves the original collision radius independently of the drawing.
  const landmarks=[
    ['ancient',11.5,4.6,1.45],['wheel',10.05,4.85],['gears',13.25,5.05],['roots',11,5.18],['relic-chest',12.4,5.12,1,30],
    ['wreck-split',17.65,2.85,1,107],['wreck-prone',16.2,3.7,1,71],['dormant-seated',19.25,2.1,1,76],['wreck-supine',19.12,5.15,1,83],
    ['relic-beak',17.1,3.2,1,46],['dormant-kneeling',20.1,4.4,1,38],['relic-skull',18.35,4.83,1,29],
    ['cliff',2.3,9.4,1.45],['steps',3.8,10.58,1.38],['ledge',1.3,11.65,1.42],['cliff',1.5,13.1],['granite',4.8,14.35],
    ['elder',9.4,12.84,1.07],['crooked',13.35,10.35,.76],['elder',11.5,15.43,.69],['stump',14.15,11.48],
    ['wreck-hollow',4.2,19.3,1,81],['wheel',5.9,18.15],['dormant-curled',2.1,17.87,1,63],['gears',3.5,22.1],['relic-leg',5.05,21.23,1,40],
    ['relic-claw',1.22,20.15,1,45],['relic-arm',5.55,19.04,1,45],['relic-spine',6.2,21.35,1,46],['relic-foot',4.91,18.54,1,29],
    ['elder',9.5,21.8,1.3],['shadow',13,22.2,1.36],['log',12.5,20.24],
    ['ancient',19.92,19.73,1.12],['dormant-stump',19.48,20.29,1,60],['stars',18.85,20.55],['bloom',20.3,20.54,.68],
    ['shadow',2,3.98],['crooked',4.85,5.75],['Trees-lean',3.7,4.92],['log',2.26,2.58,.82]
  ];
  const small=['Nature-flowers','Nature-fern','Nature-grass','Nature-groundcover','Nature-blue-bush','Nature-sage-bush','Nature-flower-bush','Nature-broadleaf','Nature-boulder','Nature-slate','Nature-stones','Nature-lichen-rock'];
  const names=[...new Set([...trees,...small,...landmarks.map(l=>l[0]),'fern','thicket','bridge','path-16','creek-16','wood-16','watcher'])];
  function populate(){
    for(const [n,i,j,s,radius] of landmarks)place(n,i,j,s,!['stars','bloom','gears','roots'].includes(n),radius);
    for(const [i,j] of bridges)place('bridge',i,j);
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const k=index(i,j),meadow=i>=16&&j>=7&&j<=15;
      if(river[k]||paths[k])continue;
      const gap=landmarks.some(([,x,y])=>Math.hypot(x-i,y-j)<1.25);
      const dense=i<7&&j<8;
      const fringe=i===0||j===0||i===23||j===23;
      const glade=i>=18&&i<=20&&j>=19&&j<=22;
      if(!meadow&&!glade&&(dense||fringe||((13*i+17*j)%7<4)))woods[k]=1;
      if(!(j===23&&i>=17&&i<=20)&&!gap&&!glade&&!meadow&&random()<(dense||fringe ? 0.96:.78)){
        const group=dense||fringe?['shadow','elder','shadow','crooked']:['shadow','crooked','elder','shadow','elder',...trees.slice(4)];
        place(pick(group),i+random()*.26-.13,j+random()*.24-.12,(fringe ? 0.9:.68)+random()*.31);
      }else if(!gap)place(meadow||glade?pick(['bloom','stars','fern']):pick(['thicket','fern','granite','stump']),i,j,.66+random()*.46);
      for(let a=0;a<(meadow?6:4);a++){
        const plant=meadow||glade?pick(['stars','bloom','Nature-flowers','Nature-groundcover','fern']):pick(small);
        place(plant,i+random()*.9-.45,j+random()*.9-.45,.5+random()*.6);
      }
    }
    // Bank detail and forest-floor transitions never block travel.
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const k=index(i,j);
      if(river[k]===5&&!paths[k]){
        for(const sign of [-1,1])for(const offset of [-.34,.14,.39])
          place(pick(['Nature-stones','Nature-grass','Nature-flowers']),i+sign*.41,j+offset,.6+random()*.22);
      }
      if(woods[k])woods[k]=(woods[k-side]?1:0)|(i<23&&woods[k+1]?2:0)|(woods[k+side]?4:0)|(i&&woods[k-1]?8:0);
    }
    const {x,y}=entranceWatcher;
    props.push({name:'watcher',img:assets.watcher,x,y,left:x-64,top:y-110,w:128,h:128});
    props.sort((a,b)=>a.y-b.y);
  }
  function blocked(x,y){
    if(x<30||y<78||x>size-30||y>size-15)return true;
    const i=x>>7,j=y>>7,k=index(i,j),mask=river[k];
    if(mask){
      const a=x-px(i),b=y-px(j);
      if(bridges.some(([a,b])=>i===a&&j===b))return Math.abs(b)>30&&Math.abs(a)<54;
      if(mask===5)return Math.abs(a)<54;
      if(mask===10)return Math.abs(b)<54;
      const radius=Math.hypot(a-(mask&2?64:-64),b-(mask&1?-64:64));
      return Math.abs(radius-64)<54;
    }
    return bins[k].some(p=>((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1);
  }
  function move(x,y,tx,ty){
    const count=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/4)),dx=(tx-x)/count,dy=(ty-y)/count;
    for(let n=0;n<count;n++){
      if(!blocked(x+dx,y))x+=dx;
      if(!blocked(x,y+dy))y+=dy;
    }
    return [x,y];
  }
  let visible=[];
  function ground(g,left,top,x,y){
    facePlayer(x,y);
    const right=left+g.canvas.width,bottom=top+g.canvas.height;
    for(let j=top>>7;j<=Math.min(side-1,bottom>>7);j++)
      for(let i=left>>7;i<=Math.min(side-1,right>>7);i++){
        const k=index(i,j),mask=river[k]||paths[k]||woods[k];
        const sheet=assets[river[k]?'creek-16':woods[k]?'wood-16':'path-16'];
        g.drawImage(sheet,(mask%4)*128,(mask>>2)*128,128,128,i*128-left,j*128-top,128,128);
      }
    visible=props.filter(p=>p.left<right&&p.top<bottom&&p.left+p.w>left&&p.top+p.h>top);
    for(const p of visible){
      if(p.name==='bridge'||p.name==='stars'||p.name==='bloom')continue;
      g.fillStyle=p.tree?'#0c294443':'#0b304122';
      g.beginPath();
      const radius=p.name==='watcher'?25:p.w*.39;
      g.ellipse(p.x-left,p.y-top,radius,radius/3,0,0,Math.PI*2);g.fill();
    }
    paint(g,left,top,x,y,false,forest.occlusionOpacity);
  }
  function paint(g,left,top,x,y,front=true,opacity=1){
    for(const p of visible){
      if(front!==(p.name!=='bridge'&&p.y>y))continue;
      const coversWatcher=p.tree&&p.y>entranceWatcher.y&&p.top<entranceWatcher.y&&Math.abs(p.x-entranceWatcher.x)<p.w*.45+24;
      if(coversWatcher)g.globalAlpha=opacity;
      else if(front&&p.h>60){
        const edge=Math.max(Math.abs(x-p.x)-(p.name==='watcher'?29:p.w*.43),p.top-y+8);
        g.globalAlpha=opacity+(1-opacity)*Math.max(0,Math.min(1,(edge+8)/32));
      }else g.globalAlpha=1;
      if(p.name==='watcher'){
        const i=entranceWatcher.facing;
        g.drawImage(p.img,(i%4)*128,(i>>2)*128,128,128,p.left-left,p.top-top,p.w,p.h);
      }else g.drawImage(p.img,p.left-left,p.top-top,p.w,p.h);
    }
    g.globalAlpha=1;
  }
  const ready=Promise.all(names.map(async name=>{
    const img=assets[name]=new Image();
    img.src='forest/'+(name.includes('-')&&/^[A-Z]/.test(name)?'':'grove/')+name+'.png';
    await img.decode();
  })).then(populate);
  const stops={'South entrance':spawn,'Crossroads':[px(11),px(11)],'Ancient grove':[px(12),px(6)],
    'West passage':[px(4),px(12)],'East bank':[px(22),px(8)],'Quiet glade':[px(20),px(21)]};
  const forest={size,spawn,entranceWatcher,stops,regions,ready,blocked,move,ground,paint,occlusionOpacity:.26,paths,river,props,bridges};
  return forest;
}
