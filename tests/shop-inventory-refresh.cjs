// Run production ShopModule through rendered buttons, with a small HTML DOM
// fixture and virtual reveal timers. No real wallet or random rollout needed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),alerts=[],timeouts=[];let document;
class El {
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.handlers={};this.style={};this.attrs={};this.text='';this.hidden=false;this.disabled=false;
    this.classList={add:(...xs)=>{const a=new Set(this.className.split(/\s+/).filter(Boolean));xs.forEach(x=>a.add(x));this.className=[...a].join(' ');},remove:(...xs)=>{this.className=this.className.split(/\s+/).filter(x=>x&&!xs.includes(x)).join(' ');},contains:x=>this.className.split(/\s+/).includes(x)};
  }
  get className(){return this.attrs.class||'';}set className(v){this.attrs.class=String(v);}
  get id(){return this.attrs.id||'';}set id(v){this.attrs.id=String(v);}
  get isConnected(){let p=this;while(p.parent)p=p.parent;return p===document.body;}
  appendChild(n){this.children.push(n);n.parent=this;return n;}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  get textContent(){return this.text+this.children.map(n=>n.textContent).join('');}
  set textContent(v){this.text=String(v);this.children.forEach(x=>x.parent=null);this.children=[];}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.handlers[k]=fn;}
  focus(){document.activeElement=this;}
  click(){if(!this.hidden&&!this.disabled)this.handlers.click?.({target:this});}
  matches(s){if(s.startsWith('#'))return this.id===s.slice(1);if(s.startsWith('.'))return this.classList.contains(s.slice(1));if(s==='[hidden]')return this.hidden;return this.tagName.toLowerCase()===s.toLowerCase();}
  closest(s){for(let e=this;e;e=e.parent)if(s.split(',').some(q=>e.matches(q)))return e;return null;}
  contains(n){return n===this||this.children.some(c=>c.contains(n));}
  querySelectorAll(s){return this.children.flatMap(n=>[...(n.matches(s)?[n]:[]),...n.querySelectorAll(s)]);}
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
  set innerHTML(v){
    this.children.forEach(n=>n.parent=null);this.children=[];this.text='';this.html=String(v);
    const stack=[this];
    for(const token of this.html.matchAll(/<\/?[\w:-]+(?:\s+[^<>]*?)?\s*\/?>|[^<]+/g)){
      const t=token[0],parent=stack.at(-1);
      if(t.startsWith('</')){if(stack.length>1)stack.pop();continue;}
      if(!t.startsWith('<')){parent.text+=t;continue;}
      const tag=t.match(/^<([\w:-]+)/)[1],n=new El(tag);
      for(const m of t.slice(tag.length+1,-1).matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)){
        const [_,k,val]=m;n.attrs[k]=val??'';if(k==='hidden')n.hidden=true;if(k==='disabled')n.disabled=true;
      }
      parent.appendChild(n);if(!t.endsWith('/>')&&!['input','br','hr','img'].includes(tag))stack.push(n);
    }
  }
  get innerHTML(){return this.html||'';}
}
document={body:new El('body'),hidden:false,activeElement:null,
  createElement:tag=>new El(tag),getElementById(id){return this.body.querySelector('#'+id);},querySelectorAll(sel){return this.body.querySelectorAll(sel);}
};
for(const id of ['shopTabContent','sideShopContent']){const n=new El();n.id=id;document.body.appendChild(n);}
const wallet=new El('span');wallet.className='beans-count';document.body.appendChild(wallet);
const day=new Date().toISOString().slice(0,10),ids=['flat_white','americano','ice_bucket','espresso'];
// One stale saved owned flag and inaccurate cost are deliberately included:
// only authoritative inventory/catalog determine visible ownership & price.
data.set('letsfocus_shop',JSON.stringify({bean_balance:300,slots_date:day,slots:ids.map((id,i)=>({id,owned:i===2,discount:i===2?20:0,cost:999}))}));
data.set('letsfocus_beans','300');
const math=Object.create(Math);let randomCalls=0;math.random=()=>randomCalls++%2===0?.1:.3; // common pool index 1 = Americano
const context=vm.createContext({Date,Math:math,console,document,localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){data.set(k,String(v));}},showCustomAlert:m=>alerts.push(m),
  setTimeout(fn){timeouts.push(fn);},setInterval(){return 1;},clearInterval(){},requestAnimationFrame(fn){fn();return 1;},cancelAnimationFrame(){},window:{matchMedia:()=>({matches:false})}});
vm.runInContext(fs.readFileSync('src/cafe/script-shop.js','utf8')+';this.shop=ShopModule;',context);
const shop=context.shop,stored=()=>JSON.parse(data.get('letsfocus_shop')),finish=()=>{while(timeouts.length)timeouts.shift()();};
shop.renderShopTab();shop.renderSideShop();
const full=document.getElementById('shopTabContent'),side=document.getElementById('sideShopContent'),menu=()=>full.querySelector('#chalkSlots').children;
const card=id=>menu()[ids.indexOf(id)],row=id=>side.children[ids.indexOf(id)],order=id=>card(id).querySelector('.chalk-buy-btn'),price=id=>card(id).querySelector('.chalk-price-row'),stamp=id=>card(id).querySelector('.chalk-owned-stamp');
const ownedUI=id=>{
  assert(card(id).classList.contains('chalk-owned'),id+' card owned');
  assert(order(id).hidden&&order(id).disabled,id+' no visible or enabled Order');
  assert(price(id).hidden,id+' no old purchasable price');
  assert(!stamp(id).hidden,id+' visible Collection stamp');
  if(ids.indexOf(id)<3){assert(row(id).classList.contains('owned'));assert.equal(row(id).querySelector('.side-shop-cost').textContent,'✓');}
};
assert.equal(order('americano').hidden,false,'same-day Americano initially available');
assert.equal(order('ice_bucket').hidden,false,'cached owned flag does not hide available equipment');
assert.equal(price('americano').textContent.trim(),'28 ☕','catalog price not backup price');
const flatCard=card('flat_white'),flatOrder=order('flat_white');flatOrder.focus();flatOrder.click();
assert.equal(shop.getBeans(),273);ownedUI('flat_white');assert.equal(card('flat_white'),flatCard,'no redraw of the card');
assert.equal(document.activeElement,stamp('flat_white'),'keyboard focus moves to visible ownership status');
assert.equal(wallet.textContent,'273');
const americanoCard=card('americano'),rollStage=document.getElementById('rollRevealStage');
document.getElementById('rollSingleBtn').click();
assert(shop.isOwned('americano'));assert.equal(shop.getBeans(),243);assert.equal(card('americano'),americanoCard);ownedUI('americano');
assert.equal(document.getElementById('rollRevealStage'),rollStage,'reveal node retained');
const revealCards=rollStage.querySelector('#rollRevealCards');
assert.match(revealCards.textContent,/Americano/);assert(document.getElementById('rollSingleBtn').disabled,'locked during reveal');
assert.equal(wallet.textContent,'243');assert.equal(full.querySelector('.beans-count').textContent,'243');
const before=stored().bean_balance;order('americano').click();assert.equal(stored().bean_balance,before,'already owned cannot charge');
order('espresso').click();ownedUI('espresso');assert.equal(shop.getBeans(),218);
assert.equal(document.getElementById('rollRevealStage'),rollStage);assert.equal(rollStage.querySelector('#rollRevealCards'),revealCards,'buying another item does not erase in-progress result');
finish();assert.equal(document.getElementById('rollSingleBtn').disabled,false);assert(document.getElementById('rollTenBtn').disabled);
shop.awardBeans(32,'test focus');assert.equal(shop.getBeans(),250);assert.equal(document.getElementById('rollTenBtn').disabled,false);
document.getElementById('rollSingleBtn').click();assert.equal(shop.getBeans(),228,'duplicate refund unchanged');finish();ownedUI('americano');
assert.equal(shop.redeemCode('MasterBrew'),true);for(const id of ids)ownedUI(id);
const restored=stored();restored.owned_drinks=restored.owned_drinks.filter(id=>id!=='flat_white');restored.owned_equipment=restored.owned_equipment.filter(id=>id!=='ice_bucket');data.set('letsfocus_shop',JSON.stringify(restored));
shop.updateBeanDisplay();
assert(!order('flat_white').hidden&&!order('flat_white').disabled&&!price('flat_white').hidden&&stamp('flat_white').hidden,'restored inventory can show available again');
assert.equal(row('ice_bucket').querySelector('.side-shop-cost').textContent,'64 ☕','same stored discount remains');
assert(!row('ice_bucket').querySelector('.side-shop-old').hidden);
order('flat_white').click();ownedUI('flat_white');assert.equal(shop.getBeans(),201,'stale cached owned flag cannot block legitimate order');
console.log('Shop inventory UI: direct buy, same-day mystery unlock, duplicate and wallet, in-flight reveal preservation, side/full cards, redemption and restored stale flags passed.');
