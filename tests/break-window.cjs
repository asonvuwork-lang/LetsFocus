const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const KEY='letsfocus_break_window_v1';
function fixture(initial=null){
  const store=new Map(initial===null?[]:[[KEY,initial]]),writes=[],listeners={};let owner=true,fail=false;
  class Node{
    constructor(){this.children=[];this.dataset={};this.classList={add(){},remove(){}};this.textContent='';this.events={};}
    append(...nodes){nodes.forEach(n=>{n.parent=this;this.children.push(n);});}
    setAttribute(){}
    addEventListener(n,fn){this.events[n]=fn;}
    remove(){if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}
  }
  const ctx=vm.createContext({document:{createElement:()=>new Node()},window:{addEventListener:(name,fn)=>listeners[name]=fn},
    localStorage:{getItem:key=>store.get(key)??null,setItem(key,value){if(fail)throw Error('quota');store.set(key,value);writes.push([key,value]);}},
    TabGuardModule:{canWrite:()=>owner}});
  vm.runInContext(fs.readFileSync('src/cafe/script-break-window.js','utf8')+';globalThis.api=BreakWindowModule;',ctx);
  return {api:ctx.api,store,writes,listeners,host:new Node(),controls:new Node(),block(){owner=false;},fail(){fail=true;}};
}
const f=fixture(),date=(y,m,d,h)=>new Date(y,m-1,d,h);
for(const [when,scene] of [[date(2026,12,24,12),'christmas'],[date(2027,1,1,8),'snowy'],[date(2026,12,27,9),'snowy'],[date(2026,5,10,8),'morning'],[date(2026,5,10,15),'rainy'],[date(2026,5,10,23),'moonlit']])assert.equal(f.api.resolve('auto',when),scene);
assert.equal(f.api.resolve('surprise',date(2026,1,1,5),()=>0),'rainy');
assert.equal(f.api.resolve('surprise',date(2026,1,1,5),()=>.99),'christmas');
assert.equal(f.api.normalize('constructor'),'auto');
assert.equal(f.writes.length,0);
const handle=f.api.mount(f.host,{controlsHost:f.controls});
assert.equal(f.host.children.length,2);assert.equal(f.controls.children.length,1);
assert.equal(f.api.setPreference('moonlit'),true);assert.equal(f.host.dataset.breakWindowScene,'moonlit');
assert.deepEqual(f.writes,[[KEY,'moonlit']]);assert.equal(fixture(f.store.get(KEY)).api.getPreference(),'moonlit');
f.api.setPreference('surprise');const scene=f.host.dataset.breakWindowScene;
for(let i=0;i<5;i++)handle.refresh();assert.equal(f.host.dataset.breakWindowScene,scene);
f.fail();assert(f.api.setPreference('snowy'));assert.equal(f.host.dataset.breakWindowScene,'snowy');
assert.match(f.controls.children[0].children[2].textContent,/this visit/);
f.block();assert.equal(f.api.setPreference('rainy'),false);assert.equal(f.host.dataset.breakWindowScene,'snowy');
handle.destroy();assert.equal(f.host.children.length,0);assert.equal(f.controls.children.length,0);
assert.equal(f.host.dataset.breakWindowScene,undefined);
const source=fs.readFileSync('src/cafe/script-break-window.js','utf8'),css=fs.readFileSync('src/cafe/styles-break-window.css','utf8'),html=fs.readFileSync('index.html','utf8');
assert.doesNotMatch(source,/setTimeout|setInterval|requestAnimationFrame|fetch\(|Audio\(/);
assert.doesNotMatch(css,/animation:|@keyframes|transition:|filter:/);
assert(html.includes('src/cafe/script-break-window.js?v=1')&&html.includes('src/cafe/styles-break-window.css?v=3'));
assert(!fs.readFileSync('src/core/script-cloud.js','utf8').includes(KEY));
assert(fs.readFileSync('src/core/script-tab-guard.js','utf8').includes(KEY));
let photoBytes=0;
for(const scene of ['rainy','morning','moonlit','snowy','christmas']){
 const path='assets/break-window/'+scene+'.svg';assert(css.includes(path));const art=fs.readFileSync(path,'utf8');
 const photoPath='assets/break-window/'+scene+'.webp';
 assert(css.includes(photoPath),'local photo is referenced');
 const photo=fs.readFileSync(photoPath);
 assert.equal(photo.subarray(0,4).toString(),'RIFF');
 assert.equal(photo.subarray(8,12).toString(),'WEBP');
 assert(photo.length<145000,'individual image is budgeted for one selected view');
 photoBytes+=photo.length;
 assert.match(art,/^<svg\b/);assert.doesNotMatch(art,/<(?:script|animate|animateTransform|foreignObject|image)\b/);
}
const walnut=fs.readFileSync('assets/break-window/walnut.webp');
assert(css.includes('assets/break-window/walnut.webp'));
assert.equal(walnut.subarray(0,4).toString(),'RIFF');
assert.equal(walnut.subarray(8,12).toString(),'WEBP');
assert(walnut.length<35000);
assert(photoBytes+walnut.length<650000,'entire landscape and tabletop bundle stays below 650 KB');
assert.match(css,/image-set\(/,'photo decoding and SVG fallback');
assert.match(css,/\.timer-break #drinkScene \[data-brew-counter\]/,'photo counter replacement is scoped to scenic rest');
console.log(`Photo bundle: ${photoBytes+walnut.length} bytes, five selected views and one reused tabletop.`);
console.log('Break window: local seasonal/time and surprise resolution, independent persistence, stable mounted scene, read-only guard, failed storage, teardown and static local assets passed.');
