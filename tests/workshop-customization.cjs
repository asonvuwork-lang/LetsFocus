const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const data=new Map();let delegated;
const context={Date,Math,Set,Number,Object,Array,String,JSON,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},document:{getElementById:()=>null},window:{dispatchEvent(){},addEventListener(){}},CustomEvent:class{},ShopModule:{getDiscoveredDrinkCount:()=>8},showCustomAlert(){}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/cafe/script-workshop.js'),'utf8')+'\nthis.workshop=WorkshopModule;',context);
const w=context.workshop, old={name:'Original latte',cup:'glass',base:'coffee',flavor:'vanilla',cream:'foam',topping:'none'};
const legacy=w.sanitizeRecipe(old);assert.equal(legacy.color,null);assert.equal(legacy.accentColor,null);assert.equal(legacy.effect,'marble');assert.equal(legacy.motion,'gentle');
for(const field of ['color','accentColor'])for(const value of ['red','#fff','#1234567','url(x)','" onload="bad',{},5])assert.equal(w.sanitizeRecipe({...old,[field]:value}),null);
for(const field of ['effect','motion'])for(const value of [null,{},'constructor','__proto__','unexpected'])assert.equal(w.sanitizeRecipe({...old,[field]:value}),null);
for(const effect of ['marble','bubbles','shimmer','still'])for(const motion of ['gentle','lively','off']){const saved=w.saveRecipe({...old,color:'#AABBCC',accentColor:'#123456',effect,motion});assert.ok(saved);const restored=w.getRecipe(saved.id);assert.equal(restored.color,'#aabbcc');assert.equal(restored.accentColor,'#123456');assert.equal(restored.effect,effect);assert.equal(restored.motion,motion);}
assert.equal(w.saveRecipe({...old,color:'javascript:alert(1)'}),null);
context.WorkshopRenderer={render:(r,p,o)=>{delegated={r,p,o};return '<svg></svg>';}};
assert.equal(w.renderPreview(old,35,'brewing'),'<svg></svg>');assert.equal(delegated.o.id,'brewing');
w.renderPreview(old,100,{id:'shelf',animate:false});assert.equal(delegated.o.animate,false);assert.equal(delegated.o.id,'shelf');assert.equal(delegated.r.effect,'marble');
console.log('Workshop customization: legacy defaults, strict safe colors/effects, all motion combinations, persistence and renderer context passed.');
