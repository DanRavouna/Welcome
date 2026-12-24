// Build directional sprites once. A single mitered footprint drives both the
// collision mask and stonework, including the caps at the two side passages.
function buildRamparts(lines,art,block,pen,ground){
  const projection=.65,half=19,rise=34,ink='#633421';
  const [u,v]=block;
  function pattern(ctx,x,y,w,h,dw,dh){
    const tile=document.createElement('canvas');
    tile.width=dw;tile.height=dh;
    tile.getContext('2d').drawImage(art,u+x,v+y,w,h,0,0,dw,dh);
    return ctx.createPattern(tile,'repeat');
  }
  const normal=([x,y],[a,b])=>{
    const dx=a-x,dy=(b-y)/projection,d=Math.hypot(dx,dy);
    return [-dy/d,dx/d];
  };
  const contour=points=>{
    const shape=new Path2D();
    for(const [x,y] of points)shape.lineTo(x,y);
    shape.closePath();return shape;
  };
  return lines.map(line=>{
    const nodes=[];
    for(let i=0;i<line.length;i+=2)nodes.push([line[i],line[i+1]-16]);
    const edges=nodes.map(([x,y],i)=>{
      const a=normal(nodes[Math.max(0,i-1)],nodes[Math.max(1,i)]);
      const b=normal(nodes[Math.min(i,nodes.length-2)],nodes[Math.min(i+1,nodes.length-1)]);
      const scale=half/(1+a[0]*b[0]+a[1]*b[1]);
      return [-1,1].map(sign=>[x+sign*(a[0]+b[0])*scale,y+sign*(a[1]+b[1])*scale*projection]);
    });
    const ring=edges.map(e=>e[0]).concat(edges.map(e=>e[1]).reverse());
    const footprint=contour(ring);
    pen.fill(footprint);pen.lineWidth=4;pen.stroke(footprint);
    const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
    const left=Math.floor(Math.min(...xs))-3,top=Math.floor(Math.min(...ys))-rise-4;
    const sprite=document.createElement('canvas');
    sprite.width=Math.ceil(Math.max(...xs))-left+3;
    sprite.height=Math.ceil(Math.max(...ys))-top+3;
    const g=sprite.getContext('2d');
    g.translate(-left,-top);g.lineJoin='round';
    const face=pattern(g,4,15,80,36,80,rise);
    const cap=pattern(g,17,0,55,14,76,19);
    // The visible face is the lower edge extruded vertically. Near-vertical
    // runs show the coping along their length, with no repeated front faces.
    for(let i=0;i<ring.length;i++){
      const [x,y]=ring[i],[a,b]=ring[(i+1)%ring.length];
      if(a>=x)continue;
      const dx=x-a,dy=y-b;
      const panel=contour([[a,b],[x,y],[x,y-rise],[a,b-rise]]);
      g.fillStyle=ink;g.fill(panel);g.strokeStyle=ink;g.lineWidth=1.6;g.stroke(panel);
      if(dx<1)continue;
      g.save();g.clip(panel);
      const length=Math.hypot(dx,dy/projection);
      g.transform(dx/length,dy/length,0,1,a,b-rise);
      g.fillStyle=face;g.fillRect(-1,0,length+2,rise);
      g.fillStyle='rgba(69,27,24,'+(.08+.32*Math.abs(dy)/length)+')';
      g.fillRect(-1,0,length+2,rise);g.restore();
    }
    g.save();g.translate(0,-rise);
    g.fillStyle=ink;g.fill(footprint);
    let distance=0;
    for(let i=1;i<edges.length;i++){
      const [x,y]=nodes[i-1],[a,b]=nodes[i];
      const dx=a-x,dy=(b-y)/projection,len=Math.hypot(dx,dy);
      const shape=contour([...edges[i-1],edges[i][1],edges[i][0]]);
      g.save();g.clip(shape);
      g.translate(x,y);g.scale(1,projection);g.rotate(Math.atan2(dy,dx));
      g.translate(-distance,-half);
      g.fillStyle=cap;g.fillRect(distance-24,0,len+48,half*2);
      g.restore();distance+=len;
    }
    g.lineWidth=1.7;g.strokeStyle=ink;g.stroke(footprint);g.restore();
    ground.save();ground.shadowColor='#51223461';ground.shadowOffsetX=11;ground.shadowOffsetY=7;
    ground.drawImage(sprite,left,top);ground.restore();
    // Sweep the base up to the coping for the player depth test.
    const behind=new Path2D(footprint);
    for(let k=2;k<=rise;k+=2)behind.addPath(footprint,new DOMMatrix().translate(0,-k));
    return {sprite,left,top,behind};
  });
}
