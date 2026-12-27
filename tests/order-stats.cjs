const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const KEY='letsfocus_shop';
const plain=v=>JSON.parse(JSON.stringify(v));
function fixture(){
  const storage=new Map(),writes=[],listeners={},windowListeners={},timeouts=new Map();
  let now=new Date(2027,0,3,12).getTime(),handle=0;
  const node=()=>({textContent:'',dataset:{},classList:{contains(){return false;}}});
  const nodes=Object.fromEntries(['orderStatsCard','orderStatsCurrent','orderStatsBest','orderStatsTotal','orderStatsToday','orderStatsNote','tab-stats','mainPage'].map(id=>[id,node()]));
  let active=false;
  nodes['tab-stats'].classList.contains=cls=>cls==='active'&&active;
  const button=tab=>({dataset:{tab},handlers:[],addEventListener(name,fn){assert.equal(name,'click');this.handlers.push(fn);}});
  const statsButton=button('stats'),goalsButton=button('goals');
  const doc={hidden:false,getElementById:id=>nodes[id]||null,querySelectorAll:selector=>selector==='.tab-btn'?[statsButton,goalsButton]:[],addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn)};
  const ctx=vm.createContext({document:doc,window:{addEventListener:(name,fn)=>(windowListeners[name]??=[]).push(fn)},
    Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
    TextEncoder,console,localStorage:{getItem:k=>storage.get(k)??null,setItem(k,v){writes.push(['set',k,v]);storage.set(k,String(v));},
      removeItem(k){writes.push(['remove',k]);storage.delete(k);}},
    setTimeout:(fn,delay)=>{const id=++handle;timeouts.set(id,{fn,delay});return id;},
    clearTimeout:id=>timeouts.delete(id),TabGuardModule:{canWrite:()=>true}});
  for(const file of ['src/cafe/script-shop.js','src/cafe/script-daily-orders.js','src/progress/script-order-stats.js','src/core/script-cloud.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  const get=name=>vm.runInContext(name,ctx);
  return {stats:get('OrderStatsModule'),daily:get('DailyOrdersModule'),shop:get('ShopModule'),cloud:get('CloudSaveModule'),storage,writes,nodes,doc,timeouts,
    event(name,event={}){for(const fn of listeners[name]||[])fn(event);},
    windowEvent(name,event={}){for(const fn of windowListeners[name]||[])fn(event);},
    tab(name){active=name==='stats';for(const fn of (active?statsButton:goalsButton).handlers)fn();},
    setTime(ms){now=ms;}
  };
}
const f=fixture(),daily=f.daily,stats=f.stats;
const empty={available:true,current:0,longest:0,totalServed:0,todayServed:0,trackedDays:0,retired:false,currentMayExtend:false};
assert.deepEqual(plain(stats.summarize({},'2027-01-03')),empty);
assert.deepEqual(plain(stats.readSummary()),empty);
assert.deepEqual(plain(stats.summarize({owned_drinks:['espresso'],bean_balance:120},'2027-01-03')),empty);
assert.equal(stats.summarize(null,'2027-01-03').available,false);
assert.equal(stats.summarize({},'2027-02-29').available,false);

function wallet(days,retiredThrough=null){
  const data={bean_balance:100,owned_drinks:[]};
  for(const [day,count] of days){
    const orders=daily.ensureDay(data,day).orders;
    orders.forEach((order,i)=>{if(i<count)order.servedBy=`session_${day.replaceAll('-','')}_${i}`;});
  }
  data.daily_orders??={version:1,days:{},retiredThrough:null};
  data.daily_orders.retiredThrough=retiredThrough;
  return data;
}
const streak=wallet([['2026-12-31',3],['2027-01-01',3],['2027-01-02',3],['2027-01-03',1],['2027-01-04',3]]);
let result=stats.summarize(streak,'2027-01-03');
assert.equal(result.current,3);assert.equal(result.longest,3);assert.equal(result.totalServed,10);
assert.equal(result.todayServed,1);assert.equal(result.trackedDays,4);
result=stats.summarize(streak,'2027-01-04');
assert.equal(result.current,1,'an incomplete closed day breaks the preceding streak');
assert.equal(result.longest,3);assert.equal(result.totalServed,13);
const full=wallet([['2026-12-31',3],['2027-01-01',3],['2027-01-02',3],['2027-01-03',3]]);
assert.equal(stats.summarize(full,'2027-01-03').current,4);
assert.equal(stats.summarize(full,'2027-01-04').current,4,'today without a generated board remains open for completion');
assert.equal(stats.summarize(full,'2027-01-05').current,0,'calendar gap breaks current streak at next midnight');
assert.equal(stats.summarize(full,'2027-01-05').longest,4);
const historical=wallet([['2026-12-25',3],['2026-12-26',3],['2026-12-27',3],['2026-12-28',1],['2026-12-30',3],['2027-01-01',0],['2027-01-02',3]]);
assert.equal(stats.summarize(historical,'2027-01-03').current,1);
assert.equal(stats.summarize(historical,'2027-01-03').longest,3);
console.log('Order streaks: complete days extend, open today preserves yesterday, missing/partial closed days break, future dates excluded, independent longest and order totals.');

for(const calendar of [
  ['2028-02-28','2028-02-29','2028-03-01'],
  ['2026-03-07','2026-03-08','2026-03-09'], // DST spring transition
  ['2026-10-31','2026-11-01','2026-11-02'], // DST fall transition
]){
  const d=wallet(calendar.map(day=>[day,3]));
  assert.equal(stats.summarize(d,calendar.at(-1)).current,3);
  assert.equal(stats.summarize(d,calendar.at(-1)).longest,3);
}
console.log('Calendar cursor works over leap day, year boundary and both daylight-saving transitions.');

const retainedDates=Array.from({length:366},(_,i)=>new Date(Date.UTC(2026,0,2+i)).toISOString().slice(0,10));
const retained=wallet(retainedDates.map(day=>[day,3]),'2026-01-01');
result=stats.summarize(retained,retainedDates.at(-1));
assert.equal(result.current,366);assert.equal(result.longest,366);assert.equal(result.totalServed,1098);
assert.equal(result.retired,true);assert.equal(result.currentMayExtend,true);
const separated=wallet([['2027-01-02',3],['2027-01-03',3]],'2026-12-31');
assert.equal(stats.summarize(separated,'2027-01-03').currentMayExtend,false,'an actual calendar gap proves the streak does not extend to retired history');
for(const bad of [
  {...full,daily_orders:null},
  {...full,daily_orders:{version:1,retiredThrough:null,days:{bad:[]}}},
  (()=>{const bad=plain(full);bad.daily_orders.days['2026-12-31'][0].drinkId='aurora_brew';return bad;})(),
  (()=>{const bad=plain(full);bad.daily_orders.days['2027-01-01'][0].servedBy=bad.daily_orders.days['2026-12-31'][0].servedBy;return bad;})()
]){
  assert.equal(stats.summarize(bad,'2027-01-03').available,false,'bad/duplicate order records must not inflate numbers');
}
console.log('Retired ledger: tracked totals and current lower-bound marker correct; malformed, unowned and duplicate reward records fail safely.');

const today='2027-01-03',live=fixture();
const orders=live.shop.getDailyOrders(today);
const entry={id:'session_first',dailyOrderDay:today,focusedSeconds:orders[0].minutes*60,cup:{drinkKey:orders[0].drinkId,customRecipe:null}};
assert.equal(live.shop.creditCompletionOnce(entry.id,10,entry),orders[0].bonus);
const writesAfterReward=live.writes.length;
for(let i=0;i<3;i++){
  assert.equal(live.stats.readSummary().todayServed,1);
  assert.equal(live.stats.readSummary().totalServed,1);
  assert.equal(live.stats.readSummary().current,0);
}
assert.equal(live.writes.length,writesAfterReward,'reading order stats never writes or mints a bean');
assert.equal(live.shop.creditCompletionOnce(entry.id,10,entry),orders[0].bonus);
assert.equal(live.stats.readSummary().todayServed,1);
assert.equal(live.writes.length,writesAfterReward,'completion retry does not write a second reward');
for(let i=1;i<3;i++){
  const e={id:'session_order'+i,dailyOrderDay:today,focusedSeconds:orders[i].minutes*60,cup:{drinkKey:orders[i].drinkId,customRecipe:null}};
  live.shop.creditCompletionOnce(e.id,10,e);
}
assert.equal(live.stats.readSummary().current,1);assert.equal(live.stats.readSummary().totalServed,3);
const savedWallet=plain(live.shop.shopSnapshotForBackup()),savedBeans=live.shop.getBeans(),restored=fixture();
restored.cloud.importBackupText(JSON.stringify({shop:savedWallet,beans:savedBeans}));
assert.deepEqual(plain(restored.stats.readSummary()),plain(live.stats.readSummary()));
const reload=fixture();reload.storage.set(KEY,restored.storage.get(KEY));
assert.deepEqual(plain(reload.stats.readSummary()),plain(live.stats.readSummary()));
assert.equal(reload.writes.length,0);
console.log('Actual atomic wallet credit, repeated completion, backup restore and fresh reload all derive the same order history with no secondary counter.');

const ui=fixture();
ui.storage.set(KEY,JSON.stringify(streak));
ui.event('letsfocus:interactive');ui.event('letsfocus:interactive');
assert.equal(ui.nodes.orderStatsCurrent.textContent,'3 days');
assert.equal(ui.nodes.orderStatsBest.textContent,'3 days');
assert.equal(ui.nodes.orderStatsTotal.textContent,'10');
assert.equal(ui.nodes.orderStatsToday.textContent,'Today 1/3 served');
assert.equal(ui.timeouts.size,0);
ui.tab('stats');
assert.equal(ui.timeouts.size,1,'one local-midnight wake only while Stats is active');
ui.storage.set(KEY,JSON.stringify(full));
ui.event('letsfocus:datasave');
assert.equal(ui.nodes.orderStatsCurrent.textContent,'4 days');
assert.equal(ui.nodes.orderStatsToday.textContent,'Today 3/3 served');
assert.equal(ui.nodes.orderStatsCard.dataset.ordersComplete,'true');
ui.storage.set(KEY,JSON.stringify(retained));
ui.setTime(new Date(retainedDates.at(-1)+'T12:00:00').getTime());
ui.windowEvent('storage',{key:KEY});
assert.equal(ui.nodes.orderStatsCurrent.textContent,'366+ days');
assert.match(ui.nodes.orderStatsNote.textContent,/366 recorded days/);
ui.doc.hidden=true;ui.event('visibilitychange');assert.equal(ui.timeouts.size,0);
ui.doc.hidden=false;
ui.setTime(new Date(2027,0,4,12).getTime());ui.storage.set(KEY,JSON.stringify(full));ui.event('visibilitychange');
assert.equal(ui.nodes.orderStatsToday.textContent,'Today 0/3 served');
assert.equal(ui.nodes.orderStatsCurrent.textContent,'4 days');
const midnight=[...ui.timeouts.values()][0];ui.timeouts.clear();
ui.setTime(new Date(2027,0,5,0,0,1).getTime());midnight.fn();
assert.equal(ui.nodes.orderStatsCurrent.textContent,'0 days');
ui.tab('goals');assert.equal(ui.timeouts.size,0);
ui.storage.set(KEY,'not JSON');ui.tab('stats');
assert.equal(ui.nodes.orderStatsCurrent.textContent,'—');assert.match(ui.nodes.orderStatsNote.textContent,/could not be read/);
assert.equal(ui.writes.length,0,'render, tab changes, midnight and invalid storage never save data');
const html=fs.readFileSync('index.html','utf8');
assert(html.includes('src/progress/script-order-stats.js?v=1')&&html.includes('src/progress/styles-order-stats.css?v=1'));
assert.match(html,/<section class="stats-section" id="orderStatsCard" aria-labelledby="orderStatsTitle">/);
console.log('Stats entry point: activation, completion/storage refresh, visibility, midnight, retired-history note and invalid-state UI verified without writes.');
