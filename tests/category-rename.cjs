const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const CAT='letsfocus_categories_v2',GOALS='goals',KEY='letsfocus_pending_category_rename_v1',SHIFT='letsfocus_early_shift';
const original={id:'study',name:'Study',color:'#5a8a6a',drink:'🍵 Matcha'};
const other={id:'work',name:'Work',color:'#6b4423',drink:'☕ Coffee'};
const inputGoals=[{id:1,text:'Read',category:'Study',completed:true,completionRewarded:true,subgoals:[{id:2,text:'Pages',category:'study',completed:true},{id:3,text:'Other',category:'Personal'}],deadline:'2027-01-10'},{id:4,text:'Other',category:'Work',completed:false},{id:5,text:'None',category:null}];
const source=fs.readFileSync('src/goals/script-categories.js','utf8').replace('return { init, getAll,','return { saveExistingCategory, init, getAll,');
function harness(seed){
 const data=seed||new Map([[GOALS,JSON.stringify(inputGoals)],[SHIFT,JSON.stringify({enabled:true,categories:['Study','Work'],days:1})],['letsfocus_xp',JSON.stringify({categoryCount:{Study:7}})],['letsfocus_shelf',JSON.stringify([{category:'Study'}])]]);
 let writer=true,fail=null,active=false,undo=false,manual=false,pending=false;const blocked=[],events=[],sync=[];
 const storage={getItem:key=>data.get(key)??null,setItem(key,value){if(fail===key)throw Error('quota');data.set(key,String(value));},removeItem(key){if(fail==='remove:'+key)throw Error('quota');data.delete(key);}};
 const env=vm.createContext({localStorage:storage,TabGuardModule:{canWrite:()=>writer,block:m=>{blocked.push(m);writer=false;}},GoalsModule:{canMutate:()=>writer,hasUncommittedGoalReward:()=>manual,onCategoryRenamed:(...args)=>sync.push(args)},CompletionJournalModule:{hasPending:()=>pending},MainControlsModule:{hasPendingUndo:()=>undo},TimerModule:{hasActiveSession:()=>active},document:{dispatchEvent:e=>events.push(e.detail.key)},CustomEvent:class{constructor(_,o){Object.assign(this,o);}}});
 vm.runInContext(source+';this.api=CategoriesModule;',env);
 const rename=(name='Research',existing=original)=>env.api.saveExistingCategory(existing,{name,color:'#123456'});
 return {data,api:env.api,rename,blocked,events,sync,fail:key=>fail=key,writer:v=>writer=v,active:v=>active=v,undo:v=>undo=v,manual:v=>manual=v,pending:v=>pending=v};
}
function verify(h,name='Research'){
 const g=JSON.parse(h.data.get(GOALS));assert.equal(g[0].category,name);assert.equal(g[0].subgoals[0].category,name);
 assert.deepEqual(g[0].subgoals[1],inputGoals[0].subgoals[1]);assert.deepEqual(g.slice(1),inputGoals.slice(1));
 assert.equal(g[0].completionRewarded,true);assert.equal(g[0].deadline,'2027-01-10');
 assert.equal(JSON.parse(h.data.get(CAT)).find(c=>c.id==='study').name,name);
 assert.equal(JSON.parse(h.data.get(SHIFT)).categories[0],name);
 assert.equal(h.data.get('letsfocus_xp'),'{"categoryCount":{"Study":7}}');assert.equal(h.data.get('letsfocus_shelf'),'[{"category":"Study"}]');
 assert(!h.data.has(KEY));
}
{
 const h=harness();h.rename();verify(h);assert.deepEqual(h.sync,[['Study','Research']]);assert.deepEqual(h.events,[GOALS,CAT]);
 assert.equal(h.api.getDrink('Research'),'🍵 Matcha');assert.equal(h.api.getColor('Research'),'#123456');
}
{
 const h=harness();h.rename('STUDY');verify(h,'STUDY');
}
for(const key of [KEY,GOALS,SHIFT,CAT,'remove:'+KEY]){
 const h=harness();h.fail(key);assert.throws(()=>h.rename(),/quota/);
 if(key===KEY){assert(!h.data.has(KEY));assert.equal(h.data.get(GOALS),JSON.stringify(inputGoals));assert.equal(h.blocked.length,0);continue;}
 assert(h.data.has(KEY));assert.equal(h.blocked.length,1);assert.throws(()=>h.api.replayRename(),/Editing access/);
 const reload=harness(h.data);reload.api.replayRename();verify(reload);assert.equal(reload.api.replayRename(),null);
}
{
 const h=harness();h.data.set(CAT,JSON.stringify([original,other]));h.data.set(GOALS,JSON.stringify([...inputGoals,{id:88,text:'Added elsewhere',category:'Work'}]));
 const stale={...original,color:'#deadbe'};assert.throws(()=>h.rename('Research',stale),/changed/);assert(!h.data.has(KEY));
 assert.throws(()=>h.rename('WORK'),/already in use/);assert(!h.data.has(KEY));
 h.rename();assert.equal(JSON.parse(h.data.get(GOALS)).at(-1).text,'Added elsewhere');
}
{
 const h=harness();h.data.set(CAT,JSON.stringify([original,other,{id:'dup',name:'study',color:'#123456'}]));
 assert.throws(()=>h.rename(),/ambiguous/);assert.equal(h.data.get(GOALS),JSON.stringify(inputGoals));assert(!h.data.has(KEY));
}
{
 const h=harness();h.fail(GOALS);assert.throws(()=>h.rename(),/quota/);
 h.data.set(CAT,JSON.stringify([{...original,name:'Changed'},other]));
 const next=harness(h.data);assert.throws(()=>next.api.replayRename(),/changed/);
 assert.equal(next.data.get(GOALS),JSON.stringify(inputGoals));assert(next.data.has(KEY));
}
for(const condition of ['active','undo','manual','pending']){
 const h=harness();h[condition](true);assert.throws(()=>h.rename(),/pending goal action/);assert(!h.data.has(KEY));
}
{
 const h=harness();h.writer(false);assert.throws(()=>h.rename(),/Editing access/);assert(!h.data.has(KEY));
}
const main=fs.readFileSync('src/core/script-main.js','utf8');
assert(main.indexOf('recoveredGoalRewards=GoalsModule.resumePendingGoalRewards()')<main.indexOf('CategoriesModule.replayRename()'));
assert(main.indexOf('CategoriesModule.replayRename()')<main.indexOf("new Event('letsfocus:interactive')"));
console.log('Category rename: defaults, case change, nested associations, live deadline filter, unchanged history, intent/data failure recovery, duplicate/stale identity, writer/pending work guards passed.');
