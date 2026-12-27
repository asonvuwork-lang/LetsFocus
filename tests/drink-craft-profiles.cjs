'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const profiles=require('../src/cafe/script-drink-craft-profiles.js');
const catalog=vm.runInNewContext(read('src/cafe/script-shop.js')+'\nShopModule.getCollectionDrinks()');
const manifest=vm.runInNewContext(read('src/cafe/script-drink-recipes.js')+'\nDRINK_RECIPES');
const drink=read('src/cafe/script-drink.js');
function map(name) {
  const m=drink.match(new RegExp('const '+name+' = (\\{[\\s\\S]*?\\n  \\});'));
  assert.ok(m,'production map '+name);
  return vm.runInNewContext('('+m[1]+')');
}
const recipes=map('DRINK_KEY_TO_RECIPE');
const gearMap=map('EQUIP_ID_MAP');
const shopId=Object.fromEntries(Object.entries(gearMap).map(([id,key])=>[key,id]));
const uniq=a=>[...new Set(a)].sort();
const actions=new Set('warm grind brew steep press blend mix ice pearls pour layer foam art garnish serve'.split(' '));
const hex=c=>/^#[0-9a-f]{6}$/i.test(c);
assert.equal(catalog.length,35);
assert.deepEqual(Object.keys(profiles).sort(),Array.from(catalog,d=>d.id).sort());
const signatures=new Set(), moments=new Set();
for(const d of catalog) {
  const p=profiles[d.id];
  assert.equal(p.name,d.name,d.id);
  // Starter drink categories label complimentary recipes 'base'; Shop
  // exposes the same entries as common for collection presentation.
  assert.equal(p.rarity,d.starter?'base':d.rarity,d.id);
  const recipeId=recipes[d.id];
  const recipe=manifest[recipeId];
  assert.equal(p.recipeKey,recipe?recipeId:null,d.id);
  assert.ok(p.ingredients.length && p.ingredients.every(x=>typeof x==='string'&&x.trim()),d.id+' ingredients');
  assert.ok(p.accents.length && p.accents.every(x=>typeof x==='string'&&x.trim()),d.id+' accents');
  assert.ok(Object.values(p.colors).every(hex),d.id+' palette');
  assert.ok(p.signatureMoment.length>20 && !moments.has(p.signatureMoment),d.id+' signature moment');
  moments.add(p.signatureMoment);
  const visual=[p.vessel,...p.stages.map(s=>s.action+':'+s.accent)].join('|');
  assert.ok(!signatures.has(visual),d.id+' duplicates another house choreography');
  signatures.add(visual);
  assert.ok(p.stages.length >= ({base:4,common:4,uncommon:5,rare:6,epic:6,legendary:7}[p.rarity]),d.id+' rarity choreography length');
  for(const tier of ['house','signature','mastercraft']){
    const req=Array.from(recipe?.[tier]?.requires||[],key=>shopId[key]);
    assert.ok(req.every(Boolean),d.id+' known gear '+tier);
    const declared=tier==='house'?[]:p.gear[tier];
    assert.deepEqual(uniq(declared),uniq(req),d.id+' actual tier gear '+tier);
    if(tier!=='house'){
      assert.equal(!!p.variants[tier],req.length>0,d.id+' premium tier only with real requirement '+tier);
      if(!req.length)continue;
      assert.ok(p.variants[tier].ingredients.length,d.id+' premium ingredients');
    }
    const stage=tier==='house'?p.stages:p.variants[tier].stages;
    assert.equal(new Set(stage.map(s=>s.id)).size,stage.length,d.id+' stage uniqueness '+tier);
    let prev=0;
    stage.forEach((s,i)=>{
      assert.equal(s.id,'stage-'+(i+1),d.id+' stable stage id '+tier);
      assert.ok(actions.has(s.action),d.id+' supported action '+s.action);
      assert.ok(s.fill>=prev && s.fill<=1,d.id+' monotonic fill '+tier+' '+s.id);
      assert.ok(hex(s.color),d.id+' stage color');
      for(const field of ['ingredient','title','description','accent'])assert.ok(typeof s[field]==='string'&&s[field].trim(),d.id+' '+tier+' '+s.id+' '+field);
      prev=s.fill;
    });
    assert.equal(prev,1,d.id+' completed fill '+tier);
    assert.deepEqual(uniq(stage.map(s=>s.tool).filter(Boolean)),uniq(req),d.id+' all and only tier-owned equipment '+tier);
  }
}
assert.equal(Object.keys(profiles.birthday_cake.variants).length,0,'exclusive cake has no invented premium tier');
// The Americano premium paths must differ physically, not just in color or copy.
assert.notDeepEqual(profiles.americano.variants.signature.stages.map(s=>[s.action,s.fill,s.tool]),profiles.americano.variants.mastercraft.stages.map(s=>[s.action,s.fill,s.tool]));
console.log('35 built-in craft profiles match production catalog, recipe IDs, tier gear, unique choreography and rarity.');
