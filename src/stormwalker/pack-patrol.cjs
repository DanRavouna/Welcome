// Run from repository root. Restore solid interiors and use the idle ink at
// the silhouette. Never run the cleanup twice on an already packed sprite.
const {execFileSync}=require('node:child_process');
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:8<<20});
const read=file=>convert([file,'-depth','8','rgba:-']);
const src=read(__dirname+'/patrol-source.png'),dst=Buffer.alloc(src.length);
const folder='games/stormwalker/forest/grove/';
const idle=read(folder+'watcher.png');
const side=128,area=side*side;
if(src.length!==1024*1024*4||idle.length!==512*256*4)throw Error('Unexpected sprite dimensions');
const cross=[-1,1,-side,side],around=[...cross,-129,-127,127,129];
let restored=0;
for(let frame=0;frame<64;frame++){
  const dir=frame>>3,base=(dir*128*1024+frame%8*128)*4;
  const at=i=>base+4*((i>>7)*1024+i%128);
  if(frame===55){
    // Reserve two rows above the highest east-facing pose for the outline.
    for(let y=127;y>=2;y--)src.copy(src,at(y*128),at((y-2)*128),at((y-2)*128)+512);
    for(let i=0;i<256;i++)src.writeUInt32LE(0xff1c1921,at(i));
  }
  const alpha=Uint8ClampedArray.from({length:area},(_,i)=>{
    const k=at(i),r=src[k],g=src[k+1],b=src[k+2];
    // Dark bronze has more green than blue. The plum matte does not.
    return Math.max((g-b+2)*55,(r-34)*28,(b-38)*24);
  });
  const ink=[],palette=new Set();
  for(let i=0;i<area;i++){
    const k=4*(((dir>>2)*128+(i>>7))*512+dir%4*128+i%128);
    if(idle[k+3]>190)palette.add(idle.readUInt32LE(k)&0xffffff);
    if(idle[k+3]>225&&idle[k]<65)ink.push(idle.readUInt32LE(k)&0xffffff);
  }
  ink.sort((a,b)=>(a&255)-(b&255));
  const outline=ink[Math.floor(ink.length*.2)];
  // Repair thin breaks and pinholes while leaving open air between limbs.
  const solid=alpha.map(a=>+(a>=112));
  for(let i=258;i<area-258;i++){
    if(solid[i])continue;
    for(const d of [1,128,127,129]){
      if((alpha[i-d]>135&&alpha[i+d]>135)||
         (alpha[i]>0&&alpha[i-d]>185&&alpha[i+2*d]>185)||
         (alpha[i]>0&&alpha[i-2*d]>185&&alpha[i+d]>185)){
        solid[i]=1;break;
      }
    }
  }
  // Fill only small enclosed cavities. The large gaps around the arms are intentional.
  const seen=new Uint8Array(area);
  for(let i=0;i<area;i++){
    if(solid[i]||seen[i])continue;
    const q=[i];seen[i]=1;
    for(let n=0;n<q.length;n++)for(const d of cross){
      const k=q[n]+d;
      if(k<0||k>=area||seen[k]||solid[k]||Math.abs((q[n]%128)-(k%128))>1)continue;
      q.push(k);seen[k]=1;
    }
    if(q.length<=18)for(const k of q)solid[k]=1;
  }
  for(let i=0;i<area;i++){
    const k=at(i);
    if(solid[i]){
      if(alpha[i]<112)restored++;
      let color=outline,best=Infinity;
      if(alpha[i]>=175)for(const n of palette){
        const score=(src[k]-(n&255))**2+(src[k+1]-((n>>8)&255))**2+(src[k+2]-(n>>16))**2;
        if(score<best){best=score;color=n;if(!score)break}
      }
      dst.writeUInt32LE(color,k);
      dst[k+3]=255;
    }else if(cross.some(d=>solid[i+d])){
      dst.writeUInt32LE(outline,k);dst[k+3]=alpha[i]>40?185:96;
    }else if(around.some(d=>solid[i+d])){
      dst.writeUInt32LE(outline,k);dst[k+3]=Math.max(alpha[i],32);
    }
    if((i%128===0||i%128===127||i<128||i>=area-128)&&solid[i])throw Error('Clipped frame '+frame);
  }
  // At half opacity every limb must still connect to the torso.
  const mask=Uint8Array.from({length:area},(_,i)=>+(dst[at(i)+3]>=128));
  const start=mask.indexOf(1);
  if(start<0)throw Error('Empty walk frame '+frame);
  const stack=[start];mask[start]=0;
  while(stack.length){
    const i=stack.pop();
    for(const d of around){
      const j=i+d;
      if(mask[j]&&Math.abs(i%128-j%128)<=1){mask[j]=0;stack.push(j)}
    }
  }
  if(mask.includes(1))throw Error('Disconnected walk frame '+frame);
}
console.log('Repaired interior pixels:',restored);
convert(['-size','1024x1024','-depth','8','rgba:-','-strip','-define','png:exclude-chunk=date,time','PNG32:'+folder+'patrol.png'],dst);
