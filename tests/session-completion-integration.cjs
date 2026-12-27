const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage=new Map();let shown,sequence=0,now=Date.parse('2026-10-07T14:00:00Z');
const ctx=vm.createContext({
  Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},console,
  crypto:{randomUUID:()=>String(++sequence)},window:{},setTimeout:()=>1,clearTimeout(){},clearInterval(){},requestAnimationFrame(){},
  document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],dispatchEvent(){}},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
  DrinkModule:{getCurrentDrinkInfo:()=>({drinkKey:'coffee',drinkType:'coffee',liquidColor:'#3d1f0a',tier:'house'}),setPlaybackState(){}},
  SessionCompletionModule:{show(o){shown=o}},CustomEvent:function(){},Event:function(){}
});
for(const file of ['src/goals/script-goals.js','src/progress/script-stats.js','src/progress/script-xp.js','src/cafe/script-shop.js','src/progress/script-shelf.js','src/core/script-completion-journal.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
let source=fs.readFileSync('src/focus/script-timer.js','utf8');
source=source.replace('return { init, showTimerPage',`return {audit:{recordSessionOnce,showTimerEndModal,set(){sessionStatsRecorded=false;focusElapsedMs=120000;focusRunStartedAtMs=null;sessionBeansEarned=0;selectedGoal={text:'Keep reading'};sessionId=newSessionId();completionDraft=null;completionBoundary=false;}}, init, showTimerPage`);
vm.runInContext(source,ctx);const a=vm.runInContext('TimerModule.audit',ctx);
const data=key=>JSON.parse(storage.get(key));
a.set();a.showTimerEndModal();a.showTimerEndModal();
assert.equal(data('letsfocus_stats').sessionsCompleted,1);assert.equal(data('letsfocus_xp').sessionsCompleted,1);assert.equal(data('letsfocus_shelf').length,1);assert.equal(data('letsfocus_shop').bean_balance,62);
assert.equal(shown.beansEarned,62);assert.equal(shown.focusedSeconds,120);assert.equal(shown.goalComplete,false);
a.set();a.recordSessionOnce(true);a.showTimerEndModal(true);a.showTimerEndModal(true);
assert.equal(data('letsfocus_stats').sessionsCompleted,2);assert.equal(data('letsfocus_xp').sessionsCompleted,2);assert.equal(data('letsfocus_shelf').length,2);assert.equal(data('letsfocus_shop').bean_balance,109);assert.equal(shown.beansEarned,47);
assert.notEqual(data('letsfocus_shelf')[0].sessionId,data('letsfocus_shelf')[1].sessionId);
console.log('Real completion accounting: repeated custom and Pomodoro presentation never repeats stats, XP, achievement rewards, beans or cups.');
