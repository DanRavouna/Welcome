const $=id=>document.getElementById(id), icons={
folder:'M2 6V4h7l3 3h10v13H2V6Zm0 4h20',save:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',pin:'M8 3h8l-1 8 4 4H5l4-4-1-8Zm4 12v7',grid:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',axes:'M2 12h20M12 2v20M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0',prev:'M6 5v14m12-14L8 12l10 7z',next:'M18 5v14M6 5l10 7-10 7z',play:'M6 4v16l13-8Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z'}
function icon(key){return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="'+(['play','pause'].includes(key)?'currentColor':'none')+'"><path d="'+icons[key]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
const num=n=>String(n).padStart(2,'0'),card=[2,0,1,3],assets={},sets={},range=n=>Array.from({length:n},(_,i)=>i)
function shot(img,x,y,w=96,h=96){return {img,x:x*w,y:y*h,w,h}}
function spec(name,dirs,frames,cell,loop=frames){sets[name]={name,dirs,frames,cell,loop}}
spec('Impact',32,1,d=>shot(assets['impact-floor'],d%8,d>>3))
spec('Original',32,1,d=>shot(assets.impact,d%8,d>>3))
for(let k of ['Walk','Sprint'])spec(k,32,k==='Sprint'?7:6,(d,p)=>shot(assets[k+'-'+num((d>>2)+1)],p,d%4),6)
for(let i of [0,1])spec('Fist '+(i+1),4,4,(d,p)=>shot(assets.attack,p,card[d]+i*4))
spec('Idle',4,1,d=>shot(assets.idle,0,card[d]))
let set=sets.Impact,d=0,p=0,turn=true,playing=false,zoom=0,pinned=null,axes=false,last=0,drag,custom
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v)),active=()=>turn?d:p,len=()=>turn?set.dirs:set.frames,deg=i=>+(i*360/set.dirs).toFixed(2)+'°',title=()=>set.name+' · '+deg(d)+(set.frames>1?' · '+phase(p):''),phase=i=>set.name==='Sprint'&&i===6?'Start/stop':num(i+1)
function paint(c,f,guide=false){
 c.width=f.w;c.height=f.h;let g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(f.img,f.x,f.y,f.w,f.h,0,0,f.w,f.h)
 if(guide){g.fillStyle='#64e8e3b0';g.fillRect(Math.floor(f.w/2),0,1,f.h);g.fillRect(0,f.h===96?80:Math.floor(f.h/2),f.w,1)}
}
// Parallel projection of the ground plane. The sprite remains an untouched bitmap.
const floorFields=Array.from($('floorSettings').querySelectorAll('input'))
for(const id of ['current','ref']){
 const plane=document.createElement('canvas')
 plane.className='plane'
 plane.setAttribute('aria-hidden','true')
 $(id).append(plane)
}
function floorGuides(box,sprite,k,heading){
 const plane=box.querySelector('.plane')
 plane.hidden=$('floorSettings').hidden
 if(plane.hidden)return
 const w=box.clientWidth,h=box.clientHeight,dpr=Math.min(2,devicePixelRatio)
 const light=['White','Sage'].includes($('colors').querySelector('[aria-pressed=true]')?.title)
 const [elevation,rotation,spacing,opacity]=floorFields.map(el=>Number(el.value))
 const key=[w,h,dpr,k,sprite.height,heading,light,elevation,rotation,spacing,opacity].join('/')
 if(plane.dataset.key===key)return
 plane.dataset.key=key
 plane.width=Math.round(w*dpr);plane.height=Math.round(h*dpr)
 const g=plane.getContext('2d'),rad=Math.PI/180,tilt=Math.sin(elevation*rad)
 const origin=h/2+(sprite.height===96?32:sprite.height/3)*k
 const angle=rotation*rad,cs=Math.cos(angle),sn=Math.sin(angle)
 const ink=light?'#132e42':'#a7d9ff',accent=light?'#913907':'#ffbf5b'
 const point=(x,y)=>[w/2+x*cs-y*sn,origin+tilt*(x*sn+y*cs)]
 const radius=Math.min(w*.44,h*.48,48*k,Math.max(24,(h-origin-10)/tilt))
 g.scale(dpr,dpr)
 function line(a,b,color,alpha,width=1){
   g.beginPath();g.moveTo(...a);g.lineTo(...b)
   g.strokeStyle=color;g.globalAlpha=alpha*opacity/100;g.lineWidth=width;g.stroke()
 }
 const step=Math.max(1,spacing*k),extent=Math.hypot(w/2,Math.max(origin,h-origin)/tilt)
 const fade=g.createLinearGradient(0,origin-radius*tilt-60,0,origin)
 fade.addColorStop(0,ink+'00');fade.addColorStop(1,ink)
 const n=Math.ceil(extent/step)
 for(let i=-n;i<=n;i++){
   const a=i*step,strength=i===0?.85:i%4===0?.53:.29
   line(point(a,-extent),point(a,extent),fade,strength)
   line(point(-extent,a),point(extent,a),fade,strength)
 }
 const center=point(0,0)
 const ray=(a,r)=>point(Math.cos(a)*r,Math.sin(a)*r)
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   line(ray(a,radius*.19),ray(a,radius),ink,i%4===0?.82:.44)
 }
 g.globalAlpha=opacity/100;g.strokeStyle=ink;g.lineWidth=1.3
 g.beginPath();g.ellipse(...center,radius,radius*tilt,0,0,2*Math.PI);g.stroke()
 const tip=ray(heading,radius)
 line(center,tip,accent,1,3)
 for(const pt of [center,tip]){
   g.beginPath();g.arc(...pt,4,0,Math.PI*2);g.fillStyle=accent;g.fill()
 }
}
function adjustFloor(){
 for(const el of floorFields)el.previousElementSibling.value=el.value+({spacing:' px',opacity:'%'}[el.id]||'°')
 fit()
}
for(const el of floorFields)el.oninput=adjustFloor
$('floor').onclick=()=>{
 const hide=!$('floorSettings').hidden
 $('floorSettings').hidden=hide;$('resetFloor').hidden=hide
 pressed($('floor'),!hide);fit()
}
$('resetFloor').onclick=()=>{for(const el of floorFields)el.value=el.defaultValue;adjustFloor()}
function fit(){
 for(let id of ['current','ref']){
 let box=$(id),c=box.querySelector('canvas'),s=Math.min(box.clientWidth/c.width,box.clientHeight/c.height)
 if(!s)continue
 let k=zoom||Math.max(0.05,s*($('floorSettings').hidden ? .93 : .84))
 c.style.width=c.width*k+'px';c.style.height=c.height*k+'px'
 floorGuides(box,c,k,id==='ref'?pinned.heading:2*Math.PI*d/set.dirs)
 }
 $('zoom').textContent=zoom?zoom+'×':'Fit'
}
new ResizeObserver(fit).observe($('stage'))
function dial(){
 let c=$('dial'),g=c.getContext('2d');g.clearRect(0,0,480,480);g.save();g.translate(240,240)
 const tau=2*Math.PI,a=tau*d/set.dirs
 g.beginPath();g.arc(0,0,179,0,tau);g.strokeStyle='#3a4251';g.lineWidth=2;g.stroke()
 for(let i=0;i<set.dirs;i++){
 g.save();g.rotate(i*tau/set.dirs);g.fillStyle=i===d?'#ffc36a':i%(set.dirs/4)===0?'#bac5d7':'#68748a'
 g.fillRect(150,-3,25,6);if(i===d){g.beginPath();g.arc(178,0,12,0,tau);g.fill()}g.restore()
 }
 g.textAlign='center';g.textBaseline='middle';g.font='600 27px Segoe UI, sans-serif'
 ;['E','S','W','N'].forEach((t,i)=>{g.fillStyle=i*set.dirs/4===d?'#ffc36a':'#b9c3d4';g.fillText(t,213*Math.cos(i*tau/4),213*Math.sin(i*tau/4))})
 g.rotate(a);g.fillStyle='#ffc36a';g.beginPath();g.moveTo(139,0);g.lineTo(95,-15);g.lineTo(95,15);g.fill();g.rotate(-a)
 g.fillStyle='white';g.font='bold 43px monospace';g.fillText(deg(d),0,1);g.restore()
 c.setAttribute('aria-valuemax',set.dirs-1);c.setAttribute('aria-valuemin',0);c.setAttribute('aria-valuenow',d);c.setAttribute('aria-valuetext',deg(d))
 $('heading').textContent=num(d+1)+' / '+num(set.dirs)
}
function draw(){
 let f=set.cell(d,p);paint($('current').querySelector('canvas'),f,axes)
 $('current').querySelector('span').textContent=pinned?title():''
 if(pinned){paint($('ref').querySelector('canvas'),pinned.f,axes);$('ref').querySelector('span').textContent=pinned.name}
 $('badge').textContent=set.name+'  /  '+(turn?deg(d):phase(p));$('dims').textContent=f.w+' × '+f.h+' px'
 $('counter').textContent=num(active()+1)+' / '+num(len())
 let strip=$('strip');Array.from(strip.children).forEach((b,i)=>pressed(b,i===active()))
 let item=strip.children[active()];if(item){let left=item.offsetLeft-strip.children[0].offsetLeft;if(left<strip.scrollLeft||left+item.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=left-strip.clientWidth/2+item.offsetWidth/2}
 fit();dial()
}
function strip(){
 $('striptitle').textContent=turn?'Directions':'Poses · '+deg(d)
 $('strip').replaceChildren()
 for(let i of range(len())){
 let b=document.createElement('button'),c=document.createElement('canvas')
 paint(c,turn?set.cell(i,p):set.cell(d,i));b.append(c,turn?deg(i):phase(i))
 b.onclick=()=>{play(false);seek(i)};$('strip').append(b)
 }
 draw()
}
function seek(i){i=(i+len())%len();if(turn)d=i;else p=i;draw()}
function play(v){playing=v;last=performance.now();$('play').innerHTML=icon(v?'pause':'play');$('play').title=v?'Pause':'Play';$('play').setAttribute('aria-label',$('play').title)}
function tick(now){
 if(playing&&now-last>=1000/+$('fps').value){let interval=1000/+$('fps').value;last=now-Math.min(now-last-interval,interval/2);seek(active()+1>=(turn?set.dirs:set.loop)?0:active()+1)}
 requestAnimationFrame(tick)
}
function mode(v){turn=v;pressed($('rotate'),v);pressed($('cycle'),!v);$('cycle').disabled=set.frames===1;$('rotate').disabled=set.dirs===1;strip()}
function select(s){
 let angle=d/set.dirs;set=s;d=Math.round(angle*s.dirs)%s.dirs;p=0
 $('tabs').replaceChildren()
 for(let item of Object.values(sets)){let b=document.createElement('button');b.textContent=item.name;pressed(b,set===item);b.onclick=()=>select(item);$('tabs').append(b)}
 $('tabs').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
 $('fps').value=s.frames===1?8:10;$('fps').oninput();mode(s.frames===1);play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
function face(x){d=(x+set.dirs)%set.dirs;if(turn){play(false);draw()}else strip()}
function bind(el,fn){el.onpointerdown=e=>{if(e.target.closest('button'))return;el.setPointerCapture(e.pointerId);drag={x:e.clientX,d};fn(e)};el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))fn(e)}}
bind($('dial'),e=>{let r=$('dial').getBoundingClientRect();face(Math.round(Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*set.dirs/(2*Math.PI)))})
bind($('stage'),e=>face((drag.d+Math.round((e.clientX-drag.x)*set.dirs/$('stage').clientWidth))%set.dirs))
$('play').onclick=()=>play(!playing)
function step(n){play(false);seek(active()+n)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('rotate').onclick=()=>mode(true);$('cycle').onclick=()=>mode(false)
$('fps').oninput=()=>$('rate').textContent=$('fps').value+' fps'
$('pin').onclick=()=>{pinned=pinned?null:{f:set.cell(d,p),name:title(),heading:2*Math.PI*d/set.dirs};$('ref').hidden=!pinned;pressed($('pin'),!!pinned);$('pin').querySelector('b').textContent=pinned?'Unpin':'Pin pose';zoom=0;draw()}
$('grid').onclick=()=>pressed($('grid'),$('stage').classList.toggle('grid'));pressed($('grid'),false)
$('axes').onclick=()=>{axes=!axes;pressed($('axes'),axes);draw()}
for(let [name,color] of Object.entries({Slate:'#283448',Black:'#090b10',Sage:'#a1aa92',White:'#edeff3'})){
 let b=document.createElement('button');b.title=name;b.innerHTML='<span style="background:'+color+'"></span>';b.onclick=()=>{for(let a of $('colors').children)pressed(a,a===b);$('stage').style.setProperty('--stage',color);$('stage').style.setProperty('--line',['White','Sage'].includes(name)?'#00000012':'#ffffff0d')};$('colors').append(b)
}
$('colors').firstChild.click()
$('colors').addEventListener('click',fit)
adjustFloor()
$('zoom').onclick=()=>{zoom=0;fit()}
for(let [id,sign] of [['minus',-1],['plus',1]])$(id).onclick=()=>{let c=$('current').querySelector('canvas');zoom=Math.min(12,Math.max(1,(zoom||Math.round(c.clientWidth/c.width))+sign));fit()}
$('save').onclick=()=>{play(false);let c=document.createElement('canvas');paint(c,set.cell(d,p));let a=document.createElement('a');a.href=c.toDataURL();a.download=set.name+'-'+deg(d)+'-'+num(p+1)+'.png';a.click()}
document.onkeydown=e=>{if($('import').open||e.target.tagName==='INPUT')return
 if(e.code==='Space'){e.preventDefault();play(!playing)}
 if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();let n=e.code==='ArrowLeft'?-1:1;if(e.target===$('dial'))face(d+n);else step(n)}
 if(e.code==='KeyP'&&!e.ctrlKey&&!e.metaKey)$('pin').click()
}
$('open').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 let file=e.target.files[0];if(!file)return;play(false);custom=new Image();custom.src=URL.createObjectURL(file)
 try{await custom.decode();$('filename').textContent=file.name+' · '+custom.width+' × '+custom.height;$('cols').value=custom.width%96?1:custom.width/96;$('rows').value=custom.height%96?1:custom.height/96;$('one').checked=false;$('error').textContent='';$('import').showModal()}
 catch{alert('Could not read that image. Choose a PNG sheet.')}finally{URL.revokeObjectURL(custom.src);e.target.value=''}
}
$('cancel').onclick=()=>$('import').close()
$('settings').onsubmit=e=>{e.preventDefault();let a=+$('cols').value,b=+$('rows').value,img=custom,w=img.width/a,h=img.height/b,one=$('one').checked
 if(!Number.isInteger(w)||!Number.isInteger(h)||a*b>512){$('error').textContent='Use a grid of up to 512 equal, whole-pixel cells.';return}
 spec('Local',one?a*b:b,one?1:a,(i,j)=>shot(img,one?i%a:j,one?Math.floor(i/a):i,w,h));$('import').close();select(sets.Local)
}
async function start(){
 let names=['impact-floor','impact','attack','idle',...['Walk','Sprint'].flatMap(k=>range(8).map(i=>k+'-'+num(i+1)))]
 await Promise.all(names.map(async n=>{let img=new Image();img.src=(/^(Walk|Sprint)-/.test(n)?'../walk32/':'assets/')+n+'.png';await img.decode();assets[n]=img}))
 $('status').hidden=true;select(set);requestAnimationFrame(tick)
}
start().catch(e=>{$('status').textContent='Sprite loading failed. Reload to retry.';console.error(e)})
