const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({Date});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../src/cafe/script-workshop-renderer.js'),'utf8')+';globalThis.renderer=WorkshopRenderer;',context);
const render = context.renderer.render;
const recipe = {name:'Rose & cream',cup:'glass',base:'matcha',flavor:'rose',cream:'whipped',topping:'petals'};
for (const cup of ['glass','mug','stem']) for (const effect of ['marble','bubbles','shimmer','still']) {
 const svg=render({...recipe,cup,effect,color:'#1267ab',accentColor:'#f1cbea'},100);
 assert.match(svg,/role="img"/); assert.match(svg,/#1267ab/); assert.match(svg,/100% brewed/);
 assert.doesNotMatch(svg,/undefined|NaN/);
}
assert.match(render({...recipe,name:'<script>"&'},100),/&lt;script&gt;&quot;&amp;/);
assert.doesNotMatch(render({...recipe,color:'red" onload="alert(1)'},100),/onload/);
assert.doesNotMatch(render({...recipe,motion:'off'},100),/<style>/);
assert.doesNotMatch(render(recipe,100,{animate:false}),/<style>/);
assert.match(render(recipe,100),/prefers-reduced-motion/);
assert.match(render(recipe,100),/poDrinkCup\[data-running="false"\]/);
const empty=render(recipe,0,{id:'brewing'}),full=render(recipe,100,{id:'brewing'});
assert.match(empty,/id="signature-art-brewing"/);
assert.match(full,/id="signature-art-brewing"/);
assert.match(empty,/height="0"/); assert.match(full,/height="164"/);
assert.equal((empty.match(/<\/?[a-zA-Z]+/g)||[]).join(' '),(full.match(/<\/?[a-zA-Z]+/g)||[]).join(' '),'Progress changes preserve SVG tree for timer patching');
assert.notEqual(render(recipe).match(/id="([^"]+)/)[1],render(recipe).match(/id="([^"]+)/)[1]);
console.log('Workshop renderer: palettes, effects, motion preferences, escaping, fill progression and stable timer tree passed.');
