const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const craft=require('../src/cafe/script-latte-craft.js'),{createLattePreviewClock}=require('../src/cafe/latte-studio.js');
const valid=(svg)=>{
  assert(!/NaN|undefined|Infinity|<script\b|onload=/i.test(svg),'valid static SVG, no scripts');
  const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'unique IDs within each scene');
  for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]),'paint reference resolves: '+m[1]);
  for(const m of svg.matchAll(/aria-labelledby="([^"]+)"/g))m[1].split(' ').forEach(id=>assert(ids.includes(id)));
  assert(!/&(?!amp;|lt;|gt;|quot;|apos;|#[0-9]+;|#x[0-9a-f]+;)/i.test(svg),'XML-escaped entities');
  return ids;
};
assert.deepEqual(craft.STAGES.map(s=>s.start),[0,14,42,62,80,94]);
for(const [i,s] of craft.STAGES.entries()){
  assert.equal(craft.resolve(s.start).stage,s.id);
  assert.equal(craft.resolve(s.end-.001).stage,s.id);
  if(i>0)assert.equal(craft.resolve(s.start-.001).stage,craft.STAGES[i-1].id);
}
for(const p of [0,-1,NaN,Infinity,-Infinity,'bad'])assert.equal(craft.resolve(p).p,0);
assert.equal(craft.resolve(120).p,100);assert(craft.resolve(100).done);assert(!craft.resolve(99.999).done);
assert.equal(craft.resolve(42).espresso,1);
assert.equal(craft.resolve(61).milk,0,'coffee level holds during the separate milk steaming stage');
assert.equal(craft.resolve(61).espresso,1);
assert.equal(craft.resolve(61).art,0);assert.equal(craft.resolve(80).art,0);
assert.equal(craft.resolve(93).art,1);assert.equal(craft.resolve(94).serve,0);
assert.equal(craft.resolve(100).milk,1);assert.equal(craft.resolve(100).serve,1);
assert.equal(craft.resolve(40,'invalid').tier,'house');
let last={espresso:0,steamed:0,milk:0,art:0,serve:0};
for(let i=0;i<=1000;i++){
  const p=i/10,s=craft.resolve(p);
  for(const k of Object.keys(last)){assert(s[k]>=last[k]&&s[k]>=0&&s[k]<=1,k+' monotonically bounded');last[k]=s[k];}
}
const samples=[...new Set([0,1,6,13.999,14,14.001,26,41.999,42,42.001,52,61.999,62,62.001,71,79.999,80,80.001,87,93.999,94,94.001,99.9,100])];
let renders=0;
for(const tier of ['house','signature','mastercraft']){
  for(const p of samples)for(const reducedMotion of [false,true]){
    const svg=craft.render(p,tier,'one',{reducedMotion});valid(svg);renders++;
    assert.equal(svg,craft.render(p,tier,'one',{reducedMotion}),'same progress renders the exact same scene');
    assert(svg.includes('data-stage="'+craft.resolve(p).stage+'"'));
    assert(svg.includes('data-tier="'+tier+'"'));
  }
  const finish=craft.render(100,tier,'one');assert(finish.includes('data-progress="100"'));
  const pre=craft.render(52,tier,'one'),milk=craft.render(71,tier,'one'),art=craft.render(87,tier,'one');
  assert(!pre.includes('data-action="espresso-extraction"'),'espresso stops while steaming milk');
  assert.equal(pre.includes('data-action="steam-wand"'),tier==='mastercraft');
  assert.equal(pre.includes('data-action="hand-whisk"'),tier!=='mastercraft');
  assert.equal(pre.includes('data-object="espresso-machine"'),tier!=='house');
  assert.equal(pre.includes('data-object="manual-coffee-pot"'),tier==='house');assert(milk.includes('data-action="milk-pour"'));
  assert(art.includes('data-finish="'));assert(finish.includes('data-finish="'+({house:'heart',signature:'tulip',mastercraft:'rosetta'})[tier]+'"'));
  assert(finish.includes('data-object="latte-cup"'));
}
const idsA=valid(craft.render(87,'house','instancea')),idsB=valid(craft.render(87,'house','instanceb'));
assert(idsA.every(id=>!idsB.includes(id)),'multiple scenes use separate namespaced IDs');
valid(craft.render(71,'invalid','<script id="x">'));
const staticGeometry=svg=>svg.replace(/data-progress="[^"]+"/,'');
assert.equal(staticGeometry(craft.render(45,'house','same',{reducedMotion:true})),
             staticGeometry(craft.render(60,'house','same',{reducedMotion:true})),'reduced-motion stage still remains static within the stage');
assert.notEqual(craft.render(45,'house','same'),craft.render(60,'house','same'),'standard mode advances geometry during steam');
assert(!/Date\.now|requestAnimationFrame|setTimeout|localStorage|sessionStorage|fetch\(/.test(read('src/cafe/script-latte-craft.js')),'renderer has no independent clock or storage/network effects');
// Decorative phases are natural active seconds, not a function of session duration.
const streamBlock=svg=>svg.match(/<g data-action="espresso-extraction"[\s\S]*?<\/g>/)?.[0];
const steamBlock=svg=>svg.match(/<g data-action="steam"[^>]*>[\s\S]*?<\/g>/)?.[0];
const swirlAngle=svg=>svg.match(/scale\(1 \.29\) rotate\(([^)]+)\)/)?.[1];
const frameAt=(p,t,reducedMotion=false)=>craft.render(p,'mastercraft','cadence',{phaseSeconds:t,reducedMotion});
assert.notEqual(streamBlock(frameAt(25,0)),streamBlock(frameAt(25,.34)),'espresso droplets move across a .68-second transit even at fixed study progress');
assert.equal(streamBlock(frameAt(25,0)),streamBlock(frameAt(25,.68)),'one natural espresso droplet cycle');
assert.notEqual(steamBlock(frameAt(52,0)),steamBlock(frameAt(52,1.25)),'steam rises during a 2.5-second cycle at fixed progress');
assert.equal(steamBlock(frameAt(52,0)),steamBlock(frameAt(52,2.5)),'vapour completes a cycle in 2.5 seconds');
assert.equal(swirlAngle(frameAt(52,0)),'0');assert.equal(swirlAngle(frameAt(52,.7)),'90');assert.equal(swirlAngle(frameAt(52,2.8)),'0');
assert.equal(frameAt(52,0,true),frameAt(52,10,true),'reduced-motion rendering ignores decorative phase completely');
const liquidLayer=svg=>svg.match(/<g data-layer="espresso-milk"[\s\S]*?<\/g>/)?.[0];
const cupTransform=svg=>svg.match(/data-object="latte-cup" transform="([^"]+)"/)?.[1];
assert.equal(liquidLayer(frameAt(25,0)),liquidLayer(frameAt(25,600)),'coffee volume does not advance with 600 decorative seconds');
assert.equal(liquidLayer(frameAt(71,0)),liquidLayer(frameAt(71,600)),'milk volume does not advance with 600 decorative seconds');
assert.equal(cupTransform(frameAt(87,0)),cupTransform(frameAt(87,600)),'cup position and art phase remain authoritative progress geometry');
const visualClock=craft.createMotionClock();
visualClock.tick(0);visualClock.tick(100);visualClock.tick(200);
assert(Math.abs(visualClock.seconds()-.2)<1e-9);
visualClock.freeze();visualClock.tick(900000);assert(Math.abs(visualClock.seconds()-.2)<1e-9,'tab hidden time not credited to visual phase');
visualClock.tick(900050);assert(Math.abs(visualClock.seconds()-.25)<1e-9);
visualClock.reset();assert.equal(visualClock.seconds(),0);


// Demo clock supports pause/resume and authoritative seek/reset without drift.
const demo=createLattePreviewClock(10000);
demo.play();demo.tick(100);demo.tick(2600);assert.equal(demo.state().progress,25);
demo.pause();demo.tick(8000);assert.equal(demo.state().progress,25);assert.equal(demo.state().phaseSeconds,2.5);
demo.play();demo.tick(10000);assert.equal(demo.state().progress,25,'resume holds first frame');assert.equal(demo.state().phaseSeconds,2.5);demo.tick(11000);assert.equal(demo.state().progress,35);
demo.seek(12);assert.equal(demo.state().progress,12);assert(!demo.state().playing);
demo.play();demo.tick(15000);demo.tick(26000);assert.equal(demo.state().progress,100);assert(!demo.state().playing);
demo.restart();assert.equal(demo.state().progress,0);assert(!demo.state().playing);
demo.seek(92);demo.seek(8);assert.equal(demo.state().progress,8);assert.equal(demo.state().phaseSeconds,.8);
const html=read('latte-studio.html');
assert(html.includes("connect-src 'none'"));
assert(!/src="https?:|href="https?:|script-timer\.js|script-shop\.js|script-main\.js/.test(html));
for(const name of ['src/cafe/script-latte-craft.js','src/cafe/latte-studio.js','src/cafe/latte-studio.css'])assert(html.includes('"'+name+'"')||html.includes('"'+name+'?v='));
assert(!/\b(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem|clear)\s*\(|fetch\(/.test(read('src/cafe/latte-studio.js')));

// The normal DrinkModule should select staged rendering ONLY for the real Latte ID;
// other drinks and compact shop card still use their existing rendering paths.
let ownedEquipment=['espresso_machine','steam_wand'],stagePreference=null;
let frameId=0,now=0;const frames=new Map(),nodes=new Map(),events={};
const make=()=>{const classes=new Set();return {innerHTML:'',textContent:'',style:{},dataset:{},offsetWidth:1,
 classList:{add(...cs){cs.forEach(v=>classes.add(v));},remove(...cs){cs.forEach(v=>classes.delete(v));},contains:k=>classes.has(k)},remove(){nodes.delete(this.id);},setAttribute(){},removeAttribute(){}};};
const scene=make();scene.parentElement=make();nodes.set('drinkScene',scene);nodes.set('drinkProgressLabel',make());nodes.set('timerPage',make());
const document={hidden:false,getElementById:id=>nodes.get(id),createElement:make,head:{appendChild:e=>nodes.set(e.id,e)},querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn};
const motionQuery={matches:false,addEventListener:(_k,fn)=>events.motion=fn};
const ctx=vm.createContext({Date,Math,console,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),matchMedia:()=>motionQuery,document,window:{addEventListener:(k,fn)=>events[k]=fn},
 CategoriesModule:{getStage:()=>stagePreference,getColor:()=>null},ShopModule:{getOwned:()=>({equipment:ownedEquipment,drinks:['latte']})}});
vm.runInContext(read('src/cafe/script-drink-recipes.js'),ctx);vm.runInContext(read('src/cafe/script-latte-craft.js'),ctx);
vm.runInContext(read('src/cafe/script-drink.js').replace('return { init, onSessionStart','return { audit:{setDrink,getProgress:()=>({currentPct,visualPct,phase:lattePhaseClock?.seconds()??0})},init,onSessionStart'),ctx);
const api=vm.runInContext('DrinkModule',ctx),a=api.audit;api.init();
function frame(ms=16){const callbacks=[...frames.values()];frames.clear();now+=ms;callbacks.forEach(fn=>fn(now));}
function advance(ms){for(let i=0;i<Math.ceil(ms/16);i++)frame();}
function settleTarget(){let i=0;while(Math.abs(a.getProgress().visualPct-a.getProgress().currentPct)>.001&&i++<500)frame();assert(Math.abs(a.getProgress().visualPct-a.getProgress().currentPct)<=.001);assert.equal(frames.size,1,'one live Latte visual loop remains at settled progress');}
for(const [equipment,tier] of [[[],'house'],[['steam_wand'],'house'],[['frother'],'house'],[['pour_over'],'house'],[['espresso_machine'],'signature'],[['espresso_machine','frother'],'signature'],[['espresso_machine','steam_wand'],'mastercraft']]){
  ownedEquipment=equipment;
  a.setDrink('latte',52);
  assert.equal(api.getCurrentDrinkInfo().tier,tier);
  assert(scene.innerHTML.includes('data-tier="'+tier+'"'));
  assert.equal(scene.innerHTML.includes('data-object="espresso-machine"'),tier!=='house');
  assert.equal(scene.innerHTML.includes('data-action="steam-wand"'),tier==='mastercraft');
  assert.equal(scene.innerHTML.includes('data-action="hand-whisk"'),tier!=='mastercraft');
}
for(const [equipment,preference,expected] of [
  [['espresso_machine','steam_wand'],'house','house'],
  [['espresso_machine','steam_wand'],'signature','signature'],
  [['espresso_machine'],'mastercraft','signature'],
  [[], 'mastercraft','house'],
  [['espresso_machine','steam_wand'],'auto','mastercraft']
]){
  ownedEquipment=equipment;stagePreference=preference;
  api.onSessionStart('Study','latte');
  assert.equal(api.getCurrentDrinkInfo().tier,expected);
  assert(scene.innerHTML.includes('data-tier="'+expected+'"'));
}
stagePreference=null;ownedEquipment=['espresso_machine','steam_wand'];
a.setDrink('latte');const initial=scene.innerHTML;
assert(initial.includes('data-latte-craft="true"'));assert(scene.classList.contains('latte-craft-scene'));assert(scene.parentElement.classList.contains('latte-craft-row'));assert(initial.includes('data-tier="mastercraft"'));
api.onProgressUpdate(28);assert.equal(frames.size,1);advance(150);
const paused=scene.innerHTML,pausePhase=a.getProgress().phase;api.setPlaybackState({running:false,brewing:true});assert.equal(frames.size,0);
advance(1200);api.onProgressUpdate(51);assert.equal(scene.innerHTML,paused,'paused brew receives new target without moving');assert.equal(a.getProgress().phase,pausePhase);
api.setPlaybackState({running:true,brewing:true});assert.equal(scene.innerHTML,paused,'resume preserves visible frame until next animation frame');
frame();assert.equal(a.getProgress().phase,pausePhase,'first resumed frame has no elapsed-time jump');settleTarget();
assert(scene.innerHTML.includes('data-stage="steam"'));
const beforeSteam=scene.innerHTML, beforePhase=a.getProgress().phase;advance(720);assert(a.getProgress().phase>beforePhase+.55);assert.notEqual(scene.innerHTML,beforeSteam,'active microfoam moves without a new focus-progress tick');
api.setPlaybackState({running:true,brewing:false});const breakFrame=scene.innerHTML;const breakPhase=a.getProgress().phase;
api.onProgressUpdate(64);advance(1000);assert.equal(scene.innerHTML,breakFrame);assert.equal(a.getProgress().phase,breakPhase);assert.equal(frames.size,0);
api.setPlaybackState({running:true,brewing:true});settleTarget();assert(scene.innerHTML.includes('data-stage="pour"'));

// Simulate hidden document, long background wait, and timer-page switch.
document.hidden=true;events.visibilitychange();const hidden=scene.innerHTML,hiddenPhase=a.getProgress().phase;
assert.equal(frames.size,0);api.onProgressUpdate(74);now+=60000;assert.equal(scene.innerHTML,hidden);assert.equal(a.getProgress().phase,hiddenPhase);
document.hidden=false;events.visibilitychange();frame();assert.equal(a.getProgress().phase,hiddenPhase);settleTarget();
nodes.get('timerPage').classList.add('hidden');frame();assert.equal(frames.size,0);const hiddenPage=scene.innerHTML,hiddenPagePhase=a.getProgress().phase;
api.onProgressUpdate(78);advance(300);assert.equal(scene.innerHTML,hiddenPage);assert.equal(a.getProgress().phase,hiddenPagePhase);
nodes.get('timerPage').classList.remove('hidden');api.setPlaybackState({running:true,brewing:true});settleTarget();

// Reduced motion cancels the decorative clock, preserving meaningful stage stills.
motionQuery.matches=true;events.motion();assert.equal(frames.size,0);const stillPhase=a.getProgress().phase;
api.onProgressUpdate(79);advance(1000);assert.equal(a.getProgress().phase,stillPhase);assert(scene.innerHTML.includes('data-reduced-motion="true"'));
motionQuery.matches=false;events.motion();assert.equal(frames.size,1);settleTarget();
api.onProgressUpdate(0);assert.equal(scene.innerHTML,initial,'reset returns deterministic initial scene immediately');assert.equal(a.getProgress().phase,0);assert.equal(frames.size,0);
api.onProgressUpdate(100);assert(scene.innerHTML.includes('data-progress="100"'));assert.equal(frames.size,0);
assert.equal(api.getCurrentDrinkInfo().drinkKey,'latte');assert.equal(api.getCurrentDrinkInfo().tier,'mastercraft');
assert(!api.generateShopCupSVG('latte',100,'shop').includes('data-latte-craft'),'shop card remains existing still-life');
a.setDrink('latte');api.onProgressUpdate(31);assert.equal(frames.size,1);a.setDrink('boba');assert.equal(frames.size,0);assert(!scene.innerHTML.includes('data-latte-craft'));assert(!scene.classList.contains('latte-craft-scene'));assert(!scene.parentElement.classList.contains('latte-craft-row'));
a.setDrink('matcha_latte');assert(!scene.innerHTML.includes('data-latte-craft'),'other latte-named recipes retain their current renderer');
console.log(`Latte stagecraft passed: ${renders} deterministic namespaced SVGs, boundaries, natural .68s/2.5s/2.8s active motion, reduced-motion, demo clock, live timer facade pause/resume/Pomodoro-break/hidden/reset/swap, equipment tier and shop isolation.`);

// Fake SVG elements and direct mutation path; no fake browser timings claimed.
function parsed(markup){
  const attrs=text=>Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  let writes=0;
  const make=map=>({getAttribute:k=>map[k]??null,setAttribute:(k,v)=>{writes++;map[k]=String(v);}});
  const children=[...markup.matchAll(/<[^>]+data-motion="[^"]+"[^>]*>/g)].map(m=>make(attrs(m[0])));
  const root=make(attrs(markup.match(/<svg[^>]+>/)[0]));
  root.querySelectorAll=()=>children;
  root.writes=()=>writes;
  return root;
}
const target={firstElementChild:null};let bytes=0,full=0;
const painter=craft.createPainter(target,(_scene,markup)=>{
  full++;bytes+=Buffer.byteLength(markup);target.firstElementChild=parsed(markup);
},'perf');
painter.draw(25,'mastercraft',{phaseSeconds:0});
const fixed=target.firstElementChild,drop=fixed.querySelectorAll().find(x=>x.getAttribute('data-motion')==='drop');
const y=drop.getAttribute('cy');
painter.draw(25,'mastercraft',{phaseSeconds:.34});
assert.equal(target.firstElementChild,fixed);
assert.notEqual(drop.getAttribute('cy'),y);
assert.equal(full,1);
for(let i=0;i<24*1500;i++)painter.draw(i/(24*1500)*100,'mastercraft',{phaseSeconds:i/24});
painter.draw(100,'mastercraft',{phaseSeconds:1500});
assert(full<=1010,'25-minute geometry parses limited to 0.1% boundaries and stage/endpoint changes');
assert(painter.stats.motion>34000);
const stillOpts={reducedMotion:true,phaseSeconds:100};painter.draw(52,'house',stillOpts);
const stillRoot=target.firstElementChild;const stillWrites=stillRoot.writes();painter.draw(53,'house',{...stillOpts,phaseSeconds:120});
assert.equal(target.firstElementChild,stillRoot);assert.equal(stillRoot.writes(),stillWrites);
console.log('25-minute simulated DOM path: '+full+' geometry builds, '+painter.stats.motion+' direct motion updates, '+bytes+' SVG bytes (excludes fake DOM timing).');
