const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/core/script-main.js','utf8');
const start=source.indexOf('  // ---- Guest backup & recovery settings ----'),end=source.indexOf('  if(recoveryMode){',start);
assert(start>=0&&end>start);
const nodes=new Map(),alerts=[];let undo=false,timer=false,pending=false,rename=false,writer=true,requiresRecovery=false,imports=0,recoveries=0,downloads=0,reloads=0,onConfirm=null,failImport=false;
function node(){return {handlers:{},classList:{contains:()=>true,toggle(){}},setAttribute(){},addEventListener(k,fn){this.handlers[k]=fn;},focus(){},click(){downloads++;}};}
function lookup(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);}
const ctx=vm.createContext({
  document:{getElementById:lookup,addEventListener(){},createElement:node},localStorage:{getItem:()=>null},sessionStorage:{setItem(){}},
  location:{reload(){reloads++;}},setTimeout(){},Blob:class{},URL:{createObjectURL:()=>'',revokeObjectURL(){}},
  CloudSaveModule:{invalidKeys:()=>[],requiresRecovery:()=>requiresRecovery,hasRecoveryCopy:()=>true,importBackupText(){imports++;if(failImport){requiresRecovery=true;throw Error('quota');}},recoverPrevious(){recoveries++;}},
  TabGuardModule:{canWrite:()=>writer},MainControlsModule:{hasPendingUndo:()=>undo},TimerModule:{hasActiveSession:()=>timer,getPendingSession:()=>null,hasPendingCompletion:()=>false},
  CompletionJournalModule:{hasPending:()=>pending},CategoriesModule:{hasPendingRename:()=>rename},ShopModule:{getBeans:()=>0},
  showCustomAlert:async message=>{alerts.push(message);},showConfirm:async()=>{onConfirm?.();return true;}
});
vm.runInContext(source.slice(start,end),ctx);
async function upload(read=async()=>'{"xp":{"totalXP":1000},"stats":{"goalsCompleted":50}}'){
  const input={files:[{size:20,text:read}],value:'file.json'};
  await lookup('importFileInput').handlers.change({target:input});assert.equal(input.value,'');
}
(async()=>{
  undo=true;await upload();assert.equal(imports,0);assert.match(alerts.at(-1),/pending goal action/);
  lookup('exportBtn').handlers.click();assert.equal(downloads,0);assert.match(alerts.at(-1),/pending goal action/);
  await lookup('recoverBrowserBtn').handlers.click();assert.equal(recoveries,0);
  undo=false;await upload(async()=>{undo=true;return '{"xp":{"totalXP":1000}}';});assert.equal(imports,0,'undo arising during file read blocks imported state');
  undo=false;onConfirm=()=>{timer=true;};await lookup('recoverBrowserBtn').handlers.click();assert.equal(recoveries,0,'new active timer during confirmation blocks restore');
  timer=false;onConfirm=null;await upload(async()=>{writer=false;return '{}';});assert.equal(imports,0,'writer lost during file read blocks restore');
  writer=true;pending=true;lookup('exportBtn').handlers.click();assert.equal(downloads,0);assert.match(alerts.at(-1),/pending focus completion/);
  pending=false;rename=true;await upload();assert.equal(imports,0);assert.match(alerts.at(-1),/pending category rename/);
  lookup('exportBtn').handlers.click();assert.equal(downloads,0);assert.match(alerts.at(-1),/pending category rename/);
  rename=false;await upload();assert.equal(imports,1);assert.equal(reloads,1);
  const count=alerts.length;failImport=true;await upload();assert.equal(imports,2);assert.equal(reloads,2);assert.equal(alerts.length,count,'incomplete rollback immediately reloads rather than exposing stale callbacks behind an alert');
  console.log('Backup guards: pending goal undo blocks imports, recovery and export; async writer/timer/undo rechecks; journal pending and immediate recovery reload passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
