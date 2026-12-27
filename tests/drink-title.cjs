const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('src/cafe/styles-cafe-atmosphere.css','utf8');
const timer=fs.readFileSync('src/focus/script-timer.js','utf8');
const drink=fs.readFileSync('src/cafe/script-drink.js','utf8');
assert.match(html,/<span class="drink-progress-title" id="drinkProgressTitle">/);
const status=html.match(/<div class="drink-progress-label" id="drinkProgressLabel"[^>]*>/)[0];
assert.match(status,/role="status"/);assert.match(status,/aria-atomic="true"/);assert.doesNotMatch(status,/aria-hidden|\s+hidden\b/);
const hidden=css.match(/#timerPage #drinkProgressLabel\s*\{([^}]+)\}/)[1];
for(const prop of ['position:absolute!important','width:1px!important','height:1px!important','padding:0!important','margin:-1px!important','overflow:hidden!important','clip-path:inset(50%)!important'])assert(hidden.includes(prop),prop);
assert.doesNotMatch(hidden,/display:\s*none|visibility:\s*hidden/,'retain accessible status node');
assert(html.includes('id="drinkRecipeBill"'),'recipe details are separate and preserved');
assert.match(drink,/el\.setAttribute\?\.\('role','status'\);\s*if\(el\.textContent!==label\)el\.textContent=label/,'craft stage updates are still announced only on change');
assert(timer.includes('Enjoy your cup · Focus rewards are saved after all four cycles.'));
const title=css.match(/:root\[data-appearance\] #timerPage #drinkProgressTitle,\s*:root\[data-appearance\] #poDrinkLabel\s*\{([^}]+)\}/)[1];
for(const prop of ['font-weight:700!important','background:none!important','border:0!important','border-radius:0!important','padding:0!important','box-shadow:none!important','animation:none!important','filter:none!important','overflow-wrap:anywhere','text-wrap:balance','-webkit-text-fill-color:currentColor!important'])assert(title.includes(prop),prop);
assert.match(title,/text-shadow:[^;]+--drink-title-halo/);
assert.match(css,/-webkit-text-stroke:1\.3px var\(--drink-title-halo\)/);
assert.match(css,/paint-order:stroke fill/);
assert.match(css,/@media\(forced-colors:active\)[\s\S]+color:CanvasText!important;\s*-webkit-text-fill-color:CanvasText!important;\s*-webkit-text-stroke:0!important/);
function luminance(hex){
  const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
const palette=[...css.matchAll(/:root(?:,\s*:root\[data-cafe-sketch-ready="true"\]\[data-cafe-photo-style="outline"\]|\[data-appearance="dark"\])?\s*\{\s*--drink-title-ink:(#[0-9a-f]{6});\s*--drink-title-halo:(#[0-9a-f]{6});\s*--drink-rare-ink:(#[0-9a-f]{6});\s*--drink-epic-ink:(#[0-9a-f]{6});\s*--drink-legendary-ink:(#[0-9a-f]{6});/g)];
assert.equal(palette.length,2);
assert.match(palette[0][0],/data-cafe-sketch-ready="true"\]\[data-cafe-photo-style="outline"\]/,'only ready white-paper outline reuses the lighter theme ink palette');
assert.match(css,/\[data-cafe-sketch-ready="true"\]\[data-cafe-photo-style="outline"\] #poDrinkLabel \{\s*-webkit-text-stroke:\.55px var\(--drink-title-halo\)/);
assert.match(css,/\[data-cafe-sketch-ready="true"\]\[data-cafe-photo-style="outline"\] #poDrinkLabel \{\s*text-shadow:0 0 1px var\(--drink-title-halo\)/);
let min=Infinity;
for(const [,base,halo,rare,epic,legend] of palette)for(const ink of [base,rare,epic,legend]){
  const [hi,lo]=[luminance(ink),luminance(halo)].sort((a,b)=>b-a);
  const ratio=(hi+.05)/(lo+.05);min=Math.min(min,ratio);assert(ratio>=4.5,'contrast between lettering and narrow glyph halo');
}
// Width model follows the unchanged calm layout columns and the new title
// clamp, including the 320px portrait case. Real viewport visual checks are
// separate; this guards the title's scalable hierarchy and wrapping contract.
assert.match(css,/#timerPage\.session-calm #drinkProgressTitle \{ font-size:clamp\(1\.15rem,3\.8cqw,1\.75rem\)/);
assert.match(fs.readFileSync('src/focus/styles-session-menu.css','utf8'),/font-size:clamp\(2\.4rem,13cqw,6\.4rem\)/);
const clamp=(lo,v,hi)=>Math.max(lo,Math.min(v,hi));
for(const viewport of [320,390,768,1280]){
  const width=viewport<800?viewport-28:(viewport-Math.max(28,viewport*.08)-Math.max(16,viewport*.04))*.55;
  const name=clamp(18.4,.038*width,28),clock=clamp(38.4,.13*width,102.4);
  assert(name<clock*.6,'clock remains dominant over drink title');
  assert(name*1.22<width,'wrapped title can fit narrow panel');
}
const completionStyle=fs.readFileSync('src/focus/styles-session-completion.css','utf8');
const completionTitle=completionStyle.match(/\.completion-rarity\s*\{([^}]+)\}/)[1];
for (const prop of ['padding:0','border:0','background:transparent','font:700']) assert(completionTitle.includes(prop),prop);
assert.match(html,/styles-session-completion\.css\?v=drink-title-1/);
const popupSource=timer.replace('return { init, showTimerPage','return { buildPopOutHTML, init, showTimerPage');
const context=vm.createContext({});vm.runInContext(popupSource,context);
const popup=vm.runInContext('TimerModule.buildPopOutHTML({}, {running:false,remaining:100,total:150,h:0,m:1,s:40,drinkPct:33}, null)',context);
assert(popup.includes('id="poDrinkLabel"'));assert(!popup.includes('id="drinkProgressLabel"'),'popup already has no separate stage caption');
assert.match(popup,/styles-cafe-atmosphere\.css\?v=title-2/);
const popName=popup.match(/\.po-drink-label\s*\{([^}]+)\}/)[1];assert.match(popName,/font-weight:700/);assert.doesNotMatch(popName,/background:|border:|animation:|font-style:italic/);
assert.doesNotMatch(popup,/\.po-drink-label::after\s*\{/,'remove old animated title sweep');
console.log(`Drink titles: bold transparent lettering, both themes and rarity halo contrast >= ${min.toFixed(2)}:1, 320/390/768/1280 hierarchy/wrapping, accessible 1px stage status, popup title and no stage badge; no new animation.`);
