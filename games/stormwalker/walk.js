// Bake four six-pose diagonal walk cycles once from the original pixel-art parts.
// Native 96px cells, pivot (48,80). Each shoe has its own projected ground
// contact. Paint the far leg first, then the near leg, tunic and head.
function diagonalPixels(source) {
  const stride=576, atlas=new Uint32Array(stride*384);
  const pixel=(r,f,x,y)=>source[(96*r+y)*stride+96*f+x];
  for(let back=0;back<2;back++) for(let f=0;f<6;f++){
    const row=back?3:0;
    const put=(x,y,c)=>{
      if(!(c>>>24))return;
      atlas[(back*192+y)*stride+f*96+x]=c;
      atlas[(back*192+96+y)*stride+f*96+95-x]=c;
    };
    // The side sheet starts at heel strike. Follow each foot through
    // contact, loading, passing, toe-off, lift and swing.
    for(const near of [false,true]){
      const phase=(f+(near?0:3))%6;
      const right=near===!!back;
      const dx=48+(right?5:-5)+[9,3,-3,-9,-6,6][phase];
      const dy=(near?79:74)+(back?-1:1)*[5,2,-2,-5,-3,3][phase]-[0,0,0,0,4,3][phase];
      const hip=48+(right?4:-4);
      // Fully exposed shoe variants from the profile cycle.
      const pose=[0,1,2,3,2,1][phase];
      const sx=[60,52,44,36][pose], sy=[79,80,80,79][pose];
      for(let y=54;y<dy;y++){
        const u=Math.min(1,(y-54)/(dy-59));
        const yy=Math.max(57,Math.round(sy-(dy-y)*Math.min(1.4,(sy-57)/(dy-54))));
        const srcHip=[53,50,46,42][pose];
        const srcX=srcHip+(sx-srcHip)*Math.max(0,Math.min(1,(yy-58)/12));
        const joint=hip+(dx-hip)*u;
        for(let x=-10;x<=10;x++){
          const xx=Math.round(srcX+x*1.18);
          if(pose===0 && xx<48 || pose===3 && xx>=48 || pose===1 && xx<Math.min(42,38+(yy-57)*.30) || pose===2 && xx>Math.max(53,51+(yy-57)*.41))continue;
          let c=pixel(2,pose,xx,yy);
          if(!near)c=(c&0xff000000)|((c&0xfcfcfc)>>>2)*3;
          put(Math.round(joint)+x,y,c);
        }
      }
    }
    // The near shoulder swings opposite the lead shoe.
    const body=back?(6-f)%6:(f+3)%6;
    for(let y=35;y<=58;y++)for(let x=31;x<66;x++){
      if(back?x>=57:x<39)continue;
      if(y>=43 && (back?x===56:x===39)){
        put(x,y,pixel(row,1,back?55:40,y));continue;
      }
      if(y>=43 && x>=40 && x<56) {
        put(x,y,pixel(row,1,x,y));continue;
      }
      if(y>=56 && (x<38||x>58))continue;
      put(x,y,pixel(row,body,x,y));
    }
    // Shoulder, forearm and glove masks, specified per source key.
    const arm=[
      [[42,50],[40,49],[36,45],[32,41],[29,38],[29,37]],
      [[42,50],[40,50],[39,47],[37,45],[36,44],[35,43],[35,43]],
      [[41,50],[40,50],[40,49],[41,50],[43,54],[46,54],[46,54]],
      [[41,50],[40,51],[41,52],[45,58],[50,65],[56,65]],
      [[41,50],[40,50],[40,49],[42,52],[44,56],[48,59],[50,59]],
      [[42,50],[40,50],[40,47],[39,46],[39,47],[39,47],[39,47]]
    ][f];
    for(let y=35;y<35+4*arm.length;y++){
      const [lo,hi]=arm[(y-35)>>2];
      for(let x=lo;x<=hi;x++){
        const offset=back?10:-6;
        if(f===3 && (y>=56 || (y>=49&&x<y+1))) continue;
        put(x+offset-Math.round((x-45)*.20),y+(back?1:2),pixel(2,f,x,y));
      }
    }
    for(let y=4;y<=43;y++)for(let x=20;x<76;x++){
      if(back){
        if(y>34){
          const c=pixel(3,body,x,y);
          if((c&255)<(c>>16&255)+8 || x<36 || x>60)continue;
        }
        const shift=Math.round(3-Math.max(0,y-14)*.27);
        put(x+shift,y,pixel(3,body,x,y));
      }else{
        if(y>34 && x>39 && x<50 || y>39)continue;
        if(y>32 && x<40 && (pixel(2,f,x,y)&255)>220)continue;
        put(x-1,y+1,pixel(2,f,x,y));
      }
    }
  }
  // Close isolated pinholes where two masks meet.
  for(let y=1;y<383;y++)for(let x=1;x<575;x++){
    const i=y*stride+x;
    if(!atlas[i] && atlas[i-1] && atlas[i+1] && atlas[i-stride] && atlas[i+stride])atlas[i]=atlas[i-stride];
  }
  return atlas;
}

let diagonalSheet, walkFacing=0, stickVector=null;
function bakeWalk(image){
  const sheet=document.createElement('canvas');
  sheet.width=576; sheet.height=384;
  if(image.naturalWidth!==sheet.width || image.naturalHeight!==sheet.height)throw Error('Expected 6x4 walk poses');
  const ctx=sheet.getContext('2d');
  ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,576,384);
  const pixels=new Uint32Array(rgba.data.buffer);
  pixels.set(diagonalPixels(pixels));
  ctx.putImageData(rgba,0,0);
  diagonalSheet=sheet;
}

// Clockwise from east. 0..3 index the unchanged sheet, 4..7 the new sheet.
function nearestWalk(vx,vy){
  return [2,4,0,5,1,7,3,6][Math.round(Math.atan2(vy,vx)*4/Math.PI)&7];
}
function fourWay(vx,vy){
  return Math.abs(vx)>=Math.abs(vy)?(vx>0?2:1):(vy>0?0:3);
}
function motion(){
  if(stickVector)return stickVector;
  const down=i=>Number(keys.has(codes[i])||keys.has(codes[i+4]));
  const vx=down(2)-down(1), vy=down(0)-down(3);
  const length=Math.hypot(vx,vy);
  return length?{vx:vx/length,vy:vy/length}:null;
}
function drawWalk(ctx,facing,phase,left,top){
  ctx.drawImage(facing<4?s:diagonalSheet,phase*96,(facing%4)*96,96,96,left,top,96,96);
}
