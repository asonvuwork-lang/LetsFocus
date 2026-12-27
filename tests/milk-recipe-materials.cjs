// Brown Sugar Boba and Matcha Latte have a distinct material treatment, not
// generic hard bands. Retain each tier's existing gear-gated stage schedule.
const assert=require('node:assert/strict');
const craft=require('../src/cafe/script-drink-craft.js'),profiles=require('../src/cafe/script-drink-craft-profiles.js');
function colorStops(svg,id){
 const block=svg.match(new RegExp('<linearGradient id="dc_material_'+id+'"[^>]*>(.*?)</linearGradient>'))?.[1]||'';
 return [...block.matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map(m=>m[1]);
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const luma=hex=>rgb(hex).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
for(const tier of ['house','signature','mastercraft']){
 for(const id of ['boba','matcha_latte']){
  const ownedEquipment=profiles[id].gear[tier]||[];
  for(const pct of [0,8,12,16,24,32,48,56,65,78,90,100]){
   const svg=craft.render(id,pct,tier,'material',{ownedEquipment,phaseSeconds:2});
   assert(!/NaN|Infinity|undefined/.test(svg));
   assert.equal(colorStops(svg,'recipeBlend').length,4);
   const ids=new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
   for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.has(ref[1]),ref[1]);
   if(id==='boba'){
    const coating=svg.match(/<g data-boba-sugar-coating="true"[^>]*opacity="([^"]+)"/);assert(coating);
    assert.equal((svg.match(/data-boba-sugar-coating=/g)||[]).length,1);
    const opacity=Number(coating[1]);assert(opacity>=0&&opacity<=1);
    if(pct===0)assert.equal(opacity,0);else if(pct===12)assert(opacity>0&&opacity<1);else if(pct>=24)assert.equal(opacity,1);
    if(pct>=24)assert(svg.includes('data-deposited-solid="pearls"'));
    if(pct===100){
      assert.equal((svg.match(/data-material="tapioca"/g)||[]).length,8);
      assert.equal((svg.match(/data-deposited-solid="ice"/g)||[]).length,tier==='mastercraft'?4:0);
    }
   }else assert(!svg.includes('data-boba-sugar-coating'));
   if(pct===100){
     const [top,middle,bottom]=colorStops(svg,'recipeBlend');
     assert(luma(top)>luma(middle)&&luma(middle)>luma(bottom),'subtle material depth changes monotonically');
     if(id==='matcha_latte'){
       assert(rgb(top)[1]>rgb(top)[0]);assert(rgb(bottom)[1]>rgb(bottom)[0]);
       assert(luma(top)-luma(bottom)>30,'pale milk-rich upper region with deeper jade base');
     }else assert(luma(top)-luma(bottom)>30,'milk tea over deeper caramel');
   }
  }
 }
 const free=craft.render('🧋 Milk Tea',100,tier,'material',{ownedEquipment:[]});
 assert(!free.includes('data-boba-sugar-coating')&&!free.includes('_recipeBlend'));
}
console.log('Milk recipe optics: 72 samples, progressing caramel wall coat, soft matcha/milk gradient, intact solids, tier gating and starter Milk Tea unchanged.');
