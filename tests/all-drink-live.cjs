const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(file,'utf8');
const frames=new Map(),events={},nodes=new Map(),storage=new Map(),writes=[];
let now=0,frameId=0,owned=[],parses=0,attrWrites=0;
function parse(markup){
  const attributes=text=>Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  const make=attrs=>({getAttribute:k=>attrs[k]??null,setAttribute(k,v){attrs[k]=String(v);attrWrites++;}});
  const start=markup.match(/<svg[^>]*>/)?.[0];
  if(!start)return null;
  const root=make(attributes(start)),motion=[...markup.matchAll(/<[^>]+data-motion="[^"]+"[^>]*>/g)].map(m=>make(attributes(m[0])));
  root.querySelectorAll=()=>motion;return root;
}
function node(){
  const classes=new Set(),attrs={};
  return {textContent:'',innerHTML:'',style:{},dataset:{},offsetWidth:1,isConnected:true,getClientRects:()=>[1],
    classList:{add(...xs){xs.forEach(v=>classes.add(v));},remove(...xs){xs.forEach(v=>classes.delete(v));},contains:x=>classes.has(x)},
    setAttribute(k,v){attrs[k]=String(v);},removeAttribute(k){delete attrs[k];},getAttribute:k=>attrs[k]??null};
}
const scene=node();scene.parentElement=node();scene.firstElementChild=null;
let markup='';
Object.defineProperty(scene,'innerHTML',{get:()=>markup,set(value){markup=String(value);scene.firstElementChild=parse(markup);if(scene.firstElementChild)parses++;}});
nodes.set('drinkScene',scene);for(const id of ['drinkProgressTitle','drinkProgressLabel','drinkRecipeBill','timerPage'])nodes.set(id,node());
const doc={hidden:false,getElementById:id=>nodes.get(id),createElement:node,head:{appendChild:e=>nodes.set(e.id,e)},querySelectorAll:()=>[],addEventListener:(k,fn)=>events[k]=fn};
const motionQuery={matches:false,addEventListener:(_k,fn)=>events.motion=fn};
const context=vm.createContext({Date,Math,console,document:doc,window:{addEventListener:(k,fn)=>events[k]=fn},setTimeout:()=>1,clearTimeout(){},
 localStorage:{getItem:k=>storage.get(k)??null,setItem(k,v){storage.set(k,v);writes.push(k)},removeItem:k=>storage.delete(k)},
 matchMedia:()=>motionQuery,requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),ShopModule:{getOwned:()=>({equipment:owned,drinks:vm.runInContext('CategoriesModule.ALL_DRINKS.map(d=>d.id)',context)})}});
for(const name of ['src/goals/script-categories.js','src/cafe/script-drink-recipes.js','src/cafe/script-latte-craft.js','src/cafe/script-drink-craft-profiles.js','src/cafe/script-drink-rarity-effects.js','src/cafe/script-drink-craft.js','src/cafe/script-workshop-renderer.js','src/cafe/script-workshop.js'])
  vm.runInContext(read(name),context);
vm.runInContext(read('src/cafe/script-drink.js').replace('return { init, onSessionStart','return {audit:{setDrink,DRINK_KEY_TO_RECIPE,EQUIP_ID_MAP,getProgress:()=>({currentPct,visualPct,phase:lattePhaseClock?.seconds()??0})},init,onSessionStart'),context);
vm.runInContext(read('src/focus/script-timer.js'),context);
const api=vm.runInContext('DrinkModule',context),a=api.audit;
const timer=vm.runInContext('TimerModule',context);
const catalog=JSON.parse(vm.runInContext("JSON.stringify(CategoriesModule.ALL_DRINKS.filter(x=>x.id!=='🎲 Random'))",context));
const recipes=vm.runInContext('DRINK_RECIPES',context);
assert.equal(catalog.length,35);assert.equal(new Set(catalog.map(x=>x.id)).size,35);
api.init();
const reverse=Object.fromEntries(Object.entries(a.EQUIP_ID_MAP).map(([k,v])=>[v,k]));
function requirements(id,tier){return (recipes[a.DRINK_KEY_TO_RECIPE[id]]?.[tier]?.requires||[]).map(x=>reverse[x]);}
function expectedTier(id,requested,owned){
  const recipe=recipes[a.DRINK_KEY_TO_RECIPE[id]];
  const qualifies=tier=>Boolean(recipe?.[tier])&&requirements(id,tier).every(x=>owned.includes(x));
  if(requested!=='house'&&requested!=='signature'&&qualifies('mastercraft'))return 'mastercraft';
  if(requested!=='house'&&qualifies('signature'))return 'signature';
  return 'house';
}
function category(stage){storage.set('letsfocus_categories_v2',JSON.stringify([{name:'Study',id:'synthetic',drink:'☕ Coffee',stage,color:'#8a6a5a'}]));}
function step(ms=50){now+=ms;for(const [id,fn] of [...frames]){frames.delete(id);fn(now);}}
function settle(){for(let i=0;i<300&&Math.abs(a.getProgress().currentPct-a.getProgress().visualPct)>.001;i++)step();}
function checkRoot(id,tier){
  const svg=scene.firstElementChild;
  assert(svg,id+' missing live SVG');
  assert.equal(svg.getAttribute('data-tier'),tier,id+' visual tier');
  assert.equal(svg.getAttribute(id==='latte'?'data-latte-craft':'data-drink-craft'),'true',id+' craft renderer');
  if(id!=='latte'){assert.equal(svg.getAttribute('data-drink-id'),id);assert.equal(svg.getAttribute('data-rarity'),catalog.find(x=>x.id===id).rarity);}
  assert.equal(api.getCurrentDrinkInfo().drinkKey,id);assert.equal(api.getCurrentDrinkInfo().tier,tier);
  assert.equal(api.getCurrentDrinkVisual().tier,tier);
  const payload=JSON.parse(storage.get('letsfocus_drink_sync'));assert.equal(payload.craftId,id);assert.equal(payload.tier,tier);
  const rarity=catalog.find(x=>x.id===id).rarity,high=['rare','epic','legendary'].includes(rarity);
  const pct=Number(svg.getAttribute('data-progress'));
  assert.equal(markup.includes('data-rarity-effect='),high&&pct>0,id+' actual live rarity effect scope');
  if(high&&pct===100){
    assert(markup.includes('data-effect-phase="finished"'),id+' completed real SVG finale');
    assert(!/data-motion="fx-/.test(markup),id+' no final motion binding');
  }
  assert(!/NaN|undefined|Infinity/.test(markup),id+' invalid geometry');
  const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,id+' duplicate SVG IDs');
  for(const m of markup.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]),id+' unresolved SVG ref '+m[1]);
  for(const m of markup.matchAll(/data-tool="([^"]+)"/g)){assert(owned.includes(m[1]),id+' unowned tool '+m[1]);assert.notEqual(tier,'house',id+' house stage cannot display premium tool');}
}
let cases=0,freezeChecks=0;
for(const item of catalog){
  const id=item.id,sig=requirements(id,'signature'),master=requirements(id,'mastercraft');
  const sets=[[],sig,master,...master.map(x=>master.filter(y=>y!==x))];
  const unique=[...new Map(sets.map(set=>[JSON.stringify([...set].sort()),set])).values()];
  for(const gear of unique)for(const stage of ['house','signature','mastercraft','auto']){
    owned=gear;category(stage);api.setPlaybackState({running:true,brewing:true});
    api.onSessionStart('Study',id);const expected=expectedTier(id,stage,owned);
    checkRoot(id,expected);
    const before=writes.length;
    api.onProgressUpdate(50);settle();checkRoot(id,expected);
    assert.equal(writes.length,before,'frames do not write storage');
    const po=timer.renderPopOutCup(api.getCurrentDrinkVisual(),50);
    assert(po.includes(id==='latte'?'data-latte-craft="true"':'data-drink-craft="true"'),id+' popup craft still');
    assert(po.includes('data-tier="'+expected+'"'),id+' popup actual tier');
    api.onProgressUpdate(100);checkRoot(id,expected);assert.equal(frames.size,0,'no decorative frame at completion');
    cases++;
  }
  // Actual entry path and one continuous frame loop under every visual family.
  owned=master;category('auto');api.setPlaybackState({running:true,brewing:true});api.onSessionStart('Study',id);
  api.onProgressUpdate(44);settle();assert.equal(frames.size,1);const phase=a.getProgress().phase;
  api.setPlaybackState({running:false,brewing:true});const still=scene.innerHTML,stillParses=parses,stillWrites=attrWrites;
  api.onProgressUpdate(55);step(60000);assert.equal(scene.innerHTML,still);assert.equal(a.getProgress().phase,phase);
  assert.equal(parses,stillParses);assert.equal(attrWrites,stillWrites);assert.equal(frames.size,0);
  api.setPlaybackState({running:true,brewing:true});step();assert.equal(a.getProgress().phase,phase,'resume excludes paused wall time');
  settle();api.setPlaybackState({running:true,brewing:false});assert.equal(frames.size,0);
  const breakPhase=a.getProgress().phase;step(30000);assert.equal(a.getProgress().phase,breakPhase);
  api.setPlaybackState({running:true,brewing:true});step();doc.hidden=true;events.visibilitychange();assert.equal(frames.size,0);doc.hidden=false;events.visibilitychange();
  motionQuery.matches=true;events.motion();assert.equal(frames.size,0);assert.equal(scene.firstElementChild.getAttribute('data-reduced-motion'),'true');
  api.onProgressUpdate(60);assert.equal(frames.size,0);
  motionQuery.matches=false;events.motion();assert.equal(frames.size,1);
  api.onProgressUpdate(0);assert.equal(frames.size,0);assert.equal(a.getProgress().phase,0);
  const staticSvg=api.generateShopCupSVG(id,100,'static-'+freezeChecks);assert(!staticSvg.includes('data-drink-craft')&&!staticSvg.includes('data-rarity-effect='),id+' shop still unchanged');
  freezeChecks++;
}
// A forged requested tier cannot grant a premium technique in the passive popup.
const noGearPopup=timer.renderPopOutCup({craftId:'latte',tier:'mastercraft',equipment:[]},55);
assert(noGearPopup.includes('data-tier="house"'));assert(!noGearPopup.includes('data-object="espresso-machine"'));
assert(timer.renderPopOutCup({craftId:'unknown-recipe',tier:'mastercraft',equipment:[]},55).includes('No drink yet'));
const custom={id:'recipe_audit',name:'Rose cloud',cup:'glass',base:'milk',flavor:'rose',cream:'foam',topping:'none',favorite:true,color:'#934fb1',accentColor:'#f6d99a',effect:'shimmer',motion:'gentle'};
api.onSessionStart('Study',null,custom);api.onProgressUpdate(55);settle();
assert(!scene.innerHTML.includes('data-drink-craft'));assert(!scene.innerHTML.includes('data-latte-craft'));assert(!scene.innerHTML.includes('data-rarity-effect='));assert(scene.innerHTML.includes('Rose cloud'));
assert.equal(api.getCurrentDrinkInfo().tier,'signature');
assert.equal(JSON.parse(storage.get('letsfocus_drink_sync')).customRecipe.id,custom.id);
assert(timer.renderPopOutCup(api.getCurrentDrinkVisual(),55).includes('55% brewed'));
const css=read('src/cafe/styles-drink-craft.css');
assert(css.includes('drink-craft-scene'));
const entry=read('index.html');
assert(entry.indexOf('src/cafe/script-drink-craft-profiles.js')<entry.indexOf('src/cafe/script-drink-craft.js'));
assert(entry.indexOf('src/cafe/script-drink-craft.js')<entry.indexOf('src/cafe/script-drink.js'));
console.log('All '+catalog.length+' live IDs, '+cases+' actual tier/ownership/forced preference cases, '+freezeChecks+' pause/break/hidden/reduced/reset/preview checks passed.');
