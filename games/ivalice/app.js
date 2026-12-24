const catalog=`bland Bland Logo ~ Title Back
charintro Character Introductions
prologue Prologue Movie
enemy Enemy Attack
trisection Trisection
commander Commander in Training
atkteam Attack Team
unavoid Unavoidable Battle
hero Hero’s Theme
chapel A Chapel
algus Algus
worldmap World Map
shop Shop
team Team Making
pub Pub
data Data Screen
alma Alma’s Theme
decbatt Decisive Battle
remnants Remnants
anxiety Anxiety
tension1 Tension 1
tutorial Tutorial
ovelia Ovelia’s Theme
apoplexy Apoplexy
zalbag Zalbag, the Holy Knight
runpast Run Past Through the Plain
delita Delita’s Theme
backfire Back Fire
dycedarg Dycedarg’s Theme
antipyr Antipyretic
holyangel Holy Angel’s Theme
ovworries Ovelia’s Worries
understars Under the Stars
pursuit In Pursuit
requiem Requiem
pervert The Pervert
niteatk Night Attack
terror2 Terror 2
altnice Altima the Nice Body
staff Staff Credit`.split('\n').map(l=>['t'+l.split(' ')[0],l.slice(l.indexOf(' ')+1)])
const $=id=>document.getElementById(id),time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),num=i=>String(i+1).padStart(2,'0'),note=n=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n%12]+(Math.floor(n/12)-1)
const ctx=new AudioContext(),dec=new OfflineAudioContext(2,1,24000),bus=ctx.createGain();bus.connect(ctx.destination)
let score,index,parts=[],version=0,serial=0,pos=0,speed=1,solo=-1,saved=[],a=0,b=0,loop=false,playing=false,waiting=false,anchor=0,base=0,limit=0,chunk=0,scheduled=false,sources=[],cache=new Map(),drag=false,low,high
const originalId='contemplating-loneliness'
const secondId=originalId+'-ii'
const mixes=new Map([[originalId,'Contemplating-Loneliness.mp3'],[secondId,'Contemplating-Loneliness-II.mp3']])
const items=[
 ['edit-3','3 max','Open space','The original performance with its own harp and low bowed sound carried through the pauses.'],
 ['edit-4','4 max','Dialogue','The original exchange between strings and winds, with a soft low string line under the later replies.'],
 ['edit-5','5 max','Swell','The original swell and horn ending. The sustained notes overlap into the next phrase.'],
 ['loop-3','3 max','Continuous','A quiet thread carries through each pause in the melody.'],
 ['loop-4','4 max','Continuous','The inner voices keep moving under the melody.'],
 ['loop-5','5 max','Continuous','A fuller ensemble with a continuous pulse.'],
 ['max-3','3 max','Open space','A high woodwind call gives way to a low bowed reply. Listen for the long pause near the halfway point.'],
 ['max-4','4 max','Dialogue','Bowed strings and winds pass short phrases back and forth. After a pause near 0:46, the opening idea returns.'],
 ['max-5','5 max','Swell','A quiet low opening grows into a brighter swell around 0:32. A soft horn answers near the end.'],
 ['','First','Original trio','The harp leaves space for a question from the oboe, followed by a low cello reply.'],
 ['ii','Second','Rotating trio','Harp, oboe and cello give way to flute and horn before the opening voice returns.']
,['knight-3','3 max','Footsteps','The plucked bass keeps its uneven tread as the high wind enters. Near 0:53, a bowed voice takes over the thought.'],
 ['knight-4','4 max','Procession','A hesitant wind melody tries to keep pace with the plucked strings. Around 0:51 the voices briefly stand together, then fall away.'],
 ['knight-5','5 max','Homecoming','The low strings walk alone for the opening stretch. At 0:16 the melody emerges. Listen for its fuller return near 0:56.'],
 ['life-3','3 max','Side streets','A quick exchange between plucked voices. Around 0:09 the high wind joins in, racing ahead and then lingering over the same moving bass.'],
 ['life-4','4 max','Passing crowd','The high melody ducks out and leaves the pulse exposed. Around 0:18 a lower voice stretches out over it. Listen for that voice again near 1:00.'],
 ['life-5','5 max','Market day','A skipping wind and short brass replies give way to a long string line around 0:20. The busy pulse underneath stays quite regular.']
].map(([suffix,name,sub,notes])=>({id:originalId+(suffix?'-'+suffix:''),name,sub,notes}))
let current=items[15].id,master=1
catalog.push([originalId,'Contemplating Loneliness'])
const folder=catalog.length-1
const forestId='the-trees-remember-me'
const forestII=forestId+'-ii'
const forestIII=forestId+'-iii'
const isForest=id=>id===forestId||id===forestII||id===forestIII
const leadIn=id=>id===forestIII?10.45:0
let forestTake=forestIII
catalog.push([forestId,'The Trees Remember Me'])
mixes.set(forestId,'The-Trees-Remember-Me.flac')
mixes.set(forestII,mixes.get(forestId))
mixes.set(forestIII,'The-Trees-Remember-Me-III.flac')
async function switchForest(take){
 if(!score||!isForest(score.id)||take===score.id)return
 const offset=leadIn(take)-leadIn(score.id)
 const resume=playing||waiting,t=pos===0&&!playing?0:Math.max(0,now()+offset)
 const range=[a===0?0:Math.max(0,a+offset),b+offset,loop]
 if(resume)ctx.resume()
 await choose(index,take)
 if(score?.id!==take)return
 if(range[1]-range[0]>.49){[a,b,loop]=range}
 loopUI()
 jump(t)
 if(resume)start()
}
$('forest3').onclick=async()=>{
 if(!score||!isForest(score.id))return
 ctx.resume()
 const repeat=loop
 if(score.id!==forestIII)await choose(index,forestIII)
 if(score?.id!==forestIII)return
 halt()
 a=0;b=score.dur;loop=repeat;pos=0
 loopUI();paint();start()
}
$('forest1').onclick=()=>switchForest(forestId)
$('forest2').onclick=()=>switchForest(forestII)
$('forestCompare').onclick=()=>{if(!score||!isForest(score.id))return
 a=22+leadIn(score.id);b=49+leadIn(score.id);loop=true;loopUI();jump(a);if(!playing&&!waiting)start()
}
function wavDownload(buffer){
 const n=buffer.length, bytes=new ArrayBuffer(44+n*4), view=new DataView(bytes)
 function tag(offset,str){for(let j=0;j<str.length;j++)view.setUint8(offset+j,str.charCodeAt(j))}
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
 for(const [k,v] of [[4,36+n*4],[16,16],[24,48000],[28,192000],[40,n*4]])view.setUint32(k,v,true)
 for(const [k,v] of [[20,1],[22,2],[32,4],[34,16]])view.setUint16(k,v,true)
 for(let c=0;c<2;c++){
  const data=buffer.getChannelData(c)
  for(let i=0;i<n;i++)view.setInt16(44+4*i+c*2,Math.max(-32768,Math.min(32767,Math.round(data[i]*32768))),true)
 }
 return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
}
for(let [j,v] of items.entries()){
 if(j<3)mixes.set(v.id,'Loneliness-Edit-'+(j+3)+'.flac')
 else if(j<6)mixes.set(v.id,'Loneliness-Loop-'+j+'.flac')
 else if(j<9)mixes.set(v.id,'Loneliness-Max-'+(j-3)+'.mp3')
 if(j>=14)mixes.set(v.id,'Out-Among-People-'+(j-11)+'.mp3')
 else if(j>=11)mixes.set(v.id,'Returning-Knight-'+(j-8)+'.mp3')
 const btn=v.btn=document.createElement('button')
 btn.innerHTML=v.name+'<span>'+v.sub+'</span>'
 btn.onclick=async()=>{
  if(current===v.id&&score)return
  let resume=playing||waiting
  if(resume)ctx.resume()
  await choose(folder,v.id)
  if(resume&&score?.id===v.id)start()
 }
 $(j>=14?'lifeMixes':j>=11?'knightMixes':j<3?'newMixes':'oldMixes').append(btn)
}
let chunkSeconds=20
const colors=['#ffd18b','#78d6bb','#e9a28c','#b1b0ff','#84c8ef','#ed9cc1','#c7db8e','#e3b8ff']
function icon(){
 const on=playing||waiting
 $('play').setAttribute('aria-label',on?'Pause':'Play')
 $('play').innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="'+(on?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3L21 12 6 21z')+'"/></svg>'
}
let cycleStart=null
function now(){
 if(!playing)return pos
 const elapsed=base+Math.max(0,ctx.currentTime-anchor)*speed
 return cycleStart!==null&&elapsed>=limit?cycleStart+(elapsed-limit)%(limit-cycleStart):Math.min(limit,elapsed)
}
function halt(){
 pos=now();serial++;playing=waiting=false
 for(let s of sources){s.stop();s.disconnect()}sources=[];icon();$('status').textContent='Paused'
}
async function load(k){
 if(score.mix)return [[0,score.mix]]
 if(cache.has(k))return cache.get(k)
 let map=cache,id=score.id
 let promise=(async()=>{
 if(id==='thero'&&k===4)return []
 let res=await fetch(id+'/'+k+'.bin')
 if(!res.ok)throw Error('Audio unavailable')
 let bytes=await res.arrayBuffer(),v=new DataView(bytes),pending=[]
 for(let p=0;p<bytes.byteLength;){
 let i=v.getUint8(p),n=v.getUint32(p+1,true);p+=5
 pending.push(dec.decodeAudioData(bytes.slice(p,p+n)).then(buf=>[i,buf]));p+=n
 }
 return Promise.all(pending)
 })()
 map.set(k,promise)
 for(let key of map.keys())if(Math.abs(k-key)>1)map.delete(key)
 promise.catch(()=>map.delete(k))
 return promise
}
function schedule(buffers,k,offset,when){
 for(let [i,buf] of buffers){
 let src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=speed
 src.connect(parts[i].gain)
 if(cycleStart!==null){src.loop=true;src.loopStart=cycleStart;src.loopEnd=limit}
 src.start(when,offset);if(cycleStart===null)src.stop(when+(Math.min(limit,(k+1)*chunkSeconds)-chunkSeconds*k-offset)/speed);sources.push(src);src.onended=()=>{src.disconnect();sources=sources.filter(x=>x!==src)}
 }
}
function preload(id){
 let next=(chunk+1)*chunkSeconds
 scheduled=false
 if(next>=limit)return
 load(chunk+1).then(buffers=>{
 if(id!==serial||!playing)return
 let when=anchor+(next-base)/speed
 if(when<ctx.currentTime){jump(next);return}
 schedule(buffers,chunk+1,0,when);scheduled=true
 }).catch(()=>{})
}
async function start(){
 if(!score)return
 if(ctx.state!=='running')ctx.resume()
 halt();let id=serial
 limit=loop?b:score.dur;cycleStart=loop&&score.mix?a:null
 if(pos>=limit-.005||(loop&&pos<a))pos=loop?a:0
 waiting=true;icon();$('status').textContent='Loading parts…';chunk=Math.floor(pos/chunkSeconds)
 try{
 let buffers=await load(chunk)
 if(id!==serial)return
 base=pos;anchor=ctx.currentTime+.045
 schedule(buffers,chunk,base-chunk*chunkSeconds,anchor)
 playing=true;waiting=false;icon();$('status').textContent='Playing';preload(id)
 }catch(e){if(id===serial){halt();$('status').textContent='Audio unavailable · retry Play'}}
}
function jump(t){
 if(!score)return
 let resume=playing||waiting;halt();pos=Math.min(score.dur,Math.max(0,t));paint()
 if(resume)start()
}
function paint(){
 let t=now()
 $('clock').textContent=time(t);$('needle').style.left=100*t/score.dur+'%'
 if(!drag)$('seek').value=t
 if(score.mix)return
 let tempo=score.tempo.findLast(e=>e[0]<=t)?.[1]||120,m=score.meter.findLast(e=>e[0]<=t)?.[1]||'4/4'
 let s=tempo+' BPM  ·  '+m
 if($('meter').textContent!==s)$('meter').textContent=s
}
function tick(){
 if(playing){
 let t=now()
 if(t>=limit){halt();pos=loop?a:0;if(loop)start()}
 else if(t>=(chunk+1)*chunkSeconds){
 if(!scheduled)jump((chunk+1)*chunkSeconds)
 else{chunk++;preload(serial)}
 }
 paint()
 }
 requestAnimationFrame(tick)
}
function draw(c,list,mini=false){
 let g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h)
 if(!mini){
 g.fillStyle='#ffffff12'
 for(let i=0;i<9;i++)g.fillRect(0,i*h/8,w,1)
 for(let t=0;t<score.dur;t+=10)g.fillRect(t*w/score.dur,0,1,h)
 }
 for(let p of list){
 let l=mini?p.min:low,u=mini?p.max:high
 g.fillStyle=mini?'#287569':p.color
 g.globalAlpha=p.on?1:.07
 for(let [t,e,n,v] of p.notes){
 g.fillRect(t*w/score.dur,3+(h-11)*(u-n)/Math.max(1,u-l),Math.max(2,(e-t)*w/score.dur-1),mini?6:5)
 }
 }
 g.globalAlpha=1
}
function refresh(){
 for(let [i,p] of parts.entries()){
 p.check.checked=p.on;p.row.classList.toggle('off',!p.on)
 p.btn.setAttribute('aria-pressed',solo===i)
 p.gain.gain.setTargetAtTime(p.on?p.vol.value/100:0,ctx.currentTime,.008)
 }
 $('count').textContent=parts.filter(p=>p.on).length+' / '+parts.length
 draw($('roll'),parts)
}
function select(fn){solo=-1;parts.forEach((p,i)=>p.on=fn(i));refresh()}
function build(){
 $('rows').replaceChildren();solo=-1
 parts=score.parts
 let labels=parts.map(p=>p.names.join(' / '))
 for(let [i,p] of parts.entries()){
 let label=labels[i],same=labels.filter(x=>x===label).length
 p.label=label+(same>1?' '+labels.slice(0,i+1).filter(x=>x===label).length:'')
 p.min=Math.min(...p.notes.map(n=>n[2]));p.max=Math.max(...p.notes.map(n=>n[2]))
 p.on=true;p.gain=ctx.createGain();p.gain.connect(bus);p.color=colors[i%colors.length]
 let row=p.row=document.createElement('div');row.className='part';row.style.setProperty('--c',p.color)
 row.innerHTML='<label><input type=checkbox><span></span></label><canvas width=800 height=64></canvas><input type=range min=0 max=100 value=100><button class=jump></button><button class=solo>Solo</button>'
 let [check,span,cv,vol,j,btn]=row.querySelectorAll('input,span,canvas,button');Object.assign(p,{check,vol,btn})
 span.textContent=p.label
 let sub=document.createElement('em');sub.textContent=p.notes.length+' notes'+(p.channel===10?'':' · '+note(p.min)+'–'+note(p.max));span.append(sub)
 check.onchange=()=>{solo=-1;p.on=check.checked;refresh()}
 vol.setAttribute('aria-label',p.label+' volume');vol.oninput=()=>p.gain.gain.setTargetAtTime(p.on?vol.value/100:0,ctx.currentTime,.008)
 btn.setAttribute('aria-label','Solo '+p.label)
 btn.onclick=()=>{
 if(solo===i){select(j=>saved[j]);return}
 if(solo<0)saved=parts.map(q=>q.on)
 solo=i;parts.forEach((q,k)=>q.on=k===i);refresh()
 }
 j.textContent=time(p.notes[0][0]);j.setAttribute('aria-label','First entry '+p.label+' '+j.textContent)
 j.onclick=()=>{disableLoop();jump(p.notes[0][0]-.15)}
 cv.onclick=e=>{disableLoop();jump(e.offsetX/cv.clientWidth*score.dur)}
 draw(cv,[p],true);$('rows').append(row)
 }
 low=Math.min(...parts.map(p=>p.min));high=Math.max(...parts.map(p=>p.max))
 bus.gain.value=Math.min(2,.82/score.peak)
 refresh();paint();analysis()
}
const motionStudy={"tbland": [[17, 5.0, 0, 9], [24, 1.0, 4, 28]], "tcharintro": [[26, 70.0, 1, 0], [1, 88.0, 25, 26]], "tprologue": [[58, 14.0, 1, 4], [59, 8.0, 19, 78]], "tenemy": [[5, 120.23, 5, 1], [5, 26.0, 12, 17]], "ttrisection": [[9, 223.81, 4, 6], [17, 244.0, 19, 36]], "tcommander": [null, [10, 58.03, 4, 14]], "tatkteam": [[8, 29.18, 4, 3], [8, 8.18, 4, 12]], "tunavoid": [[25, 86.0, 0, 3], [20, 82.0, 7, 27]], "thero": [[6, 51.83, 5, 3], [8, 25.89, 10, 18]], "tchapel": [[16, 58.09, 6, 8], [18, 54.0, 24, 42]], "talgus": [[12, 138.24, 3, 0], [4, 26.0, 12, 16]], "tworldmap": [[30, 21.82, 4, 2], [1, 47.82, 29, 30]], "tshop": [[10, 42.5, 3, 2], [5, 34.5, 14, 19]], "tteam": [[11, 65.26, 7, 1], [8, 40.0, 10, 18]], "tpub": [null, [9, 66.0, 10, 19]], "tdata": [[6, 75.33, 0, 1], [4, 70.67, 8, 12]], "talma": [[30, 122.67, 1, 3], [31, 118.0, 13, 44]], "tdecbatt": [[13, 74.0, 5, 1], [6, 118.0, 14, 20]], "tremnants": [[16, 160.0, 0, 3], [11, 150.0, 16, 27]], "tanxiety": [[9, 107.59, 6, 3], [7, 104.0, 2, 9]], "ttension1": [[20, 92.0, 1, 0], [8, 74.0, 11, 19]], "ttutorial": [[5, 109.01, 0, 6], [8, 55.44, 8, 16]], "tovelia": [[10, 43.29, 4, 5], [5, 25.2, 6, 11]], "tapoplexy": [null, [4, 66.0, 22, 26]], "tzalbag": [[12, 82.43, 2, 0], [4, 50.0, 15, 19]], "trunpast": [[16, 172.0, 1, 0], [18, 104.0, 14, 32]], "tdelita": [[12, 76.12, 3, 5], [7, 44.0, 5, 12]], "tbackfire": [[16, 82.76, 0, 3], [10, 132.0, 12, 22]], "tdycedarg": [[6, 133.42, 0, 3], [2, 106.0, 10, 12]], "tantipyr": [[23, 152.0, 3, 6], [28, 148.0, 11, 39]], "tholyangel": [[8, 44.0, 6, 2], [8, 28.0, 19, 27]], "tovworries": [[11, 108.25, 2, 0], [13, 80.0, 9, 22]], "tunderstars": [[15, 134.0, 2, 0], [19, 84.0, 6, 25]], "tpursuit": [[17, 84.0, 6, 0], [13, 64.0, 17, 30]], "trequiem": [[6, 158.21, 0, 2], [6, 106.0, 4, 10]], "tpervert": [[24, 388.8, 7, 2], [31, 276.0, 0, 31]], "tniteatk": [[15, 149.33, 5, 3], [18, 12.0, 6, 24]], "tterror2": [[23, 75.53, 7, 3], [26, 51.53, 10, 36]], "taltnice": [[29, 196.44, 6, 4], [56, 46.0, 17, 73]], "tstaff": [[8, 303.13, 7, 0], [16, 147.03, 4, 20]]}
function analysis(){
 let total=parts.reduce((s,p)=>s+p.notes.length,0)
 let lines=[total.toLocaleString('en')+' note attacks across '+parts.length+' parts. The busiest part by note count is '+[...parts].sort((x,y)=>y.notes.length-x.notes.length)[0].label+'.']
 let best=0,match='',pair
 for(let [i,p] of parts.entries()){
 if(p.channel===10)continue
 for(let q of parts.slice(i+1)){
 if(q.channel===10)continue
 let keys=new Set(q.notes.map(n=>n[0]+':'+n[2]))
 for(let d of [0,12,-12,24,-24]){
 let n=p.notes.filter(x=>keys.has(x[0]+':'+(x[2]+d))).length
 if(n>=12&&n>best&&n>=.35*Math.min(p.notes.length,q.notes.length)){best=n;pair=[p,q,p.notes.find(x=>keys.has(x[0]+':'+(x[2]+d)))[0]];match=p.label+' and '+q.label+' share '+n+' attacks '+(d===0?'at the same pitch':Math.abs(d)===12?'one octave apart':'two octaves apart')+'.'}
 }
 }
 }
 if(match)lines.push(match)
 if(score.id==='tchapel')lines.push('Three silent credit tracks were omitted.')
 if(score.id==='tdata')lines.push('The sound bank lacks drum preset 21, so this preview uses the standard kit there.')
 for(let p of parts)if(p.patches.length>1)lines.push('Track '+p.track+' changes sounds. '+p.patches.slice(0,8).map(x=>time(x[0])+' '+x[1]).join(' → ')+(p.patches.length>8?' …':''))
 lines.push('These labels describe the MIDI sounds. A single strings part can represent an entire section.')
 $('facts').replaceChildren(...lines.map(l=>{let p=document.createElement('p');p.textContent=l
 if(l===match){
 let btn=document.createElement('button');btn.textContent='Isolate pair';btn.style.marginLeft='8px'
 btn.onclick=()=>{disableLoop();select(i=>parts[i]===pair[0]||parts[i]===pair[1]);jump(pair[2]-.15);$('pieces').scrollIntoView({block:'start'})}
 p.append(btn)
 }
 return p}))
 const [held,shift]=motionStudy[score.id]
 function example(t,description,title,keep){
  const para=document.createElement('p'),btn=document.createElement('button')
  para.textContent=time(t)+' · '+description+' '
  btn.textContent=title
  btn.onclick=()=>{ctx.resume();disableLoop();select(keep);jump(t-.3);if(!playing&&!waiting)start();$('pieces').scrollIntoView({block:'start'})}
  para.append(btn);$('facts').prepend(para)
 }
 const [,t,c,d]=shift
 example(t,'Excluding percussion, distinct note starts rise from '+c+' to '+d+' across two consecutive four-second spans. Simultaneous starts count once.','Hear the shift',()=>true)
 if(held){
  const [n,at,i,j]=held
  example(at,parts[i].label+' holds a note while '+parts[j].label+' plays '+n+' distinct attacks.','Hear these two',k=>k===i||k===j)
 }
}
function loopUI(){
 $('loop').setAttribute('aria-pressed',loop);$('loopbar').hidden=!loop
 $('pa').hidden=$('pb').hidden=!loop
 $('pa').style.left=100*a/score.dur+'%';$('pb').style.left=100*b/score.dur+'%'
 $('range').textContent=time(a)+' – '+time(b)
}
function disableLoop(){if(loop){loop=false;loopUI()}}
function buildMix(){
 const gain=ctx.createGain();gain.connect(bus);bus.gain.value=1
 parts=[{gain}]
 const selected=items.find(v=>v.id===score.id)
 $('meter').textContent='Stereo · '+Math.round(score.dur)+' seconds'
 $('originalFoot').querySelector('a').href=mixes.get(score.id).replace('.flac','.mp3');$('originalFoot').querySelector('a').hidden=false
 $('rows').innerHTML='<label id="mixvol">Volume <input type="range" min="0" max="100" value="100"></label>'
 $('mixvol').firstElementChild.value=master*100
 gain.gain.value=master
 $('mixvol').firstElementChild.oninput=e=>{master=e.target.value/100;gain.gain.setTargetAtTime(master,ctx.currentTime,.01)}
 if(isForest(score.id)){
  const revised=score.id===forestII
  $('forest1').setAttribute('aria-pressed',score.id===forestId)
  $('forest3').setAttribute('aria-pressed',score.id===forestIII)
  $('forest2').setAttribute('aria-pressed',revised)
  $('forestTakes').hidden=false
  if(revised)$('originalFoot').querySelector('a').href='The-Trees-Remember-Me-II.mp3'
  $('wavLink').download=score.id===forestIII?'The-Trees-Remember-Me-III.wav':revised?'The-Trees-Remember-Me-II.wav':'The-Trees-Remember-Me.wav'
  $('wavLink').href=wavDownload(score.mix)
  $('wavLink').hidden=false
  $('facts').innerHTML='<p><em>I have never been here before. How do I know the way?</em></p><p>Follow the low plucked pulse as the winds climb higher. Around 0:46 the opening melody returns with strings behind it. Listen for the metallic reply near the end.</p>'
  if(score.id===forestIII)$('facts').lastElementChild.textContent='The low plucks and metallic echo open the piece. The melody enters around 0:11 and steps away near 0:51. Switch versions to compare the same phrase.'
  if(revised)$('facts').lastElementChild.textContent='Around 0:28 the quieter statement from later in the piece returns early. The strings still enter behind the returning theme around 0:46.'
 }else $('facts').innerHTML='<p>'+selected.notes+'</p><p>The numbers are the original instrument targets. These stereo recordings have no separate solo tracks.</p>'
 const vIndex=items.indexOf(selected)
 if(vIndex>=11){
  const compare=document.createElement('button')
  compare.textContent=vIndex>=14?'Compare Returning Knight':'Compare earlier edit'
  compare.onclick=()=>items[vIndex>=14?vIndex-3:vIndex-11].btn.click()
  $('rows').append(compare)
 }
 if((vIndex>=0&&vIndex<3)||(vIndex>=6&&vIndex<9)){
  const compare=document.createElement('button')
  compare.textContent=vIndex<3?'Compare original':'Back to edited loop'
  compare.style.marginLeft='auto'
  compare.onclick=()=>items[vIndex<3?vIndex+6:vIndex-6].btn.click()
  $('rows').append(compare)
 }
 const canvas=$('roll'),g=canvas.getContext('2d'),h=canvas.height,w=canvas.width,buf=score.mix
 let left=buf.getChannelData(0),right=buf.getChannelData(buf.numberOfChannels-1)
 for(let x=0;x<w;x+=4){
  let v=0
  for(let j=Math.floor(x*buf.length/w);j<Math.floor((x+4)*buf.length/w);j++)v=Math.max(v,Math.abs(left[j]),Math.abs(right[j]))
  let amp=Math.max(1,Math.sqrt(v)*h*.54)
  g.fillStyle=x/w<.39?'#ffd18b':x/w<.62?'#78d6bb':'#b1b0ff'
  g.fillRect(x,h/2-amp,3,amp*2)
 }
}
async function choose(i,variant=current){
 let id=++version;halt();score=null;drag=false;pos=0
 for(let p of parts)p.gain.disconnect()
 parts=[];cache=new Map();$('rows').replaceChildren();$('facts').replaceChildren()
 $('status').textContent='Opening score…';$('count').textContent='';$('clock').textContent='0:00';$('roll').getContext('2d').clearRect(0,0,1640,320)
 index=(i+catalog.length)%catalog.length
 let [file,title]=catalog[index]
 $('forestTakes').hidden=true
 if(file===forestId){
  if(isForest(variant))forestTake=variant
  file=forestTake
 }
 $('versions').hidden=index!==folder
 if(index===folder){
  current=file=variant
  for(const v of items)v.btn.setAttribute('aria-pressed',v.id===file)
  $('previousKnight').open=items.slice(11,14).some(v=>v.id===file)
  $('earlier').open=items.slice(3,11).some(v=>v.id===file)
  $('priorEdits').open=items.slice(0,3).some(v=>v.id===file)
 }
 $('needle').style.left='0%';$('seek').value=0
 if(!$('wavLink').hidden)URL.revokeObjectURL($('wavLink').href)
 $('wavLink').hidden=true
 $('originalFoot').querySelector('a').hidden=true
 $('pieces').selectedIndex=index;document.title=title+' · Ivalice'
 history.replaceState(null,'','#'+file)
 Array.from($('list').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===index))
 const original=mixes.has(file)
 chunkSeconds=original?120:20
 document.querySelector('.tools').hidden=original
 $('source').hidden=original;$('originalFoot').hidden=!original
 $('collection').textContent=original?'Original':'Final Fantasy Tactics'
 $('meter').textContent='';$('end').textContent='';$('loopbar').hidden=$('pa').hidden=$('pb').hidden=true
 $('meta').textContent=isForest(file)?'Original · Forest theme':original?'Original · 17 recordings':'Piece '+num(index)+' of 40';$('filename').textContent=file+'.mid'
 try{
 let r=await fetch(original?mixes.get(file):file+'/score.json')
 if(!r.ok)throw Error('Missing recording')
 let data
 if(original){
 const decoder=isForest(file)?new OfflineAudioContext(2,1,48000):ctx
 const mix=await decoder.decodeAudioData(await r.arrayBuffer())
 if(file===forestII){
  const edit=await fetch('Forest-II-middle.flac')
  if(!edit.ok)throw Error('Missing middle section')
  const middle=await decoder.decodeAudioData(await edit.arrayBuffer())
  if(middle.length!==13*48000||middle.numberOfChannels!==2)throw Error('Invalid middle section')
  for(let c=0;c<2;c++)mix.copyToChannel(middle.getChannelData(c),c,28*48000)
 }
 data={id:file,mix,dur:mix.duration}
 }else data=await r.json()
 if(id!==version)return
 score=data;loop=original&&(isForest(file)||file.includes("-life-")||file.includes("-knight-")||items.slice(0,6).some(v=>v.id===file));a=0;b=score.dur;loopUI()
 $('end').textContent='/ '+time(original?Math.round(score.dur):score.dur);$('seek').max=score.dur
 if(original){buildMix();paint();$('status').textContent='Ready';return}
 $('meta').textContent+='  ·  '+score.parts.length+' parts'
 build();$('status').textContent='Ready'
 load(0).catch(()=>{})
 }catch(e){if(id===version)$('status').textContent='Could not open score'}
}
catalog.forEach(([f,title],i)=>{
 $('pieces').add(new Option(title,f))
 let el=document.createElement('button');el.innerHTML='<i>'+(mixes.has(f)?'◆':num(i))+'</i>'+title;el.onclick=()=>choose(i);$('list').append(el)
})
$('pieces').onchange=()=>choose($('pieces').selectedIndex)
$('prev').onclick=()=>choose(index-1);$('next').onclick=()=>choose(index+1)
$('play').onclick=()=>playing||waiting?halt():start()
$('restart').onclick=()=>jump(loop?a:0)
$('all').onclick=()=>select(()=>true);$('none').onclick=()=>select(()=>false)
$('reset').onclick=()=>{parts.forEach(p=>p.vol.value=100);select(()=>true)}
$('seek').oninput=()=>{if(!score)return;if(!drag){drag=playing||waiting?'play':'pause';halt()}pos=+$('seek').value;paint()}
$('seek').onchange=()=>{let resume=drag==='play';drag=false;if(resume)start()}
$('rate').onchange=()=>{let resume=playing||waiting;halt();speed=+$('rate').value;if(resume)start()}
$('loop').onclick=()=>{if(!score)return;loop=!loop;loopUI();jump(now())}
$('seta').onclick=()=>{a=Math.min(now(),score.dur-.5);if(b<=a+.49)b=score.dur;loopUI();jump(a)}
$('setb').onclick=()=>{b=Math.min(score.dur,Math.max(a+.5,now()));loopUI();jump(a)}
$('clear').onclick=()=>{a=0;b=score.dur;loopUI();jump(now())}
function route(){
 const hash=location.hash.slice(1)
 if(isForest(hash))return choose(catalog.findIndex(([f])=>f===forestId),hash)
 if(mixes.has(hash))return choose(folder,hash)
 const i=catalog.findIndex(([f])=>f===hash)
 choose(i<0?catalog.findIndex(([f])=>f===forestId):i)
}
window.addEventListener('hashchange',route)
route();tick()
