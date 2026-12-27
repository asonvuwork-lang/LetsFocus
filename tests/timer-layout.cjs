const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({document:{addEventListener(){}}});
vm.runInContext(fs.readFileSync('src/focus/script-timer-layout.js','utf8')+';globalThis.normalize=TimerLayoutModule.normalize;',context);
const normalize=value=>JSON.parse(JSON.stringify(context.normalize(value)));
const defaults=normalize();
assert.equal(defaults.order.length,5);
for(const input of [null,{},'bad',{order:['quote','quote','missing','timer'],sizes:{timer:{wide:true,height:99999},drink:{height:-40},goal:{height:'400'}}}]){
 const value=normalize(input);
 assert.equal(value.order.length,5);
 assert.equal(new Set(value.order).size,5);
 assert.deepEqual([...value.order].sort(),[...defaults.order].sort());
 assert.ok(Object.values(value.sizes).every(s=>s.height>=0&&s.height<=800));
}
const custom=normalize({order:['quote'],sizes:{timer:{wide:true,height:620}}});
assert.equal(custom.order[0],'quote');
assert.deepEqual(custom.sizes.timer,{wide:true,height:620});
assert.deepEqual(normalize(custom),custom);
console.log('Timer layout: valid layouts preserved; invalid/duplicate/missing panels and sizes safely normalized.');

vm.runInContext('globalThis.preset=TimerLayoutModule.preset;globalThis.matchingPreset=TimerLayoutModule.matchingPreset;',context);
for(const screen of ['phone','tablet','desktop']) {
 for(const name of ['balanced','spotlight','brew','minimal']) {
  const layout=context.preset(name,screen);
  assert.equal(new Set(layout.order).size,5,'Every preset retains all five panels');
  assert.equal(context.matchingPreset(layout,screen),name);
  assert.ok(Object.values(layout.sizes).every(size=>size.height>=0&&size.height<=800));
 }
 assert.equal(context.preset('spotlight',screen).order[0],'drink');
 assert.equal(context.preset('minimal',screen).sizes.timer.wide,true);
}
const first=context.preset('spotlight','phone');first.sizes.drink.height=700;
assert.equal(context.preset('spotlight','phone').sizes.drink.height,480,'Presets are independently editable');
assert.equal(context.matchingPreset(first,'phone'),'custom');
console.log('Timer presets: all panels retained, device sizes valid, custom layouts detected, preset state isolated.');
const visibility=normalize({hidden:['sounds','sounds','quote','timer','missing']});
assert.deepEqual(visibility.hidden,['sounds','quote']);
assert.deepEqual(normalize({hidden:'sounds'}).hidden,[]);
assert.deepEqual(normalize(visibility),visibility);
assert.deepEqual(normalize({}).hidden,[],'old saved layouts keep all panels visible');
console.log('Panel visibility: optional panels persist, unknown entries rejected, timer remains available.');

for(const screen of ['phone','tablet','desktop']) {
 const brew=context.preset('brew',screen);
 assert.deepEqual(Array.from(brew.order),['timer','drink','goal','sounds','quote']);
 assert.equal(brew.brew,true);
 assert.equal(brew.hidden.length,0);
 assert.equal(brew.sizes.drink.height,0,'Brew scene uses intrinsic responsive size, not forced height');
 assert.equal(context.matchingPreset(normalize(brew),screen),'brew');
 const custom=normalize(brew);custom.sizes.drink.wide=true;
 assert.equal(context.matchingPreset(custom,screen),'custom');
 assert.equal(normalize(custom).brew,true,'Layout editing retains dark theme');
 assert.equal(context.preset('balanced',screen).brew,undefined,'Other presets opt out of theme');
}
assert.equal(normalize({brew:'true'}).brew,undefined);
const src=fs.readFileSync('src/focus/script-timer-layout.js','utf8');
const css=fs.readFileSync('src/focus/styles-brew-spotlight.css','utf8');
assert.match(src,/handle\.onkeydown.*ArrowUp/);
assert.match(src,/resize\.onkeydown/);
assert.match(src,/if\(!layouts\[profile\]&&previous\.brew\)layouts\[profile\]=preset\('brew',profile\)/);
assert.match(css,/grid-template-areas:"timer drink" "goal drink" "sounds sounds" "quote quote"/);
assert.match(css,/grid-template-areas:"timer" "drink" "goal" "sounds" "quote"/);
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/latte-craft-row \.drink-recipe-bill \{ min-height:0;/);
assert.match(css,/#layout-drink \{ grid-area:drink; align-self:start;/);
assert.match(css,/#layout-sounds \.noise-toggle-grid \{ grid-column:1\/-1;/);
assert.match(css,/max-width:440px!important/);
assert.match(css,/panel-wide #drinkScene\.latte-craft-scene svg \{ max-width:700px!important/);
console.log('Brew Spotlight: responsive grid, editable dark theme, preserved legacy layouts and keyboard controls.');

// Exercise the real layout apply with stub DOM, three profiles, every optional
// panel combination, and a pre-existing custom Full layout. This catches any
// misrouting after resize or preset application (not just on the menu click).
const source=fs.readFileSync('src/focus/script-timer-layout.js','utf8');
const IDS=['timer','drink','goal','sounds','quote'];
function container(name){
  return {name,children:[],classList:{toggle(){},contains(){return false;}},insertBefore(node,before){
    if(node.parentNode){const at=node.parentNode.children.indexOf(node);node.parentNode.children.splice(at,1);}
    node.parentNode=this;const at=before?this.children.indexOf(before):this.children.length;this.children.splice(at,0,node);
  },querySelectorAll(){return this.children;}};
}
const grid=container('grid'),menu=container('menu'),main=container('main'),page=container('page');
const panelMap=Object.fromEntries(IDS.map(id=>[id,{id,parentNode:null,hidden:false,classList:{toggle(){}},
  style:{setProperty(){}},querySelector(){return {textContent:'',setAttribute(){}};}}]));
for(const id of IDS)grid.insertBefore(panelMap[id],null);
const recipe={id:'recipe',parentNode:null};main.insertBefore(recipe,null);
const fakeDoc={activeElement:null,addEventListener(){},getElementById(id){if(id==='timerPage')return page;return panelMap[id.replace('layout-','')]||null;},querySelector(){return null;}};
const ctx=vm.createContext({document:fakeDoc,requestAnimationFrame(){return 1;},cancelAnimationFrame(){}});
vm.runInContext(source.replace('return {normalize,preset,matchingPreset,finishEditing,setAccessoryHost,hasSavedCustomLayout:()=>savedCustom};','return {normalize,setAccessoryHost,forTest(g,l,screen){grid=g;layouts=l;profile=screen;apply();},apply};')+';globalThis.layout=TimerLayoutModule;',ctx);
const customLayouts=Object.fromEntries(['phone','tablet','desktop'].map(size=>[size,ctx.layout.normalize({order:['quote','goal','timer','sounds','drink'],hidden:['goal','drink'],sizes:{quote:{wide:true,height:400}}})]));
const before=JSON.stringify(customLayouts);
ctx.layout.forTest(grid,customLayouts,'desktop');
assert.equal(panelMap.goal.hidden,true);assert.equal(panelMap.drink.hidden,true);
for(const mask of Array.from({length:8},(_,i)=>i)){
  const selected=['goal','sounds','quote'].filter((_id,i)=>mask&(1<<i));
  ctx.layout.setAccessoryHost(menu,main,selected);
  for(const screen of ['phone','tablet','desktop']){
    ctx.layout.forTest(grid,customLayouts,screen);
    assert.deepEqual(grid.children.map(p=>p.id),['timer','drink']);
    assert.deepEqual(menu.children.map(p=>p.id),['quote','goal','sounds'].filter(id=>!selected.includes(id)));
    assert.deepEqual(main.children.map(p=>p.id),[...['quote','goal','sounds'].filter(id=>selected.includes(id)),'recipe']);
    for(const id of IDS)assert.equal(panelMap[id].hidden,false,'Calm visibility is independent of Full hidden flags');
    assert.equal(JSON.stringify(customLayouts),before,'Calm cannot mutate saved Full size/order/visibility');
  }
}
ctx.layout.setAccessoryHost(null);
assert.deepEqual(grid.children.map(p=>p.id),['quote','goal','timer','sounds','drink']);
assert.equal(panelMap.goal.hidden,true);assert.equal(panelMap.drink.hidden,true);
assert.equal(panelMap.quote.style.minHeight,'400px');assert.equal(JSON.stringify(customLayouts),before);
console.log('Calm display routing: all 8 optional panel subsets, three viewport profiles, real layout apply/reset and independent Full custom preference passed.');
