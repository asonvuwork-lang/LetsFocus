const assert=require('node:assert/strict'),craft=require('../src/cafe/script-drink-craft'),profiles=require('../src/cafe/script-drink-craft-profiles'),effects=require('../src/cafe/script-drink-rarity-effects');
const high=Object.values(profiles).filter(p=>effects.has(p.id));assert.equal(high.length,17);
const count=(svg,name)=>[...svg.matchAll(new RegExp(name,'g'))].length;
const atlas=profiles.aurora_brew;
for(const tier of ['house','signature','mastercraft']){
 const opts={ownedEquipment:atlas.gear[tier]||[],phaseSeconds:1.25};
 const final=craft.render('aurora_brew',100,tier,'quiet',opts);
 const layers=[...final.matchAll(/<rect data-liquid-band="(\d+)" x="-65" y="([^"]+)" width="130" height="([^"]+)" fill="([^"]+)"/g)];
 assert.equal(layers.length,3,'Aurora has exactly three painted bands');
 assert.deepEqual(layers.map(a=>a[4]),['#403664','#4b83ba','#64b59f']);
 for(let i=1;i<layers.length;i++){
   assert(Math.abs(Number(layers[i][2])+Number(layers[i][3])-Number(layers[i-1][2]))<=.02,'contiguous bands with no stripe/space between');
 }
 assert.equal(count(final,'data-liquid-star='),5);assert.equal(count(final,'data-quiet-ice='),1);
 assert(!final.includes('data-motion="bubble"'),'no old generic bubble outlines');
 const interior=final.match(/<g data-effect-liquid="aurora-curtain">([\s\S]*?)<\/g>/)?.[1];
 assert(interior&&!/<path|<line|data-motion/.test(interior),'Aurora optical accents are small static individual dots only');
 assert.equal(count(interior,'fill="#fffdf5"'),5);
 assert(final.includes('data-rarity-effect="aurora_brew"')&&final.includes('data-effect-phase="finished"'),'external scene remains');
 assert(!/data-motion="fx-/.test(final),'completed effect is still');
 let previousBands=0,previousDots=0;
 for(let i=0;i<=400;i++){
  const p=i/4,svg=craft.render('aurora_brew',p,tier,'quiet',opts),s=craft.resolve('aurora_brew',p,tier,false,opts.ownedEquipment);
  const bands=count(svg,'data-liquid-band='),dots=count(svg,'data-liquid-star=');
  assert(bands>=previousBands&&bands<=3,'progressive bands');previousBands=bands;
  assert(dots>=previousDots&&dots<=5,'stars appear only as covered by liquid');previousDots=dots;
  for(const m of svg.matchAll(/data-tool="([^"]+)"/g))assert(opts.ownedEquipment.includes(m[1]));
  for(const m of svg.matchAll(/data-liquid-star="\d+" cx="[^"]+" cy="([^"]+)"/g))assert(Number(m[1])>=123*(1-s.fill*.94)+8,'star is within actual filled volume');
 }
 assert.equal(previousBands,3);assert.equal(previousDots,5);
}
for(const p of high){
 const opts={ownedEquipment:p.gear.mastercraft||[],phaseSeconds:3.4};
 const final=craft.render(p.id,100,'mastercraft','quiet',opts);
 assert(count(final,'data-liquid-band=')<=3,'at most three intentional beverage bands');
 assert(final.includes('data-rarity-effect="'+p.id+'"'),'scene-scale effect remains');
 if(p.id!=='aurora_brew'&&p.id!=='galaxy_brew')assert(!final.includes('data-effect-liquid='),'no competing finished interior ribbons');
 if(p.id==='birthday_cake')assert.equal(count(final,'data-cake-tier='),3);
 if(p.id!=='birthday_cake'&&p.id!=='aurora_brew'&&p.id!=='galaxy_brew')assert(count(final,'data-liquid-star=')===0);
 const state=craft.resolve(p.id,100,'mastercraft',false,opts.ownedEquipment);assert.equal(state.fill,1);
}
console.log('Quiet interiors: 1,203 sampled Aurora frames, exact progressive three contiguous layers, white pinpricks clipped to real liquid, faint ice, all 17 external signatures/gear untouched and cake remains solid tiers.');
