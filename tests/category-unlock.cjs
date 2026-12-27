// Locked catalogue entries are discoverable, not selectable. Live sessions
// enforce ownership independently of category UI and imported preferences.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const KEY='letsfocus_categories_v2', storage=new Map(), scene=element();
let owned=[],active=null,modal=null,alert=null;
function element(){
 const children=new Map(),events={};
 return {innerHTML:'',textContent:'',style:{},dataset:{},value:'',hidden:false,events,
  classList:{add(){},remove(){},toggle(){},contains(){return false}},
  setAttribute(){},removeAttribute(){},focus(){},remove(){},offsetWidth:100,
  addEventListener:(name,fn)=>events[name]=fn,
  querySelector(sel){if(!children.has(sel))children.set(sel,element());return children.get(sel);},
  querySelectorAll(){return []}};
}
const context=vm.createContext({console,Math,Date,setTimeout:()=>0,clearTimeout(){},
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
 document:{getElementById:id=>id==='drinkScene'?scene:null,createElement:element,head:{appendChild(){}},body:{appendChild:m=>modal=m},dispatchEvent(){},querySelectorAll:()=>[]},
 CustomEvent:function(){},showCustomAlert:m=>alert=m,
 ShopModule:{getOwned:()=>({drinks:owned,equipment:['espresso_machine','steam_wand'],activeDrink:active})}});
const load=(file,transform=x=>x)=>vm.runInContext(transform(fs.readFileSync(file,'utf8')),context);
load('src/goals/script-categories.js',s=>s.replace('return { init, getAll','return { audit:{showCatEditor}, init, getAll'));
load('src/cafe/script-drink-recipes.js');
load('src/cafe/script-drink.js');
const cats=vm.runInContext('CategoriesModule',context),drink=vm.runInContext('DrinkModule',context);
const base=new Set(cats.DRINKS.filter(x=>x!=='🎲 Random'));
const stored=[{id:'study',name:'Study',color:'#8b6f47',drink:'aurora_brew',stage:'mastercraft'},{id:'work',name:'Work',color:'#8b6f47',drink:'☕ Coffee'}];
storage.set(KEY,JSON.stringify(stored));
const original=storage.get(KEY),isBase=()=>assert(base.has(drink.getCurrentDrinkInfo().drinkKey),'live fallback free recipe');
assert(base.has(cats.getDrink('Study')));
assert(!cats.isDrinkAvailable('aurora_brew'));assert(!cats.isDrinkAvailable('birthday_cake'));
assert(!cats.isDrinkAvailable('constructor'));
drink.onSessionStart('Study');isBase();
for(const key of ['birthday_cake','aurora_brew','_aurora_brew','constructor','__proto__','invalid','🎲 Random']){
 drink.onSessionStart('Study',key);isBase();
 active=key;drink.onSessionStart('Study');isBase();active=null;
}
assert.equal(storage.get(KEY),original,'do not erase old saved preferences');
assert(drink.generateShopCupSVG('aurora_brew',100,'catalogue').includes('<svg'),'locked preview still available');
cats.audit.showCatEditor(stored[0],stored);
const markup=modal.innerHTML;
const button=id=>markup.match(new RegExp('<button[^>]+data-id="'+id+'"[^>]*>[\\s\\S]*?<\\/button>'))[0];
assert.match(button('aurora_brew'),/\bdisabled\b[\s\S]*?🔒 Locked/);
assert.match(button('birthday_cake'),/\bdisabled\b[\s\S]*?🔒 Code unlock/);
assert.doesNotMatch(button('☕ Coffee'),/\bdisabled\b/);
assert.match(markup,/Your saved drink is locked/);
// Changing another field keeps the old locked preference (not a new selection).
modal.querySelector('#catNameInput').value='Study';
modal.querySelector('.cat-editor-save').events.click();
assert.equal(JSON.parse(storage.get(KEY))[0].drink,'aurora_brew');
// Duplicate names compare case-insensitively; deleting the last category
// persists an intentionally empty list, rather than re-creating defaults.
cats.audit.showCatEditor(null,stored);
modal.querySelector('#catNameInput').value='  STUDY  ';
modal.querySelector('.cat-editor-save').events.click();
assert.match(alert,/already exists/);assert.equal(JSON.parse(storage.get(KEY)).length,2);
storage.set(KEY,'[]');assert.equal(cats.getAll().length,0);
storage.set(KEY,original);
owned=['aurora_brew'];
assert(cats.isDrinkAvailable('aurora_brew'));assert.equal(cats.getDrink('Study'),'aurora_brew');
drink.onSessionStart('Study');assert.equal(drink.getCurrentDrinkInfo().drinkKey,'aurora_brew');
drink.onSessionStart('Study','_aurora_brew');assert.equal(drink.getCurrentDrinkInfo().drinkKey,'aurora_brew');
active='aurora_brew';drink.onSessionStart(null);assert.equal(drink.getCurrentDrinkInfo().drinkKey,'aurora_brew');
for(const invalid of [false,0,'']){drink.onSessionStart(null,invalid);isBase();}
cats.audit.showCatEditor(stored[0],stored);
assert.doesNotMatch(modal.innerHTML.match(/<button[^>]+data-id="aurora_brew"[^>]*>/)[0],/\bdisabled\b/);
drink.onSessionStart(null,'birthday_cake');isBase();
owned=['birthday_cake'];drink.onSessionStart(null,'birthday_cake');assert.equal(drink.getCurrentDrinkInfo().drinkKey,'birthday_cake');
console.log('Category recipe ownership: native disabled locked/code-only choices, preserved old preference, guarded override/active/category, legitimate unlock, preview, duplicate names and intentionally empty list.');
