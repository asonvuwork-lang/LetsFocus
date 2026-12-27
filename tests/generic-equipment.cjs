const assert=require('node:assert/strict');
const profiles=require('../src/cafe/script-drink-craft-profiles');
const craft=require('../src/cafe/script-drink-craft');
const expected=['espresso_machine','steam_wand','frother','syrup_shelf','boba_cooker','ice_bucket','crushed_ice','petal_press','pour_over','cold_brew_tower','siphon','oat_dispenser','gold_flake'];
const observed=new Set();
let samples=0;
for(const p of Object.values(profiles)){
 if(p.id==='latte'||p.id==='🍵 Matcha')continue;
 for(const tier of ['signature','mastercraft']){
  if(!p.variants[tier])continue;
  const stages=p.variants[tier].stages,gear=p.gear[tier];
  stages.forEach((stage,i)=>{
   if(!stage.tool)return;
   for(const f of [.025,.46,.87]){
    const pct=100*(i+f)/stages.length,opt={ownedEquipment:gear,phaseSeconds:.73};
    const svg=craft.render(p.id,pct,tier,'equipment',opt);
    assert(svg.includes('data-tool="'+stage.tool+'"'),p.name+' '+stage.tool);
    assert(svg.includes('url(#dc_equipment_contact)'),stage.tool+' painted contact shadow');
    assert(!/NaN|undefined|Infinity|<script\b|onload=/.test(svg));
    assert.equal(svg,craft.render(p.id,pct,tier,'equipment',opt),'deterministic prop art');
    const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,new Set(ids).size,'unique paint IDs');
    for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]),m[1]+' paint present');
    const keys=[...svg.matchAll(/data-craft-key="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(keys.length,new Set(keys).size,'unique retained equipment parts');
    const unearned=craft.render(p.id,pct,tier,'locked',{ownedEquipment:[],phaseSeconds:.73});
    assert(!unearned.includes('data-tool='),'no premium props without owned gear');
    observed.add(stage.tool);samples++;
    if(stage.tool==='espresso_machine'){
      assert(svg.includes('data-equipment-part="chassis"'));
      assert(svg.includes('data-craft-key="gauge-needle"'));
      assert(svg.includes('data-craft-key="portafilter"'));
      for(const outlet of ['105 130','117 130'])assert(svg.includes('data-equipment-outlet="'+outlet+'"'),'spouts keep the flow start');
    }else if(stage.tool==='steam_wand'){
      assert(svg.includes('data-equipment-part="steam-joint"'));
      assert(svg.includes('data-equipment-outlet="134 160"'));
    }else if(stage.tool==='frother')assert(svg.includes('data-craft-key="frother-coil"'));
    else if(stage.tool==='syrup_shelf')assert(svg.includes('data-equipment-outlet="121 145"'));
    else if(stage.tool==='pour_over')assert(svg.includes('data-equipment-outlet="114 136"'));
    else if(stage.tool==='cold_brew_tower')assert(svg.includes('data-equipment-outlet="112 150"'));
    else if(stage.tool==='oat_dispenser')assert(svg.includes('data-equipment-outlet="130 145"'));
   }
  });
 }
}
assert.deepEqual([...observed].sort(),expected.sort());
assert.equal(typeof craft.motionAttrs,'function','retained stage adapter may reuse pure motion math');
const coffee=profiles['☕ Coffee'];
const warm=craft.render(coffee.id,100*.4/coffee.stages.length,'house','pot',{phaseSeconds:.3});
assert(warm.includes('data-object="kettle"'));
assert(warm.includes('data-equipment-outlet="46 -19"'),'kettle source outlet preserved in local coordinates');
assert(warm.includes('data-fluid-transfer="true"'));
console.log('Generic equipment: '+observed.size+' earned tools, '+samples+' actual staged samples, grounded appliance shading, connected outlets, deterministic art, retained keys and gear locks.');
const vn=profiles.ca_phe_sua_da,variant=vn.variants.mastercraft.stages,
      brewIndex=variant.findIndex(step=>step.tool==='pour_over');
const vnRender=f=>craft.render(vn.id,(brewIndex+f)*100/variant.length,'mastercraft','pour-over',{ownedEquipment:vn.gear.mastercraft,phaseSeconds:.3});
const prep=vnRender(.17),handoff=vnRender(.57);
assert(prep.includes('data-craft-key="pour-over-water"'),'prep kettle sends water into its filter');
assert(prep.includes('data-object="kettle" transform="translate(62 70) rotate(38)"'));
assert(!handoff.includes('data-craft-key="pour-over-water"'),'prep water ends before transfer');
assert(handoff.includes('data-object="kettle" transform="translate(69 171) rotate(0)"'),'kettle returns to worktop during handoff');
assert(handoff.includes('data-method="hand-pour"'),'existing receiving cup transfer still visible');
// Separate stage transitions put shot glass on the counter, not its absent machine tray.
const stageFrame=(id,tier,index,q)=>{
  const p=profiles[id],steps=tier==='house'?p.stages:p.variants[tier].stages;
  return craft.render(id,(index+q)*100/steps.length,tier,'handoff',{ownedEquipment:p.gear[tier]||[],phaseSeconds:.3});
};
const coffeeRest=stageFrame('☕ Coffee','mastercraft',2,0);
assert(coffeeRest.includes('data-object="brew-collector" data-spout-x="21" data-spout-y="0" transform="translate(111 178) rotate(0)"'));
const coffeePour=stageFrame('☕ Coffee','mastercraft',2,.6);
const collector=coffeePour.match(/data-object="brew-collector"[^>]*transform="translate\(([-.\d]+) ([-.\d]+)\) rotate\(([-.\d]+)\)"/);
const stream=coffeePour.match(/data-fluid-transfer="true"[^>]*>\s*<path d="M([-.\d]+) ([-.\d]+)/);
assert(collector&&stream,'actual serving transfer geometry');
const [cx,cy,deg]=collector.slice(1).map(Number),angle=deg*Math.PI/180;
assert(Math.hypot(cx+21*Math.cos(angle)-Number(stream[1]),cy+21*Math.sin(angle)-Number(stream[2]))<.03);
const bobaPrep=stageFrame('boba','mastercraft',4,.32),bobaTransfer=stageFrame('boba','mastercraft',4,.65);
assert(bobaPrep.includes('data-craft-key="stationary-pitcher" opacity="1"'));
assert(bobaTransfer.includes('data-craft-key="stationary-pitcher" opacity="0"'));
assert(bobaTransfer.includes('data-craft-key="serving-transfer" opacity="1"'));
assert(!bobaPrep.includes('data-object="mixing-bowl"'));
const cakeMix=stageFrame('birthday_cake','house',0,.72);
assert(!cakeMix.includes('data-action="stir-serving"'));
for(const tier of ['house','signature','mastercraft']){
  assert(stageFrame('americano',tier,1,.75).includes('data-water-body="true"'),'initial water stays transparent');
  const done=stageFrame('americano',tier,4,1);
  assert(!done.includes('fill="#dacbb0" opacity=".85"'),'finished coffee has no pale water stripe');
}
console.log('Grounded separate collector, exact transformed spout, single frother vessel, cake stirring and mixed Americano checks passed.');
// Liquid stays inside the true vessel contour, counter-rotates against a
// tilted source, and is hidden after transfer rather than refilling.
const collectorEarly=stageFrame('☕ Coffee','mastercraft',2,.38),collectorLate=stageFrame('☕ Coffee','mastercraft',2,.98);
assert(collectorEarly.includes('data-craft-key="brew-collector-source-liquid"'));
assert.match(collectorEarly,/data-craft-key="brew-collector-source-liquid"><g transform="rotate\(-58\)" opacity="1"/);
assert.match(collectorLate,/data-craft-key="brew-collector-source-liquid"><g transform="rotate\(0\)" opacity="0"/);
assert(!collectorLate.includes('data-fluid-transfer="true"'));
const frotherDone=stageFrame('boba','mastercraft',4,.999);
assert.match(frotherDone,/data-craft-key="pouring-pitcher-source-liquid"><g transform="rotate\(0\)" opacity="0"/);
console.log('Gravity-level clipped source liquid and empty final pitcher checks passed.');
