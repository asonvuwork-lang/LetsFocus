const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),code=fs.readFileSync(path.join(root,'src/cafe/script-drink-craft.js'),'utf8');
const mk=(action,fill,id,tool)=>({action,fill,id,title:id,description:'A & B <steps>',ingredient:'coffee & milk',color:'#9f6842',...(tool?{tool}:{})});
const stages=[mk('warm',0,'warm'),mk('grind',0,'grind'),mk('brew',0,'brew'),mk('pour',.84,'pour'),mk('foam',.94,'foam'),mk('art',.97,'art'),mk('serve',1,'serve')];
const fixtures={
  fixture:{id:'fixture',name:'Test café',rarity:'legendary',family:'coffee',vessel:'cup',colors:{base:'#674020',accent:'#b58759',foam:'#faedce'},accents:['coffee ring'],stages,
    gear:{signature:['espresso_machine'],mastercraft:['espresso_machine','steam_wand']},
    variants:{signature:{stages:stages.map((x,i)=>i===2?{...x,tool:'espresso_machine'}:x)},mastercraft:{stages:stages.map((x,i)=>i===2?{...x,tool:'espresso_machine'}:i===4?{...x,tool:'steam_wand'}:x)}}},
  birthday_cake:{id:'birthday_cake',name:'Birthday Cake',rarity:'legendary',family:'dessert',vessel:'cake',colors:{base:'#c99670',accent:'#dca08c',foam:'#ffe3be'},accents:['birthday candle'],gear:{signature:[],mastercraft:[]},
    stages:[mk('mix',0,'mix'),mk('layer',.3,'layer'),mk('layer',.65,'tier'),{...mk('foam',.8,'frost'),ingredient:'buttercream'},{...mk('layer',.9,'ganache'),ingredient:'ganache'},{...mk('garnish',.95,'sprinkles'),ingredient:'sprinkles candle'},mk('serve',1,'serve')]}
};
const context=vm.createContext({DrinkCraftProfiles:fixtures});
vm.runInContext(code,context);const craft=vm.runInContext('DrinkCraft',context);
assert(craft.has('fixture'));assert(!craft.has('latte'));assert(!craft.has('unknown'));
const master=['espresso_machine','steam_wand'],sig=['espresso_machine'];
assert.equal(craft.resolve('unknown',25),null);
assert.equal(craft.resolve('fixture',50,'mastercraft',false,[]).tier,'house');
assert.equal(craft.resolve('fixture',50,'mastercraft',false,sig).tier,'signature');
assert.equal(craft.resolve('fixture',50,'signature',false,master).tier,'signature');
assert.equal(craft.resolve('fixture',50,'house',false,master).tier,'house');
assert.equal(craft.resolve('fixture',50,'mastercraft',false,master).tier,'mastercraft');
const stageMid=i=>(i+.5)/stages.length*100;
const gate=(p,tier,ownedEquipment)=>craft.render('fixture',p,tier,'test',{ownedEquipment,phaseSeconds:.4});
assert(!gate(stageMid(2),'mastercraft',[]).includes('data-tool='));
assert(gate(stageMid(2),'mastercraft',sig).includes('data-tool="espresso_machine"'));
assert(!gate(stageMid(4),'signature',master).includes('data-tool="steam_wand"'));
assert(gate(stageMid(4),'mastercraft',master).includes('data-tool="steam_wand"'));
for(const id of Object.keys(fixtures)){
 const count=fixtures[id].stages.length;
 for(let i=0;i<count;i++){
   const p=i/count*100;
   assert.equal(craft.resolve(id,p).index,i);
   if(i)assert.equal(craft.resolve(id,p-.001).index,i-1);
 }
 let last=0;
 for(let i=0;i<=1000;i++){
   const s=craft.resolve(id,i/10);assert(s.fill>=last-1e-12);last=s.fill;
 }
 assert.equal(last,1);
 for(const p of [0,5,22,37,50,61,89,99.99,100])for(const reducedMotion of [false,true]){
   const options={reducedMotion,phaseSeconds:1.234,ownedEquipment:master},svg=craft.render(id,p,'mastercraft','stage',options);
   assert(!/NaN|undefined|Infinity|<script|onload=/i.test(svg));assert.equal(svg,craft.render(id,p,'mastercraft','stage',options));
   const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
   for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]));
   if(reducedMotion)assert.equal(svg,craft.render(id,p,'mastercraft','stage',{...options,phaseSeconds:30}));
 }
}
const cake=craft.render('birthday_cake',100,'house','cake');
assert.equal([...cake.matchAll(/data-cake-tier="/g)].length,3);
assert(!cake.includes('data-tool='));
assert(!craft.render('birthday_cake',0,'house','cake').includes('data-cake-tier='));
const clock=craft.createMotionClock();clock.tick(0);clock.tick(100);clock.freeze();clock.tick(600000);assert.equal(clock.seconds(),.1);clock.reset();assert.equal(clock.seconds(),0);
const parse=svg=>{
  function node(text){
    const attrs=Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
    return {attrs,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>{attrs[k]=String(v);}};
  }
  const root=node(svg.match(/<svg[^>]+>/)[0]);
  const children=[...svg.matchAll(/<g data-motion="[^"]+"[^>]*>/g)].map(m=>node(m[0]));
  root.querySelectorAll=()=>children;return root;
};
const scene={firstElementChild:null};let bytes=0;
const painter=craft.createPainter(scene,(_,svg)=>{bytes+=Buffer.byteLength(svg);scene.firstElementChild=parse(svg);},'benchmark');
const brew=stageMid(2),opts={ownedEquipment:master,reducedMotion:false,phaseSeconds:0};
painter.draw('fixture',brew,'mastercraft',opts);
const first=scene.firstElementChild,drop=first.querySelectorAll().find(el=>el.attrs['data-motion']==='drop');
const before=drop.attrs.transform;
painter.draw('fixture',brew,'mastercraft',{...opts,phaseSeconds:.34});
assert.equal(scene.firstElementChild,first);assert.notEqual(drop.attrs.transform,before);assert.equal(painter.stats.geometry,1);
for(let i=0;i<36000;i++)painter.draw('fixture',i/360,'mastercraft',{...opts,phaseSeconds:i/24});
painter.draw('fixture',100,'mastercraft',opts);
assert(painter.stats.geometry<1012);assert(painter.stats.motion>34000);
console.log(`DrinkCraft engine: stage/gear/bounds, deterministic SVG/IDs, cake tiers, visual clock and direct DOM facade. 25-min benchmark: ${painter.stats.geometry} geometry builds, ${painter.stats.motion} direct updates, ${bytes} generated SVG bytes.`);
