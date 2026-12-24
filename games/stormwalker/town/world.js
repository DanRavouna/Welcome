function oasisTown(){
  // Apply one town scale to scenery, placement, routes and collisions. Player stays native.
  const unit=.75,width=3200*unit,height=4000*unit;
  const at=n=>Math.round(n*unit);
  const spawn=[1120,2312];
  const landmarks={'South gate':[1496,3376],'Fountain':[1536,2880],'West passage':[644,1932],
    'East passage':[2480,1972],'Market':[1584,1220],'North gate':[1600,460],
    'Temple':[1952,1040],'Homes':[2176,2896]};
  const stops={Spawn:spawn};
  for(const [name,point] of Object.entries(landmarks))stops[name]=point.map(at);
  const groundArt=new Image(),pieces=new Image();
  groundArt.src='town/ground.webp?v=1';
  pieces.src='town/pieces.webp?v=1';
  const ready=Promise.all([groundArt.decode(),pieces.decode()]);
  // Trace foot contacts in a 1000 x 1250 view. Keep the four wall breaks explicit.
  // Rasterize once at 2 world pixels per sample. Movement and the debug map share it.
  const mask=document.createElement('canvas');
  mask.width=width/2;mask.height=height/2;
  const pen=mask.getContext('2d',{willReadFrequently:true});
  pen.scale(width/2000,height/2500);pen.lineJoin='round';pen.lineCap='round';
  function path(points,stroke=0){
    pen.beginPath();
    for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
    if(stroke){pen.lineWidth=stroke;pen.stroke()}else pen.fill();
  }
  function box(x,y,r,b){pen.fillRect(x,y,r-x,b-y)}
  function oval(x,y,w,h){
    pen.beginPath();pen.ellipse(x,y,w,h,0,0,Math.PI*2);pen.fill();
  }
  path([69,578,59,522,70,435,61,390,29,324,42,270,86,172,150,119,207,104,313,69,425,77,454,81],34);
  path([546,78,589,72,707,77,772,80,831,100,861,140,900,222,925,328,937,453,943,515,926,582],35);
  path([68,632,58,718,39,840,50,943,69,989,113,1055,165,1093,234,1123,334,1147,412,1147],34);
  path([930,641,924,693,947,799,960,903,932,984,901,1042,830,1090,754,1129,683,1149,592,1145,520,1145],36);
  box(429,44,482,135);box(517,44,572,135);
  box(386,1082,444,1194);box(491,1082,548,1194);
  // Stone outcrops beyond the town.
  oval(46,85,56,51);oval(820,34,58,25);oval(951,1112,60,51);
  // Watchtower, tent legs, temple terraces and herb beds.
  oval(174,183,65,70);
  path([366,119,425,102,444,148,375,166]);
  path([393,200,470,178,487,242,394,250]);
  path([377,258,438,251,434,309,374,315]);
  path([402,304,480,301,477,365,407,368]);
  path([501,172,562,164,578,222,503,230]);
  box(517,226,583,295);box(517,295,574,359);
  path([625,292,625,177,648,174,648,126,706,126,706,104,808,104,808,126,843,126,843,181,867,181,867,290,838,290,838,307,657,307,657,292]);
  box(639,317,750,429);box(761,316,822,428);box(823,299,891,429);
  // Shore follows the stones, with space to walk around the palms.
  path([349,630,360,586,383,552,402,543,425,473,456,446,489,437,534,451,567,480,579,538,602,564,619,610,588,637,557,686,550,718,507,740,460,752,417,731,376,703]);
  for(const pt of [[480,835,43,35],[446,796,13,12],[512,796,13,12],[446,874,13,13],[510,874,13,13],
    [408,566,27,29],[382,616,23,21],[547,719,22,27],[586,550,14,13],[595,188,16,13],[86,268,13,13],[618,246,9,14]])oval(...pt);
  // Stable fence and watering trough leave the yard accessible at the stair landing.
  path([80,815,113,792,180,792,180,809,325,809,325,839,372,839,372,963,316,963,316,903,135,903,135,971,79,971]);
  path([130,966,148,1008,195,1021,277,1031,312,1016,325,994],12);
  box(248,975,299,1002);box(134,927,164,963);
  const props=oasisPieces.map(([name,left,top,u,v,sw,sh,factor])=>{
    const x=at(left),y=at(top),scale=factor*unit;
    const w=Math.round(sw*scale),h=Math.round(sh*scale),base=y+h;
    const building=sw>=240;
    // Local footprints move and resize with the sprite. Roof overhangs can obscure the player.
    pen.save();pen.setTransform(scale/2,0,0,scale/2,x/2,y/2);
    if(building){
      const top=85;
      if(name==='03-corner'){
        box(12,top,300,sh-10);box(300,top+64,sw,sh-10);
      }else if(name==='05-merchant'){
        box(12,top,375,sh-14);box(375,top+128,sw,sh-14);
      }else box(name==='02-wide'?20:4,top,sw-4,sh-5);
    }else if(name==='palm')oval(sw*.29,sh*.92,18,15);
    else if(name==='grove')oval(sw*.52,sh*.81,sw*.45,sh*.19);
    else if(name==='cart')box(4,sh*.46,sw*.86,sh);
    else if(name==='sign')box(4,sh*.7,24,sh);
    else oval(sw*.5,sh*.78,sw*.47,sh*.23);
    pen.restore();
    return {name,x,y,u,v,sw,sh,w,h,base,building};
  }).sort((a,b)=>a.base-b.base);
  const pixels=pen.getImageData(0,0,mask.width,mask.height).data;
  function blocked(x,y){
    if(x<30||x>width-30||y<78||y>height-10)return true;
    // Test both sides of the planted foot as well as its centre.
    const i=4*((y>>1)*mask.width+(x>>1))+3;
    return !!(pixels[i-24]||pixels[i]||pixels[i+24]);
  }
  let visible=[];
  function ground(g,l,t,x,y){
    const {width:w,height:h}=g.canvas;
    g.save();g.imageSmoothingEnabled=true;
    g.drawImage(groundArt,-l,-t,width,height);g.restore();
    visible=props.filter(o=>o.x<l+w&&o.y<t+h&&o.x+o.w+28>l&&o.base+18>t);
    g.save();g.filter='brightness(0.24)';g.globalAlpha=.32;
    for(const o of visible){
      const n=at(o.building?26:o.sw>120?14:7);
      g.drawImage(pieces,o.u,o.v,o.sw,o.sh,o.x-l+n,o.y-t+Math.round(n*.62),o.w,o.h);
    }
    g.restore();paint(g,l,t,x,y,false);
  }
  function paint(g,l,t,x,y,front=true,opacity=1){
    g.save();g.imageSmoothingEnabled=true;
    for(const o of visible){
      if(front!==(o.base>y))continue;
      if(front)g.globalAlpha=opacity+(1-opacity)*Math.min(1,Math.max(0,o.x-x,x-o.x-o.w,o.y-y)/28);
      g.drawImage(pieces,o.u,o.v,o.sw,o.sh,o.x-l,o.y-t,o.w,o.h);
    }
    g.restore();
  }
  return {unit,width,height,spawn,stops,blocked,ground,paint,occlusionOpacity:.28,ready};
}
