// The stage sequence is authoritative; local motion only enriches progress.
// Audit every actual built-in recipe/earned tier at five checkpoints.
const assert=require('node:assert/strict');
const profiles=require('../src/cafe/script-drink-craft-profiles');
const drink=require('../src/cafe/script-drink-craft');
const latte=require('../src/cafe/script-latte-craft');
const attr=(tag,key)=>tag.match(new RegExp('(?:^| )'+key+'="([^"]*)"'))?.[1];
const tags=(svg,name)=>[...svg.matchAll(new RegExp('<[^>]+ '+name+'="[^"]*"[^>]*>','g'))].map(m=>m[0]);
function checkSVG(svg,label){
 assert(svg.startsWith('<svg'),label);
 assert(!/NaN|Infinity|undefined|<script\b|onload=/.test(svg),label);
 const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,label+' namespacing');
 for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]),label+' paint ref');
}
const checkpoints=[.015,.23,.5,.77,.985];
let stageCount=0,frames=0,moving=0,tiers=0;
for(const profile of Object.values(profiles)){
 const id=profile.id;
 for(const tier of ['house','signature','mastercraft']){
  if(tier!=='house'&&!profile.variants[tier])continue;
  const gear=profile.gear[tier]||[],stages=tier==='house'?profile.stages:profile.variants[tier].stages;
  const render=(p,phaseSeconds,reducedMotion=false)=>id==='latte'?latte.render(p,tier,'motion',{phaseSeconds,reducedMotion}):drink.render(id,p,tier,'motion',{ownedEquipment:gear,phaseSeconds,reducedMotion});
  tiers++;
  for(let i=0;i<stages.length;i++){
   const stage=stages[i],label=id+'/'+tier+'/'+stage.title;
   stageCount++;
   const start=id==='latte'?latte.STAGES[i].start:i*100/stages.length;
   const end=id==='latte'?latte.STAGES[i].end:(i+1)*100/stages.length;
   for(const f of checkpoints){
    const p=start+(end-start)*f,svg=render(p,.2);
    checkSVG(svg,label);frames++;
    for(const t of tags(svg,'data-tool'))assert(gear.includes(attr(t,'data-tool')),label+' unowned tool');
    assert.equal(render(p,0,true),render(p,300,true),label+' reduced-motion still');
    if(id!=='latte')assert.equal(drink.resolve(id,p,tier,false,gear).index,i,label+' chronological stage');
   }
   const p=(start+end)/2,before=render(p,.2),after=render(p,1.37);
   if(stage.action!=='serve'){
    assert.notEqual(before,after,label+' active midpoint has living motion');
    moving++;
   }
  }
  if(id!=='latte'){
   // Transfer timing remains monotonic, stage endpoints unchanged.
   let fill=0;
   for(let p=0;p<=1000;p++){
    const st=drink.resolve(id,p/10,tier,false,gear);assert(st.fill>=fill-1e-9);fill=st.fill;
   }
   assert.equal(fill,1);
  }
  const finished=render(100,1);
  checkSVG(finished,id+' completed');
  assert(!finished.includes('data-fluid-transfer="true"'),id+' no perpetual transfer at completion');
 }
}
const sample=(id,index,f=.5,tier='house')=>{
 const p=profiles[id],st=tier==='house'?p.stages:p.variants[tier].stages;
 return drink.render(id,(index+f)*100/st.length,tier,'check',{ownedEquipment:p.gear[tier]||[],phaseSeconds:.72});
};
const warm=sample('🍵 Matcha',0,.42),drain=sample('🍵 Matcha',0,.78);
assert(warm.includes('data-rinse-water="true"')&&warm.includes('data-fluid-transfer="true"'));
assert(drain.includes('data-action="drain-rinse"')&&drain.includes('data-vessel-body="true" transform="rotate(-'));
assert(sample('🍵 Matcha',1,.52).includes('data-matcha-surface="true"')&&sample('🍵 Matcha',1,.52).includes('data-action="stir-serving"'));
assert(sample('ca_phe_sua_da',2,.5).includes('data-method="traditional-phin"'));
assert(sample('affogato',3,.5).includes('data-gelato-scoops="true"'));
assert(sample('hot_choc',3,.85).includes('data-foam-cap="true"'));
assert(sample('galaxy_brew',0,.5).includes('data-method="cold-decant"')&&!sample('galaxy_brew',0,.5).includes('data-motion="steam"'));
assert(!sample('birthday_cake',0,.9).includes('data-cake-tier='));
assert(sample('birthday_cake',3,.5).includes('data-method="stack-sponge"'));
assert(sample('boba',2,.5,'mastercraft').includes('data-motion="scoop"'));
assert(sample('aurora_brew',6,.5).includes('data-method="trace-aurora"'));
assert(latte.render(6,'house','r').includes('data-action="warm-rinse"'));
for(const t of ['house','signature','mastercraft'])for(const p of [71,87]){
 const a=latte.render(p,t,'r',{phaseSeconds:.2}),b=latte.render(p,t,'r',{phaseSeconds:1.37});
 const motion=name=>str=>tags(str,'data-motion').find(x=>attr(x,'data-motion')===name);
 assert.notEqual(attr(motion('pitcher-live')(a),'transform'),attr(motion('pitcher-live')(b),'transform'));
 assert.notEqual(attr(motion('milk-flow')(a),'d'),attr(motion('milk-flow')(b),'d'));
}
console.log(`Motion choreography: 35 drinks, ${tiers} earned variants, ${stageCount} chronological stages, ${frames} actual SVG checkpoints, ${moving} active midpoints with visible motion; rinse, phin, gelato, foam cap, cold decant, cake stacking, ice scoop and latte stream regressions passed.`);
