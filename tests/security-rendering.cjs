const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const attack='"><img src=x onerror="alert(1)"><svg onload="alert(2)">&\'';
function element(){return {style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false;}},setAttribute(){},append(e){this.children.push(e);},children:[],innerHTML:'',addEventListener(){},querySelector(){return element();},querySelectorAll(){return [];},appendChild(e){this.children.push(e);}};}
function load(file,names,stored={}){
 const node=element();const context=vm.createContext({console,Date,CSS:{escape:s=>s},document:{createElement:element,getElementById:()=>node,querySelector:()=>null},localStorage:{getItem:k=>stored[k]||null,setItem(){}}});
 let source=fs.readFileSync(file,'utf8');const end=source.lastIndexOf('  return {');source=source.slice(0,end)+'globalThis.audit={'+names+'};\n'+source.slice(end);vm.runInContext(source,context);return {api:context.audit,node,context};
}
function safe(html){assert(!html.includes('<img'),'untrusted image must remain text');assert(!html.includes('<svg onload'),'untrusted SVG must remain text');assert(!html.includes('="alert('),'untrusted event attributes must not be created');}
const cats=load('src/goals/script-categories.js','buildCatRow');safe(cats.api.buildCatRow({name:attack,color:attack,drink:attack,stage:'auto'},[]).innerHTML);
const shelf=load('src/progress/script-shelf.js','miniSVG,silhouetteSVG,getLiquidColor');const cup={drinkKey:attack,drinkType:'coffee',timestamp:attack,liquidColor:attack,tier:attack,sessionSeconds:60};safe(shelf.api.miniSVG(cup));safe(shelf.api.silhouetteSVG(cup));assert.equal(shelf.api.getLiquidColor(cup),'#8b6f47');assert.equal(shelf.api.getLiquidColor({liquidColor:'#abcdef'}),'#abcdef');
const shop=load('src/cafe/script-shop.js','updateRollHistory',{letsfocus_shop:JSON.stringify({rollHistory:[{name:attack,emoji:attack,rarity:attack}]})});shop.api.updateRollHistory();safe(shop.node.innerHTML);
for(const file of ['src/goals/script-categories.js','src/goals/script-goals.js','src/progress/script-shelf.js','src/cafe/script-shop.js','src/progress/script-xp.js']){const {api}=load(file,'escapeHTML');const escaped=api.escapeHTML(attack);safe(escaped);assert(escaped.includes('&quot;'));assert(escaped.includes('&amp;'));assert.equal(api.escapeHTML('Read & relax'),'Read &amp; relax');}
console.log('Security rendering passed: hostile category, shelf SVG/attributes, roll history, and HTML encoding regressions.');

const timer=load('src/focus/script-timer.js','populateGoalPicker,renderFocusGoal,buildPopOutHTML,scriptJSON,setGoal:goal=>selectedGoal=goal', {goals:JSON.stringify([{text:attack,subgoals:[]}])});
timer.context.GoalsModule={getGoals:()=>[{id:'hostile',text:attack,subgoals:[]}]};
timer.api.populateGoalPicker();assert(timer.node.children.at(-1).innerHTML.includes('&lt;img'));safe(timer.node.children.at(-1).innerHTML);
timer.api.setGoal({text:attack,subgoals:[{text:attack,done:false}]});timer.api.renderFocusGoal();safe(timer.node.children.at(-1).innerHTML);
const popup=timer.api.buildPopOutHTML({rain:attack}, {h:0,m:25,s:0,total:1500,remaining:1500,running:false}, null);safe(popup);assert(popup.includes('value="50"'));
assert(!timer.api.scriptJSON({label:'</script><script>alert(1)</script>'}).includes('<'));
const slots=load('src/cafe/script-shop.js','getShopSlots', {letsfocus_shop:JSON.stringify({slots_date:new Date().toISOString().slice(0,10),slots:Array(4).fill({id:'espresso_machine',name:attack,emoji:attack,desc:attack,rarity:attack,discount:attack})})});
const restored=slots.api.getShopSlots();assert.equal(restored.length,4);assert.notEqual(restored[0].name,attack);assert.equal(restored[0].discount,0);
for(const file of ['src/focus/script-timer.js','src/cafe/script-drink.js']) safe(load(file,'escapeHTML').api.escapeHTML(attack));
console.log('Additional security rendering passed: timer goals/subtasks, popup volumes/script JSON, and stored shop catalog data.');

const goals=load('src/goals/script-goals.js','buildDeadlineChip');goals.api.buildDeadlineChip({id:1,text:attack},goals.node);safe(goals.node.children.at(-1).innerHTML);
const badColor=load('src/goals/script-categories.js','getColor', {letsfocus_categories_v2:JSON.stringify([{name:'Unsafe',color:attack}])});assert.equal(badColor.api.getColor('Unsafe'),'#8a6a5a');
console.log('Deadline chip and category color API regressions passed.');
