const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const timerSource=fs.readFileSync('src/focus/script-timer.js','utf8').replace('return { init, showTimerPage',`return {audit:{listenForPopOutCommands,broadcastState,stopForWriterLoss,setPopup(value){popOutWindow=value;},set(link,id,active=true){popupLinkId=link;lastPopupCommand=0;sessionId=id;drinkSessionActive=active;timerRunning=false;sessionStatsRecorded=false;completionBoundary=false;totalSeconds=60;remainingSeconds=60;remainingMs=60000;timerHours=0;timerMinutes=1;timerSeconds=0;},state(){return {sessionId,timerRunning,remainingSeconds,drinkSessionActive};}}, init, showTimerPage`);
const popupSource=fs.readFileSync('src/focus/script-timer-popout.js','utf8');
const SYNC='letsfocus_timer_sync',CMD='letsfocus_timer_cmd',link='test-link';
const storage=new Map(),events=[],writes=[],mainHandlers={},nodes=new Map();
let now=1000,owns=true,tick=null,view;
const opener={closed:false};
function node(id=''){
  const classes=new Set(),handlers={};
  return {id,style:{},dataset:{},textContent:'',disabled:false,handlers,focus(){},setAttribute(){},
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)},
    addEventListener:(name,fn)=>handlers[name]=fn,querySelector:()=>null};
}
for(const id of ['timerPage','mainPage','startPauseBtn','timerProgressFill','timerHours','timerMinutes','timerSeconds'])nodes.set(id,node(id));
function sideStore(side){
  return {getItem:k=>storage.get(k)||null,removeItem:k=>storage.delete(k),
    setItem(k,v){storage.set(k,v);writes.push({side,key:k,data:JSON.parse(v)});
      events.push(()=>{const receiver=side==='main'?view?.handlers:mainHandlers;receiver?.storage?.({key:k,newValue:v});});}};
}
function drain(){while(events.length)events.shift()();}
const mainCtx=vm.createContext({
  console,Date:{now:()=>now},localStorage:sideStore('main'),Event:function(){},setTimeout:()=>1,clearTimeout(){},
  setInterval:fn=>{tick=fn;return 1;},clearInterval(){},window:{location:{origin:'https://example.test'},scrollTo(){},addEventListener:(name,fn)=>mainHandlers[name]=fn},
  document:{getElementById:id=>nodes.get(id)||null,dispatchEvent(){}},
  TabGuardModule:{canWrite:()=>owns},GoalsModule:{renderGoals(){},updateMainProgress(){}},MusicModule:{stopAllAudio(){}},
  DrinkModule:{setPlaybackState(){},onProgressUpdate(){}}
});
vm.runInContext(timerSource,mainCtx);
const timer=vm.runInContext('TimerModule',mainCtx),main=timer.audit;
main.listenForPopOutCommands();main.set(link,'session_a');
function createPopup(state={popupLinkId:link,sessionId:'session_a',remaining:60,total:60,running:false,active:true,brewing:true}){
  const handlers={},els=new Map();let watch;
  const get=id=>{if(!els.has(id))els.set(id,node(id));return els.get(id);};
  get('poInitialState').textContent=JSON.stringify({state,drinkPct:0,drinkVisual:null});
  const context=vm.createContext({console,Date:{now:()=>now},setInterval:fn=>{watch=fn;return 1;},clearInterval(){},
    window:{opener,addEventListener:(name,fn)=>handlers[name]=fn,resizeTo(){}},
    document:{getElementById:get,querySelectorAll:()=>[]},TimerModule:{renderPopOutCup:()=>'<svg/>'},localStorage:sideStore('popup')});
  vm.runInContext(popupSource,context);
  return {handlers,get,watch,clickStart:()=>get('poStartBtn').handlers.click(),clickReset:()=>get('poResetBtn').handlers.click(),
    sync:data=>handlers.storage({key:SYNC,newValue:JSON.stringify({popupLinkId:link,sessionId:'session_a',total:60,remaining:60,running:false,active:true,drinkPct:0,...data})})};
}
const get=id=>view.get(id),lastCmd=()=>writes.filter(w=>w.key===CMD).at(-1)?.data;
view=createPopup();
view.clickStart();assert.equal(lastCmd().cmd,'start');assert(get('poStartBtn').disabled);
assert.equal(main.state().timerRunning,false);
now+=1000;view.watch();assert.equal(get('poDisplay').textContent,'00:01:00');
assert.equal(get('poDrinkCup').dataset.running,'false');
drain();assert.equal(main.state().timerRunning,true);assert.equal(get('poDrinkCup').dataset.running,'true');
assert.equal(get('poStartBtn').disabled,false);
now+=1500;view.watch();assert.equal(get('poDisplay').textContent,'00:01:00','only main ticks change progress');
tick();drain();assert.equal(get('poDisplay').textContent,'00:00:59');
view.clickStart();const pause=lastCmd();assert.equal(pause.cmd,'pause');drain();
assert.equal(main.state().timerRunning,false);assert.equal(get('poStartBtn').textContent,'▶ Start');
mainHandlers.storage({key:CMD,newValue:JSON.stringify(pause)});drain();assert.equal(main.state().timerRunning,false,'duplicate sequence cannot toggle the timer');
view.clickReset();assert.equal(lastCmd().cmd,'reset');drain();
const resetSession=main.state().sessionId;assert.notEqual(resetSession,'session_a');
assert.equal(get('poDisplay').textContent,'00:01:00');assert(!get('poStartBtn').disabled,'reset ack keeps new session connected');

// Main rejects a command from an obsolete session even if the popup token
// is otherwise valid. This cannot start or reset the newer session.
mainHandlers.storage({key:CMD,newValue:JSON.stringify({cmd:'start',seq:4,popupLinkId:link,sessionId:'session_a'})});drain();
assert.equal(main.state().timerRunning,false);
assert(writes.filter(w=>w.key===SYNC).some(w=>w.data.popupAck===4&&w.data.popupAccepted===false));

timer.hideTimerPage();drain();assert.equal(main.state().drinkSessionActive,false);assert(get('poStartBtn').disabled);assert(get('poResetBtn').disabled);
const hiddenWriteCount=writes.length;view.clickStart();view.clickReset();now+=2000;view.watch();
assert.equal(writes.length,hiddenWriteCount,'inactive popup sends no commands');assert.match(get('poSyncStatus').textContent,/No active/);

// Missing acknowledgment and missing running sync freeze at the exact last
// confirmed display, with no more control commands until a valid update.
view=createPopup();view.clickStart();now+=7000;view.watch();
assert.match(get('poSyncStatus').textContent,/No reply/);assert(get('poStartBtn').disabled);
assert.equal(get('poDisplay').textContent,'00:01:00');assert.equal(get('poDrinkCup').dataset.running,'false');
events.length=0;
view.sync({remaining:55,running:true,drinkPct:8});
assert.equal(get('poDisplay').textContent,'00:00:55');assert.equal(get('poStartBtn').disabled,false);
now+=13000;view.watch();assert.equal(get('poDisplay').textContent,'00:00:55');
assert(get('poStartBtn').disabled);assert.match(get('poSyncStatus').textContent,/fresh timer update/);

// A direct writer-loss/page-unavailable signal is accepted only from the
// popup's real opener and matching connection.
view.sync({remaining:54,running:true});
view.handlers.message({source:{},data:{type:'letsfocus-popup-unavailable',popupLinkId:link}});
assert.equal(get('poStartBtn').disabled,false);
view.handlers.message({source:opener,data:{type:'letsfocus-popup-unavailable',popupLinkId:link}});
assert(get('poStartBtn').disabled);assert.equal(get('poDrinkCup').dataset.running,'false');
view.sync({remaining:53,running:true});assert.equal(get('poDisplay').textContent,'00:00:54','detached popup cannot reattach to delayed messages');

view=createPopup();opener.closed=true;view.watch();assert.match(get('poSyncStatus').textContent,/closed/);assert(get('poResetBtn').disabled);
opener.closed=false;
view=createPopup();view.sync({popupLinkId:'unrelated-main',sessionId:'session_b',running:true});
assert(get('poStartBtn').disabled);assert.match(get('poSyncStatus').textContent,/changed/);
// Main's real writer-lost handler posts an addressed signal instead of
// writing to shared storage while another main document owns it.
main.set(link,'session_a');view=createPopup();
main.setPopup({closed:false,postMessage(data,target){assert.equal(target,'https://example.test');view.handlers.message({source:opener,data});}});
owns=false;const beforeLoss=writes.length;main.stopForWriterLoss();
assert.equal(writes.length,beforeLoss,'lost writer must not write obsolete sync values');
assert(get('poStartBtn').disabled);assert.match(get('poSyncStatus').textContent,/unavailable/);
owns=true;
console.log('Main + popup protocol: acknowledged start/pause/reset, duplicate/stale identity rejection, hidden, timeout, writer-loss notice, detached and new main states passed.');
