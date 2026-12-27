const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const raw=fs.readFileSync('src/cafe/script-cafe-atmosphere.js','utf8');
const code=raw.replace('return {normalize,setPreference','return {dimensions,preparePhoto,usePhoto,removePhoto,refreshPhoto,photoSource,normalize,setPreference');
const pixels=(w=640,h=360)=>{
  const b=new Uint8Array(33);b.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);const v=new DataView(b.buffer);v.setUint32(16,w);v.setUint32(20,h);return b.buffer;
};
const file=(buffer=pixels(),type='image/png',size=buffer.byteLength)=>({type,size,arrayBuffer:async()=>buffer});
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function harness(shared={values:new Map([['timerData','{"remain":125}'],['goals','[]']]),photo:null}){
  const {values}=shared,styles=new Map(),writes=[],revoked=[],events={},controlEvents={},root={dataset:{},style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)}};
  const select={value:'',options:[{value:'custom',disabled:true}],dataset:{},addEventListener:(n,f)=>controlEvents.select=f},
    status={textContent:''},description={textContent:''},clarity={dataset:{},setAttribute(k,v){this[k]=v},addEventListener:(n,f)=>controlEvents.clarity=f},
    input={dataset:{},addEventListener:(n,f)=>controlEvents.input=f,disabled:false},remove={dataset:{},hidden:true,addEventListener:(n,f)=>controlEvents.remove=f,disabled:false};
  const controls={'[data-cafe-atmosphere-select]':[select],'[data-cafe-atmosphere-description]':[description],'[data-cafe-atmosphere-status]':[status],'[data-cafe-clarity]':[root,clarity],'button[data-cafe-clarity]':[clarity],'[data-cafe-photo-input]':[input],'[data-cafe-photo-remove]':[remove]};
  let owner=true,tour=false,quota=false,failRemove=false,defer=false,waiting,serial=0,largestCanvas=0;
  const fakeDB={
    objectStoreNames:{contains:()=>true},close(){},
    transaction(_,mode){
      const tx={objectStore(){return {
        get(){const request={result:shared.photo};queueMicrotask(()=>tx.oncomplete());return request;},
        put(blob){const request={result:'background'};queueMicrotask(()=>{if(quota){tx.error={name:'QuotaExceededError'};tx.onabort();}else{shared.photo=blob;tx.oncomplete();}});return request;},
        delete(){const request={result:undefined};queueMicrotask(()=>{if(failRemove){tx.error=Error('blocked');tx.onabort();}else{shared.photo=null;tx.oncomplete();}});return request;}
      }}};
      return tx;
    }
  };
  const localStorage={getItem:k=>values.get(k)??null,setItem(k,v){assert(typeof v==='string'&&v.length<50,'image bytes must never be placed in LocalStorage');writes.push([k,v]);values.set(k,v);}};
  const canvas={width:0,height:0,getContext(){return {fillRect(){},drawImage(){largestCanvas=Math.max(largestCanvas,canvas.width,canvas.height);}};},toBlob(callback,type){callback(new Blob([Buffer.alloc(15000)],{type}));}};
  const context=vm.createContext({
    Uint8Array,DataView,Blob,document:{documentElement:root,querySelectorAll:s=>controls[s]||[],getElementById:id=>id==='sessionMenuDialog'?{hasAttribute:()=>tour}:null,addEventListener:(n,f)=>events[n]=f,createElement:()=>canvas},
    window:{addEventListener:(n,f)=>events[n]=f},localStorage,
    URL:{createObjectURL:()=>`blob:fixture/${++serial}`,revokeObjectURL:url=>revoked.push(url)},
    Image:class{constructor(){this.naturalWidth=4000;this.naturalHeight=2500;}
      set src(url){if(defer)waiting=()=>this.onload();else queueMicrotask(()=>this.onload());}},
    indexedDB:{open(){const req={result:fakeDB};queueMicrotask(()=>req.onsuccess());return req;}},
    TabGuardModule:{canWrite:()=>owner}
  });
  vm.runInContext(code+';globalThis.api=CafeAtmosphereModule;',context);
  return {api:context.api,shared,root,styles,select,status,description,clarity,input,remove,events,writes,revoked,controlEvents,
    boot(){events.DOMContentLoaded();events['letsfocus:ready']();events['letsfocus:interactive']();},
    quota(v){quota=v},failRemove(v){failRemove=v},owner(v){owner=v},tour(v){tour=v},defer(v){defer=v},resume(){waiting?.()},get largestCanvas(){return largestCanvas;}};
}

(async()=>{
  const h=harness();h.boot();
  assert(h.select.options[0].disabled);assert.equal(h.root.dataset.cafeClarityBound,undefined,'the document root is a styling state, never a click target');assert(h.clarity.hidden&&h.clarity.disabled,'Classic has no photograph');h.controlEvents.clarity();assert.equal(h.root.dataset.cafeClarity,'soft');assert.equal(h.writes.length,0);h.api.setPreference('morning');assert(!h.clarity.hidden&&!h.clarity.disabled);h.controlEvents.clarity();assert.equal(h.root.dataset.cafeClarity,'clear');assert.equal(h.clarity['aria-pressed'],'true');h.controlEvents.clarity();assert.equal(h.root.dataset.cafeClarity,'soft');h.api.setPreference('classic');h.writes.length=0;assert(h.remove.hidden);assert.equal(h.root.dataset.cafePhotoActive,'false');assert.equal(h.writes.length,0);
  assert.deepEqual(Array.from(h.api.dimensions(pixels(1400,900))),[1400,900]);
  // JPEG SOF dimensions and WebP extended still-image bounds.
  const jpg=Uint8Array.from([255,216,255,192,0,8,8,0,20,0,30,1]);
  assert.deepEqual(Array.from(h.api.dimensions(jpg.buffer)),[30,20]);
  const webp=new Uint8Array(30);webp.set(Buffer.from('RIFF'),0);webp.set(Buffer.from('WEBPVP8X'),8);webp[24]=15;webp[27]=11;
  assert.deepEqual(Array.from(h.api.dimensions(webp.buffer)),[16,12]);
  webp[20]=2;assert.equal(h.api.dimensions(webp.buffer),null,'animated WebP blocked');
  assert.equal(await h.api.usePhoto(file(pixels(9000,9000))),false,'oversize pixel count rejected before decode');
  assert.match(h.status.textContent,/48 megapixels/);assert.equal(h.largestCanvas,0);
  assert.equal(await h.api.usePhoto(file(pixels(),'image/svg+xml')),false);
  assert.equal(await h.api.usePhoto(file(pixels(),'image/png',16*1024*1024)),false);
  assert.equal(await h.api.usePhoto(file(new ArrayBuffer(32),'image/png')),false,'invalid magic bytes rejected');
  assert.equal(h.shared.photo,null);
  assert.equal(await h.api.usePhoto(file()),true);
  assert.equal(h.largestCanvas,1920);
  assert.equal(h.shared.photo.type,'image/jpeg');assert(h.shared.photo.size<550*1024);
  assert.equal(h.root.dataset.cafeAtmosphere,'custom');assert.equal(h.root.dataset.cafePhotoActive,'true');
  assert.match(h.styles.get('--cafe-custom-photo'),/^url\("blob:fixture\//);
  assert(!h.select.options[0].disabled&&!h.remove.hidden);
  assert(!h.writes.some(([k])=>!['letsfocus_cafe_photo_revision_v1','letsfocus_cafe_atmosphere_v1','letsfocus_cafe_clarity_v1'].includes(k)));
  assert.equal(h.shared.values.get('timerData'),'{"remain":125}');assert.equal(h.shared.values.get('goals'),'[]');
  const saved=h.shared.photo, originalUrl=h.styles.get('--cafe-custom-photo');
  const source=h.api.photoSource();assert.deepEqual(Array.from(source.urls),[originalUrl.match(/url\("(.*)"\)/)[1]],'personal style reads only the original local Blob URL');
  assert.equal(h.api.setPhotoStyle('sketch'),true,'personal photos use the same nondestructive sketch style');
  assert.equal(h.api.setSketchColor('#112299'),true);
  assert.equal(h.shared.photo,saved,'style changes never re-encode the uploaded image');
  assert.equal(h.styles.get('--cafe-custom-photo'),originalUrl);
  assert.equal(h.api.setPhotoStyle('outline'),true);
  assert.equal(h.shared.photo,saved,'outline does not alter the photo');
  assert.equal(h.api.setPhotoStyle('original'),true);
  assert.equal(h.shared.photo,saved);
  h.quota(true);
  assert.equal(await h.api.usePhoto(file()),false);assert.equal(h.shared.photo,saved);
  assert.match(h.status.textContent,/not enough browser storage/i);assert.equal(h.root.dataset.cafeAtmosphere,'custom');h.quota(false);
  const reload=harness(h.shared);reload.boot();await wait();assert.equal(reload.root.dataset.cafeHasPhoto,'true');assert.equal(reload.root.dataset.cafeAtmosphere,'custom');
  assert.equal(reload.api.setPreference('morning'),true);assert.equal(reload.root.dataset.cafeAtmosphere,'morning');
  reload.defer(true);const upload=reload.api.usePhoto(file());await wait();reload.api.setPreference('rainy');reload.resume();await upload;
  assert.equal(reload.root.dataset.cafeAtmosphere,'rainy','newer preset choice survives async image processing');
  reload.defer(false);reload.owner(false);assert.equal(await reload.api.removePhoto(),false);reload.owner(true);
  reload.tour(true);assert.equal(await reload.api.usePhoto(file()),false);reload.tour(false);
  reload.api.setPreference('custom');reload.failRemove(true);assert.equal(await reload.api.removePhoto(),false);assert.equal(reload.root.dataset.cafeHasPhoto,'true');
  reload.failRemove(false);assert.equal(await reload.api.removePhoto(),true);assert.equal(reload.root.dataset.cafeHasPhoto,'false');
  assert.equal(reload.root.dataset.cafeAtmosphere,'classic');assert.equal(reload.shared.photo,null);assert(!reload.styles.has('--cafe-custom-photo'));
  assert(reload.revoked.length>0,'temporary and replaced Blob URLs are revoked');
  const after=harness(reload.shared);after.boot();await wait();assert.equal(after.root.dataset.cafeAtmosphere,'classic');assert.equal(after.root.dataset.cafeHasPhoto,'false');
  const backup=fs.readFileSync('src/core/script-cloud.js','utf8')+fs.readFileSync('src/core/script-main.js','utf8');
  assert(!backup.includes('letsfocus_cafe_photo_v1')&&!backup.includes('letsfocus_cafe_photo_revision_v1'),'photo is not exported by guest backup');
  assert(!/fetch\(|XMLHttpRequest|sendBeacon|requestAnimationFrame/.test(raw),'no remote request or animation clock');
  const guard=fs.readFileSync('src/core/script-tab-guard.js','utf8');assert(guard.includes('letsfocus_cafe_photo_revision_v1')&&guard.includes('letsfocus_cafe_clarity_v1'));
  console.log('Personal backdrop: header/dimension checks, bounded JPEG, private Blob persistence, quota safety, async selection race, write/tour guards, reload and removal passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
