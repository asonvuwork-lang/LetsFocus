// Real pinned GSAP, real source modules, isolated DOM facade and virtual clock.
// Verifies persistent objects, timing and actual contact; not device FPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(f,'utf8');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('vendor/gsap-3.13.0.min.js')).digest('hex'),'96c01b81f44a3290e2b4532f55e2c9534b2adc43273a19f3756b2cb41f0fd0b6');
let now=0,serial=0,pending=new Map(),frames=new Map(),attrs=0;
const sandbox={console,Date,Math,performance:{now:()=>now},setTimeout:(fn,delay)=>{const id=++serial;pending.set(id,{fn,delay});return id;},clearTimeout:id=>pending.delete(id),requestAnimationFrame:fn=>{const id=++serial;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)};
sandbox.exports={};sandbox.module={exports:sandbox.exports};
const ctx=vm.createContext(sandbox);
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load('vendor/gsap-3.13.0.min.js');sandbox.gsap=sandbox.module.exports.gsap;delete sandbox.exports;delete sandbox.module;
for(const f of ['src/cafe/script-latte-craft.js','src/cafe/script-drink-craft-profiles.js','src/cafe/script-drink-rarity-effects.js','src/cafe/script-drink-craft.js','src/cafe/script-gsap-craft.js'])load(f);
const G=vm.runInContext('GsapCraft',ctx),D=vm.runInContext('DrinkCraft',ctx),L=vm.runInContext('LatteCraft',ctx),lib=sandbox.gsap;
assert.equal(G.version,'3.13.0');assert(G.available('latte'));assert(G.available('🍵 Matcha'));assert(!G.available('☕ Coffee'));assert(!G.available('aurora_brew'));
function element(tag){
 const a=Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
 return {a,getAttribute:k=>a[k]??null,setAttribute(k,v){if(a[k]!==String(v)){a[k]=String(v);attrs++;}},hasAttribute:k=>Object.hasOwn(a,k)};
}
function parse(svg){
 const root=element(svg.match(/<svg[^>]*>/)[0]);
 const nodes=[...svg.matchAll(/<[^>]+(?:data-pilot-part|data-art-leaf|data-steam|data-motion)="[^"]*"[^>]*>/g)].map(m=>element(m[0]));
 root.nodes=nodes;root.querySelectorAll=sel=>nodes.filter(el=>el.hasAttribute(sel.slice(1,-1)));
 root.parts=Object.fromEntries(nodes.filter(el=>el.hasAttribute('data-pilot-part')).map(el=>[el.getAttribute('data-pilot-part'),el]));
 return root;
}
const gear=tier=>tier==='house'?[]:tier==='signature'?['espresso_machine','frother']:['espresso_machine','steam_wand','frother'];
const pose=el=>el?.getAttribute('transform')?.match(/translate\(([-.\d]+) ([-.\d]+)\)\s*(?:rotate\(([-.\d]+)\))?/)?.slice(1).map(x=>Number(x||0));
const opacity=el=>Number(el?.getAttribute('opacity')??1);
function getPart(root,k){return root.parts[k];}
function livePose(root,name){return pose(getPart(root,name));}
function noScheduler(){assert.equal(pending.size,0,'no GSAP global timer pending');assert.equal(frames.size,0,'no secondary animation RAF pending');}
function point(v,dx,dy){const r=v[2]*Math.PI/180;return [v[0]+dx*Math.cos(r)-dy*Math.sin(r),v[1]+dx*Math.sin(r)+dy*Math.cos(r)];}
function contactCheck(root){
 const source=getPart(root,'stream').getAttribute('data-source'),alpha=opacity(getPart(root,'stream'));
 if(alpha<.10)return;
 const xy=getPart(root,'streamCore').getAttribute('d').match(/^M([-.\d]+) ([-.\d]+)/).slice(1).map(Number);
 const tip={kettle:[47,-23],milk:[43,-26],shot:[22,-3]}[source];
 if(tip){
   const actor=getPart(root,source),actual=point(pose(actor),...tip);
   assert(Math.hypot(actual[0]-xy[0],actual[1]-xy[1])<.12,'stream stays at the moving spout tip');
   assert(opacity(actor)>.95,'active transfer uses a fully present vessel');
 }else if(source==='espresso'){
   assert.equal(xy[0],106);assert.equal(xy[1],129);assert(opacity(getPart(root,'machine'))>.95,'espresso stays on its machine spout');
 }
}
function run(id,tier,duration){
 const s={firstElementChild:null};let mounts=0;const painter=G.createPainter(s,(_,svg)=>{mounts++;s.firstElementChild=parse(svg);},'test');
 const start=now,owned=gear(tier);let identity=null,previousStage='',previous={},seen=new Set(),max=0,changes=0,raw=0;
 const fps=duration===1500?4:60,steps=duration*fps;
 for(let i=0;i<=steps;i++){
   const p=i/steps*100,t=i/fps;now=start+t*1000;
   const oldAttrs=attrs;painter.draw(id,p,tier,{phaseSeconds:t,durationSeconds:duration,ownedEquipment:owned});changes+=Number(attrs!==oldAttrs);raw++;
   noScheduler();
   const root=s.firstElementChild;if(!identity)identity=root;else assert.equal(identity,root,'one stable SVG root for entire recipe');
   const stage=root.getAttribute('data-stage');seen.add(stage);
   assert.equal(root.getAttribute('data-live-engine'),'gsap-3.13.0');
   assert.equal(root.getAttribute('data-tier'),tier);
   if(previousStage!==stage){previous={};previousStage=stage;}
   for(const name of ['kettle','milk','shot','whisk','frother','scoop','machine']){
      const el=getPart(root,name),current=pose(el),before=previous[name];
      if(current&&before&&opacity(el)>.1){
        const jump=Math.hypot(current[0]-before[0],current[1]-before[1]);max=Math.max(max,jump);
      }
      if(current)previous[name]=current;
   }
   for(const el of root.nodes)for(const v of Object.values(el.a))assert(!/NaN|Infinity|undefined/.test(v));
   contactCheck(root);
   if(duration===1500&&id==='🍵 Matcha'&&p>=8&&p<=8.2){
     assert.equal(root.getAttribute('data-pilot-rinse'),'0.51','long warm hold contains water');
     assert.equal(opacity(getPart(root,'catch')),0,'catch basin is not visible before the rinse drain');
     assert.equal(opacity(getPart(root,'stream')),0,'warm water rests instead of endless rinse loop');
     assert.equal(getPart(root,'cupBody').getAttribute('transform'),'rotate(0 0 48)','bowl stays flat while warming');
     assert(opacity(getPart(root,'surfaceRipple'))>0,'warm water has gentle surface motion');
   }
 }
 assert.equal(mounts,1);assert.equal(seen.size,id==='latte'?6:5);
 if(duration===15)assert(max<21,id+' '+tier+' short-session pose continuity '+max);
 if(duration===45)assert(max<12,id+' '+tier+' standard pose continuity '+max);
 assert(changes>raw*.9,'active visual updates through session');
 const root=s.firstElementChild;assert.equal(root.getAttribute('data-progress'),'100');assert.equal(opacity(getPart(root,'stream')),0);assert.equal(opacity(getPart(root,'catch')),0);
 const held=root.nodes.map(v=>JSON.stringify(v.a));painter.draw(id,100,tier,{phaseSeconds:duration+3600,durationSeconds:duration,ownedEquipment:owned});assert.deepEqual(root.nodes.map(v=>JSON.stringify(v.a)),held,'completed still remains still');
 painter.destroy();noScheduler();
 return {id,tier,duration,mounts,max:F(max),frames:raw};
}
const F=n=>Number(n.toFixed(2)),report=[];
for(const duration of [15,45,1500])for(const id of ['🍵 Matcha','latte'])for(const tier of ['house','signature','mastercraft'])report.push(run(id,tier,duration));
console.log('GSAP persistent actual renderer: '+report.length+' sessions / '+report.reduce((a,b)=>a+b.frames,0)+' sampled frames; all six tiers, 15s/45s/25m, exact stream-tip contact, stable root, no GSAP scheduler, long warm hold, completion.');
console.log('Worst 15s/45s pose delta in native SVG units: '+Math.max(...report.filter(x=>x.duration===15).map(x=>x.max))+' / '+Math.max(...report.filter(x=>x.duration===45).map(x=>x.max)));

// True DrinkModule entry point with actual timer playback-state semantics.
const events={},nodes=new Map(),storage=new Map();let owned=[],writes=0,parses=0;
function node(){
 const classes=new Set(),a={};return {textContent:'',innerHTML:'',style:{},dataset:{},offsetWidth:1,isConnected:true,getClientRects:()=>[1],classList:{add(...xs){xs.forEach(v=>classes.add(v));},remove(...xs){xs.forEach(v=>classes.delete(v));},contains:x=>classes.has(x)},setAttribute(k,v){a[k]=String(v);},removeAttribute(k){delete a[k]},getAttribute:k=>a[k]??null};
}
const scene=node();scene.parentElement=node();scene.firstElementChild=null;let markup='';
Object.defineProperty(scene,'innerHTML',{get:()=>markup,set(v){markup=String(v);scene.firstElementChild=markup.startsWith('<svg')?parse(markup):null;parses++;}});
nodes.set('drinkScene',scene);for(const id of ['drinkProgressTitle','drinkProgressLabel','drinkRecipeBill','timerPage'])nodes.set(id,node());
sandbox.document={hidden:false,getElementById:id=>nodes.get(id),createElement:node,head:{appendChild:e=>nodes.set(e.id,e)},querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn};
const query={matches:false,addEventListener:(_k,fn)=>events.motion=fn};sandbox.matchMedia=()=>query;sandbox.window={addEventListener:(k,fn)=>events[k]=fn};
sandbox.localStorage={getItem:k=>storage.get(k)??null,setItem(k,v){storage.set(k,v);writes++},removeItem:k=>storage.delete(k)};
sandbox.ShopModule={getOwned:()=>({equipment:owned,drinks:['latte']})};
for(const f of ['src/goals/script-categories.js','src/cafe/script-drink-recipes.js','src/cafe/script-workshop-renderer.js','src/cafe/script-workshop.js','src/cafe/script-drink.js'])load(f);
const api=vm.runInContext('DrinkModule',ctx);api.init();
function tick(n=1){for(let i=0;i<n;i++){now+=1000/60;for(const [id,fn] of [...frames]){frames.delete(id);fn(now);}}}
for(const id of ['🍵 Matcha','latte']){
 for(const [equipment,requested] of [[[],'mastercraft'],[id==='latte'?['espresso_machine']:['frother'],'mastercraft'],[gear('mastercraft'),'mastercraft']]){
  owned=equipment;storage.set('letsfocus_categories_v2',JSON.stringify([{name:'Study',id:'study',drink:id,stage:requested,color:'#8a6a5a'}]));
  api.setPlaybackState({running:false,brewing:true,durationSeconds:15});
  api.onSessionStart('Study',id);
  assert.equal(frames.size,0);const root=scene.firstElementChild,expected=equipment.length===0?'house':equipment.length===1?'signature':'mastercraft';
  assert.equal(root.getAttribute('data-tier'),expected);
  api.setPlaybackState({running:true,brewing:true,durationSeconds:15});
  const writeCount=writes,mountCount=parses;
  tick(36);assert(+root.getAttribute('data-pilot-stage-time')>.1,'actual timer starts motion before first one-second progress update');
  assert.equal(frames.size,1);assert.equal(pending.size,0);assert.equal(writes,writeCount);
  api.onProgressUpdate(20);tick(10);
  api.setPlaybackState({running:false,brewing:true,durationSeconds:15});const frozen=root.nodes.map(v=>JSON.stringify(v.a));tick(200);
  assert.deepEqual(root.nodes.map(v=>JSON.stringify(v.a)),frozen,'paused DOM stays still');assert.equal(frames.size,0);
  api.setPlaybackState({running:true,brewing:true,durationSeconds:15});tick();assert.deepEqual(root.nodes.map(v=>JSON.stringify(v.a)),frozen,'resume frame excludes stopped time');
  tick(20);assert.equal(frames.size,1);sandbox.document.hidden=true;events.visibilitychange();assert.equal(frames.size,0);sandbox.document.hidden=false;events.visibilitychange();assert.equal(frames.size,1);
  query.matches=true;events.motion();assert.equal(frames.size,0);assert.equal(root.getAttribute('data-reduced-motion'),'true');query.matches=false;events.motion();assert.equal(frames.size,1);
  api.setPlaybackState({running:true,brewing:false,durationSeconds:15});assert.equal(frames.size,0);
  api.setPlaybackState({running:true,brewing:true,durationSeconds:15});api.onProgressUpdate(100);assert.equal(frames.size,0);assert.equal(root.getAttribute('data-progress'),'100');assert.equal(parses,mountCount,'no repaint or remount throughout real timer');
  api.onProgressUpdate(0);assert.equal(frames.size,0,'authoritative zero reset stays static');
  assert.equal(root.getAttribute('data-progress'),'0');assert.equal(pending.size,0);
 }
}
api.setPlaybackState({running:false,brewing:true,durationSeconds:15});
api.onSessionStart('Study','☕ Coffee');
assert.equal(scene.firstElementChild.getAttribute('data-live-engine'),null,'the other 33 drinks remain on their existing renderer');
assert.equal(frames.size,0);assert.equal(lib.globalTimeline.getChildren(false,true,true).length,0,'pilot timelines disposed on switch');
console.log('Actual DrinkModule: six equipment-tier cases, immediate real timer start, pause/resume, hidden, reduced motion, Pomodoro break, zero reset, completion, other-drink fallback and timeline disposal.');
