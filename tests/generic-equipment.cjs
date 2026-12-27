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
