'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const profiles=require('../src/cafe/script-drink-craft-profiles.js');
const renderer=require('../src/cafe/script-drink-craft.js');
const latte=require('../src/cafe/script-latte-craft.js');
const panel={innerHTML:'',classList:{remove(){}},querySelector(){return {addEventListener(){}}}};
const context=vm.createContext({document:{getElementById:id=>id==='colInfoPanel'?panel:null},console});
vm.runInContext(read('src/cafe/script-shop.js')+'\nthis.shop=ShopModule;',context);
vm.runInContext(read('src/cafe/script-drink-craft-profiles.js')+'\nthis.profiles=DrinkCraftProfiles;',context);
vm.runInContext(read('src/cafe/script-drink-recipes.js'),context);
// Expose the actual private timer and Collection helpers only in this VM.
const drink=read('src/cafe/script-drink.js').replace('getCurrentDrinkInfo, getCurrentDrinkVisual,','getCurrentTierConfig, recipeKeyFor:id=>DRINK_KEY_TO_RECIPE[id], getCurrentDrinkInfo, getCurrentDrinkVisual,');
vm.runInContext(drink+'\nthis.drink=DrinkModule;',context);
const collection=read('src/progress/script-collection.js').replace('return { init, renderCollectionTab };','return { init, renderCollectionTab, getTierRows, showDrinkInfo };');
vm.runInContext(collection+'\nthis.collection=CollectionModule;',context);
assert.equal(typeof context.collection.getTierRows,'function');
const list=context.shop.getCollectionDrinks();
const equipment=Array.from(context.shop.EQUIPMENT,item=>item.id);
assert.equal(list.length,35);
assert.equal(equipment.length,13);
const own=(row,gear)=>row.requires.every(id=>gear.includes(id));
const readRows=()=>Array.from(panel.innerHTML.matchAll(/<div class="col-tier( unlocked)?" data-tier="([^"]+)">([\s\S]*?)(?=<div class="col-tier(?: unlocked)?" data-tier=|<button class="col-set-active)/g),m=>({id:m[2],unlocked:!!m[1],html:m[3]}));
const allTags=()=>context.shop.EQUIPMENT.map(e=>e.name);
let gearCases=0,uiCases=0,houseOnly=0,tiered=0;
for(const item of list){
  const profile=profiles[item.id];
  const relevant=[...new Set([...profile.gear.signature,...profile.gear.mastercraft])];
  const other=equipment.filter(id=>!relevant.includes(id));
  const expectedIds=['house',...['signature','mastercraft'].filter(tier=>!!profile.variants[tier])];
  expectedIds.length===1 ? houseOnly++ : tiered++;
  // All subsets of relevant tools, both with and without all unrelated tools.
  // This covers every distinct eligibility situation, and guards against
  // missing/extra gear influencing unlocks.
  for(let mask=0;mask<2**relevant.length;mask++){
    const subset=relevant.filter((_,i)=>mask&(1<<i));
    for(const owned of [subset,[...subset,...other]]){
      const gear=owned;
      const rows=context.collection.getTierRows(item,gear);
      assert.deepEqual(Array.from(rows,row=>row.id),expectedIds,item.id+' supported tiers');
      for(const row of rows){
        const desired=row.id==='house'?[]:profile.gear[row.id];
        assert.deepEqual(Array.from(row.requires),desired,item.id+' '+row.id+' tool list');
        const actual=context.drink.getCurrentTierConfig(context.drink.recipeKeyFor(item.id),row.id,gear)?.tier||'house';
        const shown=row.unlocked;
        assert.equal(shown,own(row,gear),item.id+' '+row.id+' all equipment gate');
        assert.equal(shown,actual===row.id,item.id+' '+row.id+' timer recipe tier');
        if(item.id!=='latte'){
          const state=renderer.resolve(item.id,0,row.id,false,gear);
          assert.equal(shown,state.tier===row.id,item.id+' '+row.id+' actual craft rendering tier');
        } else if(shown){
          const state=latte.resolve(0,row.id,false);
          assert.deepEqual([...(state.gear.machine?['espresso_machine']:[]),...(state.gear.wand?['steam_wand']:[])],Array.from(row.requires),item.id+' '+row.id+' dedicated renderer');
        }
      }
      const highest=Array.from(rows).reverse().find(row=>row.unlocked);
      assert.equal(highest.id,context.drink.getCurrentTierConfig(context.drink.recipeKeyFor(item.id),null,gear)?.tier||'house',item.id+' Auto best stage');
      // Exercise the actual details markup, not merely the helper.
      context.collection.showDrinkInfo(item,gear,item.id);
      const rendered=readRows();
      assert.equal(rendered.length,rows.length,item.id+' rendered tier count');
      for(const row of rows){
        const html=rendered.find(r=>r.id===row.id);
        assert.equal(html?.unlocked,row.unlocked,item.id+' rendered lock');
        assert.ok(html.html.includes(row.label+' · '+(row.unlocked?'Unlocked':'Locked')),item.id+' visible lock status');
        for(const id of row.requires){
          const name=context.shop.EQUIPMENT.find(e=>e.id===id).name;
          assert.ok(html.html.includes((gear.includes(id)?'Owned':'Required')+': '+name),item.id+' named equipment '+id);
        }
        // No fictitious equipment or cross-tier requirements.
        for(const name of allTags()){
          if(!row.requires.some(id=>context.shop.EQUIPMENT.find(e=>e.id===id).name===name)){
            assert.ok(!html.html.includes('Owned: '+name)&&!html.html.includes('Required: '+name),item.id+' unrelated equipment '+name);
          }
        }
      }
      assert.ok(panel.innerHTML.includes('Best available brew · '+highest.label),item.id+' best available heading');
      assert.ok(panel.innerHTML.includes('✓ Currently Active'),item.id+' active unchanged');
      assert.ok(!panel.innerHTML.includes('Recipe classified'),item.id+' real recipe detail');
      gearCases++;uiCases++;
    }
  }
}
assert.equal(tiered,29);
assert.equal(houseOnly,6);
console.log(`Collection: all ${list.length} drinks, ${tiered} tiered + ${houseOnly} house-only, ${gearCases} equipment/renderer comparisons and ${uiCases} rendered detail panels passed.`);
