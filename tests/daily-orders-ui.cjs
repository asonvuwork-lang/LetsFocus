const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/cafe/styles-daily-orders.css','utf8');
assert.match(html,/id="viewFocusBtn"[^>]*>[^<]*<\/button>\s*<button[^>]*id="dailyOrdersBtn"/);
assert.match(html,/<dialog id="dailyOrders"[^>]*aria-labelledby="dailyOrdersTitle"/);
assert.doesNotMatch(html,/<details id="dailyOrders"/);
assert.match(css,/#dailyOrders:not\(\[open\]\)\s*\{\s*display:none!important;/);
assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(fs.readFileSync('src/ui/script-tour.js','utf8'),/Today’s orders, beside Focus on Goals/);
const source=fs.readFileSync('src/cafe/script-daily-orders.js','utf8');
const events={},observed=[],timers=[];
let activeElement=null,owner=true,pending=false,fail=false,otherDialog=false,brewOK=true,starts=[];
class Node{
  constructor(id='',classes=[]){this.id=id;this.attrs={};this.children=[];this.handlers={};this.classes=new Set(classes);
    this.classList={contains:n=>this.classes.has(n)};this.open=false;this.textContent='';}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  querySelector(selector){return this.children.find(node=>node.id===selector.slice(1))||null;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(n,fn){(this.handlers[n]??=[]).push(fn);}
  fire(n,e={}){for(const fn of this.handlers[n]||[])fn({target:this,preventDefault(){},...e});}
  focus(){activeElement=this;}
  showModal(){assert(!this.open);assert(!otherDialog);this.open=true;}
  close(){this.open=false;this.fire('close');}
  getBoundingClientRect(){return {left:10,right:300,top:10,bottom:500};}
}
const panel=new Node('dailyOrders'),opener=new Node('dailyOrdersBtn'),badge=new Node('dailyOrdersBadge'),close=new Node('dailyOrdersClose');
const status=new Node('dailyOrdersStatus'),list=new Node('dailyOrdersList'),progress=new Node('dailyOrdersProgress');
const main=new Node('mainPage'),tab=new Node('tab-goals',['active']),config=new Node('timerConfirmOverlay',['hidden']);
panel.append(close,status,list,progress);opener.append(badge);
const nodes=Object.fromEntries([panel,opener,badge,close,status,list,progress,main,tab,config].map(n=>[n.id,n]));
const drinkList=['coffee','matcha','latte'].map(id=>({id,name:id,emoji:'☕'}));
let orders=drinkList.map((d,i)=>({drinkId:d.id,minutes:5+i*3,bonus:5+i*3,servedBy:null}));
const context=vm.createContext({
  document:{hidden:false,getElementById:id=>nodes[id]||null,querySelector:q=>q==='dialog[open]'?(panel.open?panel:otherDialog?{}:null):null,
    createElement:()=>new Node(),addEventListener:(name,fn)=>(events[name]??=[]).push(fn)},
  window:{addEventListener(){}},MutationObserver:class{constructor(fn){observed.push(fn);}observe(){}},
  setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},
  ShopModule:{getDailyOrders(){if(fail)throw Error('storage denied');return orders;},getCollectionDrinks:()=>drinkList},
  TimerModule:{hasActiveSession:()=>pending,getPendingSession:()=>null,hasPendingCompletion:()=>false,startDailyOrder(id){
    assert(!panel.open,'Brew must release top layer before timer entry');starts.push(id);if(brewOK)main.classes.add('hidden');return brewOK;
  }},
  TabGuardModule:{canWrite:()=>owner}
});
vm.runInContext(source,context);
const fire=name=>events[name]?.forEach(fn=>fn());
fire('letsfocus:interactive');
assert.equal(badge.textContent,'0/3');assert.equal(list.children.length,3);assert.equal(opener.attrs['aria-label'],"Today's orders: 0 of 3 served");
opener.fire('click');assert(panel.open);assert.equal(opener.attrs['aria-expanded'],'true');assert.equal(activeElement,close);
close.fire('click');assert(!panel.open);assert.equal(opener.attrs['aria-expanded'],'false');assert.equal(activeElement,opener);
opener.fire('click');panel.fire('cancel');assert(!panel.open);assert.equal(activeElement,opener);
opener.fire('click');panel.fire('pointerdown',{clientX:0,clientY:0});panel.fire('click',{clientX:0,clientY:0});assert(!panel.open);
opener.fire('click');panel.fire('pointerdown',{clientX:50,clientY:50});panel.fire('click',{clientX:0,clientY:0});assert(panel.open,'inside drag end outside cannot dismiss');
close.fire('click');
otherDialog=true;opener.fire('click');assert(!panel.open);otherDialog=false;
config.classes.delete('hidden');opener.fire('click');assert(!panel.open);config.classes.add('hidden');
pending=true;fire('letsfocus:sessionchange');assert(list.children.every(row=>row.children[2].disabled));assert.match(status.textContent,/Finish or discard/);
pending=false;fire('letsfocus:sessionchange');
orders=[{...orders[0],servedBy:'session_1'},orders[1],orders[2]];fire('letsfocus:datasave');
assert.equal(badge.textContent,'1/3');assert.match(progress.textContent,/1\/3 served/);assert.equal(list.children[0].children[2].textContent,'✓ Served');
opener.fire('click');brewOK=false;list.children[1].children[2].fire('click');assert(!panel.open);assert.equal(activeElement,opener);
opener.fire('click');brewOK=true;list.children[2].children[2].fire('click');assert(!panel.open);assert(main.classes.has('hidden'));assert.deepEqual(starts,['matcha','latte']);
opener.fire('click');assert(!panel.open);main.classes.delete('hidden');
opener.fire('click');tab.classes.delete('active');observed[0]();assert(!panel.open);tab.classes.add('active');
opener.fire('click');owner=false;fire('letsfocus:writerlost');assert(!panel.open);opener.fire('click');assert(!panel.open);owner=true;
fail=true;fire('letsfocus:datasave');assert.equal(badge.textContent,'—');assert.equal(list.children.length,0);assert.match(status.textContent,/existing progress is unchanged/);
fail=false;fire('letsfocus:datasave');assert.equal(badge.textContent,'1/3');
console.log("Compact orders: toolbar adjacency, modal top layer, focus and dismissal, pending/served badges, no nested modal, safe Brew navigation, writer loss and unavailable storage passed.");
