const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('src/cafe/script-cafe-atmosphere.js','utf8');
const KEY='letsfocus_cafe_atmosphere_v1';
const originals=['classic','rainy','morning','midnight','snowy'];
const worlds=['lantern-library','starlit-cafe','enchanted-greenhouse','sky-islands','moonlit-city'];
const modes=[originals[0],'solid',...originals.slice(1),...worlds];
const clarityKey='letsfocus_cafe_clarity_v1';

function harness({initial=null,owner=true,failRead=false,failWrite=false}={}){
  const values=new Map(initial===null?[]:[[KEY,initial]]),writes=[],events={},windowEvents={};
  values.set('letsfocus_appearance_v1','dark');
  values.set('letsfocus_session_display_v1','["goal","quote"]');
  values.set('timerData','{"fixture":"keep timing as-is"}');
  const select={value:'',dataset:{},handlers:[],addEventListener(name,fn){assert.equal(name,'change');this.handlers.push(fn);}};
  const description={textContent:''},status={textContent:''};
  let tour=false;
  const doc={
    documentElement:{dataset:{appearance:'dark'}},
    querySelectorAll:selector=>selector==='[data-cafe-atmosphere-select]'?[select]:selector.includes('description')?[description]:selector.includes('status')?[status]:[],
    getElementById:id=>id==='sessionMenuDialog'?{hasAttribute:()=>tour}:null,
    addEventListener:(name,fn)=>events[name]=fn
  };
  const ctx=vm.createContext({document:doc,window:{addEventListener:(name,fn)=>windowEvents[name]=fn},
    localStorage:{getItem(k){if(failRead)throw Error('read denied');return values.get(k)??null;},
      setItem(k,v){if(failWrite)throw Error('quota');values.set(k,v);writes.push([k,v]);}},
    TabGuardModule:{canWrite:()=>owner}
  });
  vm.runInContext(code+';globalThis.atmosphere=CafeAtmosphereModule;',ctx);
  return {api:ctx.atmosphere,select,description,status,root:doc.documentElement,values,writes,events,windowEvents,
    boot(){events['letsfocus:ready']();events['letsfocus:interactive']();},
    change(next){select.value=next;select.handlers[0]();},
    setOwner(v){owner=v;},setTour(v){tour=v;},failWrite(v){failWrite=v;}
  };
}
for(const initial of [null,'invalid',...modes]){
  const h=harness({initial});
  const expected=modes.includes(initial)?initial:'classic';
  assert.equal(h.root.dataset.cafeAtmosphere,expected);
  assert.equal(h.root.dataset.appearance,'dark');
  assert.equal(h.writes.length,0,'first paint is read-only');
  h.boot();
  assert.equal(h.select.value,expected);
  assert.equal(h.select.handlers.length,1,'one listener across ready/interactive');
}
const h=harness();h.boot();
for(const mode of originals.slice(1)){
  h.change(mode);
  assert.equal(h.api.getPreference(),mode);
  assert.equal(h.root.dataset.cafeAtmosphere,mode);
  assert.equal(h.select.value,mode);
  assert.match(h.description.textContent,/sound mix stays/);
  assert.deepEqual(h.writes.at(-1),[KEY,mode]);
}
assert.equal(h.writes.length,4);
assert.equal(h.values.get('letsfocus_appearance_v1'),'dark');
assert.equal(h.values.get('letsfocus_session_display_v1'),'["goal","quote"]');
assert.equal(h.values.get('timerData'),'{"fixture":"keep timing as-is"}');
assert.equal(harness({initial:h.values.get(KEY)}).api.getPreference(),'snowy');
assert.equal(h.api.setPreference('constructor'),false,'prototype keys rejected');
h.change('unknown');assert.equal(h.select.value,'snowy');
h.setTour(true);h.change('classic');assert.equal(h.select.value,'snowy');h.setTour(false);
h.setOwner(false);h.change('classic');assert.equal(h.select.value,'snowy');h.setOwner(true);
assert.equal(h.writes.length,4);
h.values.set(KEY,'rainy');h.windowEvents.storage({key:KEY});assert.equal(h.select.value,'rainy');
h.values.set(KEY,'morning');h.windowEvents.storage({key:'letsfocus_appearance_v1'});assert.equal(h.select.value,'rainy');
h.windowEvents.pageshow({persisted:true});assert.equal(h.select.value,'morning');
h.failWrite(true);h.change('midnight');assert.equal(h.select.value,'midnight');assert.match(h.status.textContent,/this visit/);
const blocked=harness({failRead:true,failWrite:true});assert.equal(blocked.root.dataset.cafeAtmosphere,'classic');
assert.equal(blocked.api.setPreference('snowy'),true);assert.equal(blocked.api.getPreference(),'snowy');
for(const world of worlds){assert.equal(h.api.normalize(world),world);}
assert.equal(h.api.setPreference('custom'),false,'must upload a photo before selecting it');
const clarity=harness({initial:'rainy'});clarity.boot();assert.equal(clarity.api.getClarity(),'soft');
assert.equal(clarity.api.setClarity('clear'),true);assert.equal(clarity.root.dataset.cafeClarity,'clear');
assert.deepEqual(clarity.writes.at(-1),[clarityKey,'clear']);clarity.setTour(true);
assert.equal(clarity.api.setClarity('soft'),false);clarity.setTour(false);clarity.setOwner(false);
assert.equal(clarity.api.setClarity('soft'),false);clarity.setOwner(true);clarity.values.set(clarityKey,'soft');
clarity.windowEvents.storage({key:clarityKey});assert.equal(clarity.api.getClarity(),'soft');
console.log('Café atmosphere: read-only first paint, 10 scenes, solid colour and photo opt-in, clarity, persistence, appearance/pins/timer isolation, storage events, writer/tour guards, storage failure verified.');

const src=fs.readFileSync('index.html','utf8');
assert(src.indexOf('src/cafe/script-cafe-atmosphere.js')<src.indexOf('src/ui/styles-main.css'));
assert(src.indexOf('src/cafe/styles-cafe-atmosphere.css')>src.indexOf('src/cafe/styles-barista-window.css'));
const selectMarkup=src.match(/<select id="timerAtmosphereSelect"[^>]*>(.*?)<\/select>/s)[1];
assert.deepEqual([...selectMarkup.matchAll(/value="([^"]+)"/g)].map(m=>m[1]),[...modes,'custom']);
assert.match(src,/<label for="timerAtmosphereSelect">Café atmosphere<\/label>/);
const layout=fs.readFileSync('src/focus/script-timer-layout.js','utf8');
assert.match(layout,/getElementById\('timerAtmosphereControl'\);if\(atmosphere\)bar\.append\(atmosphere\)/);
const menu=fs.readFileSync('src/focus/script-session-menu.js','utf8');
assert.match(menu,/move\(document\.getElementById\('timerAtmosphereControl'\),dialog\.querySelector\('#sessionAtmosphereHost'\)\)/);
assert(!fs.readFileSync('src/core/script-cloud.js','utf8').includes(KEY),'local presentation preference is not exported');
assert(fs.readFileSync('src/core/script-tab-guard.js','utf8').includes(KEY));
const css=fs.readFileSync('src/cafe/styles-cafe-atmosphere.css','utf8');
assert.match(css,/--cafe-atmosphere-bg:var\(--cafe-hero\)/,'default stays exactly the original cafe palette');
assert.doesNotMatch(css.replace(/(?:animation|transition):\s*none!important;/g,''),/animation:|@keyframes|transition:|background-attachment:\s*fixed|backdrop-filter/,'no added animation or scroll repaint tricks; disabling the old title shimmer is allowed');
assert.doesNotMatch(code,/requestAnimationFrame|setInterval|Audio\(/,'no animation/timer/audio loop');
let bytes=0;
for(const mood of originals.slice(1)){
  assert(css.includes(`[data-cafe-atmosphere="${mood}"]`));
  assert(css.includes(`[data-appearance="dark"][data-cafe-atmosphere="${mood}"]`));
  const path=`assets/cafe-atmospheres/${mood}.svg`;
  assert(css.includes(`assets/break-window/${mood==='midnight'?'moonlit':mood}.webp`),'uses same photo as break window');
  assert(css.includes(path));
  const svg=fs.readFileSync(path,'utf8');
  assert.match(svg,/^<svg\b/);
  assert.doesNotMatch(svg,/<(?:script|animate|animateTransform|foreignObject|image)\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
  bytes+=Buffer.byteLength(svg);
}
assert.match(css,/--cafe-photo-veil:/,'photo backdrop preserves text contrast');
assert.match(css,/--cafe-photo-blur:blur\(12px\)/);
assert.match(css,/--cafe-photo-blur:none/);
assert.match(css,/#timerPage::before/,'blur layer is isolated from timer and cup');
for(const world of worlds)assert(css.includes(`assets/cafe-atmospheres/${world}.webp`));
assert(bytes<15000,'entire original asset set is under 15 KB');
console.log(`Café atmosphere assets: ${bytes} bytes across four local static SVGs; responsive style and menu/toolbar entry points verified.`);
