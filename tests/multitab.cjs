const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),root=path.join(__dirname,'..');
const guardSource=fs.readFileSync(path.join(root,'src/core/script-tab-guard.js'),'utf8');
const goalSource=fs.readFileSync(path.join(root,'src/goals/script-goals.js'),'utf8')
  .replace('return { init, renderGoals','return {audit:{applyGoalCompletion}, init, renderGoals');
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};

function harness({useLocks=true,initial=[]}={}){
  const data=new Map(initial),tabs=[]; let time=100000,sequence=0,holder=null,timers=[];
  function target(){
    const events=new Map();
    return {addEventListener(type,fn,opts){const a=events.get(type)||[];a.push({fn,once:opts?.once});events.set(type,a);},
      emit(type,evt={}){for(const e of [...(events.get(type)||[])]){e.fn(evt);if(e.once)events.set(type,(events.get(type)||[]).filter(x=>x!==e));}}};
  }
  function element(){
    const e={...target(),children:[],style:{},open:false,append(...children){this.children.push(...children);},setAttribute(){},remove(){},
      showModal(){this.open=true;},close(){this.open=false;},focus(){},contains(node){return this===node||this.children.some(c=>c.contains?.(node));},
      querySelector(selector){const id=selector.slice(1);return this.children.find(c=>c.id===id)||this.children.map(c=>c.querySelector?.(selector)).find(Boolean)||null;}};
    return e;
  }
  const locks={request(name,opts,fn){assert.equal(name,'letsfocus-main-writer-v1');assert.equal(opts.mode,'exclusive');assert.equal(opts.ifAvailable,true);
    return Promise.resolve().then(async()=>{if(holder)return fn(null);const mine={};holder=mine;try{return await fn(mine);}finally{if(holder===mine)holder=null;}});}};
  function storageEvent(sender,key,value){for(const tab of tabs){if(tab===sender)continue;queueMicrotask(()=>tab.window.emit('storage',{key,newValue:value,storageArea:tab.storage}));}}
  function makeTab(){
    const tab={window:target(),boots:0,rewards:0,stats:0,reloads:0,lost:0,undo:null,flushSawOwner:false};tabs.push(tab);
    const document={...target(),body:element(),createElement:element,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],
      dispatchEvent(e){this.emit(e.type,e);}};
    const storage={getItem:k=>data.has(k)?data.get(k):null,setItem(k,v){v=String(v);const changed=data.get(k)!==v;data.set(k,v);if(changed)storageEvent(tab,k,v);},
      removeItem(k){if(data.delete(k))storageEvent(tab,k,null);}};
    tab.storage=storage;
    let guard;
    const context=vm.createContext({localStorage:storage,document,window:tab.window,navigator:useLocks?{locks}:{},
      location:{reload(){tab.reloads++;}},crypto:{randomUUID:()=>String(++sequence)},
      Date:class extends Date{static now(){return time;}},console,Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type){this.type=type;}},
      setTimeout(fn,ms){timers.push({fn,due:time+ms});return timers.length;},clearTimeout(){},setInterval(){return 1;},clearInterval(){},
      XPModule:{getOverdueStreak:()=>0,onGoalComplete:()=>tab.rewards++},StatsModule:{recordGoalComplete:()=>tab.stats++},
      MainControlsModule:{commitUndo(){const action=tab.undo;tab.undo=null;action?.commit?.();},offerUndo(message,undo,commit){tab.undo={undo,commit};}}});
    vm.runInContext(guardSource+';this.guard=TabGuardModule;',context);
    vm.runInContext(goalSource+';this.goals=GoalsModule;',context);
    guard=context.guard;tab.guard=guard;tab.goals=context.goals;
    document.addEventListener('letsfocus:writerlost',()=>tab.lost++);
    tab.start=()=>guard.start(()=>{tab.goals.reloadSnapshot();tab.boots++;tab.window.addEventListener('pagehide',()=>{tab.flushSawOwner=guard.canWrite();});});
    return tab;
  }
  async function advance(ms){time+=ms;const ready=timers.filter(t=>t.due<=time);timers=timers.filter(t=>t.due>time);for(const t of ready)t.fn();await flush();}
  return {data,makeTab,advance};
}

(async()=>{
  const origin=harness(),a=origin.makeTab(),b=origin.makeTab();
  // Both loaded their goal snapshot before either acquired ownership.
  a.start();b.start();await flush();
  assert.equal(a.guard.mode(),'web-lock');assert.equal(a.boots,1);assert.equal(b.boots,0);assert.equal(b.guard.state(),'blocked');
  a.goals.addGoalProgrammatic('first tab','Study');
  b.goals.addGoalProgrammatic('stale second tab','Study');
  b.goals.completeGoalByIndex(0,[]);await flush();
  assert.deepEqual(JSON.parse(origin.data.get('goals')).map(g=>g.text),['first tab']);assert.equal(b.rewards,0);
  // The timer pop-out may send commands/volume edits without invalidating the owner.
  for(const key of ['letsfocus_timer_cmd','letsfocus_volumes','letsfocus_cafe_solid_colour_v1','letsfocus_cafe_photo_style_v1','letsfocus_cafe_sketch_colour_v1','letsfocus_goal_view_v1','unrelated'])a.window.emit('storage',{key});
  assert.equal(a.guard.canWrite(),true);
  a.window.emit('pagehide');await flush();assert(a.flushSawOwner,'pending writes flush before releasing lock');
  const c=origin.makeTab();c.start();await flush();
  assert.equal(c.boots,1);assert.equal(c.goals.getGoals()[0].text,'first tab');
  c.goals.addGoalProgrammatic('after close and reload','Study');await flush();
  assert.deepEqual(JSON.parse(origin.data.get('goals')).map(g=>g.text),['first tab','after close and reload']);
  a.window.emit('pageshow',{persisted:true});assert.equal(a.reloads,1,'BFCache must reload old in-memory snapshots');
  b.window.emit('pageshow',{persisted:true});assert.equal(b.reloads,1);
  c.window.emit('storage',{key:'goals'});assert.equal(c.guard.state(),'blocked');assert.equal(c.lost,1);
  console.log('Web Lock: one editor, latest snapshot after handoff, pop-out isolation, BFCache, external edit guard passed.');

  const fallback=harness({useLocks:false}),first=fallback.makeTab(),second=fallback.makeTab();
  first.start();second.start();await fallback.advance(100);
  assert.equal(first.guard.mode(),'lease');assert.equal(first.boots,1);assert.equal(second.boots,0);
  first.goals.addGoalProgrammatic('kept while tab is asleep','Study');await flush();
  // Simulate an old tab that may have persisted a stale goal edit before the
  // storage event arrives. Compare the actual saved bytes before any reward.
  const goal=first.goals.getGoals()[0];
  first.goals.audit.applyGoalCompletion(goal,true);
  assert(first.undo);assert.equal(first.rewards,0);
  fallback.data.set('goals',JSON.stringify([{id:42,text:'newer external goal',completed:false,subgoals:[]}]));
  first.undo.commit();assert.equal(first.rewards,0);assert.equal(first.stats,0);
  assert.equal(first.guard.state(),'blocked');
  assert.equal(JSON.parse(fallback.data.get('goals'))[0].text,'newer external goal');
  console.log('Stale goal and delayed undo award checks passed.');

  const fallbackSleep=harness({useLocks:false}),sleeping=fallbackSleep.makeTab();
  sleeping.start();await fallbackSleep.advance(100);
  sleeping.goals.addGoalProgrammatic('before suspended lease','Study');
  await fallbackSleep.advance(71000); // Deliberately do not run heartbeat for suspended tab.
  const next=fallbackSleep.makeTab();next.start();await fallbackSleep.advance(100);
  assert.equal(next.boots,1);assert.equal(sleeping.guard.state(),'blocked');
  sleeping.goals.addGoalProgrammatic('must not overwrite','Study');
  next.goals.addGoalProgrammatic('after takeover','Study');await flush();
  assert.deepEqual(JSON.parse(fallbackSleep.data.get('goals')).map(g=>g.text),['before suspended lease','after takeover']);
  assert(next.guard.canWrite(),'stale release cannot delete successor lease');
  console.log('Advisory fallback lease: blocked editors, expiration, successor and stale write rejection passed.');

  const corrupt=harness({initial:[['goals','not-json']]}),broken=corrupt.makeTab();
  broken.start();await flush();broken.goals.addGoalProgrammatic('must preserve raw data','Study');
  assert.equal(corrupt.data.get('goals'),'not-json');assert.equal(broken.guard.state(),'blocked');
  console.log('Corrupt goals are not replaced by stale or default data.');

  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert(html.indexOf('src/core/script-tab-guard.js')<html.indexOf('src/core/script-main.js'),'guard must load before bootstrap');
  for(const file of ['src/focus/script-timer-layout.js','src/focus/script-focus-mode.js','src/ui/script-main-controls.js']){
    const source=fs.readFileSync(path.join(root,file),'utf8');
    assert(source.includes("'letsfocus:interactive'"),file+' must not initialize before guest data validation');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
