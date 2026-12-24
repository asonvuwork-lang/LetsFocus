const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const craft=require('../script-latte-craft.js'),{createLattePreviewClock}=require('../latte-studio.js');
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
  assert(pre.includes('data-action="steam-wand"'));assert(milk.includes('data-action="milk-pour"'));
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
assert(!/Date\.now|requestAnimationFrame|setTimeout|localStorage|sessionStorage|fetch\(/.test(read('script-latte-craft.js')),'renderer has no independent clock or storage/network effects');

// Demo clock supports pause/resume and authoritative seek/reset without drift.
const demo=createLattePreviewClock(10000);
demo.play();demo.tick(100);demo.tick(2600);assert.equal(demo.state().progress,25);
demo.pause();demo.tick(8000);assert.equal(demo.state().progress,25);
demo.play();demo.tick(10000);assert.equal(demo.state().progress,25,'resume holds first frame');demo.tick(11000);assert.equal(demo.state().progress,35);
demo.seek(12);assert.equal(demo.state().progress,12);assert(!demo.state().playing);
demo.play();demo.tick(15000);demo.tick(26000);assert.equal(demo.state().progress,100);assert(!demo.state().playing);
demo.restart();assert.equal(demo.state().progress,0);assert(!demo.state().playing);
demo.seek(92);demo.seek(8);assert.equal(demo.state().progress,8);
const html=read('latte-studio.html');
assert(html.includes("connect-src 'none'"));
assert(!/src="https?:|href="https?:|script-timer\.js|script-shop\.js|script-main\.js/.test(html));
for(const name of ['script-latte-craft.js','latte-studio.js','latte-studio.css'])assert(html.includes('"'+name+'"'));
assert(!/\b(?:localStorage|sessionStorage)\s*\.\s*(?:getItem|setItem|removeItem|clear)\s*\(|fetch\(/.test(read('latte-studio.js')));

// The normal DrinkModule should select staged rendering ONLY for the real Latte ID;
// other drinks and compact shop card still use their existing rendering paths.
let frameId=0,now=0;const frames=new Map(),nodes=new Map();
const make=()=>{const classes=new Set();return {innerHTML:'',textContent:'',style:{},dataset:{},offsetWidth:1,
 classList:{add(...cs){cs.forEach(v=>classes.add(v));},remove(...cs){cs.forEach(v=>classes.delete(v));},contains:k=>classes.has(k)},remove(){nodes.delete(this.id);},setAttribute(){},removeAttribute(){}};};
const scene=make();scene.parentElement=make();nodes.set('drinkScene',scene);nodes.set('drinkProgressLabel',make());
const ctx=vm.createContext({Date,Math,console,setTimeout:()=>1,clearTimeout(){},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),matchMedia:()=>({matches:false}),
 document:{getElementById:id=>nodes.get(id),createElement:make,head:{appendChild:e=>nodes.set(e.id,e)}},
 ShopModule:{getOwned:()=>({equipment:['espresso_machine','steam_wand']})}});
vm.runInContext(read('script-drink-recipes.js'),ctx);vm.runInContext(read('script-latte-craft.js'),ctx);
vm.runInContext(read('script-drink.js').replace('return { init, onSessionStart','return { audit:{setDrink,getProgress:()=>({currentPct,visualPct})},init,onSessionStart'),ctx);
const api=vm.runInContext('DrinkModule',ctx),a=api.audit;
function frame(){const callbacks=[...frames.values()];frames.clear();now+=16;callbacks.forEach(fn=>fn(now));}
function settle(){let i=0;while(frames.size&&i++<500)frame();assert.equal(frames.size,0);}
a.setDrink('latte');const initial=scene.innerHTML;
assert(initial.includes('data-latte-craft="true"'));assert(scene.classList.contains('latte-craft-scene'));assert(scene.parentElement.classList.contains('latte-craft-row'));assert(initial.includes('data-tier="mastercraft"'));
api.onProgressUpdate(28);assert.equal(frames.size,1);frame();frame();
const paused=scene.innerHTML;api.setPlaybackState({running:false,brewing:true});assert.equal(frames.size,0);
api.onProgressUpdate(51);assert.equal(scene.innerHTML,paused,'paused brew receives new target without moving');
api.setPlaybackState({running:true,brewing:true});assert.equal(scene.innerHTML,paused,'resume preserves visible frame until next animation frame');settle();
assert(scene.innerHTML.includes('data-stage="steam"'));
api.setPlaybackState({running:true,brewing:false});const breakFrame=scene.innerHTML;api.onProgressUpdate(64);assert.equal(scene.innerHTML,breakFrame);assert.equal(frames.size,0);
api.setPlaybackState({running:true,brewing:true});settle();assert(scene.innerHTML.includes('data-stage="pour"'));
api.onProgressUpdate(0);assert.equal(scene.innerHTML,initial,'reset returns deterministic initial scene immediately');assert.equal(frames.size,0);
api.onProgressUpdate(100);assert(scene.innerHTML.includes('data-progress="100"'));assert.equal(frames.size,0);
assert.equal(api.getCurrentDrinkInfo().drinkKey,'latte');assert.equal(api.getCurrentDrinkInfo().tier,'mastercraft');
assert(!api.generateShopCupSVG('latte',100,'shop').includes('data-latte-craft'),'shop card remains existing still-life');
a.setDrink('latte');api.onProgressUpdate(31);assert.equal(frames.size,1);a.setDrink('boba');assert.equal(frames.size,0);assert(!scene.innerHTML.includes('data-latte-craft'));assert(!scene.classList.contains('latte-craft-scene'));assert(!scene.parentElement.classList.contains('latte-craft-row'));
a.setDrink('matcha_latte');assert(!scene.innerHTML.includes('data-latte-craft'),'other latte-named recipes retain their current renderer');
console.log(`Latte stagecraft passed: ${renders} deterministic namespaced SVGs, boundaries, reduced-motion, demo clock, live timer facade pause/resume/break/reset/swap, equipment tier and shop isolation.`);
