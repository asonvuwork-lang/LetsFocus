const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
let fail = false, count = 0, accepted = true, pending = false, brewCalls = 0;
const state = new Map([['letsfocus_shop',JSON.stringify({owned_drinks:['espresso'],active_drink:'espresso',rolls:9})]]);
const notices = [],events=[];
const ctx = {Date,Math,Set,Number,Object,Array,String,JSON,
 localStorage:{getItem:k=>state.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');state.set(k,v);}},
 document:{getElementById:()=>null},window:{dispatchEvent:e=>events.push(e),addEventListener(){}},
 CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},
 showCustomAlert:s=>notices.push(s),ShopModule:{getDiscoveredDrinkCount:()=>count},
 TimerModule:{hasActiveSession:()=>false,getPendingSession:()=>pending ? {} : null,brewRecipe:()=>{brewCalls++;return accepted;}}
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/cafe/script-workshop.js'),'utf8')+'\nthis.workshop=WorkshopModule;',ctx);
const w=ctx.workshop, input={name:'Rose cloud',cup:'glass',base:'milk',flavor:'rose',cream:'whipped',topping:'petals',favorite:true};
assert.equal(w.saveRecipe(input),null); assert.equal(w.getProgress().unlocked,false);
count=8; assert.equal(w.getProgress().unlocked,true);
const saved=w.saveRecipe(input); assert.ok(saved.id.startsWith('recipe_'));
assert.equal(w.getRecipes().length,1); assert.equal(w.getRecipes()[0].favorite,true);
const shop=JSON.parse(state.get('letsfocus_shop'));assert.equal(shop.rolls,9);assert.equal(shop.active_drink,'espresso');
assert.equal(w.toggleFavorite(saved.id),true);assert.equal(w.getRecipes()[0].favorite,false);
pending=true;assert.equal(w.brewRecipe(saved.id),false);assert.equal(brewCalls,0);pending=false;
fail=true;assert.equal(w.brewRecipe(saved.id),false);assert.equal(brewCalls,0);fail=false;
accepted=false;assert.equal(w.brewRecipe(saved.id),false);assert.equal(w.getSelectedRecipe(),null);
accepted=true;assert.equal(w.brewRecipe(saved.id),true);assert.equal(w.getSelectedRecipe().id,saved.id);
assert.equal(events.at(-1).type,'letsfocus:brew-recipe');
const malicious=w.renderPreview({...input,name:'<img src=x onerror=alert(1)>',base:'red" onload="bad',topping:'<svg>'},Infinity);
assert.ok(!malicious.includes('<img')); assert.ok(!malicious.includes(' onload=')); assert.ok(!malicious.includes('NaN'));
assert.ok(malicious.includes('&lt;img'));
assert.equal(w.sanitizeRecipe({...input,base:'javascript:bad'}),null);
assert.equal(w.sanitizeRecipe({...input,name:'a'.repeat(41)}),null);
assert.equal(w.sanitizeRecipe(null),null);
assert.ok(w.renderPreview(input,0).includes('y="250"'));
assert.ok(w.renderPreview(input,79).includes('y="76.19999999999999"') || w.renderPreview(input,79).includes('y="76.2"'));
assert.ok(w.renderPreview(input,100).includes('y="74"'));
fail=true;assert.equal(w.toggleFavorite(saved.id),false);assert.equal(w.getRecipes()[0].favorite,false);
assert.ok(notices.at(-1).includes('could not be saved'));
fail=false; assert.equal(w.deleteRecipe(saved.id),true);assert.equal(w.getSelectedRecipe(),null);
for(let i=0;i<40;i++)assert.ok(w.saveRecipe({...input,name:'Drink '+i}));
assert.equal(w.saveRecipe(input),null);assert.equal(w.getRecipes().length,40);
const first=w.getRecipes()[0]; assert.ok(w.saveRecipe({...first,name:'Changed'}));assert.equal(w.getRecipes().length,40);
state.set('letsfocus_shop','{broken');assert.equal(w.saveRecipe(input),null);assert.equal(state.get('letsfocus_shop'),'{broken');
console.log('Workshop: unlock, safe recipes/SVG, favorite/delete, brewing, storage errors, cap and shop preservation passed.');
