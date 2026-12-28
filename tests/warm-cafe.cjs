const assert=require('node:assert/strict');
const fs=require('node:fs');
const appearance=fs.readFileSync('src/ui/styles-appearance.css','utf8');
const theme=fs.readFileSync('src/ui/styles-warm-cafe.css','utf8');
const page=fs.readFileSync('index.html','utf8');
const timer=fs.readFileSync('src/focus/script-timer.js','utf8');
assert(page.indexOf('src/ui/styles-appearance.css?v=7')<page.indexOf('src/ui/styles-warm-cafe.css?v=2'));
assert(page.indexOf('src/ui/styles-warm-cafe.css?v=2')<page.indexOf('src/ui/styles-responsive-layout.css'));
assert(timer.includes('src/ui/styles-appearance.css?v=7'),'popup receives the updated palette through existing stylesheet');
assert(!/@import|@font-face|url\(/i.test(theme),'no new fonts/assets/downloads');
const accessibility=fs.readFileSync('src/ui/styles-accessibility.css','utf8');
assert.match(accessibility,/\.selected-goal-preview\s*\{[^}]*color:var\(--ui-ink,[^)]+\)[^}]*background:var\(--ui-raised,[^)]+\)/,'goal preview pairs tested ink and raised surface tokens in both appearances');
assert(page.includes('Choose Focus or add your first goal'));
assert(fs.readFileSync('src/goals/script-goals.js','utf8').includes('Choose Focus or add your first goal'));

function luminance(hex){
  const rgb=hex.match(/[\da-f]{2}/gi).map(n=>parseInt(n,16)/255);
  return rgb.map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[0.2126,0.7152,0.0722][i],0);
}
const tokenBlocks=[
  ['day',appearance.match(/:root,:root\[data-appearance="light"\]\s*\{([^}]+)\}/)[1]],
  ['night',appearance.match(/:root\[data-appearance="dark"\]\s*\{([^}]+)\}/)[1]]
];
const pairs=[
  ...['ui-bg','ui-surface','ui-raised','cafe-paper','cafe-honey','cafe-sage-soft','cafe-terracotta-soft'].flatMap(bg=>['ui-ink','ui-muted'].map(fg=>[fg,bg])),
  ['ui-primary','ui-primary-ink'],['cafe-sage','cafe-sage-ink'],['cafe-honey','cafe-honey-ink'],
  ['cafe-top','cafe-top-ink'],['cafe-top-control','cafe-top-control-ink'],
  ...['ui-accent','ui-success','ui-warning','ui-danger'].flatMap(fg=>['ui-surface','ui-raised'].map(bg=>[fg,bg]))
];
let minimum=Infinity;
for(const [name,block] of tokenBlocks){
  const v=Object.fromEntries([...block.matchAll(/--([\w-]+):#([\da-f]{6});/gi)].map(m=>[m[1],m[2]]));
  for(const [fg,bg] of pairs){
    assert(v[fg]&&v[bg],name+': missing '+fg+'/'+bg);
    const x=luminance(v[fg]),y=luminance(v[bg]),ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
    minimum=Math.min(minimum,ratio);
    assert(ratio>=4.5,name+' '+fg+'/'+bg+' contrast '+ratio.toFixed(2));
  }
  assert.notEqual(v['cafe-sage'],v['ui-primary'],'focus cue is distinct from CTA');
  assert.notEqual(v['cafe-honey'],v['ui-surface'],'nested palette surface is distinct');
}
for(const selector of ['#goalPanel','#tab-stats','#tab-deadlines','#tab-achievements','#tab-categories','#tab-collection','#timerPage','#shopPage','.workshop','#sessionMenuDialog','#tourOverlay'])assert(theme.includes(selector),selector+' coverage');
assert(!/[;{]\s*(?:height|width|padding|margin|grid-template|position|z-index|display)\s*:/i.test(theme.replace("padding:10px 12px;","")),'theme avoids geometry layout changes except modest shop header inset');
console.log('Warm Café: '+pairs.length*tokenBlocks.length+' text contrast pairs >= 4.5:1 (minimum '+minimum.toFixed(2)+':1), distinct sage + honey, popup palette, scope and no geometry/new font loads verified.');
