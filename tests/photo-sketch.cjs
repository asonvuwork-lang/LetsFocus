const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync('src/cafe/script-cafe-atmosphere.js','utf8');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/cafe/styles-cafe-atmosphere.css','utf8');
const KEY='letsfocus_cafe_atmosphere_v1', STYLE='letsfocus_cafe_photo_style_v1', INK='letsfocus_cafe_sketch_colour_v1', SOLID='letsfocus_cafe_solid_colour_v1', CLARITY='letsfocus_cafe_clarity_v1';

function harness({values=new Map([[KEY,'morning'],[SOLID,'#ab2233']]),appearance='dark',withBody=true,support=true,convolve=true,failWrite=false}={}){
  values.set('timerData','{"remaining":125}');values.set('goals','[]');
  const props=new Map(),writes=[],events={},windowEvents={};
  const element=(tag='control')=>({tag,dataset:{},attrs:{},children:[],handlers:{},append(...nodes){this.children.push(...nodes);},
    setAttribute(k,v){this.attrs[k]=String(v);},addEventListener(k,f){(this.handlers[k]??=[]).push(f);},
    fire(k,e={}){for(const f of this.handlers[k]||[])f({target:this,preventDefault(){},...e});}});
  const root={dataset:{appearance},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
  const body=element('body'),select=element(),style=element(),group=element(),sketch=element(),picker=element(),hex=element(),status=element(),clear=element();
  select.options=[{value:'custom',disabled:true}];
  let owner=true,tour=false;
  const selectors={'[data-cafe-atmosphere-select]':[select],'select[data-cafe-photo-style-select]':[style],'[data-cafe-photo-style-controls]':[group],'[data-cafe-sketch-controls]':[sketch],'input[data-cafe-sketch-picker]':[picker],'input[data-cafe-sketch-hex]':[hex],'[data-cafe-atmosphere-status]':[status],'button[data-cafe-clarity]':[clear]};
  const document={documentElement:root,body:withBody?body:null,querySelectorAll:s=>selectors[s]||[],getElementById:id=>id==='sessionMenuDialog'?{hasAttribute:()=>tour}:null,
    addEventListener:(n,f)=>events[n]=f,createElementNS:(ns,tag)=>{assert.equal(ns,'http://www.w3.org/2000/svg');const node=element(tag);if(tag==='feConvolveMatrix'&&convolve)node.kernelMatrix={};return node;}};
  const context=vm.createContext({document,CSS:{supports:(k,v)=>support},window:{addEventListener:(n,f)=>windowEvents[n]=f},TabGuardModule:{canWrite:()=>owner},
    localStorage:{getItem:k=>values.get(k)??null,setItem(k,v){if(failWrite)throw Error('denied');writes.push([k,v]);values.set(k,v);}}});
  vm.runInContext(js+';globalThis.api=CafeAtmosphereModule;',context);
  return {api:context.api,root,props,values,writes,body,select,style,group,sketch,picker,hex,status,clear,windowEvents,
    boot(){document.body=body;events.DOMContentLoaded();events['letsfocus:ready']();events['letsfocus:interactive']();},
    owner(v){owner=v},tour(v){tour=v},failWrite(v){failWrite=v;},
    choose(v){select.value=v;select.fire('change');},setStyle(v){style.value=v;style.fire('change');},
    matrices(){const svg=body.children[0],filter=svg.children[0].children[0];return {svg,filter,matrices:filter.children.map(n=>n.attrs.values.split(' ').map(Number))};},
    outline(){return body.children[0].children[0].children[1];}};
}
const clamp=v=>Math.max(0,Math.min(1,v));
function applyMatrix(matrix,pixel){return [0,5,10,15].map(row=>clamp([0,1,2,3].reduce((sum,i)=>sum+matrix[row+i]*pixel[i],matrix[row+4])));}
const mapped=(matrices,pixel)=>applyMatrix(matrices[1],applyMatrix(matrices[0],pixel));
const byte=pixel=>pixel.slice(0,3).map(v=>Math.round(v*255));
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
for(const appearance of ['light','dark']){
  const h=harness({appearance});assert.equal(h.writes.length,0);assert.equal(h.root.dataset.cafePhotoStyle,'original');
  h.boot();assert(!h.group.hidden&&h.sketch.hidden);assert.equal(h.body.children.length,0,'original photo should not build a filter');
  assert.equal(h.style.handlers.change.length,1);assert.equal(h.picker.handlers.input.length,1);assert.equal(h.hex.handlers.keydown.length,1);
  h.setStyle('sketch');
  assert.equal(h.root.dataset.cafeSketchReady,'true');assert(!h.sketch.hidden);assert.equal(h.style.value,'sketch');
  assert.deepEqual(h.writes.at(-1),[STYLE,'sketch']);assert.equal(h.body.children.length,1);
  const defs=h.matrices();assert.equal(defs.filter.attrs.id,'cafeSketchFilter');assert.equal(defs.filter.attrs['color-interpolation-filters'],'sRGB');
  assert.equal(defs.svg.attrs['aria-hidden'],'true');assert.equal(defs.svg.attrs.width,'0');
  assert.equal(h.props.get('--cafe-sketch-filter'),'url("#cafeSketchFilter")');
  // Pixel-contract verification using the exact live SVG attributes. The
  // darkest input becomes the chosen ink, brightest input becomes white.
  for(const ink of ['#594d69','#000000','#f00071','#24c0ff','#ffffff']){
    assert.equal(h.api.setSketchColor(ink),true);
    const {matrices}=h.matrices();
    assert.deepEqual(byte(mapped(matrices,[0,0,0,1])),rgb(ink));
    assert.deepEqual(byte(mapped(matrices,[1,1,1,1])),[255,255,255]);
    assert.deepEqual(byte(mapped(matrices,[.97,.97,.97,1])),[255,255,255],'near-white highlights reach literal paper white');
    let previous=byte(mapped(matrices,[0,0,0,1]));
    for(let i=1;i<=20;i++){
      const y=i/20,next=byte(mapped(matrices,[y,y,y,1]));
      assert(next.every((channel,c)=>channel>=previous[c]),'luminance detail must be monotonic');
      previous=next;
    }
    assert.equal(mapped(matrices,[.4,.5,.6,.37])[3],.37,'preserve alpha');
  }
  h.api.setSketchColor('#336699');
  const middle=byte(mapped(h.matrices().matrices,[.5,.5,.5,1]));
  assert(middle.every((c,i)=>c>rgb('#336699')[i]&&c<255),'midpoint detail remains between ink and paper');
  const prior=h.writes.length;
  h.picker.value='#112233';h.picker.fire('input');assert.equal(h.writes.length,prior);assert.deepEqual(byte(mapped(h.matrices().matrices,[0,0,0,1])),[17,34,51]);
  h.picker.fire('change');assert.deepEqual(h.writes.at(-1),[INK,'#112233']);
  h.hex.value='2468ac';h.hex.fire('keydown',{key:'Enter'});assert.equal(h.values.get(INK),'#2468ac');assert.equal(h.hex.value,'#2468AC');
  const saved=h.writes.length;for(const bad of ['url(foo)','#xxyyzz','#123456\n','#12345678',null,'red'])assert.equal(h.api.setSketchColor(bad),false);
  assert.equal(h.api.getSketchColor(),'#2468ac');assert.equal(h.writes.length,saved);assert.match(h.status.textContent,/six-digit ink/);
  h.owner(false);assert.equal(h.api.setPhotoStyle('original'),false);assert.equal(h.api.setSketchColor('#121212'),false);h.owner(true);
  h.tour(true);assert.equal(h.api.setPhotoStyle('original'),false);assert.equal(h.api.setSketchColor('#121212'),false);h.tour(false);
  // Ink outline is not a fill/tint. The zero-sum spatial kernel maps every
  // uniform patch to literal white regardless of source luma, dark edges to
  // selected ink, and intermediate texture to proportionate detail.
  h.setStyle('outline');assert.equal(h.root.dataset.cafeOutlineExact,'true');assert.equal(h.root.dataset.cafeSketchReady,'true');
  assert.equal(h.props.get('--cafe-sketch-filter'),'url("#cafeInkOutlineFilter")');assert(!h.sketch.hidden);
  assert.equal(h.values.get(INK),'#2468ac');assert.equal(h.values.get(STYLE),'outline');
  const outline=h.outline(),[gray,edges,outlineInk]=outline.children;
  assert.equal(outline.attrs.id,'cafeInkOutlineFilter');assert.equal(outline.attrs['color-interpolation-filters'],'sRGB');
  assert.equal(gray.tag,'feColorMatrix');assert.equal(edges.tag,'feConvolveMatrix');assert.equal(edges.attrs.order,'3');
  assert.equal(edges.attrs.preserveAlpha,'true');assert.equal(edges.attrs.edgeMode,'duplicate');
  const kernel=edges.attrs.kernelMatrix.split(' ').map(Number), divisor=Number(edges.attrs.divisor), bias=Number(edges.attrs.bias);
  assert.equal(kernel.reduce((a,b)=>a+b,0),0,'constant areas must become paper');
  const filtered=pixels=>{
    const y=pixels.map(x=>applyMatrix(gray.attrs.values.split(' ').map(Number),[x,x,x,1])[0]);
    const paper=clamp(y.reduce((sum,v,i)=>sum+v*kernel[i],0)/divisor+bias);
    return byte(applyMatrix(outlineInk.attrs.values.split(' ').map(Number),[paper,paper,paper,1]));
  };
  for(const flat of [0,.2,.5,.9,1])assert.deepEqual(filtered(Array(9).fill(flat)),[255,255,255]);
  assert.deepEqual(filtered([0,0,1,0,0,1,0,0,1]),rgb('#2468ac'),'dark edge uses full selected ink');
  const weak=filtered([.4,.4,.5,.4,.4,.5,.4,.4,.5]);assert(weak.every((v,i)=>v>rgb('#2468ac')[i]&&v<255),'subtle edge remains visible');
  assert.equal(h.api.setSketchColor('#557799'),true);assert.deepEqual(filtered([0,0,1,0,0,1,0,0,1]),rgb('#557799'));
  h.setStyle('sketch');assert.equal(h.props.get('--cafe-sketch-filter'),'url("#cafeSketchFilter")');
  assert.equal(h.root.dataset.cafeOutlineExact,'false');assert.equal(h.api.getSketchColor(),'#557799');
  assert.deepEqual(byte(mapped(h.matrices().matrices,[0,0,0,1])),rgb('#557799'),'same ink palette used by both styles');
  h.api.setSketchColor('#2468ac');
  assert.equal(h.api.setClarity('clear'),true);assert.equal(h.root.dataset.cafeSketchReady,'true');assert.equal(h.root.dataset.cafeClarity,'clear');
  h.choose('solid');assert(h.group.hidden&&h.sketch.hidden);assert.equal(h.root.dataset.cafeSketchReady,'false');assert.equal(h.api.getSolidColor(),'#ab2233');
  h.api.setSolidColor('#bbaacc');assert.equal(h.values.get(INK),'#2468ac');
  h.choose('starlit-cafe');assert(!h.group.hidden&&!h.sketch.hidden);assert.equal(h.root.dataset.cafeSketchReady,'true');assert.equal(h.api.getSketchColor(),'#2468ac');
  h.setStyle('original');assert(h.sketch.hidden);assert.equal(h.root.dataset.cafeSketchReady,'false');assert.equal(h.body.children.length,1,'single reusable filter per document');
  h.setStyle('sketch');assert.equal(h.body.children.length,1);
  assert.equal(h.values.get(SOLID),'#bbaacc');assert.equal(h.values.get('timerData'),'{"remaining":125}');assert.equal(h.values.get('goals'),'[]');
  const restored=harness({appearance,values:h.values,withBody:false});
  assert.equal(restored.root.dataset.cafeSketchReady,'false','early head load safely waits for body');
  restored.boot();assert.equal(restored.root.dataset.cafeSketchReady,'true');assert.equal(restored.api.getSketchColor(),'#2468ac');assert.equal(restored.writes.length,0);
  restored.values.set(INK,'#091827');restored.windowEvents.storage({key:INK});assert.equal(restored.api.getSketchColor(),'#091827');assert.deepEqual(byte(mapped(restored.matrices().matrices,[0,0,0,1])),[9,24,39]);
  restored.failWrite(true);assert.equal(restored.api.setSketchColor('#119922'),true);assert.match(restored.status.textContent,/this visit/);assert.equal(restored.values.get(INK),'#091827');
}
const blocked=harness({support:false});blocked.boot();blocked.setStyle('sketch');
assert.equal(blocked.root.dataset.cafeSketchReady,'false');assert.equal(blocked.body.children.length,0);assert.match(blocked.status.textContent,/unavailable.*original photo/);
const simple=harness({convolve:false});simple.boot();simple.setStyle('outline');
assert.equal(simple.root.dataset.cafeSketchReady,'true');assert.equal(simple.root.dataset.cafeOutlineExact,'false');
assert.equal(simple.props.get('--cafe-sketch-filter'),'url("#cafeInkOutlineFilter")');
assert.match(simple.status.textContent,/simplified light-paper tint/);assert.equal(simple.outline().children.length,2);
const paperFallback=simple.outline().children[0].attrs.values.split(' ').map(Number);
assert.deepEqual(byte(applyMatrix(paperFallback,[1,1,1,1])),[255,255,255]);assert(byte(applyMatrix(paperFallback,[0,0,0,1])).every(v=>v>170),'fallback keeps page mostly light');
const corrupted=harness({values:new Map([[KEY,'morning'],[STYLE,'invalid'],[INK,'bad']])});corrupted.boot();assert.equal(corrupted.api.getPhotoStyle(),'original');assert.equal(corrupted.api.getSketchColor(),'#594d69');
assert.match(html,/<select id="cafePhotoStyle" data-cafe-photo-style-select>/);
assert.match(html,/<option value="outline">Ink outline<\/option>/);
assert.match(html,/<input type="color" id="cafeSketchColor"/);assert.match(html,/<input type="text" id="cafeSketchHex"/);
assert.match(css,/\[data-cafe-sketch-ready="true"\] #timerPage::before,[\s\S]*?filter:var\(--cafe-sketch-filter\) blur\(12px\)/);
assert.match(css,/\[data-cafe-photo-style="outline"\]\[data-cafe-clarity="soft"\] #timerPage::before,[\s\S]*?filter:var\(--cafe-sketch-filter\) blur\(2px\)/);
assert.match(css,/\[data-cafe-sketch-ready="true"\]\[data-cafe-clarity="clear"\] #timerPage::before,[\s\S]*?filter:var\(--cafe-sketch-filter\);/);
assert.match(css,/\[data-cafe-sketch-ready="true"\] #timerPage::after,[\s\S]*?background:transparent/);
assert.match(css,/@media\(forced-colors:active\) \{\s*:root\[data-cafe-sketch-ready="true"\][\s\S]*?filter:none/);
assert(!/fetch\(|XMLHttpRequest|requestAnimationFrame|sendBeacon/.test(js));
const guard=fs.readFileSync('src/core/script-tab-guard.js','utf8'),backup=fs.readFileSync('src/core/script-cloud.js','utf8')+fs.readFileSync('src/core/script-main.js','utf8');
for(const k of [STYLE,INK]){assert(guard.includes(k));assert(!backup.includes(k));}
console.log('Photo tint and ink outline: exact black→ink/white→paper, spatial edge kernel, luminance and alpha preserved; native live color/HEX, one filter per document, original/solid/photo clarity independent, saved settings, popup sync, tour/writer, forced-colors and unsupported-browser fallback passed.');
