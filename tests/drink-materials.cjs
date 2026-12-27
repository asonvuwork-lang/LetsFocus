// Material optics are passive static SVG; exercise every live craft profile
// and the separate Latte engine at the actual renderer API.
const assert=require('node:assert/strict');
const craft=require('../src/cafe/script-drink-craft.js'), profiles=require('../src/cafe/script-drink-craft-profiles.js'),latte=require('../src/cafe/script-latte-craft.js');
for(const [id,p] of Object.entries(profiles)){
 if(id==='latte')continue;
 for(const tier of ['house','signature','mastercraft']){
   const gear=p.gear[tier]||[];
   for(const percent of [0,25,60,90,100]){
     const svg=craft.render(id,percent,tier,'mat',{ownedEquipment:gear,reducedMotion:true});
     assert(svg.includes('data-contact-shadow="true"'),id);
     assert(svg.includes('data-brew-counter="true"'),id);
     assert(svg.includes('data-object="serving-vessel"'),id);
     assert(!/NaN|Infinity|undefined/.test(svg),id);
     const ids=new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
     for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.has(ref[1]),id+' '+ref[1]);
     if(id==='birthday_cake')assert(svg.includes('_ganache'));
     else {
       assert(svg.includes('data-material="glass"'));
       assert(svg.includes('data-glass-reflection="true"'));
       if(percent===100)assert(svg.includes('data-liquid-surface="true"'));
     }
     if(id==='🍵 Matcha')assert(svg.includes('data-material="glazed-stoneware"'));
     if(id==='boba'&&percent===100)assert(svg.includes('data-material="tapioca"'));
     if(['ca_phe_sua_da','iced_matcha'].includes(id)&&percent===100)assert(svg.includes('data-condensation="true"')&&svg.includes('data-ice-facet="true"'));
     if(id==='aurora_brew'&&percent===100){
       assert.equal((svg.match(/data-liquid-band=/g)||[]).length,3);
       assert.equal((svg.match(/data-liquid-star=/g)||[]).length,5);
       assert(!svg.includes('data-condensation="true"'));
     }
   }
 }
}
for(const tier of ['house','signature','mastercraft']){
 for(const progress of [0,24,50,74,90,100]){
  const svg=latte.render(progress,tier,'mat',{reducedMotion:true});
  assert(svg.includes('data-glass-reflection="true"'));
  assert(svg.includes('data-material="porcelain"'));
  assert(svg.includes('data-contact-shadow="true"'));
  assert(svg.includes('data-brew-counter="true"'));
  if(progress===100){
   assert(svg.includes('data-microfoam="true"'));
   assert(/data-object="(?:espresso-machine|manual-coffee-pot)" opacity="0"/.test(svg),'preparation machine/pot is not visible at serving');
  }
 }
}
const src=require('node:fs').readFileSync('src/cafe/script-drink-craft.js','utf8');
assert(!/requestAnimationFrame|setInterval|setTimeout|feTurbulence|feGaussianBlur/.test(src),'material render introduces no own scheduler or per-frame filter');
console.log('Material optics: 510 profile/tier/progress samples + 18 latte states; glass/ceramic, refracted liquid, ice, condensation, pearls, shadows and counter hooks.');
