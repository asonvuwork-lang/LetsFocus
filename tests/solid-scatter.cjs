const assert=require('node:assert/strict');
const c=require('../src/cafe/script-drink-craft');
const profiles=require('../src/cafe/script-drink-craft-profiles');
const attr=(tag,name)=>tag.match(new RegExp(' '+name+'="([^"]*)"'))?.[1];
const number=/[-+]?[\d.]+/g;
const parseTransform=s=>s.match(number).map(Number);
const deposits=(svg,kind)=>[...svg.matchAll(/<g data-deposited-solid="([^"]+)"[^>]*>(?:<g data-ice-facet="true" transform="scale\(([^)]+)\)"|<circle data-material="tapioca" r="([^"]+)")/g)].filter(m=>m[1]===kind).map(m=>{
 const tag=m[0].split('>')[0], [x,y,angle]=parseTransform(attr(tag,'transform'));
 return {id:Number(attr(tag,'data-solid-index')),x,y,angle,radius:Number(m[2]?Number(m[2])*10.4:m[3]),opacity:Number(attr(tag,'opacity')),z:Number(attr(tag,'data-solid-depth'))};
}).sort((a,b)=>a.id-b.id);
const flight=svg=>svg.match(/<g data-solid-in-flight="true"[^>]*>/)?.[0];
const vessel=svg=>parseTransform(attr(svg.match(/<g data-object="serving-vessel"[^>]*>/)[0],'transform'));
const stages=(p,tier)=>tier==='house'?p.stages:p.variants[tier]?.stages;
const render=(p,tier,pct,ns='scatter',phaseSeconds=.7)=>c.render(p.id,pct,tier,ns,{ownedEquipment:p.gear[tier]||[],phaseSeconds});
const kinds=['ice','pearls'],seen=new Map,finalVariants=new Map;
const effects=require('../src/cafe/script-drink-rarity-effects');
const profileIceCount=p=>p.id==='aurora_brew'?1:effects.has(p.id)?2:4;
let checked=0,landings=0;
for(const p of Object.values(profiles)){
 if(p.id==='affogato'||p.id==='latte'||p.id==='🥤 Smoothie')continue; // chilling / hot pilot; no deposited ice
 for(const tier of ['house','signature','mastercraft']){
  const st=stages(p,tier);if(!st)continue;
  for(const kind of kinds){
   const stage=st.findIndex(s=>s.action===kind);if(stage<0)continue;
   const final=deposits(render(p,tier,100),kind);assert(final.length>0,p.id+kind+' deposited');
   assert.deepEqual(final,deposits(render(p,tier,100,'other',60),kind),'seed independent of namespace/time');
   assert.deepEqual(final.map(x=>x.id),final.map((_,i)=>i),'stable deposited IDs');
   const keys=p.id+'|'+kind,prior=finalVariants.get(keys);
   if(prior)assert.deepEqual(final,prior,'same recipe positions across owned tiers');else finalVariants.set(keys,final);
   if(kind==='pearls'){
     assert.equal(final.length,8);
     assert(new Set(final.map(piece=>piece.radius)).size>=5,'depth varies apparent pearl size');
     const painted=[...render(p,tier,100).matchAll(/data-deposited-solid="pearls"[^>]* data-solid-depth="([^"]+)"/g)].map(m=>Number(m[1]));
     assert(painted.every((z,i)=>i===0||z<=painted[i-1]),'rear pearls painted before the front of the curved base');
   }
   if(kind==='ice')assert.equal(final.length,profileIceCount(p));
   if(final.length>=4)assert(new Set(final.map(x=>Math.round(x.y))).size>=3,'irregular vertical offsets instead of rows');
   const depth=p.vessel==='tall'?123:84,r=p.vessel==='tall'?41:42;
   for(const piece of final){
    assert(Math.abs(piece.x)+piece.radius<=r*.76+1e-6,'within conservative vessel interior');
    assert(piece.y-piece.radius>=1.97&&piece.y+piece.radius<=depth-(kind==='pearls'?4.25:5.7),'no rim/floor overflow');
    if(kind==='pearls')assert(piece.y>depth-42,'pearls settle in bottom area');
   }
   for(let i=0;i<final.length;i++)for(let j=0;j<i;j++){
    const a=final[i],b=final[j];
    const overlap=kind==='pearls'?Math.min(a.radius,b.radius)*.34+.05:.75;
    assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.radius+b.radius-overlap,'bounded projected overlap, not intersecting solids');
   }
   seen.set(keys,final);
   let previous=[];
   for(let j=0;j<=80;j++){
    const pct=(stage+j/80*(st.length-stage))/st.length*100;
    const now=deposits(render(p,tier,pct),kind);
    assert(now.length>=previous.length,'pieces do not disappear');
    for(const [i,v] of previous.entries()){
     const next=now[i];assert.equal(next.x,v.x);assert.equal(next.angle,v.angle);
     if(kind==='pearls')assert.equal(next.y,v.y,'dense pearls stay grounded as liquid rises');
     else assert(next.y<=v.y+.015,'ice may rise gently but never teleports lower');
    }
    previous=now;
   }
   // Approach each exact easing deposit boundary from the left and the
   // right. The airborne piece has the same vessel-space target/angle as
   // the newly settled piece; no endpoint jump or fade before impact.
   for(let i=0;i<final.length;i++){
    let lo=.17,hi=.86;
    for(let n=0;n<45;n++){const m=(lo+hi)/2,u=(m-.17)/.69,amount=u*u*(3-2*u);if(amount<(i+1)/final.length)lo=m;else hi=m;}
    const beforePct=(stage+lo-.00001)*100/st.length,
          afterPct=(stage+hi+.00001)*100/st.length;
    const before=render(p,tier,beforePct),after=render(p,tier,afterPct);
    const flying=flight(before),piece=deposits(after,kind)[i];
    assert(flying&&piece,'flight followed by same indexed deposition');
    assert.equal(Number(attr(flying,'data-solid-index')),i);
    const [worldX,worldY,scale]=vessel(after),[tx,ty]=parseTransform(attr(flying,'data-flight-target'));
    assert(Math.abs(tx-(worldX+piece.x*scale))<.04&&Math.abs(ty-(worldY+piece.y*scale))<.04,'same world landing as clip-local solid');
    const coords=parseTransform(attr(flying,'transform'));
    assert(Math.abs(coords[0]-tx)<.08&&Math.abs(coords[1]-ty)<.1&&Math.abs(coords[2]-piece.angle)<.06,'visible flight reaches target');
    assert(Math.abs(Number(attr(flying,'opacity'))-piece.opacity)<.02,'visible at contact, no disappearing act');
    landings++;
   }
   checked++;
  }
 }
}
const milk=seen.get('🧋 Milk Tea|pearls'),boba=seen.get('boba|pearls');
assert.notDeepEqual(milk,boba,'each drink uses its own deterministic pattern');
const mixed=render(profiles.boba,'mastercraft',100);
for(const a of deposits(mixed,'ice'))for(const b of deposits(mixed,'pearls'))assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.radius+b.radius-.75,'both solids sit separately');
console.log('Solid scatter: '+checked+' drink/tier kinds across '+landings+' exact landings, stable seeded profiles, distinct piles, buoyancy and interior limits verified.');

// Smoothie ice is an ingredient in its blender, not served intact. The
// exact same jar is open during loading, closed during blending and becomes
// the physical purée source while the serving glass gradually fills.
const smoothie=profiles['🥤 Smoothie'];
const ss=(stage,q)=>render(smoothie,'house',(stage+q)*20);
for(const q of [0,.25,.5,.75,.94,.999]){
 const prep=ss(0,q),blend=ss(1,q);
 for(const svg of [prep,blend]){
  assert(svg.includes('data-object="blender-jar"')&&svg.includes('data-equipment-part="blender-base"'));
  assert(!svg.includes('data-deposited-solid="ice"'));
  assert(!svg.includes('data-liquid-surface="true"'),'serving glass remains empty until pour');
 }
}
const prepared=ss(0,.94);
assert.equal([...prepared.matchAll(/data-blender-ice="true"/g)].length,4);
assert.match(prepared,/data-craft-key="smoothie-lid" transform="translate\(0 0\)" opacity="1"/);
const blended=ss(1,.99);
assert.match(blended,/data-craft-key="smoothie-puree"[^>]*opacity="1"/);
const pouring=ss(2,.5),jar=pouring.match(/data-object="blender-jar"[^>]*transform="translate\(([-.\d]+) ([-.\d]+)\) rotate\(([-.\d]+)\)"/);
const stream=pouring.match(/data-fluid-transfer="true"[^>]*>\s*<path d="M([-.\d]+) ([-.\d]+)/);
assert(jar&&stream);
const [jx,jy,jdeg]=jar.slice(1).map(Number),jangle=jdeg*Math.PI/180;
assert(Math.hypot(jx+38*Math.cos(jangle)-Number(stream[1]),jy+38*Math.sin(jangle)-Number(stream[2]))<.03);
assert(pouring.includes('data-liquid-surface="true"')&&!pouring.includes('data-blender-ice'));
const empty=ss(2,.999);
assert.match(empty,/data-craft-key="smoothie-puree"[^>]*opacity="0"/);
const finished=render(smoothie,'house',100);
assert(!finished.includes('data-blender-ice')&&!finished.includes('data-deposited-solid="ice"')&&!finished.includes('data-ice-facet="true"'));
assert(finished.includes('data-liquid-surface="true"'));
console.log('Smoothie jar loading, blending, connected pour, and no whole ice in the finished glass verified.');
