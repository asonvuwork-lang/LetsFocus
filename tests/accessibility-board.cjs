const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

function element(tag='DIV'){
  return {tagName:tag,isConnected:true,inert:false,visible:true,tabIndex:0,attrs:{},children:[],handlers:{},value:'',disabled:false,style:{},dataset:{},
    setAttribute(k,v){this.attrs[k]=String(v);},classList:{add(){},remove(){},toggle(){},contains(){return false;}},
    addEventListener(k,fn){this.handlers[k]=fn;},append(...children){this.children.push(...children);},appendChild(el){this.children.push(el);},
    getClientRects(){return this.visible?[{}]:[];},closest(){return this.visible&&!this.inert?null:{};},
    contains(el){return this.children.includes(el);},querySelectorAll(){return this.children;},querySelector(){return this.children[0]||null;},matches(){return false;}
  };
}
// Focus is constrained at boundaries, ordinary internal Tab remains native, and Escape
// restores focus and the existing inert flags instead of losing the opener.
{
  const root=element(),opener=element('BUTTON'),before=element(),preserve=element(),a=element('BUTTON'),b=element('INPUT'),c=element('BUTTON');
  root.children=[a,b,c];preserve.inert=true;
  const document={activeElement:opener,body:{children:[before,root,preserve]},handlers:{},
    querySelector(){return null;},addEventListener(k,fn,capture){this.handlers[k+':'+!!capture]=fn;}};
  for(const el of [root,opener,a,b,c])el.focus=()=>{document.activeElement=el;};
  const context=vm.createContext({document,getComputedStyle:()=>({visibility:'visible'}),MutationObserver:class{observe(){}}});
  vm.runInContext(read('src/ui/script-accessibility.js')+';this.a11y=CafeA11y;',context);
  const api=context.a11y;
  let canceled=0;api.open(root,{label:'Test',initial:a,cancel:()=>{canceled++;api.close(root);}});
  assert.equal(document.activeElement,a);assert.equal(before.inert,true);assert.equal(root.attrs.role,'dialog');assert.equal(root.attrs['aria-modal'],'true');
  function key(key,shiftKey=false){const e={key,shiftKey,prevented:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){}};document.handlers['keydown:true'](e);return e;}
  assert(!key('Tab').prevented,'normal tab may advance inside the modal');
  document.activeElement=c;assert(key('Tab').prevented);assert.equal(document.activeElement,a);
  assert(key('Tab',true).prevented);assert.equal(document.activeElement,c);
  const nested=element(),nestedButton=element('BUTTON');nested.children=[nestedButton];nested.focus=()=>{document.activeElement=nested;};nestedButton.focus=()=>{document.activeElement=nestedButton;};document.body.children.push(nested);
  api.open(nested,{label:'Nested',initial:nestedButton,cancel:()=>api.close(nested)});
  assert.equal(root.inert,true);assert.equal(document.activeElement,nestedButton);
  assert(key('Escape').prevented);assert.equal(root.inert,false);assert.equal(document.activeElement,c);assert(before.inert);
  assert(key('Escape').prevented);assert.equal(canceled,1);assert.equal(document.activeElement,opener);assert.equal(before.inert,false);assert.equal(preserve.inert,true);
}

// All viewport widths share native number fields; segment handling never intercepts Tab.
{
  const html=read('index.html');
  for(const id of ['segHours','segMinutes','segSeconds'])assert(new RegExp(`<input[^>]*id="${id}"[^>]*type="number"[^>]*inputmode="numeric"`).test(html),id);
  const nodes=new Map();for(const id of ['segHours','segMinutes','segSeconds','goalPickerList','goalPickerNextBtn','selectedGoalPreview'])nodes.set(id,element());
  const document={getElementById:id=>nodes.get(id),createElement:tag=>element(tag.toUpperCase()),querySelectorAll:()=>nodes.get('goalPickerList').children};
  const context=vm.createContext({document,localStorage:{getItem:()=>null},GoalsModule:{getGoals:()=>[{id:1,text:'Read chapter',subgoals:[]},{id:2,text:'Finished',completed:true,subgoals:[]}]},console});
  let source=read('src/focus/script-timer.js').replace('return { init, showTimerPage','return { audit:{initSegmentedInput,populateGoalPicker,segState}, init, showTimerPage');
  vm.runInContext(source+';this.timer=TimerModule;',context);const a=context.timer.audit;a.initSegmentedInput();
  const hours=nodes.get('segHours'),seconds=nodes.get('segSeconds');
  hours.value='50';hours.handlers.input();assert.equal(a.segState.hours,23);hours.handlers.blur();assert.equal(hours.value,'23');
  seconds.value='-4';seconds.handlers.input();assert.equal(a.segState.seconds,0);
  for(const node of [hours,seconds]){let prevented=false;node.handlers.keydown({key:'Tab',preventDefault(){prevented=true;}});assert(!prevented);}
  a.populateGoalPicker();const choices=nodes.get('goalPickerList').children;assert.equal(choices.length,2,'quick focus and unfinished goal only');const goal=choices[1];
  assert.equal(goal.tagName,'BUTTON');assert.equal(goal.attrs['aria-pressed'],'false');assert(nodes.get('goalPickerNextBtn').disabled);
  goal.handlers.click();assert.equal(goal.attrs['aria-pressed'],'true');assert(!nodes.get('goalPickerNextBtn').disabled);
}
// Canonical completion API makes board completion persistent, undoable and rewards only once.
{
  let action,rewards=0,stats=0;
  const storage=new Map([['goals',JSON.stringify([{id:'g1',text:'Read',completed:false,subgoals:[{id:'s1',text:'Chapter',completed:false}]}])]]);
  const context=vm.createContext({Date,CustomEvent:function(){},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{getElementById:()=>null,querySelector:()=>null,dispatchEvent(){}},MainControlsModule:{commitUndo(){if(action){const old=action;action=null;old.commit?.();}},offerUndo(msg,undo,commit){action={undo,commit};}},XPModule:{getOverdueStreak:()=>0,onGoalComplete:()=>rewards++},StatsModule:{recordGoalComplete:()=>stats++}});
  vm.runInContext(read('src/goals/script-goals.js')+';this.goals=GoalsModule;',context);
  const goals=context.goals;
  assert(goals.setGoalCompleted('g1',true));assert(JSON.parse(storage.get('goals'))[0].completed);assert.equal(rewards,0);assert(action);
  action.undo();action=null;assert(!JSON.parse(storage.get('goals'))[0].completed);
  assert(goals.setGoalCompleted('g1',true));context.MainControlsModule.commitUndo();assert.equal(rewards,1);assert.equal(stats,1);
  assert(goals.setGoalCompleted('g1',false));context.MainControlsModule.commitUndo();
  assert(goals.setGoalCompleted('g1',true));context.MainControlsModule.commitUndo();assert.equal(rewards,1);
  assert(!goals.setGoalCompleted('missing',true));assert(!goals.setGoalCompleted('g1',true));
}
// Board restoration clamps wide-screen coordinates without overwriting them,
// distributes colliding notes to different cells and supports the view-only Clear Done.
{
  const storage=new Map([['letsfocus_bill_positions',JSON.stringify({g1:{x:800,y:40},g2:{x:800,y:40}})]]);
  const nodes=new Map(), board=element(),button=element('BUTTON');board.clientWidth=220;
  board.replaceChildren=()=>{board.children=[];};nodes.set('billBoard',board);nodes.set('billBoardClearBtn',button);
  const goals=[{id:'g1',text:'Read',completed:false},{id:'g2',text:'Write',completed:true}];
  const context=vm.createContext({console,Date,Math,document:{getElementById:id=>nodes.get(id),createElement:tag=>element(tag.toUpperCase()),activeElement:null},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},GoalsModule:{getGoals:()=>goals}});
  let source=read('src/cafe/script-drink.js');const end=source.lastIndexOf('  return {');source=source.slice(0,end)+'globalThis.audit={clampBillPosition,boardPosition,renderBillBoard,clearDoneBills};\n'+source.slice(end);
  vm.runInContext(source,context);const a=context.audit;
  assert.equal(a.clampBillPosition({x:800,y:0},220).x,120);
  const first=a.boardPosition({x:800,y:40},220,[]),second=a.boardPosition({x:800,y:40},220,[first]);assert(first.x!==second.x||first.y!==second.y);
  a.renderBillBoard();assert.equal(board.children.length,2);assert(board.children.every(el=>el.tagName==='BUTTON'&&el.attrs['aria-label']));assert.equal(JSON.parse(storage.get('letsfocus_bill_positions')).g1.x,800);
  a.clearDoneBills();assert.equal(board.children.length,1);assert.equal(button.textContent,'Show Done');assert.equal(goals.length,2);assert.equal(goals[1].completed,true);
  a.clearDoneBills();assert.equal(board.children.length,2);assert.equal(button.textContent,'Clear Done');
}
console.log('Accessibility + board: focus modal boundaries, native duration input, keyboard goal selection, persistent canonical completion, single rewards/undo, clamped positions and reversible completed-note visibility passed.');
