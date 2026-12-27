const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'..'),nodes=new Map(),storage=new Map();
function node(){return {innerHTML:'',textContent:'',style:{},dataset:{},classList:{add(){},remove(){},contains(){return false;}},offsetWidth:100};}
for(const id of ['drinkScene','drinkProgressTitle','drinkProgressLabel','drinkRecipeBill','coffeeCup'])nodes.set(id,node());
const setup=node();let hidden=true;setup.classList={contains:k=>k==='hidden'&&hidden,add:k=>{if(k==='hidden')hidden=true;},remove:k=>{if(k==='hidden')hidden=false;}};nodes.set('timerConfirmOverlay',setup);
const ctx=vm.createContext({console,Date,Math,setTimeout:()=>0,clearTimeout(){},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},document:{getElementById:id=>nodes.get(id),createElement:()=>node(),head:{appendChild(){}}},ShopModule:{getOwned:()=>({equipment:[],drinks:['espresso'],activeDrink:'espresso'})}});
for(const file of ['src/cafe/script-workshop-renderer.js','src/cafe/script-workshop.js','src/cafe/script-drink-recipes.js','src/cafe/script-drink.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
let timer=fs.readFileSync(path.join(root,'src/focus/script-timer.js'),'utf8').replace('return { init, showTimerPage','return {audit:{saveRecovery,readRecovery,setActive(v){drinkSessionActive=v;},prepare(){recoveryReady=true;drinkSessionActive=true;totalSeconds=1500;remainingMs=900000;focusElapsedMs=600000;},pending(){return pendingWorkshopRecipe;}}, init, showTimerPage');
vm.runInContext(timer,ctx);
const drink=vm.runInContext('DrinkModule',ctx),api=vm.runInContext('TimerModule',ctx);
const recipe={id:'recipe_test',name:'Rose cloud <b>',cup:'glass',base:'milk',flavor:'rose',cream:'foam',topping:'none',favorite:true,color:'#934fb1',accentColor:'#f6d99a',effect:'shimmer',motion:'gentle'};
assert.equal(api.brewRecipe(recipe),true);assert.equal(hidden,false,'opens shared setup for a custom recipe');recipe.name='Changed after selection';assert.equal(api.audit.pending().name,'Rose cloud <b>','selection snapshot independent of edits');
drink.onSessionStart('Study',null,api.audit.pending());
assert.equal(JSON.parse(storage.get('letsfocus_drink_sync')).customRecipe.name,'Rose cloud <b>','open popup receives current signature snapshot');
assert.equal(drink.getCurrentDrinkInfo().tier,'signature');assert.equal(drink.getCurrentDrinkInfo().customRecipe.name,'Rose cloud <b>');
assert(nodes.get('drinkScene').innerHTML.includes('Rose cloud &lt;b&gt;'));assert(!nodes.get('drinkRecipeBill').innerHTML.includes('<b>'));
drink.setPlaybackState({running:true,brewing:true});drink.onProgressUpdate(80);assert(nodes.get('drinkScene').innerHTML.includes('80% brewed'));
api.audit.prepare();api.audit.saveRecovery();const saved=api.audit.readRecovery();assert.equal(saved.customRecipe.name,'Rose cloud <b>');assert.equal(saved.customRecipe.color,'#934fb1');assert.equal(saved.customRecipe.effect,'shimmer');assert.equal(api.brewRecipe(recipe),false,'active session cannot be replaced');
api.audit.setActive(false);assert.equal(api.brewRecipe(recipe),false,'saved session cannot be replaced');
drink.onSessionStart(null,'espresso');assert.equal(drink.getCurrentDrinkInfo().customRecipe,null);assert.equal(JSON.parse(storage.get('letsfocus_drink_sync')).craftId,'espresso','normal drink replaces previous signature popup');assert.equal(JSON.parse(storage.get('letsfocus_drink_sync')).customRecipe,undefined);drink.onSessionStart(null,saved.drinkKey,saved.customRecipe);assert.equal(drink.getCurrentDrinkInfo().customRecipe.name,'Rose cloud <b>','recovery independent of recipe library');
const popup=api.renderPopOutCup(drink.getCurrentDrinkInfo(),55);assert(popup.includes('55% brewed'));assert(!popup.includes('<b>'));
vm.runInContext(fs.readFileSync(path.join(root,'src/progress/script-shelf.js'),'utf8'),ctx);const shelf=vm.runInContext('DrinkShelfModule',ctx);
// No DOM shelf containers are present, so recording tests storage without UI side effects.
shelf.addCup(900,'Reading','Study');const stored=JSON.parse(storage.get('letsfocus_shelf'));assert.equal(stored[0].customRecipe.name,'Rose cloud <b>');assert.equal(stored[0].sessionSeconds,900);assert.equal(stored[0].customRecipe.accentColor,'#f6d99a');assert.equal(stored[0].customRecipe.motion,'gentle');
console.log('Workshop brewing: immutable selection, escaped rendering, progress, saved-session guards, independent recovery, popup and completed shelf snapshots pass.');
