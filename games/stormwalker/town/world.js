// Painted landmarks use the 800 × 1000 planning map. Player and atlas use native pixels.
function oasisTown(){
  const width=3200,height=4000,spawn=[1496,3088];
  const stops={'Spawn':spawn,'South gate':[1496,3376],'Fountain':[1520,2940],'West passage':[644,1932],
    'East passage':[2480,1972],'Market':[1584,1220],'North gate':[1600,460],
    'Temple':[1952,1040],'Homes':[2176,2896]};
  const groundArt=new Image(),pieces=new Image();
  groundArt.src='town/ground.webp?v=1';
  pieces.src='town/pieces.webp?v=1';
  const ready=Promise.all([groundArt.decode(),pieces.decode()]);
  // Keep the four entrances open. Beyond the wall the desert ends at the map edge.
  const ring=[[399,56],[570,63],[662,87],[704,140],[734,258],[742,368],[735,488],
    [731,554],[754,701],[729,799],[690,839],[595,877],[490,912],[357,917],
    [194,906],[91,851],[42,769],[54,578],[57,465],[55,358],[25,251],[67,152],[142,93],[262,68]];
  const walls=ring.map(([x,y],i)=>{
    const [a,b]=ring[(i+1)%ring.length],u=a-x,v=b-y;
    return (p,q)=>{
      const t=Math.max(0,Math.min(1,((p-x)*u+(q-y)*v)/(u*u+v*v)));
      return (p-x-u*t)**2+(q-y-v*t)**2<19*19;
    };
  });
  const boxes=[
    [342,38,384,111],[416,38,457,111],[309,865,357,962],[391,865,439,962],
    [500,105,696,246],[510,248,714,342],[295,91,355,130],
    [313,140,379,197],[299,201,354,248],[323,236,382,293],
    [399,138,460,182],[414,184,466,236],[410,239,461,288],
    [59,657,298,723],[61,720,107,779],[253,720,299,775],[103,769,272,827]
  ];
  const ellipses=[[139,154,55,51],[384,665,34,31],[387,473,103,124],
    [323,469,42,64],[367,561,56,39],[441,560,29,42],[408,368,42,20],
    [357,326,17,12],[481,145,16,12],[268,692,18,11]];
  const props=oasisPieces.map(([name,x,y,u,v,w,h])=>{
    const large=w>=240,tree=name==='palm';
    return {name,x,y,u,v,w,h,base:y+h,margin:tree?w*.37:large?5:w*.08,
      depth:large?Math.min(146,h*.52):tree?26:h*.51};
  }).sort((a,b)=>a.base-b.base);
  function blocked(x,y){
    if(x<30||x>width-30||y<78||y>height-10)return true;
    const p=x/4,q=y/4;
    const opening=(p>384&&p<416&&q<112)||(p>357&&p<391&&q>864)||
      (p<100&&q>477&&q<490)||(p>699&&q>484&&q<496);
    if(!opening&&walls.some(test=>test(p,q)))return true;
    return boxes.some(([l,t,r,b])=>p>=l&&p<=r&&q>=t&&q<=b)||
      ellipses.some(([cx,cy,a,b])=>((p-cx)/a)**2+((q-cy)/b)**2<=1)||
      props.some(o=>x>o.x+o.margin-8&&x<o.x+o.w-o.margin+8&&y>o.base-o.depth&&y<o.base+4);
  }
  let visible=[];
  function ground(g,l,t,x,y){
    const {width:w,height:h}=g.canvas;
    g.save();g.imageSmoothingEnabled=true;
    g.drawImage(groundArt,-l,-t,width,height);g.restore();
    visible=props.filter(o=>o.x<l+w&&o.y<t+h&&o.x+o.w+28>l&&o.base+18>t);
    g.save();g.filter='brightness(0.24)';g.globalAlpha=.32;
    for(const o of visible){
      const n=o.w>=240?26:o.w>120?14:7;
      g.drawImage(pieces,o.u,o.v,o.w,o.h,o.x-l+n,o.y-t+Math.round(n*.62),o.w,o.h);
    }
    g.restore();paint(g,l,t,x,y,false);
  }
  function paint(g,l,t,x,y,front=true){
    for(const o of visible){
      if(front!==(o.base>y))continue;
      if(front)g.globalAlpha=.28+.72*Math.min(1,Math.max(0,o.x-x,x-o.x-o.w,o.y-y)/28);
      g.drawImage(pieces,o.u,o.v,o.w,o.h,o.x-l,o.y-t,o.w,o.h);
    }
    g.globalAlpha=1;
  }
  return {width,height,spawn,stops,blocked,ground,paint,ready};
}
