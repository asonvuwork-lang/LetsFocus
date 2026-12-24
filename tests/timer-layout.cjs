const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({document:{addEventListener(){}}});
vm.runInContext(fs.readFileSync('script-timer-layout.js','utf8')+';globalThis.normalize=TimerLayoutModule.normalize;',context);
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
const src=fs.readFileSync('script-timer-layout.js','utf8');
const css=fs.readFileSync('styles-brew-spotlight.css','utf8');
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
