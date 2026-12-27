const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),src=f=>fs.readFileSync(path.join(root,f),'utf8');
const profiles=require('../src/cafe/script-drink-craft-profiles.js'),craft=require('../src/cafe/script-drink-craft.js'),effects=require('../src/cafe/script-drink-rarity-effects.js');
const high=Object.values(profiles).filter(p=>['rare','epic','legendary'].includes(p.rarity));
assert.equal(high.length,17);
assert.deepEqual(new Set(high.map(p=>p.id)),new Set(Object.keys(effects.motifs)));
const fallback=vm.createContext({});vm.runInContext(src('src/cafe/script-drink-craft-profiles.js'),fallback);vm.runInContext(src('src/cafe/script-drink-craft.js'),fallback);
const noFx=vm.runInContext('DrinkCraft',fallback);
for(const p of Object.values(profiles).filter(p=>!high.includes(p)&&craft.has(p.id))){
  for(const q of [0,37,58,100])for(const tier of ['house','signature','mastercraft']){
    const opts={ownedEquipment:p.gear[tier]||[],phaseSeconds:1.25};
    assert.equal(craft.render(p.id,q,tier,'same',opts),noFx.render(p.id,q,tier,'same',opts),'lower-rarity SVG stays byte-identical');
  }
}
assert(!craft.has('latte'));assert(!effects.has('custom:example'));
const geometry=markup=>[...markup.matchAll(/<(path|rect|circle|ellipse|line|polygon|g)\b[^>]*>/g)].map(m=>m[1]+[...m[0].matchAll(/\b(d|x|y|cx|cy|r|rx|ry|transform|points|width|height)="([^"]+)"/g)].map(v=>v[1]+v[2]).join('|')).join('\n');
const unique=new Set();let frames=0,maxFx=0;
for(const profile of high){
 const id=profile.id,stage=craft.resolve(id,100,'house',false,[]),ep=effects.render({...stage,phaseSeconds:0},'unique',{cupX:222,cupTop:122,baseY:234,scale:1.25});
 const hash=crypto.createHash('sha256').update(geometry(ep.back+ep.front)).digest('hex');assert(!unique.has(hash),'distinct final motif geometry '+id);unique.add(hash);
 for(const tier of ['house','signature','mastercraft']){
   const ownedEquipment=profile.gear[tier]||[];
   const count=craft.resolve(id,0,tier,false,ownedEquipment).stageCount;
   for(const p of [0,1,58,100,...Array.from({length:count},(_,i)=>(i+.5)*100/count)]){
     for(const reducedMotion of [false,true]){
       const opts={ownedEquipment,reducedMotion,phaseSeconds:1.25};
       const svg=craft.render(id,p,tier,'review',opts);frames++;
       assert(!/NaN|undefined|Infinity|<script|<animate|<filter|onload=/i.test(svg),id+' SVG finite');
       assert.equal(svg,craft.render(id,p,tier,'review',opts));
       if(p===0){assert(!svg.includes('data-rarity-effect'));continue;}
       assert(svg.includes('data-rarity-effect="'+id+'"'));
       assert(svg.includes('data-effect-id="'+effects.motifs[id]+'"'));
       assert(svg.includes('data-effect-phase="'+(p===100?'finished':'brewing')+'"'));
       const refs=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(refs).size,refs.length);
       for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert(refs.includes(m[1]),'all scoped paint references');
       for(const m of svg.matchAll(/data-tool="([^"]+)"/g))assert(ownedEquipment.includes(m[1]));
       const fxNodes=[...svg.matchAll(/data-motion="fx-/g)].length;maxFx=Math.max(maxFx,fxNodes);
       assert(fxNodes<=8,'bounded effect node count');
       if(reducedMotion||p===100)assert.equal(fxNodes,0,'no active final/reduced effects');
       else assert(fxNodes>0,'brewing effect has lightweight movement');
       if(reducedMotion)assert.equal(svg,craft.render(id,p,tier,'review',{...opts,phaseSeconds:99}),'reduced still independent of decorative phase');
     }
   }
 }
}
assert.equal(unique.size,17);
// The five ingredient-led rare effects remain compact accents rather than
// broad decorative ribbons floating across the drink or station.
for(const id of ['ca_phe_sua_da','dalgona','mocha','irish_coffee','vienna_coffee']){
  const state=craft.resolve(id,70,'house',false,[]);
  const motif=effects.render({...state,phaseSeconds:1.25},'quiet',{cupX:250,cupTop:100,baseY:234,scale:1});
  const widths=[...motif.back.matchAll(/stroke-width="([\d.]+)"/g)].map(m=>Number(m[1]));
  const radii=[...motif.back.matchAll(/rx="([\d.]+)"/g)].map(m=>Number(m[1]));
  assert(widths.length>0&&Math.max(...widths)<=3.5,id+' restrained ingredient strokes');
  assert(radii.length>0&&Math.max(...radii)<=70,id+' localized background glow');
  assert(motif.back.includes('data-motion="fx-'),id+' keeps distinct active flourish');
}

const voidProfile=profiles.the_void;
const noGold=craft.render('the_void',100,'mastercraft','gold',{ownedEquipment:[]});
const gold=craft.render('the_void',100,'mastercraft','gold',{ownedEquipment:voidProfile.gear.mastercraft});
assert(!noGold.includes('#e4ba5d')&&!noGold.includes('#eac866'));assert(gold.includes('#e4ba5d')&&gold.includes('#eac866'));
const parse=svg=>{
 function node(text){const attrs=Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));return{attrs,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>{attrs[k]=String(v);}};}
 const root=node(svg.match(/<svg[^>]+>/)[0]);const children=[...svg.matchAll(/<g\s+data-motion="[^"]+"[^>]*>/g)].map(m=>node(m[0]));root.querySelectorAll=()=>children;return root;
};
const scene={firstElementChild:null};let bytes=0;
const painter=craft.createPainter(scene,(_,svg)=>{bytes+=Buffer.byteLength(svg);scene.firstElementChild=parse(svg);},'benchmark');
const ownedEquipment=profiles.aurora_brew.gear.mastercraft;
const opts={ownedEquipment,reducedMotion:false,phaseSeconds:0};
painter.draw('aurora_brew',58,'mastercraft',opts);
const rootSvg=scene.firstElementChild,motion=rootSvg.querySelectorAll().find(n=>n.attrs['data-motion'].startsWith('fx-')),before=motion.attrs.transform;
painter.draw('aurora_brew',58,'mastercraft',{...opts,phaseSeconds:1.25});
assert.equal(scene.firstElementChild,rootSvg);assert.notEqual(motion.attrs.transform,before);assert.equal(painter.stats.geometry,1);
for(let i=0;i<36000;i++)painter.draw('aurora_brew',i/360,'mastercraft',{...opts,phaseSeconds:i/24});
painter.draw('aurora_brew',100,'mastercraft',{...opts,phaseSeconds:1500});
assert(painter.stats.geometry<1015);assert(painter.stats.motion>34000);
assert(!/requestAnimationFrame|setTimeout|setInterval|localStorage|sessionStorage|fetch\(/.test(src('src/cafe/script-drink-rarity-effects.js')),'effect module has no independent lifecycle');
console.log(`Rarity effects: ${frames} actual tier/stage/reduced frames, 17 distinct geometry motifs, max ${maxFx} new bound nodes, low rarity unchanged. 25-min Aurora: ${painter.stats.geometry} geometry builds, ${painter.stats.motion} direct updates, ${bytes} bytes generated (DOM facade, not device FPS).`);
