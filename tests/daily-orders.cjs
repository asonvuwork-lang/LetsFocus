const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const KEY='letsfocus_shop',JOURNAL='letsfocus_pending_completion_v1',RECOVERY='letsfocus_session_recovery_v1';
const start=new Date(2026,11,24,23,50).getTime();
function fixture(){
  const storage=new Map([['letsfocus_beans','100'],['timerData','{"hours":0,"minutes":25,"seconds":0}']]);
  let now=start,fail=null,writer=true,drinkId='☕ Coffee',shown=null,tick=null,alerts=[],lastDrink=null,seq=0;
  const localStorage={getItem:key=>storage.get(key)??null,setItem(key,v){if(fail?.key===key&&fail.op==='set')throw Error('quota '+key);storage.set(key,String(v));},removeItem(key){if(fail?.key===key&&fail.op==='remove')throw Error('quota '+key);storage.delete(key);}};
  const node=()=>({classList:{add(){},remove(){},toggle(){},contains(){return false;}},focus(){},style:{},textContent:''});
  const nodes=Object.fromEntries(['mainPage','timerPage','startPauseBtn','sessionGoalDisplay','focusGoalTitle','focusGoalDoneBtn'].map(id=>[id,node()]));
  function boot(){
    const ctx=vm.createContext({
      Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},console,TextEncoder,
      crypto:{randomUUID:()=>String(++seq)},window:{scrollTo(){}},setTimeout:()=>1,clearTimeout(){},setInterval:fn=>{tick=fn;return 1;},clearInterval(){},requestAnimationFrame(){},
      document:{getElementById:id=>nodes[id]||null,querySelector:()=>null,querySelectorAll:()=>[],dispatchEvent(){},addEventListener(){}},localStorage,
      TabGuardModule:{canWrite:()=>writer},MainControlsModule:{hasPendingUndo:()=>false},
      MusicModule:{loadPlaylist(){},stopAllAudio(){}},DrinkModule:{onSessionStart(cat,id){lastDrink={cat,id};if(id)drinkId=id;},getCurrentDrinkInfo:()=>({drinkKey:drinkId,drinkType:'coffee',liquidColor:'#3d1f0a',tier:'house'}),setPlaybackState(){}},
      SessionCompletionModule:{show(o){shown=o}},CustomEvent:function(){},Event:function(){},showCustomAlert:m=>alerts.push(m)
    });
    for(const file of ['src/goals/script-goals.js','src/progress/script-stats.js','src/progress/script-xp.js','src/cafe/script-shop.js','src/cafe/script-daily-orders.js','src/progress/script-shelf.js','src/core/script-cloud.js','src/core/script-completion-journal.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    let timer=fs.readFileSync('src/focus/script-timer.js','utf8').replace('return { init, showTimerPage',`return {audit:{recordSessionOnce,showTimerEndModal,triggerGoalComplete,saveRecovery,readRecovery,toggleTimer,hideTimerPage,resetTimer,enable(){recoveryReady=true;},set(seconds,id){recoveryReady=true;drinkSessionActive=true;sessionStatsRecorded=false;focusElapsedMs=seconds*1000;focusRunStartedAtMs=null;sessionBeansEarned=0;selectedGoal=null;sessionId=id;completionDraft=null;completionBoundary=false;totalSeconds=seconds;remainingMs=30000;remainingSeconds=30;},state(){return {timerRunning,sessionStatsRecorded,completionBoundary,completionDraft,sessionId,selectedGoal,totalSeconds,remainingMs,focusElapsedMs};}}, init, showTimerPage`);
    vm.runInContext(timer,ctx);
    const get=name=>vm.runInContext(name,ctx);
    return {timer:get('TimerModule'),audit:get('TimerModule.audit'),journal:get('CompletionJournalModule'),shop:get('ShopModule'),daily:get('DailyOrdersModule'),cloud:get('CloudSaveModule')};
  }
  return {boot,storage,setFail:(key,op='set')=>fail={key,op},unblock:()=>fail=null,setTime:v=>now=v,setWriter:v=>writer=v,setDrink:v=>drinkId=v,runTick:()=>tick?.(),shown:()=>shown,lastDrink:()=>lastDrink,alerts,data:k=>JSON.parse(storage.get(k)||'null')};
}
const plain=v=>JSON.parse(JSON.stringify(v));
const f=fixture(),h=f.boot(),day=h.daily.localDay(start),orders=plain(h.shop.getDailyOrders(day));
assert.equal(day,'2026-12-24');assert.equal(orders.length,3);assert.equal(new Set(orders.map(o=>o.drinkId)).size,3);
assert(orders.every(o=>h.shop.getCollectionDrinks().find(d=>d.id===o.drinkId).starter));
assert.deepEqual(orders.map(o=>o.minutes>=5&&o.minutes<=15),[true,true,true]);
assert.equal(f.data(KEY).bean_balance,100);
assert.deepEqual(plain(f.boot().shop.getDailyOrders(day)),orders);
let data=f.data(KEY);data.owned_drinks=['aurora_brew','espresso','not_real'];f.storage.set(KEY,JSON.stringify(data));
assert.deepEqual(plain(h.shop.getDailyOrders(day)),orders,'purchases do not reroll today');
for(let i=0;i<50;i++){
  const date=new Date(2027,0,i+1),id=h.daily.localDay(date.getTime());
  const generated=plain(h.daily.generate(id,data.owned_drinks));
  assert(generated.every(o=>h.shop.getCollectionDrinks().find(d=>d.id===o.drinkId)?.starter||['espresso','aurora_brew'].includes(o.drinkId)));
  assert.equal(new Set(generated.map(o=>o.drinkId)).size,3);
  assert(generated[0].minutes>=5&&generated[0].minutes<=7);
  assert(generated[1].minutes>=8&&generated[1].minutes<=10);
  assert(generated[2].minutes>=11&&generated[2].minutes<=15);
}
assert.notDeepEqual(plain(h.shop.getDailyOrders('2026-12-25')),orders);
assert.deepEqual(plain(h.shop.getDailyOrders(day)),orders,'old local day stable when clock crosses back');
assert(h.daily.validDay('2028-02-29')&&!h.daily.validDay('2027-02-29'));
console.log('Daily order generation: three unique owned/starter drinks, short duration bands, stable after refresh and purchases, local day and leap-date rollover.');

function entry(id,day,drink,seconds,eligible=true){
  return {version:1,id:`session_${id}`,focusedSeconds:seconds,isFullPomodoro:false,completedAt:start,hour:new Date(start).getHours(),goalName:'',category:null,goal:null,cup:{customRecipe:null,drinkKey:drink,drinkType:'coffee',liquidColor:'#3d1f0a',tier:'house',sessionSeconds:seconds,goalName:'',category:null,timestamp:start},...(eligible?{dailyOrderDay:day,dailyOrderEndedAt:start}:{})};
}
function apply(h,e){h.journal.begin(e);return h.journal.applyPending();}
const q=fixture(),a=q.boot(),today=a.daily.localDay(start),[o1,o2,o3]=a.shop.getDailyOrders(today);
const wrong=a.shop.getCollectionDrinks().find(d=>![o1.drinkId,o2.drinkId,o3.drinkId].includes(d.id)&&d.starter).id;
for(const e of [entry('short',today,o1.drinkId,o1.minutes*60-1),entry('wrong',today,wrong,900),entry('manual',today,o1.drinkId,900,false)]){
  const result=apply(a,e);
  assert.equal(result.orderBonus,0);
}
const countBefore=q.data(KEY).bean_balance;
const complete=apply(a,entry('exact',today,o1.drinkId,o1.minutes*60));
assert.equal(complete.orderBonus,o1.bonus);
assert.equal(q.data(KEY).bean_balance,countBefore+complete.beanDelta);
assert.equal(q.data(KEY).daily_orders.days[today][0].servedBy,'session_exact');
const after=q.data(KEY).bean_balance;
const replay=apply(a,complete.entry);assert.equal(replay.orderBonus,o1.bonus);assert.equal(q.data(KEY).bean_balance,after);
const repeat=apply(a,entry('repeat',today,o1.drinkId,900));assert.equal(repeat.orderBonus,0);
assert.equal(apply(a,entry('long',today,o2.drinkId,900)).orderBonus,o2.bonus);
const custom=entry('custom',today,o3.drinkId,900);custom.cup.customRecipe={id:'fake'};
assert.equal(a.daily.claim(q.data(KEY),custom),0);
assert.equal(q.data(KEY).daily_orders.days[today].filter(o=>o.servedBy).length,2);
console.log('Qualification: exact and longer matching natural sessions earn bonus; short, wrong, manual, custom, repeats and duplicate retry do not add a second reward.');

for(const [key,op] of [[JOURNAL,'set'],['letsfocus_stats','set'],['letsfocus_xp','set'],[KEY,'set'],['letsfocus_shelf','set'],[RECOVERY,'remove'],[JOURNAL,'remove']]){
  const q=fixture(),first=q.boot(),today=first.daily.localDay(start),o=first.shop.getDailyOrders(today)[0],e=entry('fault',today,o.drinkId,o.minutes*60);
  q.storage.set(RECOVERY,JSON.stringify({sessionId:e.id}));q.setFail(key,op);
  if(key===JOURNAL&&op==='set'){assert.throws(()=>first.journal.begin(e));assert(!q.storage.has(JOURNAL));assert.equal(q.data(KEY).bean_balance,100);}
  else {first.journal.begin(e);assert.throws(()=>first.journal.applyPending());assert(q.storage.has(JOURNAL));}
  if(key===KEY){assert.equal(q.data(KEY).daily_orders.days[today][0].servedBy,null);assert.equal(q.data(KEY).bean_balance,100);}
  else if(key==='letsfocus_shelf'||op==='remove'){assert.equal(q.data(KEY).daily_orders.days[today][0].servedBy,e.id);}
  q.unblock();q.setTime(start+86400000);
  const restarted=q.boot();if(!restarted.journal.hasPending())restarted.journal.begin(e);
  const result=restarted.journal.applyPending();
  assert.equal(result.orderBonus,o.bonus);assert.equal(q.data(KEY).bean_balance,100+result.beanDelta);
  assert.equal(q.data(KEY).daily_orders.days[today][0].servedBy,e.id);
  assert.equal(q.data('letsfocus_stats').sessionsCompleted,1);assert.equal(q.data('letsfocus_shelf').length,1);
  assert(!q.storage.has(JOURNAL));assert(!q.storage.has(RECOVERY));
  restarted.cloud.capture();
}
console.log('Daily bonus atomicity verified across journal, stats, XP, wallet, shelf, recovery deletion and finalization faults; next-day reload retains original order date and same exact reward.');

const b=fixture(),ba=b.boot(),d=ba.daily.localDay(start),bo=ba.shop.getDailyOrders(d)[0];
apply(ba,entry('backup',d,bo.drinkId,bo.minutes*60));
const shop=plain(ba.shop.shopSnapshotForBackup()),beans=ba.shop.getBeans(),back=JSON.stringify({shop,beans});
const other=fixture(),ob=other.boot();ob.cloud.importBackupText(back);
assert.deepEqual(other.data(KEY).daily_orders,shop.daily_orders);
assert.equal(ob.shop.getBeans(),beans);
const captured=plain(ob.cloud.capture());
for(const wrongBalance of [null,JSON.stringify(beans+1)]){
  const mismatch=plain(captured);mismatch.data.letsfocus_beans=wrongBalance;
  assert.throws(()=>ob.cloud.apply(mismatch),/mismatched order and bean balances/);
  assert.deepEqual(other.data(KEY).daily_orders,shop.daily_orders);
  assert.equal(ob.shop.getBeans(),beans);
}

assert.throws(()=>ob.cloud.importBackupText(JSON.stringify({shop})),/both shop and beans/);
assert.throws(()=>ob.cloud.importBackupText(JSON.stringify({beans:200})),/both shop and beans/);
assert.throws(()=>ob.cloud.importBackupText(JSON.stringify({shop,beans:beans+1})),/mismatched/);
const malformed=plain(shop);malformed.daily_orders.days[d][0].drinkId='the_void';
assert.throws(()=>ob.cloud.importBackupText(JSON.stringify({shop:malformed,beans})),/daily orders/);
const duplicate=plain(shop);duplicate.daily_orders.days[d][1].drinkId=duplicate.daily_orders.days[d][0].drinkId;
assert.throws(()=>ob.cloud.importBackupText(JSON.stringify({shop:duplicate,beans})),/daily orders/);
const legacy=fixture();legacy.boot().cloud.importBackupText(JSON.stringify({shop:{owned_drinks:[]},beans:42}));
assert.equal(legacy.boot().shop.getBeans(),42);assert.equal(legacy.boot().shop.getDailyOrders(d).length,3);
console.log('Backup round trip preserves completed orders together with beans; invalid ownership/duplicate orders and split or mismatched wallet imports fail safely; legacy backups remain usable.');

// Exercise the actual timer entry point and actual terminal tick with no goal.
const t=fixture(),t1=t.boot(),td=t1.daily.localDay(start),to=t1.shop.getDailyOrders(td)[0];
t1.audit.enable();
assert.equal(t1.timer.startDailyOrder(to.drinkId),true);
assert.deepEqual(plain(t.lastDrink()),{cat:null,id:to.drinkId});
assert.equal(t1.audit.state().timerRunning,false,'Brew opens a prepared timer; no auto start');
assert.equal(t1.audit.state().selectedGoal,null,'no goal created');
assert.equal(t1.audit.state().totalSeconds,to.minutes*60);
assert.deepEqual(t.data('timerData'),{hours:0,minutes:25,seconds:0},'saved default unchanged');
assert.equal(t1.timer.startDailyOrder(to.drinkId),false,'cannot replace a pending session');
assert(t1.audit.resetTimer());assert.equal(t1.audit.state().totalSeconds,to.minutes*60);
assert.equal(t.data(KEY).bean_balance,100,'reset is not a completion');
t1.audit.toggleTimer();t.setTime(start+to.minutes*60000);t.runTick();
assert(t.shown());assert.equal(t.shown().dailyOrderBonus,to.bonus);
assert.equal(t.data(KEY).daily_orders.days[td][0].servedBy,t1.audit.state().sessionId);
assert.equal(t.data('letsfocus_stats').totalSeconds,to.minutes*60);
console.log('Actual order timer entry, no auto-start/no goal, saved default unchanged, reset, pending guard and real terminal tick reward verified.');

// Actual timer completion after midnight qualifies against the new local day,
// not the previous day's board; the full journal preserves the chosen date.
const m=fixture(),mh=m.boot(),older=mh.daily.localDay(start),newer=mh.daily.localDay(start+86400000);
const firstDay=mh.shop.getDailyOrders(older),nextDay=mh.shop.getDailyOrders(newer);
const chosen=nextDay.find(o=>!firstDay.some(p=>p.drinkId===o.drinkId))||nextDay[0];
m.setTime(new Date(2026,11,24,23,58).getTime());m.setDrink(chosen.drinkId);
mh.audit.set(0,'session_midnight');mh.audit.saveRecovery();mh.audit.toggleTimer();
m.setTime(new Date(2026,11,25,0,0).getTime());m.runTick();
// This fixture's actual timer only ran 30s, so even a wall-clock gap across
// midnight cannot earn five minutes. The focus cap stops at the deadline.
assert.equal(m.shown().dailyOrderBonus,0);
assert.equal(m.data('letsfocus_stats').totalSeconds,30);
assert(m.data(KEY).daily_orders.days[older].every(o=>!o.servedBy));
assert(m.data(KEY).daily_orders.days[newer].every(o=>!o.servedBy));
const actual=fixture(),ah=actual.boot(),oldDate=ah.daily.localDay(start),newDate=ah.daily.localDay(start+86400000);
const previous=ah.shop.getDailyOrders(oldDate);
// Use a valid deterministic wallet fixture with one matching customer drink
// on both dates. This does not affect generated production boards.
const future=ah.shop.getDailyOrders(newDate);
const wallet=actual.data(KEY);const oldOrder=previous[0];
const newBoard=wallet.daily_orders.days[newDate];
const duplicateAt=newBoard.findIndex(o=>o.drinkId===oldOrder.drinkId);
if(duplicateAt>0)newBoard[duplicateAt].drinkId=newBoard[0].drinkId;
newBoard[0]={...newBoard[0],drinkId:oldOrder.drinkId,minutes:5,bonus:5};
actual.storage.set(KEY,JSON.stringify(wallet));
actual.setTime(new Date(2026,11,24,23,58).getTime());
ah.audit.enable();assert(ah.timer.startDailyOrder(oldOrder.drinkId));ah.audit.toggleTimer();
actual.setTime(new Date(2026,11,24,23,58).getTime()+oldOrder.minutes*60000);actual.runTick();
assert.equal(actual.shown().dailyOrderBonus,5);
assert(actual.data(KEY).daily_orders.days[oldDate].every(o=>!o.servedBy));
assert(actual.data(KEY).daily_orders.days[newDate][0].servedBy);
console.log('Throttled timer crossing midnight never credits away time; natural finish after local midnight serves only the new local-day order.');

const manual=fixture(),ma=manual.boot(),md=ma.daily.localDay(start),mo=ma.shop.getDailyOrders(md)[0];
manual.setDrink(mo.drinkId);ma.audit.set(900,'session_manual_goal');ma.audit.triggerGoalComplete();
assert.equal(manual.shown().dailyOrderBonus,0);assert(!manual.data(KEY).daily_orders.days[md][0].servedBy);
const denied=fixture(),den=denied.boot();denied.setWriter(false);
assert.equal(den.shop.getDailyOrders(md).length,0);assert(!denied.storage.has(KEY));
assert.equal(den.timer.startDailyOrder(mo.drinkId),false);
const history={owned_drinks:[]};
for(let i=0;i<367;i++)ah.daily.ensureDay(history,ah.daily.localDay(new Date(2025,0,i+1).getTime()));
assert.equal(Object.keys(history.daily_orders.days).length,366);
assert.equal(ah.daily.ensureDay(history,'2025-01-01').orders.length,0,'retired dates never reoffer old rewards');
ah.daily.assertState(history.daily_orders,[]);
console.log('Manual timer completion and read-only writer cannot earn/alter orders; bounded 366-day history retires dates without reopening rewards.');

// The real deadline is 23:59, but all three terminal paths are first
// observed after midnight. The earlier day's drink alone must be served.
for(const path of ['tick','pause','back']){
  const late=fixture(),lh=late.boot(),old=lh.daily.localDay(start),ord=lh.shop.getDailyOrders(old)[0];
  const tomorrow=lh.daily.localDay(start+86400000);lh.shop.getDailyOrders(tomorrow);
  const begun=new Date(2026,11,24,23,59).getTime()-ord.minutes*60000;
  late.setTime(begun);lh.audit.enable();assert(lh.timer.startDailyOrder(ord.drinkId));lh.audit.toggleTimer();
  late.setTime(new Date(2026,11,25,0,1).getTime());
  if(path==='tick')late.runTick();else if(path==='pause')lh.audit.toggleTimer();else lh.audit.hideTimerPage();
  assert.equal(late.shown().dailyOrderBonus,ord.bonus,path);
  assert(late.data(KEY).daily_orders.days[old][0].servedBy,path);
  assert(late.data(KEY).daily_orders.days[tomorrow].every(o=>!o.servedBy),path);
  assert.equal(late.data('letsfocus_stats').totalSeconds,ord.minutes*60,path);
}
console.log('Delayed terminal tick/pause/Back use the actual before-midnight terminal deadline, not the next day callback; full snapshot bean mismatch cannot restore.');
