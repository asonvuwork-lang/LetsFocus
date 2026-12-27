const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
process.env.TZ='America/Edmonton';
const source=fs.readFileSync('src/progress/script-stats.js','utf8');
const html=fs.readFileSync('index.html','utf8');
assert.match(html,/Daily Focus \(last 7 UTC days\)/);
assert.match(html,/Day Streak \(UTC\)/);
assert.match(html,/Best Session \(UTC\)/);
// Saturday evening locally, Sunday in the existing saved UTC calendar.
let clock=Date.parse('2026-12-27T01:00:00Z');
class FixedDate extends Date{
  constructor(...args){super(...(args.length?args:[clock]));}
  static now(){return clock;}
}
assert.equal(new FixedDate().getDay(),6);
assert.equal(new FixedDate().getUTCDay(),0);
const store=new Map(),nodes=new Map();
function element(){
  const e={children:[],textContent:'',style:{},classList:{contains:()=>false},appendChild(child){this.children.push(child);}};
  Object.defineProperty(e,'innerHTML',{set(){this.children=[];}});
  return e;
}
for(const id of ['statTotalTime','statStreak','statSessions','statGoalsDone','statBestSession','statsBarChart'])nodes.set(id,element());
const context=vm.createContext({Date:FixedDate,CustomEvent:function(){},document:{getElementById:id=>nodes.get(id),createElement:element,dispatchEvent(){}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
vm.runInContext(source,context);const stats=vm.runInContext('StatsModule',context);
stats.recordSession(30,'Short brew');stats.renderStats();
assert.equal(nodes.get('statTotalTime').textContent,'30s');
assert.equal(nodes.get('statBestSession').textContent,'30s on Dec 27 — Short brew');
assert.equal(nodes.get('statSessions').textContent,1);
const data=JSON.parse(store.get('letsfocus_stats'));assert.equal(data.totalSeconds,30);assert.equal(data.bestSession.seconds,30);assert.equal(data.daily['2026-12-27'],30);
const day=nodes.get('statsBarChart').children;
assert.equal(day.length,7);assert.equal(day[5].children[2].textContent,'Sat');
assert.equal(day[6].children[2].textContent,'Today');
assert.equal(day[6].children[0].textContent,'30s');
assert.match(day[6].children[1].title,/^Sun 2026-12-27 \(UTC\): 30s$/);
const bytes=store.get('letsfocus_stats');stats.renderStats();assert.equal(store.get('letsfocus_stats'),bytes,'rendering never rewrites or migrates stored UTC history');
stats.recordSession(90,'Second brew');stats.renderStats();
assert.equal(nodes.get('statTotalTime').textContent,'2m');
assert.equal(nodes.get('statBestSession').textContent,'1m on Dec 27 — Second brew');
assert.equal(JSON.parse(store.get('letsfocus_stats')).bestSession.seconds,90);
console.log('Short focus stats: exact persisted seconds, visible subminute totals/best/bars, aligned UTC chart/calendar, unchanged minute display and read-only rendering passed.');
