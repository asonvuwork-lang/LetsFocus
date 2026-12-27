const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync('src/cafe/script-cafe-atmosphere.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('src/cafe/styles-cafe-atmosphere.css','utf8');
const KEY='letsfocus_cafe_atmosphere_v1', COLOR='letsfocus_cafe_solid_colour_v1', CLARITY='letsfocus_cafe_clarity_v1';
function mock({values=new Map(),appearance='dark',failWrite=false,failRead=false}={}){
  values.set('timerData','{"remaining":100}');
  values.set('goals','[]');
  const props=new Map(),writes=[],events={},windowEvents={};
  const control=()=>({
    dataset:{},attrs:{},handlers:{},setAttribute(k,v){this.attrs[k]=v;},
    addEventListener(k,v){(this.handlers[k]??=[]).push(v);},
    fire(k,extra={}){for(const f of this.handlers[k]||[])f({target:this,preventDefault(){},...extra});}
  });
  const root={dataset:{appearance,cafeClarity:'soft'},style:{setProperty(k,v){props.set(k,v);},removeProperty(k){props.delete(k);}}};
  const select=control(),picker=control(),hex=control(),group=control(),swatches=['#30231f','#e4cfb4','#738472','#646278'].map(c=>Object.assign(control(),{dataset:{cafeSolidSwatch:c}})),clear=control(),desc=control(),status=control();
  select.options=[{value:'custom',disabled:true}];
  const selectors={'[data-cafe-atmosphere-select]':[select],'input[data-cafe-solid-picker]':[picker],'input[data-cafe-solid-hex]':[hex],'[data-cafe-solid-controls]':[group],'button[data-cafe-solid-swatch]':swatches,'button[data-cafe-clarity]':[clear],'[data-cafe-clarity]':[root,clear],'[data-cafe-atmosphere-description]':[desc],'[data-cafe-atmosphere-status]':[status]};
  let owner=true,tour=false;
  const context=vm.createContext({
    document:{documentElement:root,querySelectorAll:s=>selectors[s]||[],getElementById:id=>id==='sessionMenuDialog'?{hasAttribute:()=>tour}:null,
      addEventListener:(n,f)=>events[n]=f,createElement:()=>control()},
    window:{addEventListener:(n,f)=>windowEvents[n]=f},TabGuardModule:{canWrite:()=>owner},
    localStorage:{getItem(k){if(failRead)throw Error('denied');return values.get(k)??null;},setItem(k,v){if(failWrite)throw Error('denied');writes.push([k,v]);values.set(k,v);}}
  });
  vm.runInContext(js+';globalThis.api=CafeAtmosphereModule;',context);
  return {api:context.api,values,props,writes,root,select,picker,hex,group,swatches,clear,desc,status,events,windowEvents,
    owner(v){owner=v},tour(v){tour=v},failWrite(v){failWrite=v},boot(){events.DOMContentLoaded();events['letsfocus:ready']();events['letsfocus:interactive']();},
    choose(v){select.value=v;select.fire('change');}};
}
for(const theme of ['light','dark']){
  const h=mock({appearance:theme});assert.equal(h.writes.length,0);h.boot();
  assert.equal(h.group.hidden,true);assert.equal(h.clear.hidden,true);assert.equal(h.root.dataset.cafeClarityBound,undefined);
  assert.equal(h.api.setSolidColor('#000000'),false);
  assert.equal(h.picker.handlers.input.length,1);assert.equal(h.hex.handlers.keydown.length,1);assert.equal(h.swatches[0].handlers.click.length,1);
  h.choose('solid');assert.equal(h.group.hidden,false);assert.equal(h.root.dataset.cafePhotoActive,'false');
  assert(h.clear.hidden&&h.clear.disabled);assert.equal(h.api.setClarity('clear'),false);
  assert.equal(h.root.dataset.appearance,theme);assert.equal(h.picker.value,'#806b59');assert.equal(h.hex.value,'#806B59');
  assert.match(h.desc.textContent,/Clear and blur only apply to photo/);
  let before=h.writes.length;h.picker.value='#000000';h.picker.fire('input');
  assert.equal(h.props.get('--cafe-solid-colour'),'#000000');assert.equal(h.hex.value,'#000000');assert.equal(h.writes.length,before,'moving native picker does not write during drag');
  h.picker.fire('change');assert.deepEqual(h.writes.at(-1),[COLOR,'#000000']);
  h.hex.value='FFFFFF';let prevented=false;h.hex.fire('keydown',{key:'Enter',preventDefault(){prevented=true;}});
  assert(prevented);assert.equal(h.props.get('--cafe-solid-colour'),'#ffffff');assert.equal(h.hex.value,'#FFFFFF');assert.equal(h.values.get(COLOR),'#ffffff');
  before=h.writes.length;
  for(const invalid of ['red','#ab','#12345678','#12z456','url(http://example.com)','#123456\n','123456\n',{},null]){
    assert.equal(h.api.setSolidColor(invalid),false);assert.equal(h.api.getSolidColor(),'#ffffff');assert.equal(h.props.get('--cafe-solid-colour'),'#ffffff');
  }
  h.hex.value='bad';h.hex.fire('change');assert.match(h.status.textContent,/valid six-digit hex/i);assert.equal(h.hex.value,'#FFFFFF');assert.equal(h.writes.length,before);
  h.swatches[2].fire('click');assert.equal(h.values.get(COLOR),'#738472');assert.equal(h.swatches[2].attrs['aria-pressed'],'true');assert.equal(h.swatches[0].attrs['aria-pressed'],'false');
  before=h.writes.length;h.owner(false);h.swatches[0].fire('click');assert.equal(h.values.get(COLOR),'#738472');h.owner(true);
  h.tour(true);h.picker.value='#123abc';h.picker.fire('change');assert.equal(h.api.getSolidColor(),'#738472');h.tour(false);assert.equal(h.writes.length,before);
  h.choose('morning');assert(h.group.hidden);assert(!h.clear.disabled&&!h.clear.hidden);assert.equal(h.api.setClarity('clear'),true);assert.equal(h.values.get(COLOR),'#738472');
  h.choose('solid');assert.equal(h.api.getSolidColor(),'#738472');assert.equal(h.root.dataset.cafePhotoActive,'false');assert.equal(h.root.dataset.cafeClarity,'clear','photo preference survives solid mode');
  assert.equal(h.values.get('timerData'),'{"remaining":100}');assert.equal(h.values.get('goals'),'[]');
  const restored=mock({values:h.values,appearance:theme});restored.boot();assert.equal(restored.group.hidden,false);assert.equal(restored.props.get('--cafe-solid-colour'),'#738472');assert.equal(restored.writes.length,0);
  // A popup or BFCache restore follows preferences without acquiring write access.
  restored.values.set(COLOR,'#112233');restored.windowEvents.storage({key:COLOR});assert.equal(restored.props.get('--cafe-solid-colour'),'#112233');
  restored.values.set(COLOR,'bad');restored.windowEvents.pageshow({persisted:true});assert.equal(restored.props.get('--cafe-solid-colour'),'#806b59');
  restored.failWrite(true);assert.equal(restored.api.setSolidColor('#aabbcc'),true);assert.equal(restored.props.get('--cafe-solid-colour'),'#aabbcc');
  assert.match(restored.status.textContent,/this visit/);assert.equal(restored.values.get(COLOR),'bad');
}
const first=mock({values:new Map([[KEY,'solid'],[COLOR,'css:not-safe']])});assert.equal(first.props.get('--cafe-solid-colour'),'#806b59');assert.equal(first.writes.length,0);
assert.match(html,/<option value="solid">Solid colour<\/option>/);
assert.match(html,/<input type="color" id="cafeSolidColor" data-cafe-solid-picker/);
assert.match(html,/<input type="text" id="cafeSolidHex" data-cafe-solid-hex/);
assert.match(css,/--cafe-atmosphere-bg:var\(--cafe-solid-colour,/,'solid exact page RGB without blending');
assert.match(css,/\[data-cafe-atmosphere="solid"\] body:has\(\.po-header\)\s*\{[^}]*background:var\(--cafe-solid-colour,/,'same exact popup colour');
assert.match(css,/\[data-cafe-atmosphere="solid"\] #timerPage\.session-calm [^{]+\.focus-session-box\s*\{[^}]*background:var\(--ui-surface\)!important/,'opaque readable timer card independent of RGB');
assert.match(css,/@media\(forced-colors:active\)\s*\{\s*:root\[data-appearance\]\[data-cafe-atmosphere="solid"\][\s\S]*?background:Canvas!important/);
assert.match(css,/button\[data-cafe-solid-swatch\][^}]*min-height:44px/);
assert.match(css,/#timerPage \.cafe-clarity-btn\[hidden\] \{ display:none!important/);
const guard=fs.readFileSync('src/core/script-tab-guard.js','utf8'),backup=fs.readFileSync('src/core/script-cloud.js','utf8')+fs.readFileSync('src/core/script-main.js','utf8');
assert(guard.includes(COLOR));assert(!backup.includes(COLOR),'background colour not in study backups');
const themeCss=fs.readFileSync('src/ui/styles-appearance.css','utf8');
function luminance(hex){const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}
for(const [,body] of themeCss.matchAll(/:root(?:,:root)?\[data-appearance="(?:light|dark)"\]\s*\{([^}]+)\}/g)){
  const token=name=>body.match(new RegExp('--'+name+':(#[0-9a-f]{6})','i'))[1];
  for(const text of ['ui-ink','ui-muted']){
    const [a,b]=[luminance(token(text)),luminance(token('ui-surface'))].sort((x,y)=>y-x);
    assert((a+.05)/(b+.05)>=4.5,'opaque timer theme retains WCAG AA text contrast');
  }
}
console.log('Solid colour: native/live picker, validated HEX and swatches, exact black/white paint state, both themes, local-only restore, photo-mode clarity, writer/tour, popup/passive sync, forced-colours and contrast contracts passed.');
