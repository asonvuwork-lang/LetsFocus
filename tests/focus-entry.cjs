const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R='letsfocus_session_recovery_v1';
function fixture({goals=[],owned=[],active=null,saved='{"hours":0,"minutes":25,"seconds":0}'}={}){
  let now=1700000000000,seq=0,writer=true,confirmed=true,lastDrink=null;
  const storage=new Map([['timerData',saved]]),alerts=[],confirmations=[],nodes=new Map(),documentEvents={};
  function el(id=''){
    const classes=new Set(),attrs={},handlers={},children=[];
    const node={id,classes,attrs,handlers,children,style:{},dataset:{},disabled:false,hidden:false,open:false,isConnected:true,value:'',textContent:'',
      classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,on){on?classes.add(k):classes.delete(k);}},
      setAttribute(k,v){attrs[k]=String(v);},removeAttribute(k){delete attrs[k];if(k==='disabled')node.disabled=false;},
      addEventListener(k,f){(handlers[k]??=[]).push(f);},append(...list){children.push(...list);},appendChild(n){children.push(n);},replaceChildren(){children.length=0;},
      set innerHTML(v){children.length=0;this._html=v;},get innerHTML(){return this._html||'';},
      focus(){document.activeElement=node;},select(){},showModal(){this.open=true;},close(){this.open=false;this.fire('close');},
      querySelector(){return null;},getClientRects(){return [{}];},
      async fire(type,extra={}){for(const fn of handlers[type]||[])await fn({target:node,preventDefault(){},stopPropagation(){},...extra});}};
    return node;
  }
  const ids=['timerConfirmOverlay','coffeeCup','focusSessionSetupBtn','configStep1','configStep2','pomoBtnCustom','pomoBtnPomo','pomodoroCycleInfo','segHours','segMinutes','segSeconds','goalPickerList','goalPickerNextBtn','goalPickerCancelBtn','selectedGoalPreview','configDrinkSelect','focusSetupStatus','confirmStartBtn','confirmBackBtn','confirmCancelBtn','timerPage','mainPage','startPauseBtn','timerHours','timerMinutes','timerSeconds','editTimerBtn','timerEditDialog','timerEditForm','editHours','editMinutes','editSeconds','timerEditStatus','timerEditCancel'];
  ids.forEach(id=>nodes.set(id,el(id)));nodes.get('timerConfirmOverlay').classList.add('hidden');nodes.get('timerPage').classList.add('hidden');
  const get=id=>nodes.get(id)||null;
  const document={activeElement:get('focusSessionSetupBtn'),getElementById:get,createElement:()=>el(),querySelector(selector){
    if(selector==='.goal-picker-item')return get('goalPickerList').children[0]||null;
    if(selector==='.goal-picker-item.selected')return get('goalPickerList').children.find(x=>x.classList.contains('selected'))||null;
    return null;
  },querySelectorAll:s=>s==='.goal-picker-item'?get('goalPickerList').children:[],dispatchEvent(){},addEventListener(k,f){documentEvents[k]=f;}};
  const ctx=vm.createContext({console,Date:class extends Date{static now(){return now;}},Event:function(){},CustomEvent:function(){},crypto:{randomUUID:()=>String(++seq)},
    document,window:{scrollY:0,scrollTo(){}},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
    GoalsModule:{getGoals:()=>goals,canMutate:()=>true,renderGoals(){},updateMainProgress(){}},MainControlsModule:{hasPendingUndo:()=>false},
    TabGuardModule:{canWrite:()=>writer},MusicModule:{loadPlaylist(){},stopAllAudio(){}},
    CategoriesModule:{getDrink:()=> '🍵 Matcha',ALL_DRINKS:[{id:'☕ Coffee',label:'Coffee',rarity:'base'},{id:'🍵 Matcha',label:'Matcha',rarity:'base'},{id:'🎲 Random',label:'Random',rarity:'base'},{id:'espresso',label:'Espresso',rarity:'common'},{id:'aurora_brew',label:'Aurora Brew',rarity:'legendary'}]},
    ShopModule:{getOwned:()=>({drinks:owned,activeDrink:active})},WorkshopModule:{sanitizeRecipe:v=>v?.id?v:null},
    DrinkModule:{onSessionStart(cat,id,recipe){lastDrink={cat,id,recipe};},getCurrentDrinkInfo:()=>({drinkKey:lastDrink?.id||'☕ Coffee',customRecipe:lastDrink?.recipe||null}),setPlaybackState(){},onProgressUpdate(){}},
    CafeA11y:{open(_root,{initial}={}){document.activeElement=typeof initial==='string'&&initial.startsWith('#')?get(initial.slice(1)):document.activeElement;},close(){}},
    showConfirm:async m=>{confirmations.push(m);return confirmed;},showCustomAlert:m=>alerts.push(m)});
  const code=fs.readFileSync('src/focus/script-timer.js','utf8').replace('return { init, showTimerPage','return { audit:{initConfigOverlay,initInlineTimerEdit,loadTimerData,openFocusSetup,saveRecovery,readRecovery,toggleTimer,setRemainingTime,enable(){recoveryReady=true;},state(){return {timerRunning,drinkSessionActive,sessionId,selectedGoal,pomodoroMode,totalSeconds,remainingSeconds,remainingMs,focusElapsedMs};}}, init, showTimerPage');
  vm.runInContext(code+';this.timer=TimerModule;',ctx);
  const timer=ctx.timer,a=timer.audit;a.enable();a.initConfigOverlay();a.initInlineTimerEdit();
  return {timer,a,get,storage,alerts,confirmations,document,lastDrink:()=>lastDrink,setWriter:v=>writer=v,confirm:v=>confirmed=v,advance:ms=>now+=ms,
    async duration(h,m,s){for(const [id,v] of [['segHours',h],['segMinutes',m],['segSeconds',s]]){get(id).value=String(v);await get(id).fire('input');}},
    async edit(h,m,s){for(const [id,v] of [['editHours',h],['editMinutes',m],['editSeconds',s]])get(id).value=String(v);await get('timerEditForm').fire('submit');}};
}
(async()=>{
  const quick=fixture({saved:'not JSON'});assert.deepEqual(JSON.parse(JSON.stringify(quick.a.loadTimerData())),{hours:0,minutes:25,seconds:0});
  assert.equal(quick.timer.startQuickFocus(),true);assert(!quick.get('configStep2').classList.contains('hidden'));assert.equal(quick.a.state().drinkSessionActive,false);
  await quick.duration(0,0,0);await quick.get('confirmStartBtn').fire('click');assert.equal(quick.a.state().drinkSessionActive,false);assert.match(quick.get('focusSetupStatus').textContent,/at least one second/);
  await quick.duration(0,0,15);quick.get('configDrinkSelect').value='🍵 Matcha';await quick.get('confirmStartBtn').fire('click');
  assert.equal(quick.a.state().timerRunning,false,'Open timer leaves countdown paused');assert.equal(quick.a.state().totalSeconds,15);assert.equal(quick.a.state().selectedGoal,null);assert.equal(quick.lastDrink().id,'🍵 Matcha');
  assert.equal(JSON.parse(quick.storage.get(R)).selectedGoal,null);const originalId=quick.a.state().sessionId;
  await quick.get('timerMinutes').fire('click');assert(quick.get('timerEditDialog').open);assert.equal(quick.document.activeElement,quick.get('editMinutes'));
  await quick.edit(0,1,2);assert.equal(quick.a.state().totalSeconds,62);assert.equal(quick.a.state().sessionId,originalId);assert.equal(quick.a.state().timerRunning,false);
  quick.a.toggleTimer();quick.advance(2400);await quick.get('timerSeconds').fire('keydown',{key:'Enter'});
  assert.equal(quick.a.state().timerRunning,false,'editing a running timer safely pauses');assert.equal(quick.a.state().focusElapsedMs,2400);
  await quick.edit(0,0,0);assert(quick.get('timerEditDialog').open);assert.match(quick.get('timerEditStatus').textContent,/at least one second/);
  await quick.edit(0,0,15);assert.equal(quick.a.state().remainingSeconds,15);assert.equal(quick.a.state().focusElapsedMs,2400);assert.equal(quick.a.state().sessionId,originalId);
  assert.equal(JSON.parse(quick.storage.get(R)).focusElapsedMs,2400);quick.timer.hideTimerPage();
  const preserved=quick.storage.get(R);assert(quick.timer.startQuickFocus());quick.confirm(false);await quick.get('confirmStartBtn').fire('click');assert.equal(quick.storage.get(R),preserved,'canceling new timer preserves recovery');assert.equal(quick.a.state().drinkSessionActive,false);
  assert(quick.confirmations.length);quick.confirm(true);await quick.get('confirmStartBtn').fire('click');assert.notEqual(quick.a.state().sessionId,originalId);

  const goal=fixture({goals:[{id:'ok',text:'Read notes',category:'Study',subgoals:[{id:'s1',text:'Chapter',completed:true}]},{id:'done',text:'Done',completed:true}],owned:['espresso']});
  assert.equal(goal.timer.startGoal('done'),false);assert.equal(goal.timer.startGoal('ok'),true);
  assert(!goal.get('configStep2').classList.contains('hidden'));assert.equal(goal.get('configDrinkSelect').value,'🍵 Matcha');
  assert(!goal.get('configDrinkSelect').children.some(c=>c.value==='aurora_brew'));assert(goal.get('configDrinkSelect').children.some(c=>c.value==='espresso'));
  assert.equal(goal.a.state().selectedGoal.subgoals[0].id,'s1');assert.equal(goal.a.state().selectedGoal.subgoals[0].initialDone,true);
  goal.get('configDrinkSelect').value='aurora_brew';await goal.get('confirmStartBtn').fire('click');assert.equal(goal.a.state().drinkSessionActive,false,'locked drink override rejected');
  goal.get('configDrinkSelect').value='espresso';await goal.get('confirmStartBtn').fire('click');assert.equal(goal.a.state().timerRunning,false);assert.equal(goal.lastDrink().cat,'Study');assert.equal(goal.lastDrink().id,'espresso');

  const cup=fixture();await cup.get('coffeeCup').fire('click');assert(!cup.get('configStep1').classList.contains('hidden'));assert.equal(cup.get('goalPickerList').children.length,1);assert(!cup.get('goalPickerNextBtn').disabled);
  await cup.get('goalPickerNextBtn').fire('click');assert(!cup.get('configStep2').classList.contains('hidden'));
  await cup.duration(0,8,0);await cup.get('pomoBtnPomo').fire('click');assert(cup.get('segMinutes').disabled);await cup.get('pomoBtnCustom').fire('click');assert.equal(cup.get('segMinutes').value,'08');
  await cup.get('pomoBtnPomo').fire('click');await cup.get('confirmStartBtn').fire('click');assert.equal(cup.a.state().totalSeconds,1500);assert(cup.get('editTimerBtn').hidden);
  await cup.get('timerHours').fire('click');assert.match(cup.alerts.at(-1),/fixed 25-minute/);

  const workshop=fixture();assert.equal(workshop.timer.brewRecipe({id:'recipe1',name:'Lavender Test'}),true);assert(!workshop.get('configStep2').classList.contains('hidden'));
  assert(workshop.get('configDrinkSelect').disabled);await workshop.get('confirmStartBtn').fire('click');
  assert.equal(workshop.lastDrink().recipe.id,'recipe1');assert.equal(workshop.a.state().selectedGoal,null);assert.equal(workshop.a.state().timerRunning,false);

  // Welcome is inline and optional; the explicit full tour continues to exist.
  const tourCode=fs.readFileSync('src/ui/script-tour.js','utf8');
  const tourNodes=new Map(),seen=new Map();let scheduled=0;
  for(const id of ['helpBtn','welcomeTourBtn','welcomeDismissBtn','firstVisitWelcome'])tourNodes.set(id,{hidden:true,addEventListener(k,f){this[k]=f;}});
  const tourCtx=vm.createContext({document:{getElementById:id=>tourNodes.get(id),addEventListener(){}},localStorage:{getItem:k=>seen.get(k)||null,setItem:(k,v)=>seen.set(k,v)},sessionStorage:{removeItem(){}},setTimeout:()=>scheduled++});
  vm.runInContext(tourCode+';TourModule.init();',tourCtx);assert.equal(scheduled,0,'no auto tour');assert(!tourNodes.get('firstVisitWelcome').hidden);
  tourNodes.get('welcomeDismissBtn').click();assert(tourNodes.get('firstVisitWelcome').hidden);assert.equal(seen.get('letsfocus_tour_done'),'1');
  assert.equal(typeof tourNodes.get('helpBtn').click,'function');assert.equal(typeof tourNodes.get('welcomeTourBtn').click,'function');

  // Saved goal view is a validated passive local preference; initial read is
  // not a write or a timer action. Tour previews cannot change it.
  const prefs=new Map(),classes=new Set();let canWrite=true;
  const ctrl=vm.createContext({document:{body:{classList:{contains:c=>classes.has(c)}},addEventListener(){}},localStorage:{getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)},TabGuardModule:{canWrite:()=>canWrite}});
  vm.runInContext(fs.readFileSync('src/ui/script-main-controls.js','utf8')+';this.main=MainControlsModule;',ctrl);
  assert.equal(ctrl.main.getGoalView(),'list');assert.equal(prefs.size,0);assert(ctrl.main.setGoalView('board'));assert.equal(ctrl.main.getGoalView(),'board');
  assert(!ctrl.main.setGoalView('invalid'));classes.add('tour-presenting');assert(!ctrl.main.setGoalView('focus'));classes.clear();canWrite=false;assert(!ctrl.main.setGoalView('focus'));
  prefs.set('letsfocus_goal_view_v1','broken');assert.equal(ctrl.main.getGoalView(),'list');
  const html=fs.readFileSync('index.html','utf8'),main=fs.readFileSync('src/core/script-main.js','utf8');
  assert(!html.includes('id="quickFocusBtn"'));assert(html.includes('id="viewFocusBtn"'));assert(!html.includes('quick-focus-entry'));assert(html.includes('id="configDrinkSelect"'));assert(html.includes('>Open timer</button>'));assert(html.includes('id="timerEditDialog"'));
  assert(main.includes('selectGoalView(MainControlsModule.getGoalView(),false)'));
  assert(fs.readFileSync('src/core/script-tab-guard.js','utf8').includes("'letsfocus_goal_view_v1'"));
  console.log('Focus entry: optional onboarding, no-goal/cup/goal/workshop shared setup, owned drink selection, paused Open timer, native edit and preserved elapsed/recovery, Pomodoro/daily constraints, saved view validated.');
})().catch(error=>{console.error(error);process.exitCode=1;});
