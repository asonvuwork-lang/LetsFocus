const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/focus/script-session-menu.js','utf8');
function setup(saved=null,custom=false,savedPins=null,denyStorage=false){
  const writes=[],hosts=[],all=[],events={},observations=[];
  let owner=true;
  class Node {
    constructor(tag='div',id=''){this.tag=tag;this.id=id;this.children=[];this.parentNode=null;this.handlers={};this.attributes={};this.classes=new Set();this.classList={contains:n=>this.classes.has(n),add:n=>this.classes.add(n),remove:n=>this.classes.delete(n)};this.open=false;this.textContent='';all.push(this);}
    append(...nodes){for(const n of nodes){if(n.parentNode)n.parentNode.children.splice(n.parentNode.children.indexOf(n),1);n.parentNode=this;this.children.push(n);}}
    before(node){const parent=this.parentNode;assert(parent);const at=parent.children.indexOf(this);if(node.parentNode)node.parentNode.children.splice(node.parentNode.children.indexOf(node),1);node.parentNode=parent;parent.children.splice(at,0,node);}
    after(node){const parent=this.parentNode;assert(parent);const at=parent.children.indexOf(this);if(node.parentNode)node.parentNode.children.splice(node.parentNode.children.indexOf(node),1);node.parentNode=parent;parent.children.splice(at+1,0,node);}
    prepend(node){if(this.children.length)this.children[0].before(node);else this.append(node);}
    replaceWith(node){const parent=this.parentNode;assert(parent);if(node.parentNode)node.parentNode.children.splice(node.parentNode.children.indexOf(node),1);const at=parent.children.indexOf(this);parent.children.splice(at,1,node);node.parentNode=parent;this.parentNode=null;}
    querySelector(selector){return this.walk().find(n=>selector.startsWith('#')?n.id===selector.slice(1):selector.startsWith('.')?n.className===selector.slice(1):false)||null;}
    querySelectorAll(selector){return selector==='details[open]'?this.walk().filter(n=>n.tag==='details'&&n.open):[];}
    walk(){return this.children.flatMap(n=>[n,...n.walk()]);}
    set innerHTML(_html){if(this.tag!=='dialog')return;for(const id of ['sessionMenuClose','sessionMenuActions','sessionAtmosphereHost','sessionMenuContext','sessionMenuAccessories','sessionMenuDrinkDetails','sessionMenuRecipeDrawer','sessionMenuToolbar','sessionViewStatus','sessionDisplayStatus','sessionResetDisplay',...['Goal','Sounds','Quote','Recipe'].flatMap(id=>['sessionPin'+id,'sessionPin'+id+'Status'])])this.append(new Node('div',id));this.querySelector('#sessionMenuActions').append(new Node('button','sessionFullViewBtn'));}
    setAttribute(k,v){this.attributes[k]=v;}
    hasAttribute(k){return Object.hasOwn(this.attributes,k);}
    addEventListener(n,fn){(this.handlers[n]??=[]).push(fn);}
    fire(n,event={}){for(const fn of this.handlers[n]||[])fn({target:this,currentTarget:this,preventDefault(){},stopPropagation(){},...event});}
    focus(){doc.activeElement=this;}
    showModal(){assert(!this.open);this.open=true;}
    close(){this.open=false;this.fire('close');}
    getBoundingClientRect(){return {left:500,right:1000,top:0,bottom:800};}
    getClientRects(){return [1];}
  }
  const body=new Node('body'),page=new Node('div','timerPage'),grid=new Node('div'),toolbar=new Node('div'),timer=new Node('div'),drink=new Node('div');
  grid.className='customizable-layout';toolbar.className='timer-layout-toolbar';page.classes.add('hidden');body.append(page);page.append(toolbar,grid);grid.append(timer,drink);
  const reset=new Node('button','resetBtn'),swap=new Node('button','drinkSwapBtn');swap.textContent='⟳';
  const stats=new Node('div'),hint=new Node('div');stats.className='session-stats';hint.className='kbd-shortcuts-hint';
  const bill=new Node('div','drinkRecipeBill'),shelf=new Node('div','timerShelfStrip'),edit=new Node('button','editTimerLayout');
  const atmosphere=new Node('div','timerAtmosphereControl');
  timer.append(reset,stats,hint);drink.append(swap,bill,shelf);toolbar.append(edit,atmosphere);
  const doc={activeElement:body,getElementById:id=>body.walk().find(n=>n.id===id)||null,createElement:tag=>new Node(tag),createComment:()=>new Node('comment'),addEventListener:(n,fn)=>events[n]=fn};
  const values={'letsfocus_session_view_v1':saved,'letsfocus_session_display_v1':savedPins};
  const context=vm.createContext({document:doc,localStorage:{getItem:k=>values[k],setItem(k,v){if(denyStorage)throw Error('storage denied');writes.push([k,v]);values[k]=v;}},TabGuardModule:{canWrite:()=>owner},TimerLayoutModule:{hasSavedCustomLayout:()=>custom,finishEditing(){},setAccessoryHost(host,pinnedHost,pins){hosts.push({host,pinnedHost,pins:Array.from(pins||[])});}},FocusModeModule:{isActive:()=>false},MutationObserver:class{constructor(fn){observations.push(fn);}observe(){}}});
  vm.runInContext(source+';globalThis.module=SessionMenuModule;',context);
  events['letsfocus:interactive']();
  return {api:context.module,page,grid,toolbar,timer,drink,reset,swap,stats,hint,bill,shelf,atmosphere,doc,writes,hosts,events,observations,setOwner(v){owner=v;}};
}
const h=setup();
assert.equal(h.api.getMode(),'calm');assert.equal(h.writes.length,0,'default view is read-only');
const dialog=h.doc.getElementById('sessionMenuDialog'),opener=h.doc.getElementById('sessionMenuBtn');
assert.equal(h.toolbar.parentNode.id,'sessionMenuToolbar');
assert.equal(h.atmosphere.parentNode.id,'sessionAtmosphereHost','same live control is brought near top of session menu');
assert.equal(h.reset.parentNode.id,'sessionMenuActions');assert.equal(h.swap.textContent,'Change drink');
assert.equal(h.bill.parentNode.id,'sessionMenuDrinkDetails');assert.equal(h.stats.parentNode.id,'sessionMenuContext');
assert.equal(h.api.open(),false,'hidden timer cannot open menu');
h.page.classes.delete('hidden');assert.equal(h.api.open(),true);assert.equal(dialog.open,true);
assert.equal(opener.attributes['aria-expanded'],'true');assert.equal(h.doc.activeElement.id,'sessionMenuClose');
const before=h.hosts.length;h.api.close();assert.equal(dialog.open,false);assert.equal(h.doc.activeElement,opener);
assert.equal(h.hosts.length,before,'menu open/close does not reparent heroes or layout');
h.api.open();dialog.fire('cancel');assert.equal(dialog.open,false);
h.api.open();dialog.fire('pointerdown',{clientX:100,clientY:100});dialog.fire('click',{clientX:100,clientY:100});assert.equal(dialog.open,false);
h.api.open();h.doc.getElementById('sessionFullViewBtn').fire('click');
assert.equal(h.api.getMode(),'full');assert.equal(h.toolbar.parentNode,h.page);assert.equal(h.atmosphere.parentNode,h.toolbar,'restore the same atmosphere control to its original toolbar position');assert.equal(h.reset.parentNode,h.timer);assert.equal(h.swap.parentNode,h.drink);assert.equal(h.swap.textContent,'⟳');assert.equal(h.bill.parentNode,h.drink);assert.equal(h.stats.parentNode,h.timer);assert.deepEqual(h.writes,[['letsfocus_session_view_v1','full']]);
h.doc.getElementById('sessionCalmViewBtn').fire('click');
assert.equal(h.api.getMode(),'calm');assert.deepEqual(h.writes.at(-1),['letsfocus_session_view_v1','calm']);assert.equal(h.atmosphere.parentNode.id,'sessionAtmosphereHost');
h.api.open();h.page.classes.add('hidden');h.observations[0]();assert.equal(dialog.open,false);
h.page.classes.delete('hidden');h.api.open();h.setOwner(false);h.events['letsfocus:writerlost']();assert.equal(dialog.open,false);assert.equal(h.api.open(),false);assert.equal(h.api.setMode('full'),false);
const existing=setup(null,true);assert.equal(existing.api.getMode(),'full','custom layout not auto collapsed');
assert.equal(existing.writes.length,0);assert.equal(setup('calm',true).api.getMode(),'calm','explicit view choice respected');
assert.equal(setup('full',false).api.getMode(),'full');assert.equal(setup('invalid',false).api.getMode(),'calm');
const timer=fs.readFileSync('src/focus/script-timer.js','utf8');assert.match(timer,/document\.querySelector\('dialog\[open\]'\)/);assert.match(timer,/SessionMenuModule\.close\(false\)/);
const layout=fs.readFileSync('src/focus/script-timer-layout.js','utf8');assert.match(layout,/if\(accessoryHost\)return;/);assert.match(layout,/panel\.hidden=accessoryHost\?false:s\.hidden\.includes\(id\)/);
assert.match(layout,/const host=pinned\?pinnedHost:accessory\?accessoryHost:grid/);
console.log('Calm session: default/custom preferences, menu keyboard/native close, backdrop, same live DOM on full restore, no reparent on open/close, writer-loss and page exit passed.');

const menuCSS=fs.readFileSync('src/focus/styles-session-menu.css','utf8');
const baseCSS=fs.readFileSync('src/ui/styles-main.css','utf8');
assert.match(menuCSS,/#sessionMenuDialog #drinkSwapBtn:is\(:hover,:focus-visible,:active\) \{ transform:none; \}/);
assert.match(baseCSS,/\.drink-swap-btn:hover\s*\{[^}]*transform:\s*rotate\(90deg\)/,'Full controls retains the original icon rotation');
console.log('Drawer Change drink stays horizontal in pointer and keyboard states; full-layout icon rotation preserved.');

const PIN_KEY='letsfocus_session_display_v1';
const normalizePins=value=>Array.from(h.api.normalizePins(value));
assert.deepEqual(normalizePins(['recipe','goal','recipe','timer','drink','invalid','sounds']),['goal','sounds','recipe']);
assert.deepEqual(normalizePins('goal'),[]);
const pinned=setup('calm',false,'["recipe","sounds","timer","sounds"]');
const view=pinned.doc.getElementById('sessionMainDisplay'),recipe=pinned.doc.getElementById('sessionPinnedRecipe');
const pin=(name,checked)=>{const el=pinned.doc.getElementById('sessionPin'+name);el.checked=checked;el.fire('change');return el;};
assert.deepEqual(Array.from(pinned.api.getPins()),['sounds','recipe']);
assert.equal(pinned.writes.length,0,'loading preference makes no write');
assert.equal(view.hidden,false);
assert.equal(recipe.hidden,false);
assert.equal(pinned.bill.parentNode,recipe);
assert.equal(pinned.shelf.parentNode,recipe);
assert.equal(pinned.hosts.at(-1).pinnedHost,view);
assert.deepEqual(pinned.hosts.at(-1).pins,['sounds','recipe']);
assert.equal(pinned.doc.getElementById('sessionPinSoundsStatus').textContent,'On display');
assert.equal(pinned.doc.getElementById('sessionPinGoalStatus').textContent,'In menu');
assert.equal(pinned.doc.getElementById('sessionMenuRecipeDrawer').hidden,true);

pinned.page.classes.delete('hidden');pinned.api.open();
pin('Goal',true);pin('Quote',true);pin('Sounds',false);
assert.deepEqual(Array.from(pinned.api.getPins()),['goal','quote','recipe']);
assert.equal(pinned.writes.at(-1)[0],PIN_KEY);assert.equal(pinned.writes.at(-1)[1],'["goal","quote","recipe"]');
pin('Recipe',false);
assert.equal(pinned.bill.parentNode.id,'sessionMenuDrinkDetails');
assert.equal(recipe.hidden,true);
assert.equal(pinned.doc.getElementById('sessionMenuRecipeDrawer').hidden,false);
pinned.api.close();assert.equal(view.hidden,false,'close keeps display pins');
pinned.api.open();pinned.doc.getElementById('sessionFullViewBtn').fire('click');
assert.equal(pinned.api.getMode(),'full');assert.equal(view.hidden,true);
assert.equal(pinned.bill.parentNode,pinned.drink);assert.equal(pinned.shelf.parentNode,pinned.drink);
assert.deepEqual(Array.from(pinned.api.getPins()),['goal','quote']);
assert.equal(pinned.api.setPins(['sounds']),false,'Full layout is independent of pin controls');
pinned.doc.getElementById('sessionCalmViewBtn').fire('click');assert.equal(view.hidden,false);
assert.deepEqual(pinned.hosts.at(-1).pins,['goal','quote']);
pin('Recipe',true);
const beforeReset=pinned.writes.length;pinned.doc.getElementById('sessionResetDisplay').fire('click');
assert.equal(view.hidden,true);assert.equal(pinned.bill.parentNode.id,'sessionMenuDrinkDetails');assert.equal(pinned.shelf.parentNode.id,'sessionMenuDrinkDetails');
assert.equal(pinned.writes.length,beforeReset+1);assert.deepEqual(pinned.writes.at(-1),[PIN_KEY,'[]']);
assert.equal(pinned.doc.getElementById('sessionResetDisplay').disabled,true);
const pinDialog=pinned.doc.getElementById('sessionMenuDialog');pinDialog.setAttribute('data-tour-preview','');
assert.equal(pinned.api.setPins(['goal']),false,'read-only tour cannot change preferences');
assert.equal(pinned.writes.length,beforeReset+1);
delete pinDialog.attributes['data-tour-preview'];
pinned.setOwner(false);
const blocked=pin('Goal',true);assert.equal(blocked.checked,false,'writer loss restores displayed preference');
assert.equal(pinned.writes.length,beforeReset+1);
const denied=setup('calm',false,null,true);assert.equal(denied.api.setPins(['recipe']),true);assert.equal(denied.writes.length,0);
assert.match(denied.doc.getElementById('sessionDisplayStatus').textContent,/this visit/);
assert.equal(denied.bill.parentNode.id,'sessionPinnedRecipe');
const invalid=setup('calm',false,'{"recipe":true}');assert.deepEqual(Array.from(invalid.api.getPins()),[]);
const full=setup('full',true,'["goal","recipe"]');assert.equal(full.doc.getElementById('sessionMainDisplay').hidden,true);
assert.equal(full.bill.parentNode,full.drink);full.doc.getElementById('sessionCalmViewBtn').fire('click');assert.equal(full.bill.parentNode.id,'sessionPinnedRecipe');
console.log('Calm display pins: validated independent device-local preference, live nodes routed and restored, reset, Full and Calm transitions, denied storage, writer guard and read-only tour passed.');
