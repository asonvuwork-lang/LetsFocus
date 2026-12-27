// Equipment actuator regression against the actual pinned renderer. Native
// SVG fixtures test meaningful moving parts and physical contact, not taste.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,Math,Date,setTimeout:()=>1,clearTimeout(){},module:{exports:{}},exports:{}});
ctx.exports=ctx.module.exports;
const read=f=>fs.readFileSync(f,'utf8');
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load('vendor/gsap-3.13.0.min.js');ctx.gsap=ctx.module.exports.gsap;delete ctx.module;delete ctx.exports;
for(const f of ['src/cafe/script-latte-craft.js','src/cafe/script-drink-craft-profiles.js','src/cafe/script-drink-rarity-effects.js','src/cafe/script-drink-craft.js','src/cafe/script-gsap-craft.js'])load(f);
const G=vm.runInContext('GsapCraft',ctx);
function element(tag){
 const a=Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
 return {a,getAttribute:k=>a[k]??null,setAttribute:(k,v)=>a[k]=String(v),hasAttribute:k=>Object.hasOwn(a,k)};
}
function parse(svg){
 const root=element(svg.match(/<svg[^>]*>/)[0]);
 const nodes=[...svg.matchAll(/<[^>]+(?:data-pilot-part|data-art-leaf|data-steam)="[^"]*"[^>]*>/g)].map(m=>element(m[0]));
 root.nodes=nodes;root.querySelectorAll=sel=>nodes.filter(el=>el.hasAttribute(sel.slice(1,-1)));
 root.parts=Object.fromEntries(nodes.filter(el=>el.hasAttribute('data-pilot-part')).map(el=>[el.getAttribute('data-pilot-part'),el]));
 root.markup=svg;return root;
}
const gear=tier=>tier==='house'?[]:tier==='signature'?['espresso_machine','frother']:['espresso_machine','steam_wand','frother'];
const attr=(root,name,key)=>root.parts[name]?.getAttribute(key);
const opacity=(root,name)=>Number(attr(root,name,'opacity')??0);
const has=(root,name)=>Object.hasOwn(root.parts,name);
const numeric=(root,name,key)=>Number(attr(root,name,key));
const pose=(root,name)=>attr(root,name,'transform')?.match(/translate\(([-.\d]+) ([-.\d]+)\)\s*(?:rotate\(([-.\d]+)\))?/)?.slice(1).map(x=>Number(x||0));
let stages=0,frames=0,working={pump:0,steam:0,filter:0,whisk:0,frother:0,pitcher:0,crema:0,catch:0};
for(const id of ['🍵 Matcha','latte'])for(const tier of ['house','signature','mastercraft']){
 const m=id==='🍵 Matcha',scene={firstElementChild:null};let mounts=0,prevStage='',root;
 const painter=G.createPainter(scene,(_,svg)=>{mounts++;scene.firstElementChild=parse(svg);},'equipment');
 let pressureSeen=false,wandSeen=false,filterSeen=false,whiskSeen=false,frotherSeen=false,pitcherSeen=false,cremaSeen=false,catchSeen=false;
 let needle='',coil='',whisk='',milkLow=-20;
 for(let i=0;i<=2700;i++){
   const p=i/27,sec=i/60;
   painter.draw(id,p,tier,{phaseSeconds:sec,durationSeconds:45,ownedEquipment:gear(tier)});
   const current=scene.firstElementChild;if(!root)root=current;else assert.equal(current,root);
   const stage=attr(root,'stream','data-source'),phaseName=root.getAttribute('data-stage');
   if(prevStage!==phaseName){stages++;prevStage=phaseName;}
   frames++;
   const machine=has(root,'machine'),pump=has(root,'portafilterHandle'),wand=has(root,'wandPivot'),frother=has(root,'frotherCoil');
   assert.equal(machine, m?tier==='mastercraft':tier!=='house','only earned machine type exists');
   assert.equal(pump,!m&&tier!=='house','espresso grouphead only for eligible Latte');
   assert.equal(wand,tier==='mastercraft','steam wand only when earned');
   assert.equal(frother,m&&tier!=='house','powered matcha whisk only when earned');
   assert.equal(has(root,'filter'),!m&&tier==='house','house Latte uses manual dripper');
   if(machine){
      assert.deepEqual(pose(root,'machine'),[0,0,0],'machine stays physically anchored');
      if(stage==='espresso'&&opacity(root,'stream')>.3){
        assert(opacity(root,'machine')>.95);
        assert.equal(attr(root,'portafilterHandle','transform'),'rotate(0 95 115)','portafilter locks before extraction');
        assert(numeric(root,'gaugeNeedle','data-pressure')>.25,'pressure responds to actual extraction');
        pressureSeen=true;working.pump++;
      }
      if(wand&&numeric(root,'gaugeNeedle','data-pressure')>.55&&opacity(root,'steam')>.4&&stage!=='espresso'){
        const tipX=numeric(root,'wandPivot','data-tip-x'),tipY=numeric(root,'wandPivot','data-tip-y'),mp=pose(root,'milk'),steam=pose(root,'steam');
        assert(opacity(root,'milk')>.95,'wand only steams an actual pitcher');
        assert(Math.abs(tipX-mp[0])<27&&Math.abs(tipY-(mp[1]-16))<6,'wand tip enters the pitcher mouth');
        assert(Math.hypot(tipX-steam[0],tipY-steam[1])<1,'steam emerges from actual immersed wand');
        assert.notEqual(attr(root,'steamKnob','transform'),'rotate(0 162 82)');
        wandSeen=true;working.steam++;
      }
      if(numeric(root,'gaugeNeedle','data-pressure')===0){
        assert.equal(attr(root,'gaugeNeedle','transform'),`rotate(-60 ${m?68:57} 82)`,'idle pressure needle is still');
      }
      needle=attr(root,'gaugeNeedle','transform');
   }
   if(has(root,'filter')&&opacity(root,'auxStream')>.3){
      assert(opacity(root,'filter')>.95);assert(opacity(root,'filterBloom')>.3,'manual extraction visibly wets the bed');
      filterSeen=true;working.filter++;
   }
   if(opacity(root,'whisk')>.5&&numeric(root,'whiskClip','height')<92){
      const t=attr(root,'whiskTines','transform');
      if(whisk&&t!==whisk){whiskSeen=true;working.whisk++;}
      whisk=t;
   }
   if(frother&&opacity(root,'frother')>.5&&attr(root,'frotherLamp','fill')!=='#8c8c79'){
      const t=attr(root,'frotherCoil','transform');if(coil&&t!==coil){frotherSeen=true;working.frother++;}coil=t;
   }
   if(stage==='milk'&&opacity(root,'stream')>.2){
      assert(opacity(root,'milk')>.95,'milk pours from visible pitcher');
      const y=numeric(root,'milkSurface','cy');if(y>milkLow+.001){milkLow=y;if(y>-14.5){pitcherSeen=true;working.pitcher++;}}
   }
   if(!m&&opacity(root,'shot')>.5&&opacity(root,'shotCrema')>.35){cremaSeen=true;working.crema++;}
   if(opacity(root,'catch')>.4&&opacity(root,'catchWater')>.25){catchSeen=true;working.catch++;}
 }
 assert.equal(mounts,1);
 if(!m&&tier!=='house')assert(pressureSeen,'espresso pressure animation observed');
 if(tier==='mastercraft')assert(wandSeen,'working wand and knob observed');
 if(!m&&tier==='house')assert(filterSeen,'manual dripper bed observed');
 if(m||tier!=='mastercraft')assert(whiskSeen,'working immersed hand-whisk animation observed');
 if(m&&tier!=='house')assert(frotherSeen,'powered coil motion observed');
 assert(pitcherSeen,'pitcher contents lower during transfer');
 if(!m)assert(cremaSeen,'collector crema observed');
 assert(catchSeen,'rinse basin visibly receives warm water');
 assert.equal(opacity(root,'machine'),0,'completed scene hides unused apparatus');
 assert.equal(opacity(root,'catch'),0,'completed scene hides rinse basin');
 // New materials remain fully local, uniquely named and valid.
 const ids=[...root.markup.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 for(const ref of root.markup.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(ref[1]),'unresolved local material');
 for(const el of root.nodes)for(const v of Object.values(el.a))assert(!/NaN|Infinity|undefined/.test(v));
 painter.destroy();
}
console.log('GSAP equipment: '+stages+' stage sequences / '+frames+' actual sampled frames; earned apparatus gating, anchored chassis, pressure + locking handle, immersed jointed wand, filter bed, flexible whisk, powered coil, falling milk level, collector crema and rinse basin.');
console.log('Active equipment observations: '+JSON.stringify(working));
