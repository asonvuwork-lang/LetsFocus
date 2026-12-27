const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
let dialog, time = 0, interval, timeout, celebrations = false, writable = true, starts=0, windows=0,destroyed=0;
const docEvents={};
function node() {
  const attrs={};
  return {textContent:'',hidden:false,disabled:false,isConnected:true,attributes:[],listeners:{},children:{},classList:{contains:()=>false,add(){}},
    setAttribute(k,v){attrs[k]=v;},getAttribute:k=>attrs[k]??null,removeAttribute:k=>delete attrs[k],
    append(){},focus(){context.document.activeElement=this;},close(){this.open=false},remove(){this.isConnected=false},showModal(){this.open=true},
    addEventListener(name, fn){this.listeners[name]=fn},querySelector(name){return this.children[name] ||= node()}};
}
const context = vm.createContext({document:{activeElement:node(),createElement(){return dialog=node()},querySelector:()=>null,getElementById:()=>node(),body:{append(){}},addEventListener:(name,fn)=>docEvents[name]=fn,hidden:false},Date:{now:()=>time},setInterval(fn){starts++;interval=fn;return 1},clearInterval(){interval=null},setTimeout(fn){timeout=fn;return 1},clearTimeout(){timeout=null},XPModule:{isCelebrating:()=>celebrations},TabGuardModule:{canWrite:()=>writable},
  BreakWindowModule:{mount(host,{controlsHost}){assert(host&&controlsHost);windows++;return {destroy(){destroyed++;}};}},
  localStorage:{getItem(){throw Error('NO break storage');},setItem(){throw Error('NO break storage/rewards');}}
});
vm.runInContext(fs.readFileSync('src/focus/script-session-completion.js','utf8')+'\nthis.module=SessionCompletionModule;',context);
const api=context.module;
let continued=0,finished=0;
const opts={focusedSeconds:125,beansEarned:12,goal:'<unsafe>',onContinue(){continued++},onFinish(){finished++}};
api.show(opts);
assert(!interval,'completing a session alone must not start a break');assert.equal(windows,0);
assert.equal(dialog.querySelector('.completion-time').textContent,'2m 5s');
assert.equal(dialog.querySelector('.completion-goal').textContent,'<unsafe>');
assert.equal(dialog.querySelector('.completion-beans').textContent,'+12');
assert.match(dialog.innerHTML,/class="completion-break-clock" hidden/);
assert.match(dialog.innerHTML,/role="timer"[^>]*aria-live="off"/);
const rows=result=>JSON.parse(JSON.stringify(api.rewardBreakdown(result)));
const result=(focusedSeconds,beanDelta,achievementIds='',extra={})=>({entry:{focusedSeconds,isFullPomodoro:false,goal:null,...extra.entry},beanDelta,achievementIds,orderBonus:extra.orderBonus??0});
const cold=result(30,60,'first_step,first_brew');
assert.deepEqual(rows(cold),[
  {label:'Focus time · 0 full minutes',beans:0},
  {label:'First session today · once per day',beans:10},
  {label:'2 new achievements · one-time',beans:50}
]);
assert.deepEqual(rows(result(30,0)),[{label:'Focus time · 0 full minutes',beans:0}]);
assert.equal(rows(result(30,17)),null,'unknown reward remainder is not guessed');
assert.equal(rows({beanDelta:60}),null,'legacy summary remains total-only');
assert.deepEqual(rows(result(1500,95,'first_brew',{entry:{isFullPomodoro:true,goal:{award:true}},orderBonus:5})).map(x=>x.beans),[25,10,25,10,20,5]);
// Verify actual receipt presentation, with integrated order row instead of
// a repeated bonus badge. No storage/reward action during show().
api.show({...opts,focusedSeconds:30,beansEarned:60,completionResult:cold});
const receipt=dialog.querySelector('.completion-reward-breakdown');
assert.equal(receipt.hidden,false);
assert.match(receipt.innerHTML,/once per day<\/dt><dd>\+10/);
assert.match(receipt.innerHTML,/one-time<\/dt><dd>\+50/);
assert.equal(dialog.querySelector('.completion-beans').textContent,'+60');
api.show(opts);

const click=name=>dialog.querySelector(`[data-action="${name}"]`).listeners.click();
const count=()=>dialog.querySelector('.completion-countdown').textContent;
const breakButton=()=>dialog.querySelector('[data-action="break"]');
click('break');assert.ok(interval);assert.equal(continued,0);assert.equal(finished,0);
assert.equal(windows,1);assert.equal(count(),'5:00');assert.equal(breakButton().textContent,'Pause break');assert.equal(dialog.getAttribute('data-break-state'),'running');
assert.equal(dialog.querySelector('.completion-break-clock').hidden,false);
time=30001;interval();assert.equal(count(),'4:30');
click('break');assert(!interval);assert.equal(dialog.getAttribute('data-break-state'),'paused');assert.equal(breakButton().textContent,'Resume break');
time=90001;docEvents.visibilitychange();assert.equal(count(),'4:30','pause survives wall clock advance and visibility recovery');
click('break');assert.ok(interval);assert.equal(starts,2);assert.equal(windows,1);assert.equal(count(),'4:30');
time=100001;interval();assert.equal(count(),'4:20');
context.document.hidden=true;docEvents.visibilitychange();
time=360001;context.document.hidden=false;docEvents.visibilitychange();
assert.equal(count(),'0:00');assert(!interval);assert.equal(breakButton().textContent,'Break complete');assert.equal(breakButton().disabled,true);
assert.equal(dialog.getAttribute('data-break-state'),'complete');assert.equal(continued,0);assert.equal(finished,0);
assert.equal(dialog.querySelector('.completion-time').textContent,'2m 5s');assert.equal(dialog.querySelector('.completion-beans').textContent,'+12');
click('break');assert(!interval);assert.equal(starts,2,'completed break cannot restart');
click('continue');click('continue');assert.equal(continued,1);assert.equal(finished,0);assert.equal(dialog.isConnected,false);assert.equal(destroyed,1);
// Explicit finish with no break; explicit finish mid-break both close once.
api.show(opts);click('finish');click('finish');assert.equal(finished,1);assert(!interval);
api.show(opts);click('break');assert.ok(interval);click('finish');assert(!interval);assert.equal(finished,2);
// Escape dismisses/restores existing finish path; rank sequence is unchanged.
celebrations=true;api.show({onFinish(){finished++}});assert.ok(!dialog.open);assert.ok(timeout);
celebrations=false;timeout();assert.equal(dialog.open,true);
dialog.listeners.cancel({preventDefault(){}});assert.equal(finished,3);
api.show(opts);click('break');assert.ok(interval);writable=false;
docEvents['letsfocus:writerlost']();assert(!interval);assert.equal(dialog.isConnected,false);
click('continue');click('finish');assert.equal(continued,1);assert.equal(finished,3,'writer loss closes without callbacks');
writable=true;api.show(opts);click('break');assert.ok(interval);
api.show(opts);assert(!interval,'replacement closes previous dialog/clock');
click('continue');assert.equal(continued,2);assert.equal(windows,destroyed,'every mounted scenic window is destroyed when its summary closes');
assert.equal(api.formatDuration(-4),'0s');assert.equal(api.formatDuration(3661),'1h 1m');
const css=fs.readFileSync('src/focus/styles-session-completion.css','utf8');
assert.match(css,/--cafe-atmosphere-window/);assert.match(css,/--cafe-atmosphere-wood/);
assert.match(css,/grid-template-areas:"heading" "room" "stats" "next"/);
assert.match(css,/min-height:44px/);assert.match(css,/prefers-reduced-motion:reduce/);
console.log('Session completion: optional break, pause/resume, drift/visibility, expiry, actions, no rewards, writer-loss cleanup, summaries, rank sequencing, responsive styles passed.');
