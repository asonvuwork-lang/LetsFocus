const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/ui/script-tour.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../src/ui/styles-tour.css'),'utf8');
const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const context={};
vm.runInNewContext(source.replace('return { init, start, stop };',
  'return {init,start,stop,placeCard,cardVariants,viewportGeometry,targetFor,clippedRect,revealTarget,showPreviewDrawer,closePreviewDrawer,onKey,STEPS,setOverlay(el){overlay=el}};')+'\nthis.tour=TourModule;',context);
const t=context.tour;
const plain=o=>JSON.parse(JSON.stringify(o));
const {placeCard,cardVariants,viewportGeometry}=t;
assert.deepEqual(plain(viewportGeometry({width:390,height:844},null)),
  {left:0,top:0,width:390,height:844,insets:{left:12,right:12,top:12,bottom:12}});
const safe={left:44,right:16,top:20,bottom:24};
assert.deepEqual(plain(viewportGeometry({width:390,height:844},{offsetLeft:30,offsetTop:50,width:300,height:410},safe)),
  {left:30,top:50,width:300,height:410,insets:safe});
assert.equal(viewportGeometry({width:305,height:568},{width:320,height:568}).width,305);
const cases=[[305,568],[375,667],[390,844],[430,932],[844,390],[1024,768],[768,1024],[1180,820],[1440,900],[240,180]];
let placements=0;
for(const [width,height] of cases){
 const vp={width,height,insets:width===844?safe:{left:12,right:12,top:12,bottom:12}};
 const m=vp.insets,w=Math.min(380,width-m.left-m.right),h=height-m.top-m.bottom;
 for(const x of [m.left,Math.floor(width/2)-20,width-m.right-44]){
  for(const y of [m.top,Math.floor(height/2)-20,height-m.bottom-44]){
   const r={left:x,right:x+44,top:y,bottom:y+44};
   const variants=cardVariants(r,vp,w,h);
   for(const [tw,th] of variants){
    assert(tw<=w&&th<=h&&tw>0&&th>0);
    const p=placeCard(r,tw,th,vp);
    assert(p.x>=m.left-1e-7&&p.y>=m.top-1e-7&&p.x+tw<=width-m.right+1e-7&&p.y+th<=height-m.bottom+1e-7);
    // At least one unoccluded placement whenever that dimension physically fits.
    const feasible=r.top-m.top>=th||height-m.bottom-r.bottom>=th||
      r.left-m.left>=tw||width-m.right-r.right>=tw;
    if(feasible)assert.equal(p.overlap,0);
    placements++;
   }
  }
 }
}
// A short landscape can shrink width instead of hiding part of the target.
assert(cardVariants({left:300,right:450,top:0,bottom:120},{width:844,height:390},380,366).some(([w])=>w<380));
// A tall clipped target never highlights beyond the scroll panel.
const body={},parent={parentElement:body,getBoundingClientRect:()=>({left:25,right:225,top:80,bottom:320})};
const element={parentElement:parent,getBoundingClientRect:()=>({left:0,right:250,top:65,bottom:350})};
context.document={body};context.getComputedStyle=()=>({overflowX:'hidden',overflowY:'auto',visibility:'visible'});
assert.deepEqual(plain(t.clippedRect(element,{left:10,top:20,width:300,height:300})),
  {left:9,right:221,top:54,bottom:300});
const absent={parentElement:parent,getBoundingClientRect:()=>({left:0,right:250,top:400,bottom:500})};
assert.equal(t.clippedRect(absent,{left:0,top:0,width:300,height:300}),null);
// A heading clipped during deferred tab layout is centered, while a normal
// mobile target remains at the top, leaving room for the instruction card.
let blocks=[];
t.revealTarget({scrollIntoView:opts=>blocks.push(opts.block),getBoundingClientRect:()=>({top:-12,bottom:40,height:52})},{top:0,height:568});
assert.deepEqual(blocks,['start','center']);
blocks=[];
t.revealTarget({scrollIntoView:opts=>blocks.push(opts.block),getBoundingClientRect:()=>({top:18,bottom:70,height:52})},{top:0,height:568});
assert.deepEqual(blocks,['start']);
// Preview uses the real dialog without invoking app actions or the top layer.
let shown=0,closed=0,modalCalls=0,attr=false;
const dialog={open:false,scrollTop:19,show(){shown++;this.open=true;},showModal(){modalCalls++;},close(){closed++;this.open=false;},setAttribute(){attr=true;},removeAttribute(){attr=false;}};
const timerPage={classList:{contains:()=>true}};
context.document={getElementById:id=>id==='timerPage'?timerPage:dialog};
const menu=t.STEPS.find(s=>s.menuPreview);
t.showPreviewDrawer(menu);assert.equal(shown,1);assert(dialog.open&&attr&&dialog.scrollTop===0);assert.equal(modalCalls,0);
t.closePreviewDrawer();assert.equal(closed,1);assert(!dialog.open&&!attr);
dialog.open=true;t.showPreviewDrawer(menu);t.closePreviewDrawer();assert.equal(closed,1,'Pre-existing native dialog must not be closed');
dialog.open=false;timerPage.classList.contains=()=>false;t.showPreviewDrawer(menu);assert.equal(shown,1,'Full view must not open Calm drawer');
timerPage.classList.contains=()=>true;
dialog.show=()=>{throw Error('unsupported')};t.showPreviewDrawer(menu);assert(!attr);t.closePreviewDrawer();assert.equal(closed,1);
// Select and scrollable copy retain their native keys while the tour blocks timer shortcuts.
t.setOverlay({});
for(const key of ['r','R',' ','ArrowDown','ArrowUp','ArrowLeft','ArrowRight']){
 let stopped=0,prevented=0;
 t.onKey({key,target:{closest:()=>true},stopImmediatePropagation(){stopped++},preventDefault(){prevented++}});
 assert.equal(stopped,1);assert.equal(prevented,0);
}
t.setOverlay(null);
assert(t.STEPS[0].bullets.join(' ').includes('35 built-in'));
assert(t.STEPS.some(s=>s.target==='#workshopRoot h2'&&s.bullets.join(' ').includes('Save & brew')));
assert(t.STEPS.some(s=>s.target==='#achievementsTabContent .ach-tab-title'));
assert(t.STEPS.some(s=>s.target==='#sessionMenuBtn'));
assert(menu.bullets.join(' ').includes('Ambient sounds'));
assert(menu.bullets.join(' ').includes('Café atmosphere'));
assert(!source.includes('TimerModule.showTimerPage('));
assert(!source.includes('SessionMenuModule.open('));
assert(!source.includes('dialog.showModal()'));
assert(source.includes('copy.scrollTop=0'));
assert(source.includes('window.visualViewport?.addEventListener(\'scroll\''));
assert(source.includes('closePreviewDrawer();setTarget(null)'));
assert(source.includes("document.body.classList.add('tour-presenting')")&&source.includes("document.body.classList.remove('tour-presenting')"));
assert(css.includes('body.tour-presenting :is(#goalPanel,.stats-page,.deadlines-page,.categories-page'));
assert(css.includes('min-height:44px')&&css.includes('color:var(--ui-ink')&&css.includes('safe-area-inset-top'));
assert(index.includes('src/ui/styles-tour.css?v=3')&&index.includes('src/ui/script-tour.js?v=onboarding-focus-1'));
console.log(`Passed ${placements} responsive placement combinations, safe visual viewport, clipped spotlight, inert drawer preview/cleanup, keyboard & copy regression checks.`);

assert(/#sessionMenuDialog\[data-tour-preview\]\s*\{[^}]*z-index:29900/.test(css), 'read-only drawer paints above timer and below tour overlay');
