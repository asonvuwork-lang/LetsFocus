const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const profiles=require('../src/cafe/script-drink-craft-profiles.js'),effects=require('../src/cafe/script-drink-rarity-effects.js'),craft=require('../src/cafe/script-drink-craft.js');
const high=Object.values(profiles).filter(p=>['rare','epic','legendary'].includes(p.rarity));
assert.equal(high.length,17);
assert.equal(new Set(high.map(p=>effects.motifs[p.id])).size,17);
const namespace='dc_audit',pos={cupX:222,cupTop:145,baseY:234,scale:1};
const empty={defs:'',back:'',front:''};
const silhouettes=new Set();
function visualGeometry(svg){
  return svg.replace(/\s(?:id|fill|stroke|opacity|stroke-opacity|stroke-width|data-[\w-]+|aria-hidden|pointer-events|clip-path)="[^"]*"/g,'')
    .replace(/#[a-fA-F0-9]{3,8}/g,'#color').replace(/\s+/g,' ').trim();
}
for(const profile of Object.values(profiles)){
 const id=profile.id,eligible=high.includes(profile);
 assert.equal(effects.has(id),eligible);
 if(!craft.has(id))continue; // original Latte renderer intentionally retained
 const options={phaseSeconds:1.23,reducedMotion:false,ownedEquipment:[]};
 const zero=craft.render(id,0,'house','zero',options);
 assert(!zero.includes('data-rarity-effect'),id+' does not reveal reward effect before starting');
 for(const p of [25,53,94,100]){
   const svg=craft.render(id,p,'house','audit',options);
   assert.equal(svg.includes('data-rarity-effect'),eligible,id+' only high rarity receives optical effects');
   if(!eligible)continue;
   assert(svg.includes('data-rarity-effect="'+id+'"'));
   assert(svg.includes('data-effect-id="'+effects.motifs[id]+'"'));
   assert(svg.includes('data-effect-phase="'+(p===100?'finished':'brewing')+'"'));
   const s=craft.resolve(id,p,'house',false,[]);s.phaseSeconds=1.23;
   const art=effects.render(s,namespace,pos);
   assert.deepEqual(effects.render(s,namespace,pos),art,'deterministic effect');
   assert(art.back.includes('pointer-events="none"'));assert(art.back.includes('aria-hidden="true"'));
   assert(!/<(?:script|foreignObject|animate|filter)\b/i.test(art.defs+art.back+art.front),'lightweight SVG, no scripts/filter/timing');
   assert(!/NaN|undefined|Infinity/.test(art.defs+art.back+art.front));
   if(p<100){
      assert(/data-motion="fx-/.test(art.back+art.front),id+' has actual bound motion while brewing');
      const changed=effects.render({...s,phaseSeconds:2.71},namespace,pos);
      assert.notEqual(changed.back+changed.front,art.back+art.front,id+' progresses with active phase');
   }else{
      assert(!/data-motion="fx-/.test(art.back+art.front),id+' final artwork is stable');
      assert.deepEqual(effects.render({...s,phaseSeconds:9},namespace,pos),art,id+' no final replay');
      silhouettes.add(visualGeometry(art.back+art.front));
   }
   const reduced=effects.render({...s,reduced:true},namespace,pos);
   assert(!/data-motion="fx-/.test(reduced.back+reduced.front),id+' reduced motion has meaningful stills');
   assert.deepEqual(effects.render({...s,reduced:true,phaseSeconds:20},namespace,pos),reduced);
 }
 if(!eligible)assert.deepEqual(effects.render({...craft.resolve(id,60,'house',false,[]),phaseSeconds:1},namespace,pos),empty);
}
assert.equal(silhouettes.size,17,'finished effects have unique physical shapes independent of rarity colors and labels');
assert.deepEqual(effects.render(null,namespace,pos),empty);
// The existing capped painter continues owning all VFX frames; selecting a
// drink or decorating it cannot acquire a timer/storage/reward authority.
const moduleSource=fs.readFileSync('src/cafe/script-drink-rarity-effects.js','utf8');
assert(!/\b(?:setTimeout|setInterval|requestAnimationFrame|localStorage|sessionStorage|fetch)\s*\(/.test(moduleSource));
const main=fs.readFileSync('index.html','utf8'),timer=fs.readFileSync('src/focus/script-timer.js','utf8');
for(const entry of [main,timer])assert(entry.indexOf('src/cafe/script-drink-rarity-effects.js')<entry.indexOf('src/cafe/script-drink-craft.js'),'effects loaded before the engine');
console.log('Rarity VFX: all 17 distinct physical final motifs, live progressive effects, deterministic/reduced/static behavior, scope and no independent timing/storage/reward authority.');
