const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const KEY='letsfocus_pending_completion_v1',RECOVERY='letsfocus_session_recovery_v1';
const start=Date.parse('2026-12-23T14:00:00Z');
function fixture(goal=false){
  const storage=new Map(),initialGoal={id:'g1',text:'Read',category:'Study',deadline:'2027-01-10',completed:false,subgoals:[{id:'s1',text:'Chapter',completed:false}]};
  if(goal)storage.set('goals',JSON.stringify([initialGoal]));
  let now=start,fail=null,writer=true,sequence=0,shown=null,blocked=null,tick=null,undo=null;
  const localStorage={getItem:key=>storage.get(key)??null,setItem(key,v){if(fail?.key===key&&fail.op==='set')throw Error('quota '+key);storage.set(key,String(v));},removeItem(key){if(fail?.key===key&&fail.op==='remove')throw Error('quota '+key);storage.delete(key);}};
  const selected=goal?{id:'g1',text:'Read',category:'Study',subgoals:[{text:'Chapter',done:true}]}:{text:'Focus',category:null,subgoals:[]};
  function boot(){
    const ctx=vm.createContext({
      Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},console,TextEncoder,
      crypto:{randomUUID:()=>String(++sequence)},window:{},setTimeout:()=>1,clearTimeout(){},setInterval:fn=>{tick=fn;return 1;},clearInterval(){},requestAnimationFrame(){},
      document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],dispatchEvent(){}},localStorage,
      TabGuardModule:{canWrite:()=>writer},MainControlsModule:{hasPendingUndo:()=>!!undo,commitUndo(){const a=undo;undo=null;a?.commit?.();},offerUndo(message,reverse,commit){undo={reverse,commit};}},DrinkModule:{getCurrentDrinkInfo:()=>({drinkKey:'coffee',drinkType:'coffee',liquidColor:'#3d1f0a',tier:'house'}),setPlaybackState(){}},
      SessionCompletionModule:{show(o){shown=o}},CustomEvent:function(){},Event:function(){},
      selected,showCustomAlert:m=>{blocked={message:m};},blockCompletion:(message,retry,draft)=>{blocked={message,retry,draft};}
    });
    for(const file of ['src/goals/script-goals.js','src/progress/script-stats.js','src/progress/script-xp.js','src/cafe/script-shop.js','src/progress/script-shelf.js','src/core/script-cloud.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    let journal=fs.readFileSync('src/core/script-completion-journal.js','utf8').replace('return { newId, hasPending, read, begin, applyPending, present, showBlocked };','return { newId, hasPending, read, begin, applyPending, present, showBlocked:blockCompletion };');
    vm.runInContext(journal,ctx);
    let timer=fs.readFileSync('src/focus/script-timer.js','utf8').replace('return { init, showTimerPage',`return {audit:{recordSessionOnce,showTimerEndModal,triggerGoalComplete,saveRecovery,readRecovery,toggleTimer,hideTimerPage,resetTimer,setFocus(seconds){focusElapsedMs=seconds*1000;},set(seconds,id){recoveryReady=true;drinkSessionActive=true;sessionStatsRecorded=false;focusElapsedMs=seconds*1000;focusRunStartedAtMs=null;sessionBeansEarned=0;selectedGoal=selected;sessionId=id;completionDraft=null;completionBoundary=false;totalSeconds=150;remainingMs=30000;remainingSeconds=30;},state(){return {sessionStatsRecorded,completionBoundary,completionDraft,sessionId};}}, init, showTimerPage`);
    vm.runInContext(timer,ctx);
    return {timer:vm.runInContext('TimerModule.audit',ctx),journal:vm.runInContext('CompletionJournalModule',ctx),cloud:vm.runInContext('CloudSaveModule',ctx),goals:vm.runInContext('GoalsModule',ctx),controls:ctx.MainControlsModule};
  }
  return {storage,boot,localStorage,selected,setFail:(key,op='set')=>fail={key,op},unblock:()=>fail=null,setWriter:v=>writer=v,setTime:v=>now=v,runTick:()=>tick?.(),undo:()=>{const a=undo;undo=null;a?.reverse?.();},shown:()=>shown,blocked:()=>blocked,resetUI:()=>{shown=blocked=null;},data:k=>JSON.parse(storage.get(k)||'null')};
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

// Browser visibility/pagehide can arrive after the real deadline but before a
// throttled interval tick. Both listeners use saveRecovery; neither may clear it.
const throttled=fixture(),th=throttled.boot();th.timer.set(0,'session_throttle');th.timer.saveRecovery();th.timer.toggleTimer();const throttledRaw=throttled.storage.get(RECOVERY);
throttled.setTime(start+31000);th.timer.saveRecovery();th.timer.saveRecovery();
assert.equal(throttled.storage.get(RECOVERY),throttledRaw);assert.equal(throttled.storage.has(KEY),false);
th.timer.hideTimerPage();assert(throttled.shown());assert.equal(throttled.data('letsfocus_stats').totalSeconds,30);assert.equal(throttled.storage.has(RECOVERY),false);

// A reset cannot change its ID while removing the old recovery fails. If the
// next snapshot cannot be saved, the old ID is already durably absent.
const reset=fixture(),rs=reset.boot();rs.timer.set(30,'session_old');rs.timer.saveRecovery();const oldRaw=reset.storage.get(RECOVERY);
reset.setFail(RECOVERY,'remove');assert.equal(rs.timer.resetTimer(),false);assert.equal(rs.timer.state().sessionId,'session_old');assert.equal(reset.storage.get(RECOVERY),oldRaw);
reset.unblock();reset.setFail(RECOVERY);assert.equal(rs.timer.resetTimer(),true);assert.notEqual(rs.timer.state().sessionId,'session_old');assert.equal(reset.storage.has(RECOVERY),false);
rs.timer.setFocus(120);rs.timer.showTimerEndModal();assert(reset.shown());assertComplete(reset);

// If a conflicting legacy tab manages to add an unrelated recovery, reject
// ownership before writing any totals or wallet changes, even after reboot.
const conflict=fixture(),cf=conflict.boot();cf.timer.set(120,'session_current');cf.timer.saveRecovery();conflict.setFail(KEY);cf.timer.showTimerEndModal();
const draft=conflict.blocked().draft;conflict.unblock();const other={...conflict.data(RECOVERY),sessionId:'session_unrelated'};conflict.storage.set(RECOVERY,JSON.stringify(other));
conflict.blocked().retry();assert.equal(conflict.storage.has(KEY),false);assert.equal(conflict.storage.has('letsfocus_stats'),false);
conflict.storage.set(KEY,JSON.stringify(draft));const replay=conflict.boot();assert.throws(()=>replay.journal.applyPending(),/Another saved focus session/);assert.equal(conflict.storage.has('letsfocus_shop'),false);assert.equal(conflict.data(RECOVERY).sessionId,'session_unrelated');
console.log('Throttled deadline/Back, failed reset recovery write, and mismatched recovery ownership preflight passed.');

// Manual checkbox: persist a pending reward with the reversible goal state,
// cancel on Undo, and apply once after expiry even when shop storage fails.
const manual=fixture(true),mn=manual.boot();mn.goals.setGoalCompleted('g1',true);
assert(manual.data('goals')[0].pendingGoalRewardId);assert.equal(manual.storage.has('letsfocus_xp'),false);
manual.undo();assert.equal(manual.data('goals')[0].completed,false);assert.equal(manual.data('goals')[0].pendingGoalRewardId,undefined);
mn.goals.setGoalCompleted('g1',true);manual.setFail('letsfocus_shop');mn.controls.commitUndo();assert(manual.blocked());assert(manual.storage.has(KEY));assert.equal(manual.data('letsfocus_xp').goalsCompleted,1);assert.equal(manual.data('letsfocus_stats').goalsCompleted,1);
manual.unblock();const mm=manual.boot();mm.goals.resumePendingGoalRewards();
assert.equal(manual.data('goals')[0].completionRewarded,true);assert.equal(manual.data('goals')[0].pendingGoalRewardId,undefined);assert.equal(manual.data('letsfocus_shop').bean_balance,35);assert.equal(manual.storage.has(KEY),false);
mm.goals.setGoalCompleted('g1',false);mm.controls.commitUndo();mm.goals.setGoalCompleted('g1',true);mm.controls.commitUndo();assert.equal(manual.data('letsfocus_xp').goalsCompleted,1);assert.equal(manual.data('letsfocus_stats').goalsCompleted,1);assert.equal(manual.data('letsfocus_shop').bean_balance,35);
const orphan=fixture(true),o=orphan.boot();o.goals.setGoalCompleted('g1',true);orphan.setFail(KEY);o.controls.commitUndo();assert(!orphan.storage.has(KEY));assert(orphan.data('goals')[0].pendingGoalRewardId);assert(!orphan.storage.has('letsfocus_xp'));
orphan.unblock();const ob=orphan.boot();ob.goals.resumePendingGoalRewards();assert.equal(orphan.data('letsfocus_xp').goalsCompleted,1);assert.equal(orphan.data('letsfocus_shop').bean_balance,35);
const paused=fixture(true),p=paused.boot();p.timer.set(30,'session_paused');p.timer.saveRecovery();const pausedRaw=paused.storage.get(RECOVERY);p.goals.setGoalCompleted('g1',true);p.controls.commitUndo();assert.equal(paused.storage.get(RECOVERY),pausedRaw,'manual goal reward never consumes unrelated paused timer');
console.log('Manual goal Undo, shop quota replay, orphan pre-journal marker recovery, reopen/recheck once-only rewards, and unrelated paused timer protection passed.');

const recurring=fixture(true);const recurringGoal=recurring.data('goals')[0];recurringGoal.recurring='daily';recurringGoal.lastResetDate='2026-12-24';recurringGoal.recurrenceCalendarVersion=2;recurring.storage.set('goals',JSON.stringify([recurringGoal]));recurring.selected.recurring='daily';recurring.selected.recurrencePeriod='2026-12-23';
const rr=recurring.boot();rr.timer.set(120,'session_older_cycle');rr.timer.triggerGoalComplete();assertComplete(recurring);assert.equal(recurring.data('goals')[0].completed,false);assert.equal(recurring.shown().goalComplete,false);
console.log('Paused recurring session earns focus but does not complete a different local-day cycle.');

const consecutive=fixture(true);const two=consecutive.data('goals');two.push({id:'g2',text:'Write',completed:false,subgoals:[]});consecutive.storage.set('goals',JSON.stringify(two));const cc=consecutive.boot();
cc.goals.setGoalCompleted('g1',true);cc.goals.setGoalCompleted('g2',true);cc.controls.commitUndo();
assert(consecutive.data('goals').every(goal=>goal.completed&&goal.completionRewarded),'committing previous Undo preserves the next goal reference');
assert.equal(consecutive.data('letsfocus_stats').goalsCompleted,2);assert.equal(consecutive.data('letsfocus_xp').goalsCompleted,2);
console.log('Consecutive checkbox actions preserve live goal identity during the previous reward commit.');

// Board subtask transitions share the same zero-focus durable goal reward.
// Partial checklist edits never grant rewards; reopening preserves other tasks.
function twoTasks(){
  const f=fixture(true),list=f.data('goals');
  list[0].subgoals.push({id:'s2',text:'Notes',completed:false});
  f.storage.set('goals',JSON.stringify(list));
  f.selected.subgoals=[{id:'s1',text:'Chapter',done:false,initialDone:false},{id:'s2',text:'Notes',done:false,initialDone:false}];
  return f;
}
const board=twoTasks(),bs=board.boot();
bs.goals.setSubgoalCompleted('g1','s1',true);bs.controls.commitUndo();
assert.deepEqual(board.data('goals')[0].subgoals.map(s=>s.completed),[true,false]);
assert.equal(board.data('goals')[0].completed,false);assert(!board.storage.has('letsfocus_xp'));
bs.goals.setSubgoalCompleted('g1','s2',true);
assert(board.data('goals')[0].pendingGoalRewardId);assert(!board.storage.has('letsfocus_xp'));
board.undo();assert.deepEqual(board.data('goals')[0].subgoals.map(s=>s.completed),[true,false]);assert.equal(board.data('goals')[0].pendingGoalRewardId,undefined);
bs.goals.setSubgoalCompleted('g1','s2',true);
const reload=board.boot();reload.goals.resumePendingGoalRewards();
assert.equal(board.data('letsfocus_stats').goalsCompleted,1);assert.equal(board.data('letsfocus_xp').goalsCompleted,1);assert.equal(board.data('letsfocus_shop').bean_balance,35);
reload.goals.setSubgoalCompleted('g1','s1',false);reload.controls.commitUndo();
assert.deepEqual(board.data('goals')[0].subgoals.map(s=>s.completed),[false,true]);assert.equal(board.data('goals')[0].completed,false);
reload.goals.setSubgoalCompleted('g1','s1',true);reload.controls.commitUndo();
assert.equal(board.data('letsfocus_stats').goalsCompleted,1);assert.equal(board.data('letsfocus_xp').goalsCompleted,1);assert.equal(board.data('letsfocus_shop').bean_balance,35);

// Natural timer finish + reboot retry after the partial goal write fails.
// Recovery keeps selected checkboxes and baseline until the journal is durably sealed.
const partial=twoTasks(),pt=partial.boot();
partial.selected.subgoals[0].done=true;
pt.timer.set(120,'session_partial');pt.timer.saveRecovery();
assert.equal(partial.data(RECOVERY).selectedGoal.subgoals[0].done,true);
assert.equal(partial.data(RECOVERY).selectedGoal.subgoals[0].initialDone,false);
partial.setFail('goals');pt.timer.showTimerEndModal();
assert(partial.blocked());assert(!partial.shown());assert.equal(partial.data(KEY).goal.mode,'partial');assert.equal(partial.data(KEY).goal.award,false);
partial.unblock();const pr=partial.boot();const result=pr.journal.applyPending();
assertComplete(partial,false);
assert.deepEqual(partial.data('goals')[0].subgoals.map(s=>s.completed),[true,false]);assert.equal(partial.data('goals')[0].completed,false);
assert(!partial.data('letsfocus_stats').goalsCompleted);assert(!partial.data('letsfocus_xp').goalsCompleted);
pr.journal.begin(result.entry);pr.journal.applyPending();assertComplete(partial,false);

// On pause/resume, a newer board checkbox is not erased by an untouched
// timer checkbox; deliberate unchecks are applied at natural completion.
const merge=twoTasks(),mt=merge.boot();
mt.timer.set(120,'session_merge');mt.timer.saveRecovery();
mt.goals.setSubgoalCompleted('g1','s1',true);mt.controls.commitUndo();
merge.selected.subgoals[1].done=true;
mt.timer.showTimerEndModal();assertComplete(merge,true);assert(merge.shown().goalComplete);
const uncheck=twoTasks(),ul=uncheck.data('goals');ul[0].subgoals[0].completed=true;uncheck.storage.set('goals',JSON.stringify(ul));
uncheck.selected.subgoals[0].initialDone=true;uncheck.selected.subgoals[0].done=false;
const ut=uncheck.boot();ut.timer.set(120,'session_uncheck');ut.timer.saveRecovery();ut.timer.showTimerEndModal();
assertComplete(uncheck,false);assert.deepEqual(uncheck.data('goals')[0].subgoals.map(s=>s.completed),[false,false]);assert(!uncheck.shown().goalComplete);

// A different subtask ID with identical text is not the original selected goal.
const identity=twoTasks(),it=identity.boot();identity.selected.subgoals[0].id='replacement';identity.selected.subgoals[0].done=true;
it.timer.set(120,'session_replaced_sub');it.timer.showTimerEndModal();assertComplete(identity,false);
assert.deepEqual(identity.data('goals')[0].subgoals.map(s=>s.completed),[false,false]);
console.log('Subgoal checklist: last-board-checkbox journal/Undo/reopen, natural partial progress, reload retry, paused board merge and stable identity without duplicate rewards.');
