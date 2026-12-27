const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const progress=[],plays=[],nodes=new Map(),storage=new Map(),scheduled=new Map();
let now=1000,seq=0,mounts=0,refreshes=0,finished=0;
function node(){const classes=new Set();return {hidden:true,disabled:false,style:{},textContent:'',classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)}};}
for(const id of ['timerPage','timerProgressFill','startPauseBtn','pomoBreakWindow','pomoBreakWindowControls','drinkSwapBtn','drinkProgressLabel'])nodes.set(id,node());
const ctx=vm.createContext({console,Date:{now:()=>now},setTimeout(fn,ms){scheduled.set(++seq,{fn,ms});return seq;},clearTimeout:i=>scheduled.delete(i),setInterval(fn){scheduled.set(++seq,{fn,ms:1000});return seq;},clearInterval:i=>scheduled.delete(i),window:{},document:{getElementById:id=>nodes.get(id)},localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null,removeItem:k=>storage.delete(k)},DrinkModule:{setPlaybackState:s=>plays.push({...s}),onProgressUpdate:p=>progress.push(p),getCurrentDrinkInfo:()=>({drinkKey:'aurora_brew'}),onSessionStart(){}},BreakWindowModule:{mount(host,{controlsHost}){assert.equal(host,nodes.get('pomoBreakWindow'));assert.equal(controlsHost,nodes.get('pomoBreakWindowControls'));mounts++;return {refresh(){refreshes++;}};}},auditFinish(){finished++;}});
let src=fs.readFileSync('src/focus/script-timer.js','utf8');
src=src.replace('function playSoftChime() {','function playSoftChime() { return;').replace('function showPomoBanner(msg, isWork) {','function showPomoBanner(msg, isWork) { return;').replace('function showTimerEndModal(isFullPomodoro=false','function showTimerEndModal(isFullPomodoro=false'); // true terminal route stubbed only to avoid unrelated DOM/reward setup
src=src.replace('function showTimerEndModal(isFullPomodoro=false,naturalFinishAt=Date.now()) {','function showTimerEndModal(isFullPomodoro=false,naturalFinishAt=Date.now()) { auditFinish(); drinkSessionActive=false; syncTimerVisualState(); return;');
src=src.replace('return { init, showTimerPage',`return {audit:{onTimerComplete,syncTimerVisualState,updateTimerProgress,toggleTimer,saveRecovery,readRecovery,getDrinkProgressPct,set(s){drinkSessionActive=true;recoveryReady=true;timerRunning=false;remainingMs=s.ms;remainingSeconds=Math.ceil(remainingMs/1000);totalSeconds=s.total;pomodoroMode=true;pomoIsWork=s.work;pomoCurrentCycle=s.cycle;focusElapsedMs=s.elapsed;focusRunStartedAtMs=null;phaseEndsAtMs=0;},get(){return {pomoIsWork,pomoCurrentCycle,remainingMs,focusElapsedMs,timerRunning}}}, init, showTimerPage`);
vm.runInContext(src,ctx);const a=vm.runInContext('TimerModule.audit',ctx);
const sync=()=>JSON.parse(storage.get('letsfocus_timer_sync')),state=()=>a.get();
a.set({work:true,cycle:1,ms:0,total:1500,elapsed:1500000});
a.onTimerComplete();
assert.equal(state().pomoIsWork,false);assert.equal(state().remainingMs,300000);assert.equal(progress.at(-1),100);assert.equal(sync().drinkPct,100);
assert.equal(nodes.get('pomoBreakWindow').hidden,false);assert.equal(nodes.get('drinkSwapBtn').disabled,true);assert.equal(mounts,1);assert.equal(refreshes,0);
assert.equal(plays.at(-1).brewing,false);assert.equal(state().focusElapsedMs,1500000);
a.saveRecovery();const saved=a.readRecovery();assert.equal(saved.pomoIsWork,false);assert.equal(saved.remainingMs,300000);assert.equal(saved.focusElapsedMs,1500000);assert.equal(saved.drinkKey,'aurora_brew');
// Existing auto-start timeout takes the true toggleTimer route; a break never starts focus tracking.
const auto=[...scheduled.values()].find(x=>x.ms===1500);assert(auto);auto.fn();assert.equal(state().timerRunning,true);now+=60000;a.toggleTimer();assert.equal(state().remainingMs,240000);assert.equal(state().focusElapsedMs,1500000);assert.equal(progress.at(-1),100);assert.equal(mounts,1);
// Exit break at next phase; completed work still not rewarded.
a.set({work:false,cycle:1,ms:0,total:300,elapsed:1500000});a.onTimerComplete();
assert.equal(state().pomoCurrentCycle,2);assert.equal(state().remainingMs,1500000);assert.equal(progress.at(-1),0);assert.equal(sync().drinkPct,0);
assert.equal(nodes.get('pomoBreakWindow').hidden,true);assert.equal(nodes.get('drinkSwapBtn').disabled,false);assert.equal(finished,0);
// Re-enter a restored break state and confirm window reuse; pass into final existing route once.
a.set({work:false,cycle:4,ms:1000,total:300,elapsed:6000000});a.updateTimerProgress();a.syncTimerVisualState();
assert.equal(progress.at(-1),100);assert.equal(refreshes,1);assert.equal(mounts,1);assert.equal(nodes.get('pomoBreakWindow').hidden,false);
a.set({work:false,cycle:4,ms:0,total:300,elapsed:6000000});a.onTimerComplete();
assert.equal(finished,1);assert.equal(nodes.get('pomoBreakWindow').hidden,true);assert.equal(state().focusElapsedMs,6000000);
console.log('Pomodoro live phase: first break, auto-start, pause, persisted break, next work reset, recovered final rest, one terminal route, visual cup only.');

// The dedicated Latte SVG is 360:250, not 420:280: a fixed-height 3:2
// background with auto width could grow wider than the actual grid stage.
const scenicCss=fs.readFileSync('src/focus/styles-pomo-break.css','utf8');
assert.match(scenicCss,/#pomoBreakWindow \.break-window-art \{ width:100%; height:100%; aspect-ratio:3\/2; \}/);
assert.match(scenicCss,/\.completion-break-window \.break-window-art \{ width:100%; height:100%; aspect-ratio:3\/2; \}/);
assert.match(fs.readFileSync('index.html','utf8'),/styles-pomo-break\.css\?v=4/);
