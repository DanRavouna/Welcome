const update = require('./publish.cjs');
const assert = require('node:assert/strict');
const before = require('../../games/stormwalker/defaults.json');
const owner={id:352069297};
const event={action:'opened',repository:{full_name:'DanRavouna/Welcome',owner},sender:owner,
  issue:{user:owner,title:'Stormwalker: publish defaults',body:JSON.stringify(before)}};
const after=update(event,before);
assert.equal(after.revision,before.revision+1);
assert.deepEqual(after.settings,before.settings);
assert.throws(()=>update(event,after));
assert.throws(()=>update({...event,sender:{id:9}},before));
assert.throws(()=>update({...event,issue:{...event.issue,user:{id:9}}},before));
const tune=settings=>update({...event,issue:{...event.issue,body:JSON.stringify({...before,settings})}},before);
const tuned={...before.settings,walkSpeed:1,sprintSpeed:400};
assert.deepEqual(tune(tuned).settings,tuned);
for(const key of ['walkSpeed','sprintSpeed']){
  const missing={...tuned};delete missing[key];
  assert.throws(()=>tune(missing));
  for(const n of [0,401,22.5,'83',null])assert.throws(()=>tune({...tuned,[key]:n}));
}
const camera={...tuned,cameraX:0,cameraY:45};
assert.deepEqual(tune(camera).settings,camera);
for(const k of ['cameraX','cameraY']){
  for(const n of [-1,46,1.5,'28',null,undefined])assert.throws(()=>tune({...camera,[k]:n}));
}
for(const bad of [{frames:0},{frames:4.5},{radius:7},{mode:'bogus'},{distance:.6},{rockMaxHits:50},{curve:[1,2,3,4]},{path:'index.html'}]){
  const body=JSON.stringify({...before,settings:{...before.settings,...bad}});
  assert.throws(()=>update({...event,issue:{...event.issue,body}},before));
}
console.log('Owner, revision and settings checks passed');
