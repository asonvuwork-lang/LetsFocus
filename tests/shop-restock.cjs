const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const SHOP='letsfocus_shop',BEANS='letsfocus_beans',ids=['espresso_machine','frother','ice_bucket','syrup_shelf'];
function fixture(){
 let now=Date.parse('2026-12-23T23:59:50Z'),writer=true,pending=false,nextTimer=0;
 const today=()=>new Date(now).toISOString().slice(0,10);
 const data=new Map([[SHOP,JSON.stringify({slots_date:today(),slots:ids.map(id=>({id,type:'equipment',owned:false,discount:0})),custom:'preserved'})],[BEANS,'500']]);
 const alerts=[],intervals=new Map(),nodes=new Map(),math=Object.create(Math);math.random=()=>0;
 function element(){
  return {children:[],handlers:{},style:{},classList:{add(){},remove(){}},appendChild(node){this.children.push(node);},remove(){},
    set innerHTML(value){this.html=value;this.children=[];this.queries=new Map();},get innerHTML(){return this.html;},
    addEventListener(event,listener){this.handlers[event]=listener;},querySelector(selector){this.queries ||= new Map();if(!this.queries.has(selector))this.queries.set(selector,element());return this.queries.get(selector);},
    closest(){return null;},contains(){return false;},focus(){}};
 }
 const document={hidden:false,activeElement:null,getElementById:id=>nodes.get(id)||null,querySelectorAll:()=>[],createElement:element,body:element()};
 const storage={getItem:key=>data.get(key)??null,setItem(key,value){data.set(key,String(value));}};
 const context=vm.createContext({Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
   Math:math,localStorage:storage,document,console,showCustomAlert:message=>alerts.push(message),requestAnimationFrame:fn=>fn(),cancelAnimationFrame(){},setTimeout(){},
   setInterval:fn=>{const id=++nextTimer;intervals.set(id,fn);return id;},clearInterval:id=>intervals.delete(id),
   TabGuardModule:{canWrite:()=>writer},CompletionJournalModule:{hasPending:()=>pending}});
 const source=fs.readFileSync('src/cafe/script-shop.js','utf8').replace('return { init, awardBeans','return {buyItem,getShopSlots,priceOf,setRolling:value=>isRolling=value, init, awardBeans');
 vm.runInContext(source+';this.shop=ShopModule;',context);
 const stored=()=>JSON.parse(data.get(SHOP));
 return {shop:context.shop,stored,data,alerts,today,document,nodes,element,
   advance:ms=>{now+=ms;},tick:()=>{for(const fn of [...intervals.values()])fn();},
   setWriter:value=>writer=value,setPending:value=>pending=value,setShop:value=>data.set(SHOP,JSON.stringify(value))};
}
// Same item in the same index may be offered at another price tomorrow.
const a=fixture(),oldDay=a.today(),oldPrice=a.shop.priceOf(a.shop.getShopSlots()[0]);
a.advance(20000);
a.setShop({...a.stored(),slots_date:a.today(),slots:ids.map(id=>({id,type:'equipment',owned:false,discount:20}))});
const afterRestock=a.data.get(SHOP);
assert.equal(a.shop.buyItem(0,ids[0],oldDay,oldPrice),false);assert.equal(a.shop.getBeans(),500);assert.equal(a.data.get(SHOP),afterRestock);
assert.match(a.alerts.at(-1),/No beans were charged/);
// Even on the same day, a stale item or price cannot charge a replaced offer.
assert.equal(a.shop.buyItem(0,ids[1],a.today(),oldPrice),false);
assert.equal(a.shop.buyItem(0,ids[0],a.today(),oldPrice),false);assert.equal(a.shop.getBeans(),500);
const newPrice=a.shop.priceOf(a.shop.getShopSlots()[0]);
assert.equal(a.shop.buyItem(0,ids[0],a.today(),newPrice),true);
assert.equal(a.shop.getBeans(),500-newPrice);assert.equal(a.stored().owned_equipment[0],ids[0]);assert.equal(a.stored().custom,'preserved');
assert.equal(a.shop.buyItem(0,ids[0],a.today(),newPrice),false);
console.log('Shop offers: stale day with same ID, stale slot/price, valid current-day purchase and repeat protection passed.');

const b=fixture(),container=b.element(),countdown=b.element();b.nodes.set('shopTabContent',container);b.nodes.set('shopCountdownInline',countdown);
b.shop.renderShopTab();const before=b.stored().slots_date;
const oldOrder=container.querySelector('#chalkSlots').children[0].querySelector('.chalk-buy-btn').handlers.click;
assert.equal(typeof oldOrder,'function');
b.advance(20000);b.document.hidden=true;b.tick();
assert.equal(b.stored().slots_date,before,'hidden page must not rewrite its shop');
b.document.hidden=false;b.setPending(true);b.tick();assert.equal(b.stored().slots_date,before,'pending completion owns the wallet');
b.setPending(false);b.shop.setRolling(true);b.tick();assert.equal(b.stored().slots_date,before,'do not erase an ongoing reveal');
b.shop.setRolling(false);b.setWriter(false);b.tick();assert.equal(b.stored().slots_date,before,'lost writer must not restock');
b.setWriter(true);b.tick();assert.equal(b.stored().slots_date,b.today(),'visible menu automatically gets new specials');
assert.equal(b.shop.getBeans(),500);assert.equal(b.stored().custom,'preserved');
oldOrder();assert.equal(b.shop.getBeans(),500,'an old DOM listener cannot order from the new day');
const newSlots=b.stored().slots_date;b.tick();assert.equal(b.stored().slots_date,newSlots);
console.log('Visible shop restock: hidden/locked/pending/rolling guards, automatic refresh, and stale DOM click rejection passed.');
