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

  // Estimate optical flow in each direction separately on a four-pixel grid.
  // Compare color AND silhouette so a moving shoe can match across empty space.
  const stride=4, grid=25;
  function track(a,b){
    const dx=new Float32Array(grid*grid), dy=new Float32Array(grid*grid);
    const valid=new Uint8Array(grid*grid);
    const offsets=new Int32Array(25);
    let n=0;
    for(let y=-4;y<=4;y+=2) for(let x=-4;x<=4;x+=2) offsets[n++]=4*(96*y+x);
    for(let y=4;y<=88;y+=stride) for(let x=8;x<=88;x+=stride){
      const i=4*(96*y+x), node=(y/stride)*grid+x/stride;
      let mass=0;
      for(let k=0;k<25;k++) mass+=a[i+offsets[k]+3];
      if(mass<255) continue;
      let best=Infinity, bx=0, by=0;
      function consider(u,v){
        if(x+u<4||x+u>91||y+v<4||y+v>91) return;
        const delta=4*(v*96+u);
        let cost=4*(u*u+v*v);
        for(let k=0;k<25;k++){
          const p=i+offsets[k], q=p+delta;
          cost+=2*Math.abs(a[p+3]-b[q+3]);
          if(a[p+3] && b[q+3])
            cost+=Math.abs(a[p]-b[q])+Math.abs(a[p+1]-b[q+1])+Math.abs(a[p+2]-b[q+2]);
          if(cost>=best)return;
        }
        best=cost; bx=u; by=v;
      }
      consider(0,0);
      for(let v=-12;v<=12;v+=4)for(let u=-16;u<=16;u+=4) consider(u,v);
      for(let step=2;step;step>>=1){
        const cx=bx, cy=by;
        for(let v=-step;v<=step;v+=step)for(let u=-step;u<=step;u+=step)consider(cx+u,cy+v);
      }
      dx[node]=bx;dy[node]=by;valid[node]=1;
    }
    // Smooth isolated mismatches before interpolating the sparse vectors.
    const field=new Float32Array(count*2);
    for(const [axis,d] of [dx,dy].entries()){
      const smoothed=new Float32Array(d.length);
      for(let j=grid+1;j<grid*(grid-1)-1;j++){
        let sum=0, weight=0;
        for(let v=-grid;v<=grid;v+=grid)for(let u=-1;u<=1;u++){
          const k=j+v+u;
          if(!valid[k])continue;
          const w=j===k?2:1;
          sum+=w*d[k];weight+=w;
        }
        smoothed[j]=weight?sum/weight:0;
      }
      for(let i=0;i<count;i++){
        
        const x=i%size/stride, y=Math.floor(i/size)/stride;
        const j=Math.floor(y)*grid+Math.floor(x), u=x%1,v=y%1;
        field[2*i+axis]=(1-v)*((1-u)*smoothed[j]+u*smoothed[j+1])
                          +v*((1-u)*smoothed[j+grid]+u*smoothed[j+grid+1]);
      }
    }
    // Anchor the outside of each band to the corresponding silhouette.
    // Texture alone often matches one dark shoe or sleeve to the other.
    function bounds(data,y){
      let l=96,r=-1;
      for(let row=Math.max(0,y-3);row<=Math.min(95,y+3);row++)
        for(let x=0;x<96;x++) if(data[4*(row*96+x)+3]>100){
          l=Math.min(l,x);r=Math.max(r,x);
        }
      return [l,r];
    }
    for(let y=0;y<96;y++){
      const [l,r]=bounds(a,y),[L,R]=bounds(b,y);
      if(r<=l||R<=L)continue;
      for(let x=0;x<96;x++){
        const k=2*(y*96+x),u=Math.max(0,Math.min(1,(x-l)/(r-l)));
        const w=.15+.72*Math.pow(Math.abs(2*u-1),2);
        field[k]=field[k]*(1-w)+w*((1-u)*(L-l)+u*(R-r));
      }
    }
    return field;
  }

  // Distances let the contour move continuously even when one pose hides
  // a limb. Keep the nearest opaque texel for sampling along moving edges.
  const shapes=new WeakMap();
  function silhouette(a){
    if(shapes.has(a))return shapes.get(a);
    const dist=new Float32Array(count), nearest=new Int32Array(count);
    for(let i=0;i<count;i++){
      const on=a[4*i+3]>127;
      dist[i]=on?96:-96;nearest[i]=i;
    }
    for(const step of [1,-1]){
      for(let i=step>0?0:count-1;i>=0&&i<count;i+=step){
        for(let k=-1;k<3;k++){
          const j=i-step*(k===2?1:96+k);
          if(j<0||j>=count||Math.abs(j%96-i%96)>1)continue;
          const sign=dist[i]>0?1:-1;
          const candidate=dist[j]*sign<0 ? .5 : Math.abs(dist[j])+(k===0||k===2?1:1.414);
          if(candidate<Math.abs(dist[i])){
            dist[i]=candidate*sign;
            if(sign<0)nearest[i]=nearest[j];
          }
        }
      }
    }
    const result={dist,nearest};shapes.set(a,result);return result;
  }
  function render(a,b,ab,ba,t,out){
    if(t<=0 || t>=1){out.set(t<=0?a:b);return}
    const A=silhouette(a),B=silhouette(b);
    for(let i=0;i<count;i++){
      const x=i%size,y=Math.floor(i/size);
      const ax=Math.round(x-t*ab[2*i]),ay=Math.round(y-t*ab[2*i+1]);
      const bx=Math.round(x-(1-t)*ba[2*i]),by=Math.round(y-(1-t)*ba[2*i+1]);
      const p=ax<0||ax>=96||ay<0||ay>=96?0:ay*96+ax;
      const q=bx<0||bx>=96||by<0||by>=96?0:by*96+bx;
      const da=A.dist[p],db=B.dist[q],d=(1-t)*da+t*db;
      if(!(d>0)){out[4*i+3]=0;continue}
      // Prefer a contour texel at the outline, avoiding a seam through a limb.
      const useB=t>.25 && t<.75 && d<1.2 && Math.abs(da-db)>1 ? db<da : t>.5;
      const data=useB?b:a, j=4*(useB?B.nearest[q]:A.nearest[p]);
      out[4*i]=data[j];out[4*i+1]=data[j+1];out[4*i+2]=data[j+2];out[4*i+3]=255;
    }
  }
  // Read each original once. Bound the pair cache even when the stick
  // reverses direction rapidly. No generated pixels enter the pose cache.
  const flows=new Map();
  function pose(id){
    if(!poses.has(id)){
      ctx.clearRect(0,0,size,size);
      drawWalk(ctx,Math.floor(id/6),id%6,0,0);
      poses.set(id,ctx.getImageData(0,0,size,size).data);
    }
    return poses.get(id);
  }
  function pair(i,j){
    const key=i*48+j;
    if(!flows.has(key)){
      if(flows.size>=64)flows.delete(flows.keys().next().value);
      const a=pose(i),b=pose(j);
      flows.set(key,[a,b,track(a,b),track(b,a)]);
    }
    return flows.get(key);
  }
  function paint(g,i,j,t,left,top){
    if(t<=0||t>=1||i===j){
      const id=t>=1?j:i;
      drawWalk(g,Math.floor(id/6),id%6,left,top);
      return pose(id);
    }
    render(...pair(i,j),t,output.data);
    ctx.putImageData(output,0,0);
    g.drawImage(surface,left,top);
    return output.data;
  }
  function progress(fraction,period){
    const span=Math.min(1,+duration.value/period)*+strength.value/100;
    return span?Math.max(0,1-(1-fraction)/span):0;
  }

  const lastShown=new Uint8ClampedArray(count*4);
  // Fraction follows distance, so a slow frame cannot restart the blend.
  // On a heading change transition to the next phase of the new heading.
  function draw(g,facing,phase,left,top,now,period,fraction){
    const id=facing*6+phase;
    if(!toggle.classList.contains('on') || !+strength.value || !+duration.value){
      reset();
      return drawWalk(g,facing,phase,left,top);
    }
    if(current>=0 && Math.floor(current/6)!==facing){
      started=now;
      span=Math.min(+duration.value,period)*+strength.value/100;
      // Start at the displayed shape even for a turn halfway through a step.
      const end=fraction+span/period, target=facing*6+(phase+Math.floor(end))%6;
      const t=progress(end%1,period), a=lastShown.slice(), b=pose(target).slice();
      if(t>0)render(...pair(target,facing*6+(target%6+1)%6),t,b);
      from=[a,b,track(a,b),track(b,a)];
    }
    current=id;
    if(from!==null && now-started<span){
      render(...from,Math.max(0,now-started)/span,output.data);
      lastShown.set(output.data);
      ctx.putImageData(output,0,0);
      g.drawImage(surface,left,top);
      return;
    }
    from=null;
    lastShown.set(paint(g,id,6*facing+(phase+1)%6,progress(fraction,period),left,top));
  }

  // Independent quarter-speed playback with identical input on both sides.
  const dialog=byId('blendReview'), compare=byId('compareWalk');
  const view=byId('blendView').getContext('2d');
  let epoch=0, raf=0;
  function preview(now){
    if(!dialog.open)return;
    if(diagonalSheet){
      const clock=(now-epoch)/400, step=Math.floor(clock);
      const mode=byId('previewFace').value;
      const facing=mode==='turn' ? (step%2?4:2) : Number(mode);
      const phase=mode==='turn'?0:step%6;
      const id=facing*6+phase;
      const next=mode==='turn'?(facing===2?24:12):6*facing+(phase+1)%6;
      view.clearRect(0,0,192,96);
      drawWalk(view,facing,phase,0,0);
      paint(view,id,next,progress(clock-step,100),96,0);
    }
    raf=requestAnimationFrame(preview);
  }
  compare.onclick=()=>{
    dialog.showModal();
    epoch=performance.now();
    raf=requestAnimationFrame(preview);
  };
  dialog.onclose=()=>cancelAnimationFrame(raf);
  dialog.onkeydown=e=>e.stopPropagation();
  return {draw,reset};
})();
