const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const KEY='letsfocus_pending_completion_v1',RECOVERY='letsfocus_session_recovery_v1';
const start=Date.parse('2026-12-23T14:00:00Z');
function fixture(goal=false){
  const storage=new Map(),initialGoal={id:'g1',text:'Read',category:'Study',deadline:'2027-01-10',completed:false,subgoals:[{id:'s1',text:'Chapter',completed:false}]};
  if(goal)storage.set('goals',JSON.stringify([initialGoal]));
  let now=start,fail=null,writer=true,sequence=0,shown=null,blocked=null,tick=null;
  const localStorage={getItem:key=>storage.get(key)??null,setItem(key,v){if(fail?.key===key&&fail.op==='set')throw Error('quota '+key);storage.set(key,String(v));},removeItem(key){if(fail?.key===key&&fail.op==='remove')throw Error('quota '+key);storage.delete(key);}};
  const selected=goal?{id:'g1',text:'Read',category:'Study',subgoals:[{text:'Chapter',done:true}]}:{text:'Focus',category:null,subgoals:[]};
  function boot(){
    const ctx=vm.createContext({
      Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},console,TextEncoder,
      crypto:{randomUUID:()=>String(++sequence)},window:{},setTimeout:()=>1,clearTimeout(){},setInterval:fn=>{tick=fn;return 1;},clearInterval(){},requestAnimationFrame(){},
      document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],dispatchEvent(){}},localStorage,
      TabGuardModule:{canWrite:()=>writer},DrinkModule:{getCurrentDrinkInfo:()=>({drinkKey:'coffee',drinkType:'coffee',liquidColor:'#3d1f0a',tier:'house'}),setPlaybackState(){}},
      SessionCompletionModule:{show(o){shown=o}},CustomEvent:function(){},Event:function(){},
      selected,showCustomAlert:m=>{blocked={message:m};},blockCompletion:(message,retry,draft)=>{blocked={message,retry,draft};}
    });
    for(const file of ['script-goals.js','script-stats.js','script-xp.js','script-shop.js','script-shelf.js','script-cloud.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    let journal=fs.readFileSync('script-completion-journal.js','utf8').replace('return { newId, hasPending, read, begin, applyPending, present, showBlocked };','return { newId, hasPending, read, begin, applyPending, present, showBlocked:blockCompletion };');
    vm.runInContext(journal,ctx);
    let timer=fs.readFileSync('script-timer.js','utf8').replace('return { init, showTimerPage',`return {audit:{recordSessionOnce,showTimerEndModal,triggerGoalComplete,saveRecovery,readRecovery,toggleTimer,set(seconds,id){recoveryReady=true;drinkSessionActive=true;sessionStatsRecorded=false;focusElapsedMs=seconds*1000;focusRunStartedAtMs=null;sessionBeansEarned=0;selectedGoal=selected;sessionId=id;completionDraft=null;completionBoundary=false;totalSeconds=150;remainingMs=30000;remainingSeconds=30;},state(){return {sessionStatsRecorded,completionBoundary,completionDraft};}}, init, showTimerPage`);
    vm.runInContext(timer,ctx);
    return {timer:vm.runInContext('TimerModule.audit',ctx),journal:vm.runInContext('CompletionJournalModule',ctx),cloud:vm.runInContext('CloudSaveModule',ctx)};
  }
  return {storage,boot,localStorage,selected,setFail:(key,op='set')=>fail={key,op},unblock:()=>fail=null,setWriter:v=>writer=v,setTime:v=>now=v,runTick:()=>tick?.(),shown:()=>shown,blocked:()=>blocked,resetUI:()=>{shown=blocked=null;},data:k=>JSON.parse(storage.get(k)||'null')};
}
function assertComplete(f,goal=false,seconds=120){
  const stats=f.data('letsfocus_stats'),xp=f.data('letsfocus_xp'),shop=f.data('letsfocus_shop'),shelf=f.data('letsfocus_shelf');
  assert.equal(stats.totalSeconds,seconds);assert.equal(stats.sessionsCompleted,1);assert.equal(xp.sessionsCompleted,1);assert.equal(xp.totalFocusSeconds,seconds);
  assert.equal(shelf.length,1);assert.equal(shelf[0].sessionSeconds,seconds);assert.equal(shelf[0].timestamp,start);
  assert.equal(stats.daily['2026-12-23'],seconds);assert.equal(xp._lastBeanSession,'2026-12-23');
  assert.equal(shop.bean_balance,goal?97:62);assert.equal(f.storage.has(KEY),false);assert.equal(f.storage.has(RECOVERY),false);
  if(goal){assert.equal(stats.goalsCompleted,1);assert.equal(xp.goalsCompleted,1);assert.equal(f.data('goals')[0].completed,true);}
}
for(const [key,op] of [[KEY,'set'],['letsfocus_stats','set'],['letsfocus_xp','set'],['letsfocus_shop','set'],['letsfocus_shelf','set'],['goals','set'],[RECOVERY,'remove'],[KEY,'remove']]){
  const goal=key==='goals',f=fixture(goal),first=f.boot();first.timer.set(120,'session_failure');first.timer.saveRecovery();
  const oldRecovery=f.storage.get(RECOVERY);f.setFail(key,op);
  if(goal)first.timer.triggerGoalComplete();else first.timer.showTimerEndModal();
  assert(f.blocked(),key+' must show pending');assert.equal(f.shown(),null,key+' must not show success');
  if(key===KEY&&op==='set'){
    assert.equal(f.storage.get(RECOVERY),oldRecovery);assert.equal(f.storage.has('letsfocus_stats'),false);assert.equal(f.storage.has(KEY),false);
    f.unblock();f.blocked().retry();assertComplete(f,goal);continue;
  }
  assert(f.storage.has(KEY),key+' must leave a durable pending entry');
  assert(Object.hasOwn(first.cloud.rawRecoveryArchive().recovery,KEY),'pending journal is available in raw recovery archive');
  assert(!Object.hasOwn(first.cloud.capture().data,KEY),'portable snapshot excludes transaction metadata');
  if(key==='letsfocus_shop'){assert.equal(f.storage.has('letsfocus_shelf'),false);assert.equal(f.storage.has('letsfocus_shop'),false);assert.equal(f.storage.get(RECOVERY),oldRecovery);assert.equal(f.data('letsfocus_stats').sessionsCompleted,1);assert.equal(f.data('letsfocus_xp').sessionsCompleted,1);}
  f.setTime(start+86400000);f.unblock();
  const restarted=f.boot();assert(restarted.journal.hasPending());
  const result=restarted.journal.applyPending();assert.equal(result.beanDelta,goal?97:62);
  assertComplete(f,goal);restarted.cloud.capture();
  restarted.journal.begin(result.entry);restarted.journal.applyPending();assertComplete(f,goal);
}
console.log('Completion failures: journal, totals, XP, canonical balance, shelf, goal, recovery removal and finalization all retry safely after reload with original date and no duplicate rewards.');
const mirror=fixture(),m=mirror.boot();m.timer.set(120,'session_mirror');m.timer.saveRecovery();mirror.setFail('letsfocus_beans');m.timer.showTimerEndModal();assert(mirror.shown());assertComplete(mirror);
const zero=fixture(true),z=zero.boot();z.timer.set(0,'session_goal_only');z.timer.triggerGoalComplete();
assert.equal(zero.data('letsfocus_stats').goalsCompleted,1);assert.equal(zero.data('letsfocus_stats').sessionsCompleted,undefined);assert.equal(zero.data('letsfocus_xp').goalsCompleted,1);assert.equal(zero.data('letsfocus_shop').bean_balance,35);assert.equal(zero.storage.has('letsfocus_shelf'),false);assert(zero.shown().goalComplete);
const stale=fixture(true),q=stale.boot();stale.selected.subgoals[0].text='different task';q.timer.set(120,'session_stale');q.timer.triggerGoalComplete();assertComplete(stale);assert.equal(stale.data('goals')[0].completed,false);assert.equal(stale.shown().goalComplete,false);
const lock=fixture(),l=lock.boot();l.timer.set(120,'session_writer');l.timer.saveRecovery();lock.setWriter(false);l.timer.showTimerEndModal();assert.equal(lock.storage.has(KEY),false);assert(lock.storage.has(RECOVERY));assert.equal(lock.shown(),null);
console.log('Completion extras: legacy mirror failure cannot lose saved rewards, zero-focus goal-only completion, stale goal identity and lost writer are safe.');

const terminal=fixture(),t=terminal.boot();t.timer.set(0,'session_terminal');t.timer.saveRecovery();t.timer.toggleTimer();
const lastSnapshot=terminal.storage.get(RECOVERY);terminal.setFail(KEY);terminal.setTime(start+30000);terminal.runTick();
assert(terminal.blocked());assert.equal(terminal.storage.get(RECOVERY),lastSnapshot,'actual zero tick keeps preceding timer recovery if the journal cannot be written');
assert.equal(terminal.storage.has('letsfocus_stats'),false);terminal.unblock();terminal.blocked().retry();
assert.equal(terminal.data('letsfocus_stats').totalSeconds,30);assert.equal(terminal.data('letsfocus_shop').bean_balance,60);assert.equal(terminal.storage.has(RECOVERY),false);
console.log('Actual timer terminal tick keeps prior recovery until durable journal commit, then credits exact measured focus.');
