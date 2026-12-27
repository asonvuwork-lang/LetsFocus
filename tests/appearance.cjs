const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('src/ui/script-appearance.js','utf8');
function harness({initial=null,dark=false,failRead=false,failWrite=false,canWrite=true}={}){
  const values=new Map(initial===null?[]:[['letsfocus_appearance_v1',initial]]),writes=[],listeners={},mediaListeners={};
  const select=()=>({value:'',dataset:{},handlers:{},addEventListener(event,fn){this.handlers[event]=fn;}});
  const controls=[select(),select(),select()],statuses=[{textContent:''},{textContent:''}];
  const doc={documentElement:{dataset:{}},querySelectorAll:selector=>selector==='[data-appearance-select]'?controls:statuses,addEventListener:(n,fn)=>listeners[n]=fn};
  const media={matches:dark,addEventListener:(n,fn)=>mediaListeners[n]=fn};
  let owner=canWrite,writeFail=failWrite;
  const storage={getItem(k){if(failRead)throw Error('read');return values.get(k)??null;},setItem(k,v){if(writeFail)throw Error('quota');values.set(k,v);writes.push([k,v]);}};
  const ctx=vm.createContext({document:doc,window:{addEventListener:(n,fn)=>listeners[n]=fn},localStorage:storage,matchMedia:()=>media,TabGuardModule:{canWrite:()=>owner}});
  vm.runInContext(code+';globalThis.appearance=AppearanceModule;',ctx);
  const api=ctx.appearance;
  return {api,doc,controls,statuses,values,writes,listeners,media,changeOS(v){media.matches=v;mediaListeners.change();},boot(){listeners['letsfocus:ready']();listeners['letsfocus:interactive']();},setOwner(v){owner=v;},setWriteFail(v){writeFail=v;}};
}
for(const mode of [null,'invalid','system','light','dark']){
  for(const dark of [true,false]){
    const h=harness({initial:mode,dark});const expected=['light','dark'].includes(mode)?mode:dark?'dark':'light';
    assert.equal(h.doc.documentElement.dataset.appearance,expected);
    assert.equal(h.writes.length,0,'first paint never writes storage');
    h.boot();assert(h.controls.every(c=>c.value===h.api.getPreference()));
  }
}
const h=harness({dark:false});h.boot();
h.controls[0].value='dark';h.controls[0].handlers.change();
assert.equal(h.doc.documentElement.dataset.appearance,'dark');assert(h.controls.every(c=>c.value==='dark'));
assert.deepEqual(h.writes,[['letsfocus_appearance_v1','dark']]);
h.changeOS(true);h.changeOS(false);assert.equal(h.api.resolve(),'dark');
h.api.setPreference('system');h.changeOS(true);assert.equal(h.api.resolve(),'dark');h.changeOS(false);assert.equal(h.api.resolve(),'light');
const reload=harness({initial:h.values.get('letsfocus_appearance_v1'),dark:true});assert.equal(reload.api.resolve(),'dark');
h.setWriteFail(true);assert(h.api.setPreference('light'));assert.equal(h.api.resolve(),'light');assert(h.statuses.every(s=>s.textContent.includes('this visit')));
h.setOwner(false);assert.equal(h.api.setPreference('dark'),false);assert.equal(h.api.resolve(),'light');
h.values.set('letsfocus_appearance_v1','dark');h.listeners.storage({key:'letsfocus_appearance_v1'});assert.equal(h.api.resolve(),'dark');
const blocked=harness({failRead:true,failWrite:true});assert.equal(blocked.api.resolve(),'light');assert(blocked.api.setPreference('dark'));
const src=fs.readFileSync('index.html','utf8');assert(src.indexOf('src/ui/script-appearance.js')<src.indexOf('src/ui/styles-main.css'),'head preference paints before styles');
assert(src.includes('id="timerAppearanceSelect"'));assert(src.includes('id="mainAppearanceSelect"'));assert(src.includes('id="shopAppearanceControl"'));
assert(!fs.readFileSync('src/core/script-cloud.js','utf8').includes('letsfocus_appearance_v1'),'theme is device-only; import/export cannot replace it');
assert(fs.readFileSync('src/core/script-tab-guard.js','utf8').includes("'letsfocus_appearance_v1'"));
console.log('Appearance: first paint, all modes, system changes, persistence, controls, writer guard and storage failure verified.');
