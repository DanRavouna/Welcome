// Run from the repo root with Node and ImageMagick. Preserve the eight supplied drawings.
const {execFileSync}=require('node:child_process');
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:8*1024*1024});
const pixels=convert([__dirname+'/watcher.webp','-depth','8','rgb:-']);
if(pixels.length!==1536*768*3)throw Error('Expected the 1536x768 idle sheet');
const atlas=Buffer.alloc(512*256*4);
// Ground contact centres in source pixels, clockwise from south.
const feet=[[195,321],[574,316],[985,316],[1370,301],[194,691],[565,679],[916,689],[1338,684]];
// Project the diagonal shoulder and ankle axes from the original sheet.
// Each pair is [left x, right x, midpoint y, existing drop] in cell pixels.
// At 30 degrees elevation the vertical drop is half the horizontal span.
// Positive on SW/NE, negative on NW/SE. Preserve head and toe extrema.
const guides={
  1:[[130,225,77,-4],[166,240,271,12]],
  3:[[184,240,89,-22],[178,241,281,-10]],
  5:[[127,192,72,20],[124,187,259,12]],
  7:[[134,224,68,14],[125,191,262,-14]]
};
function project(i,cell,x,y){
  const [shoulder,ankle]=guides[i], sign=i===1||i===5?1:-1;
  const src=Buffer.from(cell);
  function offset([l,r,,drop],u){
    return (sign*(r-l)/2-drop)*Math.max(-.5,Math.min(.5,(u-l)/(r-l)-.5));
  }
  // Register the upper and lower landmarks separately so the torso remains upright.
  for(let col=0;col<384;col++){
    const u=col+x%384-192, origin=330-y%384;
    const a=offset(shoulder,u), b=offset(ankle,u);
    // Keep the crown and beak rigid near the top of each view.
    const anchors=[[0,0],[shoulder[2],a],[ankle[2],b],[390,b]];
    for(let row=0;row<384;row++){
      const v=row-origin;
      let j=0;
      while(j<2 && v>anchors[j+1][0]+anchors[j+1][1])j++;
      const [lo,d]=anchors[j], [hi,e]=anchors[j+1];
      const t=Math.max(0,Math.min(1,(v-lo-d)/(hi+e-lo-d)));
      let shift=d+(e-d)*t;
      if(i===1||i===7){
        // The beak projects forward of the shoulder line.
        const side=i===1?u:384-u;
        const head=Math.max(0,Math.min(1,(165-v)/35))*Math.max(0,Math.min(1,(156-side)/36));
        shift=shift*(1-head)-head*5;
      }
      const from=Math.round(row-shift);
      const k=(row*384+col)*4, start=(from*384+col)*4;
      if(from>=0&&from<384)cell.writeUInt32LE(src.readUInt32LE(start),k);
      else cell.writeUInt32LE(0,k);
    }
  }
}
// Use only existing sprite colors after resampling. Match visible bounds exactly.
function register(art,original){
  function bounds(data){
    let l=128,r=0,t=128,b=0;
    for(let i=0;i<16384;i++)if(data[i*4+3]>=128){
      l=Math.min(l,i%128);r=Math.max(r,i%128);
      t=Math.min(t,i>>7);b=Math.max(b,i>>7);
    }
    return [l,r,t,b];
  }
  const [l,r,t,b]=bounds(original),[L,R,T,B]=bounds(art);
  const palette=[...new Set(Array.from({length:16384},(_,i)=>original.readUInt32LE(4*i)).filter(n=>n>>>24))];
  const out=Buffer.alloc(art.length);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=Math.round(L+(x-l)*(R-L)/(r-l)),v=Math.round(T+(y-t)*(B-T)/(b-t));
    if(u<0||u>127||v<0||v>127)continue;
    const k=4*(v*128+u),alpha=art[k+3];
    if(!alpha)continue;
    let best=Infinity,color=0;
    for(const n of palette){
      const da=(n>>>24)-alpha;
      if((n>>>24>=128)!==(alpha>=128)||da*da*3>=best)continue;
      const score=da*da*3+(art[k]-(n&255))**2+(art[k+1]-(n>>8&255))**2+(art[k+2]-(n>>16&255))**2;
      if(score<best){best=score;color=n;if(!score)break}
    }
    out.writeUInt32LE(color,4*(128*y+x));
  }
  if(String(bounds(out))!==String(bounds(original)))throw Error('Frame size changed');
  return out;
}
for(const [i,[x,y]] of feet.entries()){
  const cell=Buffer.alloc(384*384*4);
  for(let v=0;v<384;v++)for(let u=0;u<384;u++){
    const a=x+u-192,b=y+v-330;
    if(Math.floor(a/384)!==i%4||Math.floor(b/384)!==(i>>2))continue;
    const k=(b*1536+a)*3,j=(v*384+u)*4;
    const r=pixels[k],g=pixels[k+1],blue=pixels[k+2];
    // Separate warm metal, cool lights and dark outlines from compressed plum backdrop.
    const distance=Math.max(Math.abs(r-33),Math.abs(g-25),Math.abs(blue-28));
    pixels.copy(cell,j,k,k+3);
    cell[j+3]=Math.min(255,Math.max(0,Math.max(distance-10,r-blue-12)*30));
  }
  const resize=()=>convert(['-size','384x384','-depth','8','rgba:-','-filter','Lanczos','-resize','128x128','rgba:-'],cell);
  let art=resize();
  if(guides[i]){project(i,cell,x,y);art=register(resize(),art)}
  for(let row=0;row<128;row++)art.copy(atlas,((128*(i>>2)+row)*512+128*(i%4))*4,row*512,(row+1)*512);
}
convert(['-size','512x256','-depth','8','rgba:-','-strip','-define','png:exclude-chunk=date,time','PNG32:games/stormwalker/forest/grove/watcher.png'],atlas);
