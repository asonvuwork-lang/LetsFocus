// Actual DrinkModule integration across every generic recipe + gear fallback,
// no real storage or scheduler. Uses production module, independent DOM facade.
const {createEnv,createScene}=require('./helpers/gsap-dom-facade.cjs'),assert=require('assert/strict');
const repo=process.cwd(),e=createEnv(repo,['script-gsap-drink-craft.js']),D=e.get('DrinkCraft'),P=e.get('DrinkCraftProfiles'),env=e.libEnv;
const events={},nodes=new Map(),storage=new Map();let owned=[],writes=0,parses=0,now=0;
function node(){const classes=new Set(),a={};return {textContent:'',innerHTML:'',style:{},dataset:{},offsetWidth:1,isConnected:true,getClientRects:()=>[1],classList:{add(...xs){xs.forEach(v=>classes.add(v));},remove(...xs){xs.forEach(v=>classes.delete(v));},contains:x=>classes.has(x)},setAttribute(k,v){a[k]=String(v);},removeAttribute(k){delete a[k]},getAttribute:k=>a[k]??null};}
const scene=node(),facade=createScene();scene.parentElement=node();scene.firstElementChild=null;let markup='';
Object.defineProperty(scene,'innerHTML',{get:()=>markup,set(v){markup=String(v);if(markup.startsWith('<svg')){facade.paint(null,markup);scene.firstElementChild=facade.scene.firstElementChild;}else scene.firstElementChild=null;parses++;}});
nodes.set('drinkScene',scene);for(const id of ['drinkProgressTitle','drinkProgressLabel','drinkRecipeBill','timerPage'])nodes.set(id,node());
env.document={hidden:false,getElementById:id=>nodes.get(id),createElement:node,head:{appendChild:e=>nodes.set(e.id,e)},querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn};
const query={matches:false,addEventListener:(_k,fn)=>events.motion=fn};env.matchMedia=()=>query;env.window={addEventListener:(k,fn)=>events[k]=fn};env.localStorage={getItem:k=>storage.get(k)??null,setItem(k,v){storage.set(k,v);writes++},removeItem:k=>storage.delete(k)};
env.ShopModule={getOwned:()=>({equipment:owned,drinks:Object.keys(P)})};
for(const f of ['src/goals/script-categories.js','src/cafe/script-drink-recipes.js','src/cafe/script-workshop-renderer.js','src/cafe/script-workshop.js','src/cafe/script-drink.js'])e.load(f);
const api=e.get('DrinkModule');api.init();
function tick(n=1){for(let i=0;i<n;i++){now+=1/60;e.clock(now);for(const [id,fn] of [...e.frames]){e.frames.delete(id);fn(now*1000);}}}
const visibleState=()=>JSON.stringify(scene.firstElementChild.nodes.map(v=>v.a));
const summaries=[];
for(const [id,p] of Object.entries(P)){
 if(id==='latte'||id==='🍵 Matcha')continue;
 let cases=[['house',[]],['mastercraft',[]]];
 if(p.gear.signature?.length)cases.push(['signature',[...p.gear.signature]],['mastercraft',[...p.gear.signature]]);
 if(p.gear.mastercraft?.length)cases.push(['mastercraft',[...p.gear.mastercraft]]);
 for(const [requested,equipment] of cases){
  owned=equipment;const expected=D.resolve(id,0,requested,false,owned).tier;storage.set('letsfocus_categories_v2',JSON.stringify([{name:'Study',id:'study',drink:id,stage:requested,color:'#8a6a5a'}]));
  api.setPlaybackState({running:false,brewing:true,durationSeconds:45});api.onSessionStart('Study',id);
  assert.equal(e.frames.size,0);const root=scene.firstElementChild;assert.equal(root.a['data-tier'],expected,id+' gear');assert.equal(root.a['data-live-engine'],'gsap-atlas-3.13.0');
  const before=parses,startWrites=writes;api.setPlaybackState({running:true,brewing:true,durationSeconds:45});tick(36);
  assert.equal(scene.firstElementChild,root,'active within initial stage');assert(+root.a['data-pilot-stage-time']>.1,id+' immediate pre-timer motion');assert.equal(e.frames.size,1);assert.equal(e.pending.size,0);assert.equal(writes,startWrites);
  api.onProgressUpdate(8);tick(10);api.setPlaybackState({running:false,brewing:true,durationSeconds:45});const frozen=visibleState();tick(200);
  assert.equal(visibleState(),frozen,id+' paused scene');assert.equal(e.frames.size,0);
  api.setPlaybackState({running:true,brewing:true,durationSeconds:45});tick();assert.equal(visibleState(),frozen,id+' resume frame');
  tick(10);env.document.hidden=true;events.visibilitychange();assert.equal(e.frames.size,0);const hidden=visibleState();tick(80);assert.equal(visibleState(),hidden);env.document.hidden=false;events.visibilitychange();assert.equal(e.frames.size,1);
  query.matches=true;events.motion();assert.equal(e.frames.size,0);assert.equal(scene.firstElementChild.a['data-reduced-motion'],'true');query.matches=false;events.motion();assert.equal(e.frames.size,1);
  api.setPlaybackState({running:true,brewing:false,durationSeconds:45});assert.equal(e.frames.size,0);
  api.setPlaybackState({running:true,brewing:true,durationSeconds:45});api.onProgressUpdate(100);assert.equal(e.frames.size,0);assert.equal(scene.firstElementChild.a['data-progress'],'100');
  const done=visibleState();tick(40);assert.equal(visibleState(),done);api.onProgressUpdate(0);assert.equal(e.frames.size,0);assert.equal(scene.firstElementChild.a['data-progress'],'0');assert.equal(e.pending.size,0);
  summaries.push({id,requested,expected,owned,parses:parses-before});
 }
}
console.log('Actual DrinkModule cases',summaries.length,'passed.');

// Real timeline coverage across all earned recipe variants. Sample at 30Hz,
// prepare idle before starting, and assert stage-local persistence and one clock.
const G=e.get('GsapDrinkCraft');
let variants=0,stages=0,samples=0;
for(const [id,p] of Object.entries(P)){
 if(!G.supports(id))continue;
 for(const tier of ['house','signature','mastercraft']){
  const gear=p.gear[tier]||[];if(tier!=='house'&&!gear.length)continue;
  const s=createScene(),painter=G.createPainter(s.scene,s.paint,'matrix'),seen=new Set();
  const opts={durationSeconds:15,ownedEquipment:gear,activeAtZero:false,phaseSeconds:0};
  assert(painter.draw(id,0,tier,opts));
  let lastRoot=s.scene.firstElementChild,lastStage=lastRoot.a['data-stage'];
  for(let i=0;i<=450;i++){
   const progress=i/450*100,t=i/30;e.clock(t);
   assert(painter.draw(id,progress,tier,{...opts,activeAtZero:true,phaseSeconds:t}));
   const root=s.scene.firstElementChild,state=D.resolve(id,progress,tier,false,gear);
   assert.equal(root.a['data-stage'],state.stage);
   assert.equal(root.a['data-tier'],tier);
   if(i&&progress<100&&state.stage===lastStage)assert.equal(root,lastRoot,'persistent stage '+id);
   if(root!==lastRoot)for(const n of root.nodes)if(n.a['data-tool'])assert(gear.includes(n.a['data-tool']));
   assert.equal(e.frames.size,0);assert.equal(e.pending.size,0);
   seen.add(state.index);lastStage=state.stage;lastRoot=root;s.flush();samples++;
  }
  assert.equal(seen.size,D.resolve(id,0,tier,false,gear).stages.length);
  const terminal=JSON.stringify(lastRoot.nodes.map(n=>n.a));
  painter.draw(id,100,tier,{...opts,phaseSeconds:2000});
  assert.equal(JSON.stringify(s.scene.firstElementChild.nodes.map(n=>n.a)),terminal);
  painter.destroy();assert.equal(e.pending.size,0);variants++;stages+=seen.size;
 }
}
assert.equal(variants,87);assert.equal(stages,551);
console.log('Persistent generic stage matrix:',variants,'variants,',stages,'stages,',samples,'samples.');
