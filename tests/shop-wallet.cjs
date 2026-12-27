const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(initialShop={},initialBeans='500'){
  const values=new Map([['letsfocus_shop',JSON.stringify(initialShop)],['letsfocus_beans',initialBeans]]);
  let failShop=false,failMirror=false,brokenReveal=false,shopWrites=0,postCommitFailure=false;
  const messages=[],node={classList:{add(){},remove(){}},remove(){}};
  const math=Object.create(Math);math.random=()=>0;
  const context=vm.createContext({
    Math:math,Date,console,showCustomAlert:message=>messages.push(message),
    localStorage:{getItem:key=>values.get(key)??null,setItem(key,value){
      if(key==='letsfocus_shop'){shopWrites++;if(failShop)throw Error('quota');}
      if(key==='letsfocus_beans'&&failMirror)throw Error('quota');
      values.set(key,String(value));
    }},
    document:{getElementById:id=>id==='rollRevealStage'&&brokenReveal?{querySelector(){throw Error('render');}}:null,querySelectorAll:()=>[],createElement:()=>({...node}),body:{appendChild(){}}},
    setTimeout(){},requestAnimationFrame(fn){fn();},
    XPModule:{load:()=>({}),checkAchievements(){if(postCommitFailure)throw Error('xp');}}
  });
  let source=fs.readFileSync('src/cafe/script-shop.js','utf8').replace('return { init, awardBeans','return { buyItem, rolling:()=>isRolling, init, awardBeans');
  vm.runInContext(source+';this.shop=ShopModule;',context);
  return {shop:context.shop,values,messages,storedShop:()=>JSON.parse(values.get('letsfocus_shop')),failShop:v=>failShop=v,failMirror:v=>failMirror=v,brokenReveal:v=>brokenReveal=v,postCommitFailure:v=>postCommitFailure=v,writes:()=>shopWrites};
}
const f=fixture({custom:'keep'});
assert.equal(f.shop.getBeans(),500,'legacy balance read without migration write');
const before=[...f.values];f.failShop(true);
assert.equal(f.shop.doSingleRoll(),false);assert.deepEqual([...f.values],before);assert.equal(f.shop.rolling(),false);assert.match(f.messages.at(-1),/No beans were charged/);
assert.equal(f.shop.doTenRoll(),false);assert.deepEqual([...f.values],before);assert.equal(f.shop.rolling(),false);
f.failShop(false);const writes=f.writes();assert.equal(f.shop.doSingleRoll(),true);
const first=f.storedShop();assert.equal(first.bean_balance,470);assert.equal(first.owned_drinks.length,1);assert.equal(first.rollCount,1);assert.equal(first.custom,'keep');assert.equal(f.writes()-writes,1);
assert.equal(f.shop.doSingleRoll(),true);assert.equal(f.shop.getBeans(),448,'duplicate refunded in same commit');
const batchWrites=f.writes();assert.equal(f.shop.doTenRoll(),true);assert.equal(f.writes()-batchWrites,1,'ten outcomes commit once');
const batch=f.storedShop();assert.equal(batch.bean_balance,278);assert.equal(batch.rollCount,12);assert.equal(batch.rollHistory.length,10);assert.equal(batch.rollHistory.every(x=>!x.isNew),true);
assert.equal(f.shop.rolling(),false);
const g=fixture({workshop:{version:1,recipes:[],selectedRecipeId:null}});
g.failMirror(true);assert.equal(g.shop.doTenRoll(),true);
assert.equal(g.shop.getBeans(),322,'one new and nine duplicate refunds');
assert.equal(g.values.get('letsfocus_beans'),'500','failed compatibility mirror never reverses a committed roll');
assert.equal(g.storedShop().workshop.version,1);
g.shop.awardBeans(10,'test reward');assert.equal(g.shop.getBeans(),332);
g.brokenReveal(true);g.postCommitFailure(true);
assert.equal(g.shop.doSingleRoll(),true);assert.equal(g.shop.getBeans(),310);assert.equal(g.shop.rolling(),false);assert.match(g.messages.at(-1),/Roll saved/);
g.brokenReveal(false);assert.equal(g.shop.doSingleRoll(),true);assert.equal(g.shop.getBeans(),288,'render error releases lock');

const slotIds=['espresso_machine','frother','ice_bucket','syrup_shelf'];
const p=fixture({slots_date:new Date().toISOString().slice(0,10),slots:slotIds.map(id=>({id,type:'equipment',owned:false,discount:0})),custom:'keep'});
const beforePurchase=[...p.values];p.failShop(true);
assert.equal(p.shop.buyItem(0,slotIds[0]),false);assert.deepEqual([...p.values],beforePurchase);assert.match(p.messages.at(-1),/No beans were charged/);
p.failShop(false);p.failMirror(true);
assert.equal(p.shop.buyItem(0,slotIds[0]),true);assert.equal(p.shop.getBeans(),320);assert.equal(p.storedShop().owned_equipment[0],slotIds[0]);assert.equal(p.storedShop().slots[0].owned,true);assert.equal(p.storedShop().custom,'keep');assert.equal(p.values.get('letsfocus_beans'),'500');
assert.equal(p.shop.buyItem(0,slotIds[0]),false);assert.equal(p.shop.getBeans(),320);
assert.equal(p.shop.buyItem(1,'wrong-id'),false);assert.equal(p.shop.getBeans(),320);
console.log('Atomic shop wallet: legacy migration, failed/ retried single and ten-roll saves, duplicates, one-write batches, stale mirror, render errors, equipment purchase and repeat protection passed.');
