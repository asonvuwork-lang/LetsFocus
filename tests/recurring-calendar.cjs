process.env.TZ='America/Edmonton';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function fixture(goal){
  let pending=false,writer=true;const storage=new Map([['goals',JSON.stringify([goal])]]);
  const ctx=vm.createContext({Date,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},document:{dispatchEvent(){},getElementById:()=>null},CustomEvent:function(){},TabGuardModule:{canWrite:()=>writer},MainControlsModule:{hasPendingUndo:()=>pending}});
  let src=fs.readFileSync('src/goals/script-goals.js','utf8').replace('return { init, renderGoals','return {audit:{checkRecurringGoals,setRecurrence,localDayKey,localWeekKey,saveData}, init, renderGoals');
  vm.runInContext(src+';this.api=GoalsModule;',ctx);return {api:ctx.api,a:ctx.api.audit,goal:()=>ctx.api.getGoals()[0],setUndo:v=>pending=v,setWriter:v=>writer=v};
}
const beforeMidnight=new Date(2026,11,23,23,59),afterMidnight=new Date(2026,11,24,0,1);
const base={id:1,text:'Study',recurring:'daily',completed:true,completionRewarded:true,subgoals:[{text:'Read',completed:true}],recurrenceCalendarVersion:2,lastResetDate:'2026-12-23',refreshedToday:false};
const d=fixture(base);
d.a.checkRecurringGoals(beforeMidnight);assert(d.goal().completed);assert.equal(d.a.localDayKey(beforeMidnight),'2026-12-23');
d.setUndo(true);assert.equal(d.a.checkRecurringGoals(afterMidnight),false);assert(d.goal().completed);
d.setUndo(false);d.a.checkRecurringGoals(afterMidnight);assert.equal(d.goal().completed,false);assert.equal(d.goal().completionRewarded,false);assert.equal(d.goal().subgoals[0].completed,false);assert(d.goal().refreshedToday);
d.goal().completed=true;d.a.saveData();d.a.checkRecurringGoals(afterMidnight);assert(d.goal().completed,'same local day must not reset again');
d.a.checkRecurringGoals(beforeMidnight);assert(d.goal().completed,'clock regression must not reset a second time');
const legacy=fixture({...base,recurrenceCalendarVersion:undefined,lastResetDate:'2026-12-24'});
legacy.a.checkRecurringGoals(beforeMidnight);assert(legacy.goal().completed,'old UTC date must not erase current local-day work');assert.equal(legacy.goal().lastResetDate,'2026-12-23');
legacy.a.checkRecurringGoals(afterMidnight);assert.equal(legacy.goal().completed,false);
const weekly=fixture({...base,recurring:'weekly',lastResetWeek:'2026-12-20'});
weekly.a.checkRecurringGoals(new Date(2026,11,26,23,59));assert(weekly.goal().completed);
weekly.a.checkRecurringGoals(new Date(2026,11,27,0,1));assert(!weekly.goal().completed);assert(weekly.goal().refreshedToday);
weekly.goal().completed=true;weekly.a.saveData();weekly.a.checkRecurringGoals(new Date(2027,0,1,12,0));assert(weekly.goal().completed,'New Year does not reset same local Sunday-based week');assert(!weekly.goal().refreshedToday,'refreshed badge expires following day');
weekly.a.checkRecurringGoals(new Date(2027,0,3,0,1));assert(!weekly.goal().completed);
const newGoal=fixture({...base,recurring:null,lastResetDate:null});newGoal.a.setRecurrence(newGoal.goal(),'daily',beforeMidnight);newGoal.a.saveData();newGoal.a.checkRecurringGoals(beforeMidnight);assert(newGoal.goal().completed,'setting recurrence initializes period without erasing work');
newGoal.setWriter(false);assert.equal(newGoal.a.checkRecurringGoals(afterMidnight),false);assert(newGoal.goal().completed);
console.log('Recurring goals: local midnight, UTC legacy migration, Sunday weekly cadence across New Year, refreshed badge and undo/writer guards passed.');
