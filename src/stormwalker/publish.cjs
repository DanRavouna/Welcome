// Never pass issue text to a shell. Only this fixed, validated schema goes to Pages.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path='games/stormwalker/defaults.json';
function update(event,previous){
  const issue=event.issue;
  assert.equal(event.action,'opened');
  assert.equal(event.repository.full_name,'DanRavouna/Welcome');
  assert.equal(event.repository.owner.id,352069297);
  assert.equal(issue.user.id,event.repository.owner.id);
  assert.equal(event.sender.id,issue.user.id);
  assert.equal(issue.title,'Stormwalker: publish defaults');
  assert.ok(typeof issue.body==='string' && issue.body.length<=1024);
  const request=JSON.parse(issue.body);
  assert.deepEqual(Object.keys(request).sort(),['revision','settings']);
  assert.equal(request.revision,previous.revision,'Stale revision. Reload Stormwalker and save again.');
  const s=request.settings;
  const axes=['cameraX','cameraY'];
  if(axes.some(k=>Object.hasOwn(s,k))){
    for(const k of axes)assert.ok(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=45);
  }
  assert.deepEqual(Object.keys(s).filter(k=>!axes.includes(k)).sort(),['curve','distance','frames','mode','radius','rockMaxHits','sprintSpeed','walkSpeed']);
  for(const n of [s.walkSpeed,s.sprintSpeed])assert.ok(Number.isInteger(n)&&n>=1&&n<=400);
  for(const n of [s.rockMaxHits,s.frames])assert.ok(Number.isInteger(n)&&n>=1&&n<=20);
  for(const n of [s.radius,s.distance])assert.ok(Number.isFinite(n)&&n>=0&&n<=6&&Number.isInteger(n*4));
  assert.ok(s.distance>=.5);
  assert.ok(['Linear','Ease in','Ease out','Ease both','Custom'].includes(s.mode));
  assert.ok(Array.isArray(s.curve)&&s.curve.length===4&&s.curve.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
  return {revision:previous.revision+1,settings:s};
}
module.exports=update;
if(require.main===module){
  const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
  const next=update(read(process.env.GITHUB_EVENT_PATH),read(path));
  fs.writeFileSync(path,JSON.stringify(next,null,2)+'\n');
}
