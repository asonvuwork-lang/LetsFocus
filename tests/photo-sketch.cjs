const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const raw=fs.readFileSync('src/cafe/script-cafe-atmosphere.js','utf8');
const js=raw.replace('return {normalize,setPreference','return {PHOTO_SOURCES,renderDimensions,lumaPixels,paperPixels,inkPixels,photoSource,normalize,setPreference');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/cafe/styles-cafe-atmosphere.css','utf8');
const KEY='letsfocus_cafe_atmosphere_v1', STYLE='letsfocus_cafe_photo_style_v1', INK='letsfocus_cafe_sketch_colour_v1', SOLID='letsfocus_cafe_solid_colour_v1', CLARITY='letsfocus_cafe_clarity_v1';
const flushMicrotasks=()=>new Promise(resolve=>setImmediate(resolve));
const rgba=values=>Uint8ClampedArray.from(values.flatMap(v=>[v,v,v,255]));
const sample=rgba([0,0,255,0,0,255,0,0,255]);

function harness({values=new Map([[KEY,'morning'],[SOLID,'#ab2233']]),appearance='dark',withBody=true,failWrite=false,failCanvas=false,force=false}={}){
  values.set('timerData','{"remaining":125}');values.set('goals','[]');
  const props=new Map(),writes=[],events={},windowEvents={},timers=new Map(),requests=[],encodes=[],revoked=[],urls=new Map(),decodes=[],encodeCallbacks=[];
  let serial=0,readbacks=0,owner=true,tour=false,holdDecode=false,holdEncode=false;
  const element=()=>({dataset:{},attrs:{},handlers:{},setAttribute(k,v){this.attrs[k]=String(v);},addEventListener(k,f){(this.handlers[k]??=[]).push(f);},
    fire(k,e={}){for(const f of this.handlers[k]||[])f({target:this,preventDefault(){},...e});}});
  const root={dataset:{appearance},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
  const select=element(),style=element(),group=element(),sketch=element(),picker=element(),hex=element(),status=element(),clear=element();
  select.options=[{value:'custom',disabled:true}];
  const selectors={'[data-cafe-atmosphere-select]':[select],'select[data-cafe-photo-style-select]':[style],'[data-cafe-photo-style-controls]':[group],'[data-cafe-sketch-controls]':[sketch],'input[data-cafe-sketch-picker]':[picker],'input[data-cafe-sketch-hex]':[hex],'[data-cafe-atmosphere-status]':[status],'button[data-cafe-clarity]':[clear]};
  const media={matches:force,addEventListener(n,f){this.change=f;}};
  const failSources=new Set();
  const document={documentElement:root,body:withBody?{}:null,querySelectorAll:s=>selectors[s]||[],getElementById:id=>id==='sessionMenuDialog'?{hasAttribute:()=>tour}:null,addEventListener:(n,f)=>events[n]=f,
    createElement(tag){
      assert.equal(tag,'canvas');
      const canvas={width:0,height:0,source:'',pixels:null,getContext(){
        if(failCanvas)return null;
        return {fillRect(){},drawImage(img){canvas.source=img.src;},getImageData(){readbacks++;
          return {data:canvas.source.includes('starlit')?rgba([255,255,255,255,255,255,255,255,255]):sample.slice()};},
          createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(pixels){canvas.pixels=pixels.data.slice();}};
      },toBlob(cb,type){
        assert.equal(type,'image/png');const bytes=canvas.pixels.slice();encodes.push(bytes);
        const deliver=()=>cb(new Blob([bytes],{type}));
        if(holdEncode)encodeCallbacks.push(deliver);else queueMicrotask(deliver);
      }};
      return canvas;
    }};
  const context=vm.createContext({document,window:{addEventListener:(n,f)=>windowEvents[n]=f,matchMedia:()=>media},TabGuardModule:{canWrite:()=>owner},Blob,
    URL:{createObjectURL(blob){const url='blob:render/'+(++serial);urls.set(url,blob);return url;},revokeObjectURL(url){assert(urls.has(url),'revoke only live bitmap URL');urls.delete(url);revoked.push(url);}},
    Image:class{constructor(){this.naturalWidth=3;this.naturalHeight=3;}set src(v){this._src=v;requests.push(v);const done=()=>failSources.has(v)?this.onerror():this.onload();if(holdDecode)decodes.push(done);else queueMicrotask(done);}get src(){return this._src;}},
    setTimeout(fn,ms){const id=++serial;if(ms===0)queueMicrotask(fn);else{assert.equal(ms,100);timers.set(id,fn);}return id;},clearTimeout(id){timers.delete(id);},
    localStorage:{getItem:k=>values.get(k)??null,setItem(k,v){if(failWrite)throw Error('denied');assert(v.length<50,'no photo bytes in localStorage');writes.push([k,v]);values.set(k,v);}}});
  vm.runInContext(js+';globalThis.api=CafeAtmosphereModule;',context);
  return {api:context.api,root,props,values,writes,select,style,group,sketch,picker,hex,status,clear,windowEvents,requests,encodes,revoked,urls,timers,failSources,decodes,encodeCallbacks,
    get readbacks(){return readbacks;},currentUrl(){return props.get('--cafe-rendered-photo')?.match(/url\("(.+)"\)/)?.[1];},
    boot(){document.body={};events.DOMContentLoaded();events['letsfocus:ready']();events['letsfocus:interactive']();},
    owner(v){owner=v},tour(v){tour=v},failWrite(v){failWrite=v},holdDecode(v){holdDecode=v},holdEncode(v){holdEncode=v},
    force(v){media.matches=v;media.change?.();},choose(v){select.value=v;select.fire('change');},setStyle(v){style.value=v;style.fire('change');},
    async flush(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}await flushMicrotasks();},
    async pixels(){const blob=urls.get(this.currentUrl());assert(blob,'current bitmap exists');return new Uint8ClampedArray(await blob.arrayBuffer());}};
}
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const pixel=(data,i)=>Array.from(data.slice(i*4,i*4+3));
const current=()=>true;

(async()=>{
  // Test the actual CPU functions, not a separate reference implementation.
  const calc=harness().api;
  for(const source of Object.values(calc.PHOTO_SOURCES))for(const path of source){
    assert(path.startsWith('assets/'));assert(fs.statSync(path).isFile(),path);
  }
  for(const [w,h] of [[4000,3000],[12000,12000],[3000,4000],[1,10000]]){
    const [rw,rh]=calc.renderDimensions(w,h);assert(Math.max(rw,rh)<=1536);assert(rw*rh<=1600000);
  }
  assert.equal(calc.renderDimensions(0,10),null);
  const grayscale=await calc.lumaPixels(rgba([0,64,128,192,255]),5,1,current);
  const tint=await calc.paperPixels(grayscale,5,1,'sketch',current);
  assert.equal(tint[0],0);assert.equal(tint[4],255);assert(tint[2]>tint[1]&&tint[3]>tint[2]);
  for(const ink of ['#594d69','#000000','#f00071','#24c0ff','#ffffff']){
    const out=new Uint8ClampedArray(5*4);assert(await calc.inkPixels(tint,out,5,1,ink,current));
    assert.deepEqual(pixel(out,0),rgb(ink));assert.deepEqual(pixel(out,4),[255,255,255]);
    for(let i=1;i<5;i++)assert(pixel(out,i).every((v,c)=>v>=pixel(out,i-1)[c]));
    assert(out.every((v,i)=>i%4!==3||v===255));
  }
  for(const flat of [0,64,128,230,255]){
    const luma=await calc.lumaPixels(rgba(Array(9).fill(flat)),3,3,current);
    const tone=await calc.paperPixels(luma,3,3,'outline',current);
    assert(tone.every(v=>v===255),'all uniform photo areas become white paper');
  }
  const edgeLuma=await calc.lumaPixels(sample,3,3,current);
  const edges=await calc.paperPixels(edgeLuma,3,3,'outline',current);
  assert.equal(edges[4],0);assert.equal(edges[5],255);assert.equal(edges[3],255);
  const weak=await calc.paperPixels(await calc.lumaPixels(rgba([100,100,125,100,100,125,100,100,125]),3,3,current),3,3,'outline',current);
  assert(weak[4]>0&&weak[4]<255);
  let checks=0;assert.equal(await calc.lumaPixels(new Uint8ClampedArray(512*200*4),512,200,()=>++checks===1),null,'long operation yields and cancels stale revision');

  for(const appearance of ['light','dark']){
    const h=harness({appearance});assert.equal(h.writes.length,0);h.boot();
    assert.equal(h.root.dataset.cafePhotoStyle,'original');assert(!h.group.hidden&&h.sketch.hidden);assert.equal(h.requests.length,0);
    assert.equal(h.style.handlers.change.length,1);assert.equal(h.picker.handlers.input.length,1);assert.equal(h.hex.handlers.keydown.length,1);
    h.setStyle('sketch');assert.equal(h.root.dataset.cafeSketchPending,'true');assert.equal(h.root.dataset.cafeSketchReady,'false');assert.equal(h.timers.size,1);
    assert.deepEqual(h.writes.at(-1),[STYLE,'sketch']);await h.flush();
    assert.equal(h.root.dataset.cafeSketchReady,'true');assert.equal(h.root.dataset.cafeSketchPending,'false');
    assert.deepEqual(h.requests,['assets/break-window/morning.webp']);assert.equal(h.readbacks,1);assert.equal(h.encodes.length,1);assert.equal(h.urls.size,1);
    assert.deepEqual(pixel(await h.pixels(),0),rgb('#594d69'));assert.deepEqual(pixel(await h.pixels(),2),[255,255,255]);
    const previous=h.currentUrl(),writes=h.writes.length;
    for(const ink of ['#112233','#445566','#778899','#aabbcc']){h.picker.value=ink;h.picker.fire('input');}
    assert.equal(h.writes.length,writes,'native picker preview does not persist per input');
    assert.equal(h.currentUrl(),previous,'last completed hue retained during edits');assert.equal(h.timers.size,1,'rapid picker input debounced');
    h.picker.fire('change');assert.deepEqual(h.writes.at(-1),[INK,'#aabbcc']);
    await h.flush();assert.equal(h.readbacks,1,'source luma cached across hue changes');assert.equal(h.requests.length,1);
    assert.equal(h.encodes.length,2,'only latest palette encoded');assert.equal(h.urls.size,1);assert(h.revoked.includes(previous));
    assert.deepEqual(pixel(await h.pixels(),0),rgb('#aabbcc'));
    const renders=h.encodes.length;h.api.setClarity('clear');h.boot();await h.flush();
    assert.equal(h.encodes.length,renders,'clarity or repeated boot never reprocesses');
    h.setStyle('outline');assert.equal(h.root.dataset.cafeSketchReady,'false');assert.equal(h.urls.size,0,'old style released');
    await h.flush();assert.equal(h.root.dataset.cafeOutlineExact,'true');assert.equal(h.requests.length,1,'tone change reuses source luma');
    assert.deepEqual(pixel(await h.pixels(),4),rgb('#aabbcc'));assert.deepEqual(pixel(await h.pixels(),3),[255,255,255]);
    h.hex.value='2468ac';h.hex.fire('keydown',{key:'Enter'});await h.flush();assert.equal(h.values.get(INK),'#2468ac');assert.deepEqual(pixel(await h.pixels(),4),rgb('#2468ac'));
    const saved=h.writes.length;
    for(const bad of ['url(foo)','#xxyyzz','#123456\n','#12345678',null,'red'])assert.equal(h.api.setSketchColor(bad),false);
    assert.equal(h.api.getSketchColor(),'#2468ac');assert.equal(h.writes.length,saved);
    h.owner(false);assert.equal(h.api.setPhotoStyle('original'),false);assert.equal(h.api.setSketchColor('#121212'),false);h.owner(true);
    h.tour(true);assert.equal(h.api.setPhotoStyle('original'),false);assert.equal(h.api.setSketchColor('#121212'),false);h.tour(false);
    h.choose('solid');assert(h.group.hidden&&h.sketch.hidden);assert.equal(h.root.dataset.cafeSketchReady,'false');assert.equal(h.urls.size,0);assert.equal(h.api.getSolidColor(),'#ab2233');
    h.api.setSolidColor('#bbaacc');assert.equal(h.values.get(INK),'#2468ac');
    h.choose('starlit-cafe');await h.flush();assert.deepEqual(h.requests.at(-1),'assets/cafe-atmospheres/starlit-cafe.webp');assert.equal(h.root.dataset.cafeOutlineExact,'true');
    assert.deepEqual(pixel(await h.pixels(),4),[255,255,255]);
    h.setStyle('original');assert(h.sketch.hidden);assert.equal(h.urls.size,0);h.setStyle('outline');await h.flush();
    assert.equal(h.values.get(SOLID),'#bbaacc');assert.equal(h.values.get('timerData'),'{"remaining":125}');assert.equal(h.values.get('goals'),'[]');
    // Forced colours cancels expensive processing and revokes the bitmap.
    h.force(true);assert.equal(h.urls.size,0);assert.equal(h.root.dataset.cafeSketchReady,'false');h.force(false);await h.flush();assert.equal(h.urls.size,1);
    const restored=harness({appearance,values:h.values,withBody:false});
    assert.equal(restored.root.dataset.cafeSketchReady,'false');assert.equal(restored.timers.size,0,'head waits for body');
    restored.boot();await restored.flush();assert.equal(restored.root.dataset.cafeSketchReady,'true');assert.equal(restored.api.getSketchColor(),'#2468ac');assert.equal(restored.writes.length,0);
    restored.values.set(INK,'#091827');restored.windowEvents.storage({key:INK});await restored.flush();assert.equal(restored.api.getSketchColor(),'#091827');
    restored.failWrite(true);assert.equal(restored.api.setSketchColor('#119922'),true);await restored.flush();assert.match(restored.status.textContent,/this visit/);assert.equal(restored.values.get(INK),'#091827');
    restored.windowEvents.pagehide({persisted:false});assert.equal(restored.urls.size,0);
  }
  // Decode and PNG callbacks may complete out of order. Newest requested
  // photo/palette wins and canceled work may never manufacture a stale URL.
  const race=harness();race.boot();race.holdDecode(true);race.setStyle('outline');await race.flush();assert.equal(race.decodes.length,1);
  race.choose('starlit-cafe');race.holdDecode(false);await race.flush();
  assert.equal(race.root.dataset.cafeSketchReady,'true');const currentPhoto=race.currentUrl();
  race.decodes.shift()();await flushMicrotasks();assert.equal(race.currentUrl(),currentPhoto);assert.equal(race.urls.size,1);
  race.holdEncode(true);race.api.setSketchColor('#332211');await race.flush();assert.equal(race.encodeCallbacks.length,1);assert.equal(race.currentUrl(),currentPhoto);
  race.api.setSketchColor('#bbbbbb');await race.flush();assert.equal(race.encodeCallbacks.length,2);
  // Newer completion first, then stale completion.
  race.encodeCallbacks.pop()();await flushMicrotasks();const newest=race.currentUrl();assert.notEqual(newest,currentPhoto);
  race.encodeCallbacks.pop()();await flushMicrotasks();assert.equal(race.currentUrl(),newest);assert.equal(race.urls.size,1);assert(race.revoked.includes(currentPhoto));
  race.api.setSketchColor('#000000');await race.flush();assert.equal(race.encodeCallbacks.length,1);race.setStyle('original');race.encodeCallbacks.shift()();await flushMicrotasks();
  assert.equal(race.urls.size,0);assert.equal(race.root.dataset.cafeSketchReady,'false');
  // Same-origin WebP fallback, and decode/canvas failure keeps original.
  const fallback=harness();fallback.boot();fallback.failSources.add('assets/break-window/morning.webp');fallback.setStyle('sketch');await fallback.flush();
  assert.deepEqual(fallback.requests,['assets/break-window/morning.webp','assets/cafe-atmospheres/morning.svg']);assert.equal(fallback.root.dataset.cafeSketchReady,'true');
  const failure=harness({failCanvas:true});failure.boot();failure.setStyle('outline');await failure.flush();assert.equal(failure.root.dataset.cafeSketchReady,'false');
  assert.match(failure.status.textContent,/original photo is shown/);assert.equal(failure.timers.size,0);assert.equal(failure.urls.size,0);
  const broken=harness({values:new Map([[KEY,'morning'],[STYLE,'invalid'],[INK,'bad']])});broken.boot();assert.equal(broken.api.getPhotoStyle(),'original');assert.equal(broken.api.getSketchColor(),'#594d69');
  assert.match(html,/<option value="outline">Ink outline<\/option>/);assert.match(html,/<input type="color" id="cafeSketchColor"/);assert.match(html,/<input type="text" id="cafeSketchHex"/);
  assert.match(css,/\[data-cafe-sketch-ready="true"\] #timerPage::before,[\s\S]*?background-image:var\(--cafe-rendered-photo\)/);
  assert.match(css,/\[data-cafe-photo-style="outline"\]\[data-cafe-clarity="soft"\] #timerPage::before,[\s\S]*?filter:blur\(2px\)/);
  assert.match(css,/\[data-cafe-clarity="clear"\][\s\S]*?--cafe-photo-blur:none/);assert.match(css,/\[data-cafe-sketch-ready="true"\] #timerPage::after,[\s\S]*?background:transparent/);
  assert(!/cafe-sketch-filter|feConvolveMatrix|feColorMatrix/.test(raw+css),'no live SVG filters remain');
  assert(!/fetch\(|XMLHttpRequest|requestAnimationFrame|setInterval|sendBeacon/.test(raw));
  const guard=fs.readFileSync('src/core/script-tab-guard.js','utf8'),backup=fs.readFileSync('src/core/script-cloud.js','utf8')+fs.readFileSync('src/core/script-main.js','utf8');
  for(const k of [STYLE,INK]){assert(guard.includes(k));assert(!backup.includes(k));}
  console.log('Cached photo styles: bounded local decode and exact CPU pixels, pure-white outline, cached tone + debounce, stale decode/encode cancellation, Blob lifetime, independent settings, original fallback and forced colours passed; no live filter or animation loop.');
})().catch(error=>{console.error(error);process.exitCode=1;});
