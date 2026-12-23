// Optional display effect only. Never write back to either sprite sheet.
const walkBlend = (() => {
  const byId = id => document.getElementById(id);
  const toggle = byId('walkBlend'), strength = byId('blendStrength'), duration = byId('blendDuration');
  const size = 96, count = size*size, poses = new Map();
  const surface = document.createElement('canvas');
  surface.width = surface.height = size;
  const ctx = surface.getContext('2d', {willReadFrequently:true});
  const output = ctx.createImageData(size,size);
  let current = -1, from = null, started = 0, span = 0;

  function reset(){ current = -1; from = null; }
  function controls(){
    toggle.classList.toggle('on',toggle.getAttribute('aria-pressed')==='true');
    toggle.textContent = toggle.classList.contains('on') ? 'Walk blend · On' : 'Walk blend · Off';
    strength.nextElementSibling.value = strength.value+'%';
    duration.nextElementSibling.value = duration.value+' ms';
  }
  toggle.onclick = () => {
    toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'));
    reset(); controls(); toggle.blur();
  };
  for(const input of [strength,duration]){
    input.oninput = controls;
    input.onkeydown = event => { if(event.code.startsWith('Arrow')) event.stopPropagation(); };
  }
  controls();

  // Match local silhouettes by their alpha-weighted centers. A summed area
  // table gives the mass and first moments of each 17x17 patch in O(1).
  function pose(id){
    if(poses.has(id)) return poses.get(id);
    ctx.clearRect(0,0,size,size);
    drawWalk(ctx,Math.floor(id/6),id%6,0,0);
    const rgba = ctx.getImageData(0,0,size,size).data;
    const flow = new Float32Array(2*count);
    const pitch = size+1;
    const tables = Array.from({length:3},()=>new Int32Array(pitch*pitch));
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const a = rgba[4*(y*size+x)+3], i = (y+1)*pitch+x+1;
      for(let k=0;k<3;k++){
        const t = tables[k];
        t[i] = t[i-1]+t[i-pitch]-t[i-pitch-1]+a*(k===0?1:k===1?x:y);
      }
    }
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const l=Math.max(0,x-8), r=Math.min(size,x+9);
      const u=Math.max(0,y-8)*pitch, b=Math.min(size,y+9)*pitch;
      const sum = t => t[b+r]-t[b+l]-t[u+r]+t[u+l];
      const mass = sum(tables[0]), i = 2*(y*size+x);
      // Fade the displacement out where a patch has little information.
      const denom = mass+255*12;
      flow[i] = (sum(tables[1])-mass*x)/denom;
      flow[i+1] = (sum(tables[2])-mass*y)/denom;
    }
    const result = {rgba,flow};
    poses.set(id,result);
    return result;
  }

  function sample(x,y){
    x=Math.round(x); y=Math.round(y);
    return x<0||x>=size||y<0||y>=size ? -1 : 4*(y*size+x);
  }
  function morph(a,b,t){
    const out = output.data, u = 1-t;
    for(let i=0;i<count;i++){
      const x=i%size, y=Math.floor(i/size), j=4*i;
      const dx=b.flow[2*i]-a.flow[2*i], dy=b.flow[2*i+1]-a.flow[2*i+1];
      const p=sample(x-t*dx,y-t*dy), q=sample(x+u*dx,y+u*dy);
      const wa=p<0?0:u*a.rgba[p+3], wb=q<0?0:t*b.rgba[q+3], alpha=wa+wb;
      out[j+3]=alpha;
      if(!alpha) continue;
      for(let k=0;k<3;k++) out[j+k]=((wa?a.rgba[p+k]*wa:0)+(wb?b.rgba[q+k]*wb:0))/alpha;
    }
    ctx.putImageData(output,0,0);
  }

  function draw(g,facing,phase,left,top,now,period){
    const id = facing*6+phase;
    if(!toggle.classList.contains('on') || !+strength.value || !+duration.value){
      reset();
      return drawWalk(g,facing,phase,left,top);
    }
    if(id!==current){
      from = current<0 ? null : pose(current);
      current = id;
      started = now;
      span = Math.min(+duration.value,period);
    }
    if(from && now-started<span){
      const t=1-(1-Math.max(0,now-started)/span)*+strength.value/100;
      morph(from,pose(current),t);
      g.drawImage(surface,left,top);
    }else{
      from = null;
      drawWalk(g,facing,phase,left,top);
    }
  }
  return {draw,reset};
})();
