const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

// Deterministic simulated DOM, top layer and clock. No network or production storage.
function harness(){
  let now=0,sequence=0,reloads=0;
  const timeouts=new Map(),topLayer=[],local=new Map(),session=new Map();
  const target=()=>{const events=new Map();return {
    addEventListener(type,fn){events.set(type,[...(events.get(type)||[]),fn]);},
    removeEventListener(type,fn){events.set(type,(events.get(type)||[]).filter(f=>f!==fn));},
    dispatchEvent(e){for(const f of [...(events.get(e.type)||[])])f(e);}
  };};
  let document;
  function el(tag='div'){
    const attrs={},node={...target(),tagName:tag.toUpperCase(),children:[],parent:null,inert:false,hidden:false,visible:true,open:false,tabIndex:0,style:{},dataset:{},className:'',id:'',
      get isConnected(){return this===document?.body||!!this.parent?.isConnected;},
      get firstElementChild(){return this.children[0]||null;},
      append(...children){for(const child of children){if(!child)continue;child.parent=this;this.children.push(child);}},
      appendChild(child){this.append(child);return child;},
      replaceChildren(...children){this.children.forEach(child=>child.parent=null);this.children=[];this.append(...children);},
      remove(){if(this.parent){this.parent.children=this.parent.children.filter(child=>child!==this);this.parent=null;}if(this.open)this.close();},
      setAttribute(k,v){attrs[k]=String(v);if(k==='id')this.id=String(v);},hasAttribute(k){return k in attrs;},
      contains(child){return child===this||this.children.some(node=>node.contains(child));},
      getClientRects(){return this.isConnected&&!this.hidden&&this.visible?[{}]:[];},
      closest(){let n=this;while(n){if(n.inert||n.hidden||!n.visible)return n;n=n.parent;}return null;},
      classList:{contains:k=>node.className.split(' ').includes(k),add(k){node.className+=' '+k;},remove(k){node.className=node.className.split(' ').filter(v=>v!==k).join(' ');},toggle(k,on){if(on)this.add(k);else this.remove(k);}},
      querySelector(selector){
        const match=this.children.find(child=>matches(child,selector))||this.children.map(child=>child.querySelector(selector)).find(Boolean);
        if(match)return match;
        // Template children are represented lazily but only on the element that owns markup.
        if(this.innerHTML && !selector.includes(',') && (selector.startsWith('#')||selector.startsWith('.')||selector.startsWith('[')||selector==='h2')){
          const child=el(selector.includes('data-action')||selector.includes('continue')?'button':'div');child._selector=selector;if(selector.startsWith('#'))child.id=selector.slice(1);this.append(child);return child;
        }
        return null;
      },
      querySelectorAll(selector){return this.children.flatMap(child=>[...(matches(child,selector)?[child]:[]),...child.querySelectorAll(selector)]);},
      focus(){if(this.isConnected&&!this.closest()&&(!topLayer.length||topLayer.at(-1).contains(this)))document.activeElement=this;},
      showModal(){assert(this.isConnected);this.open=true;topLayer.push(this);},
      close(){if(!this.open)return;this.open=false;const i=topLayer.lastIndexOf(this);if(i>=0)topLayer.splice(i,1);this.dispatchEvent({type:'close'});}
    };return node;
  }
  function matches(node,selector){
    if(selector==='dialog[open]')return node.tagName==='DIALOG'&&node.open;
    if(selector.startsWith('#'))return node.id===selector.slice(1);
    if(selector.startsWith('.'))return node.className.split(' ').includes(selector.slice(1))||node._selector===selector;
    if(selector===node._selector)return true;
    if(selector.includes('button:not')||selector.includes('[tabindex]'))return node.tagName==='BUTTON';
    return node.tagName===selector.toUpperCase();
  }
  document={...target(),body:el('body'),activeElement:null,createElement:el,
    querySelector(selector){return this.body.querySelector(selector);},querySelectorAll(selector){return this.body.querySelectorAll(selector);},
    getElementById(id){return this.querySelector('#'+id);}};
  const timer=el();timer.id='timerPage';document.body.append(timer);
  const opener=el('button');timer.append(opener);opener.focus();
  const storage=map=>({getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)});
  const ctx=vm.createContext({document,window:target(),localStorage:storage(local),sessionStorage:storage(session),
    navigator:{locks:{request(_name,_opts,callback){return callback({});}}},location:{reload(){reloads++;}},console,
    Date:class extends Date{static now(){return now;}},Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts?.detail;}},
    MutationObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({visibility:'visible'}),
    setTimeout(fn,ms){const id=++sequence;timeouts.set(id,{fn,due:now+ms});return id;},clearTimeout:id=>timeouts.delete(id),
    setInterval(){return ++sequence;},clearInterval(){},requestAnimationFrame(fn){return ++sequence;}});
  vm.runInContext(read('src/ui/script-accessibility.js')+';globalThis.a11y=CafeA11y;',ctx);
  vm.runInContext(read('src/core/script-tab-guard.js')+';globalThis.guard=TabGuardModule;',ctx);
  let xpSource=read('src/progress/script-xp.js').replace('return {isCelebrating:', 'return {audit:{checkLevelUp,showLevelUpAnimation},isCelebrating:');
  vm.runInContext(xpSource+';globalThis.xp=XPModule;',ctx);
  vm.runInContext(read('src/focus/script-session-completion.js')+';globalThis.completion=SessionCompletionModule;',ctx);
  vm.runInContext(read('src/core/script-main.js').split('// ---- Celebration')[0]+';globalThis.actions={showConfirm,showCustomPrompt,showCustomAlert};',ctx);
  vm.runInContext(read('src/ui/script-tour.js')+';globalThis.tour=TourModule;',ctx);
  ctx.guard.start(()=>{});assert.equal(ctx.guard.state(),'owner');
  function advance(ms){
    const end=now+ms;
    while(true){const due=[...timeouts].filter(([,v])=>v.due<=end).sort((a,b)=>a[1].due-b[1].due)[0];if(!due)break;const [id,item]=due;timeouts.delete(id);now=item.due;item.fn();}
    now=end;
  }
  function queueRank(){ctx.xp.audit.checkLevelUp(ctx.xp.getRank(0),{totalXP:100});assert(ctx.xp.isCelebrating());}
  function assertGuard(){
    const guard=document.getElementById('writerGuardDialog'),button=guard.querySelector('#writerGuardReload');
    assert(guard.open&&!guard.inert&&!button.hidden,'reload guard must remain open and operable');
    assert.equal(topLayer.length,1);assert.equal(topLayer[0],guard);
    assert.equal(document.activeElement,button,'reload receives/retains focus');
    button.onclick();assert(reloads>0,'reload button remains usable');
  }
  return {ctx,document,advance,queueRank,assertGuard,local,session,el};
}
(async()=>{
  // Reproduce a rank callback queued for 600ms and a completion reveal queued
  // behind it. Both would open after the writer lost ownership in the old build.
  {
    const h=harness();let continued=0,finished=0;
    h.queueRank();h.ctx.completion.show({onContinue(){continued++;},onFinish(){finished++;}});
    assert.equal(h.document.querySelectorAll('dialog[open]').length,0);
    h.ctx.guard.block('External storage update');h.assertGuard();
    h.advance(1800);assert(!h.document.getElementById('levelUpOverlay'));
    assert(!h.document.querySelector('.session-completion'));
    assert(!h.ctx.xp.isCelebrating());assert.equal(continued,0);assert.equal(finished,0);h.assertGuard();
  }
  // A rank already displayed (and making the underlying app inert) is removed.
  {
    const h=harness();h.queueRank();h.advance(600);assert(h.document.getElementById('levelUpOverlay'));assert(h.document.getElementById('timerPage').inert);
    h.ctx.guard.block();assert(!h.document.getElementById('levelUpOverlay'));h.advance(4000);h.assertGuard();
  }
  // Active native session completion and confirmations settle without callbacks/authorization.
  {
    const h=harness();let finished=0;h.ctx.completion.show({onFinish(){finished++;}});assert(h.document.querySelector('.session-completion').open);
    const confirm=h.ctx.actions.showConfirm('Delete goals?'),prompt=h.ctx.actions.showCustomPrompt('Name');
    h.ctx.guard.block();assert.equal(await confirm,false);assert.equal(await prompt,null);assert.equal(finished,0);
    assert(!h.document.querySelector('.session-completion'));h.assertGuard();
    assert.equal(await h.ctx.actions.showConfirm('Retry?'),false);
    assert.equal(await h.ctx.actions.showCustomPrompt('Retry?'),null);
    assert.equal(await h.ctx.actions.showCustomAlert('Retry?'),undefined);h.assertGuard();
  }
  // Delayed tour was a second direct inert-management path. It must not start after block.
  {
    const h=harness();h.ctx.tour.init();h.ctx.guard.block();h.advance(1200);
    assert(!h.document.getElementById('tourOverlay'));assert(!h.local.has('letsfocus_tour_done'));h.assertGuard();
    // Defense in depth: a misbehaving feature still cannot make the guard inert.
    const late=h.el();late.id='lateOverlay';h.document.body.append(late);h.ctx.a11y.open(late,{label:'Late'});
    assert(!late.isConnected);h.assertGuard();
  }
  console.log('Writer-loss overlay regressions: delayed XP and completion, active rank/completion, pending and blocked action dialogs, delayed tour, guard focus and reload passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
