// Lemonade's press, mixing and garnish depict ripe yellow lemons, not limes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const craft=require('../src/cafe/script-drink-craft.js');
const profiles=require('../src/cafe/script-drink-craft-profiles.js');
const id='🍋 Lemonade', p=profiles[id];
const rgb=ink=>[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
function yellow(ink,label){
 const [r,g,b]=rgb(ink);
 assert(r>=g&&g>b+20,label+' must be golden or pale yellow: '+ink);
}
for(const [name,ink] of Object.entries(p.colors))yellow(ink,name);
for(const stage of p.stages.filter(s=>['press','mix','pour','garnish'].includes(s.action)))yellow(stage.color,stage.title);
for (const tier of ['house','signature','mastercraft']){
 const press=craft.render(id,10,tier,'lemon',{phaseSeconds:2});
 assert.equal((press.match(/data-material="lemon-wheel"/g)||[]).length,2,'two freshly cut yellow lemons at the press');
 assert(press.includes('data-equipment-part="citrus-reamer"'));
 const final=craft.render(id,100,tier,'lemon',{phaseSeconds:2});
 assert.equal((final.match(/data-material="lemon-wheel"/g)||[]).length,1,'recognizable lemon wheel on finished drink');
 assert.equal((final.match(/data-deposited-solid="ice"/g)||[]).length,4,'seeded ice retained');
 const centerTone=final.match(/id="dc_lemon_beverage"[^>]*>.*?<stop offset=".4" stop-color="(#[0-9a-f]{6})"/)[1];
 yellow(centerTone,'finished lemonade');
 const [r,g,b]=rgb(centerTone);
 assert(r>235&&g>220&&b>155,'diluted juice naturally pale');
}
for(const pct of [10,85,100]){
 const svg=craft.render('🍊 Orange Juice',pct,'house','orange');
 assert(!svg.includes('data-material="lemon-wheel"'),'orange treatment unchanged');
}
const legacy=fs.readFileSync('src/cafe/script-drink.js','utf8'), shelf=fs.readFileSync('src/progress/script-shelf.js','utf8');
assert(/'🍋 Lemonade':\s*\{[^}]+liquidColor: '#f4e3a0'[^}]+cupTint: '#e9bd43'/.test(legacy));
assert(/lemonade: '#f4e3a0'/.test(shelf));
console.log('Lemonade citrus: yellow cut lemons, pale diluted drink, golden wheel, original ice and Orange Juice unaffected.');
