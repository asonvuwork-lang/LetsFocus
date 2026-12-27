const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/progress/script-cafe-journal.js','utf8');
const context=vm.createContext({document:{addEventListener(){}},localStorage:{setItem(){throw Error('must not write');}}});
vm.runInContext(source,context);
const journal=vm.runInContext('CafeJournalModule',context);
const plain=x=>JSON.parse(JSON.stringify(x));
const date=s=>Date.parse(s);
const now=date('2026-12-24T23:59:00Z'),start=date('2026-12-21T00:00:00Z'),old=date('2026-12-14T00:00:00Z');
const stats={daily:{'2026-12-20':120,'2026-12-21':3630,'2026-12-24':15,'2026-12-22':-20,'2026-12-23':'123','2026-02-30':888},totalSeconds:999999,goalsCompleted:100};
const shelf=[
  {sessionId:'one',drinkKey:'coffee',timestamp:start,goalName:'<img onerror=oops>',category:'Study'},
  {sessionId:'one',drinkKey:'coffee',timestamp:start}, // Duplicate journal records count once.
  {drinkKey:'☕ Coffee',timestamp:start+1}, // Legacy records lacking IDs retained.
  {drinkKey:'☕ Coffee',timestamp:start+1},
  {drinkKey:'espresso',timestamp:start-1},
  {drinkKey:'signature:abc',customRecipe:{name:'<script>alert(1)</script>'},timestamp:start+3},
  {drinkKey:'☕ Coffee',timestamp:'bad'}
];
const xp={xpLog:[
  {reason:'Goal completed: Reading',date:'2026-12-21T00:00:00Z',amount:20},
  {reason:'Goal completed: Reading (daily cap reached)',date:'2026-12-23T23:59:00Z',amount:0},
  {reason:'Goal completed (late redemption): <b>Unsafe</b>',date:'2026-12-24T23:59:00Z',amount:10},
  {reason:'Completed before deadline BONUS: Reading',date:'2026-12-24T23:59:00Z'},
  {reason:'Goal completed: Prior',date:'2026-12-20T23:59:59Z'},
  {reason:'Goal completed: Next',date:'2026-12-28T00:00:00Z'},
  {reason:'Goal completed: Malformed',date:'invalid'}
]};
const before=JSON.stringify([stats,shelf,xp]);
const view=plain(journal.collect(stats,shelf,xp,now));
assert.equal(view.week,start);assert.equal(view.oldest,old);assert.equal(view.seconds,3645);
assert.equal(view.days.length,7);assert.equal(view.days[0].seconds,3630);assert.equal(view.days[3].today,true);
assert.equal(view.cups.length,4);assert.deepEqual(view.goals.map(g=>g.name),['<b>Unsafe</b>','Reading','Reading']);
const groups=plain(journal.drinkGroups(view.cups,[{id:'☕ Coffee',name:'Coffee',emoji:'☕'}]));
assert.equal(groups.find(g=>g.name==='Coffee').count,3);
assert.equal(groups.find(g=>g.name==='Coffee').goal,'<img onerror=oops>');
assert.equal(groups.find(g=>g.name==='<script>alert(1)</script>').count,1);
const previous=plain(journal.collect(stats,shelf,xp,now,start-7*86400000));
assert.equal(previous.seconds,120);assert.equal(previous.cups.length,1);assert.equal(previous.goals.length,1);
assert.equal(journal.collect(stats,shelf,xp,now,old-86400000*7).week,old);
assert.equal(journal.collect(stats,shelf,xp,now,start+86400000*7).week,start);
assert.equal(journal.duration(15),'15s');assert.equal(journal.duration(3630),'1h 0m');
const empty=journal.collect(null,null,null,now);
assert.equal(empty.oldest,empty.current);assert.equal(empty.seconds,0);assert.equal(empty.cups.length,0);assert.equal(empty.goals.length,0);
assert.equal(JSON.stringify([stats,shelf,xp]),before);
assert.equal(journal.startOfWeek(date('2027-01-03T23:59:59Z')),date('2026-12-28T00:00:00Z'));
assert(!/\.innerHTML\s*=|setItem\s*\(|removeItem\s*\(/.test(source));
const html=fs.readFileSync('index.html','utf8');
assert.equal((html.match(/id="cafeJournal"/g)||[]).length,1);
assert.match(html,/<details[^>]*id="cafeJournal">/);
assert.match(html,/latest 200 XP entries/);assert.match(html,/Monday–Sunday in UTC/);
console.log('Café Journal: UTC week boundaries, exact retained data, short sessions, recurring goals, cap and late entries, deduplicated session IDs, legacy cups, no mutation, safe rendering, history bounds and empty states.');
const svgContext=vm.createContext({document:{createElementNS(ns,tag){
  assert.equal(ns,'http://www.w3.org/2000/svg');
  assert(['svg','ellipse','path','circle'].includes(tag));
  return {tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=String(v);},append(c){this.children.push(c);}};
}}});
vm.runInContext(fs.readFileSync('src/progress/script-shelf.js','utf8'),svgContext);
const shelfModule=vm.runInContext('DrinkShelfModule',svgContext);
const aurora=plain(shelfModule.journalCup({drinkKey:'aurora_brew',liquidColor:'"><script>alert(1)</script>'}));
assert(aurora.children.some(c=>c.attrs.fill==='#4ac3a0'));
assert(aurora.children.some(c=>c.attrs.fill==='#9d78e3'));
assert.equal(aurora.attrs['aria-hidden'],'true');
assert(!JSON.stringify(aurora).includes('script'));
assert(!aurora.children.some(c=>'id' in c.attrs||'style' in c.attrs));
assert.equal(shelfModule.journalCup({drinkKey:'__proto__'}),null);
assert.equal(shelfModule.journalCup({drinkKey:'unknown',liquidColor:'#123456'}),null);
assert(plain(shelfModule.journalCup({drinkKey:'☕ Coffee'})).children.some(c=>c.attrs.fill==='#3d1f0a'));
const boba=plain(shelfModule.journalCup({drinkKey:'boba'}));
assert.equal(boba.children.filter(c=>c.tag==='circle').length,3);
console.log('Journal miniature SVG: fixed static paths, memorable Aurora layers and boba pearls, trusted colors, no animation/IDs/HTML injection, unknown drink fallback.');
