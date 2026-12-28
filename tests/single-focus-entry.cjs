const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('src/ui/script-main-controls.js','utf8').replace('return {offerUndo','return {testRenderInto(value){card=value;render();},offerUndo');
function element(tag){
  return {tag,children:[],attrs:{},textContent:'',value:'',setAttribute(k,v){this.attrs[k]=v;},append(...nodes){this.children.push(...nodes);if(this.tag==='select'){const selected=this.children.find(n=>n.selected);if(selected)this.value=selected.value;}},replaceChildren(){this.children.length=0;}};
}
const calls=[],storage=new Map();let goals=[],saved=null;
const ctx=vm.createContext({document:{createElement:element,addEventListener(){},body:{classList:{contains:()=>false}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},GoalsModule:{getGoals:()=>goals},TimerModule:{getPendingSession:()=>saved,startQuickFocus:()=>calls.push('no goal'),startGoal:id=>calls.push(id),resumePendingSession:()=>calls.push('resume')}});
vm.runInContext(code+';this.main=MainControlsModule;',ctx);
const card=element('section');function render(){ctx.main.testRenderInto(card);}function row(){return card.children.find(n=>n.className==='focus-next-controls');}function start(){return row().children.find(n=>n.id==='focusSessionSetupBtn');}
render();assert.equal(row().children.length,2,'empty Focus view has guidance and a single setup action');assert.equal(start().textContent,'Set up focus');assert.equal(start().attrs['aria-controls'],'timerConfirmOverlay');start().onclick();assert.deepEqual(calls,['no goal']);
goals=[{id:'a',text:'Read',deadline:'2027-01-01'},{id:'b',text:'Write',deadline:'2027-02-01'},{id:'done',text:'Done',completed:true}];render();let select=row().children.find(n=>n.tag==='select');assert.equal(select.children.length,3);assert.equal(select.value,'a','next goal remains default');assert.equal(select.children[0].value,'');start().onclick();assert.deepEqual(calls,['no goal','a']);
select.value='';select.onchange();render();select=row().children.find(n=>n.tag==='select');assert.equal(select.value,'','explicit choice to focus without a goal survives render');start().onclick();assert.deepEqual(calls,['no goal','a','no goal']);
select.value='b';select.onchange();render();start().onclick();assert.deepEqual(calls,['no goal','a','no goal','b']);
saved={remainingMs:30000,selectedGoal:null};render();const resume=card.children.find(n=>n.className==='resume-session');assert(resume);resume.children.find(n=>n.textContent==='Resume session').onclick();assert.equal(calls.at(-1),'resume');assert(start(),'saved session does not remove setup action');
const html=fs.readFileSync('index.html','utf8');assert(!html.includes('quick-focus-entry'));assert(!html.includes('id="quickFocusBtn"'));assert.match(html,/id="viewFocusBtn"[^>]*aria-controls="focusNextCard"/);
console.log('Single Focus entry: goal-free and goal-specific setup, saved choice, recovery, and no duplicate Quick focus control passed.');
