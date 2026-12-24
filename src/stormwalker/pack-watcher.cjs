// Run from the repo root with Node and ImageMagick. Preserve the eight supplied drawings.
const {execFileSync}=require('node:child_process');
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:8*1024*1024});
const pixels=convert([__dirname+'/watcher.webp','-depth','8','rgb:-']);
if(pixels.length!==1536*768*3)throw Error('Expected the 1536x768 idle sheet');
const atlas=Buffer.alloc(512*256*4);
// Ground contact centres in source pixels, clockwise from south.
const feet=[[195,321],[574,316],[985,316],[1370,301],[194,691],[565,679],[916,689],[1338,684]];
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
  const art=convert(['-size','384x384','-depth','8','rgba:-','-filter','Lanczos','-resize','128x128','rgba:-'],cell);
  for(let row=0;row<128;row++)art.copy(atlas,((128*(i>>2)+row)*512+128*(i%4))*4,row*512,(row+1)*512);
}
convert(['-size','512x256','-depth','8','rgba:-','-strip','-define','png:exclude-chunk=date,time','PNG32:games/stormwalker/forest/grove/watcher.png'],atlas);
