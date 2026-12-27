// A completed timer is a durable local transaction, never a set of best-effort UI callbacks.
// One pending entry is protected by the main-tab writer guard, and each storage record
// carries its own idempotence marker. A retry can only finish, not duplicate, the same event.
const CompletionJournalModule = (() => {
  const KEY='letsfocus_pending_completion_v1',SESSION_KEY='letsfocus_session_recovery_v1';
  function canWrite(){return typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();}
  function requireWriter(){if(!canWrite())throw Error('Editing access was lost. Reload to save your focus progress.');}
  function newId(){return 'session_'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2));}
  const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const text=value=>typeof value==='string';
  function validate(entry){
    if(!object(entry)||entry.version!==1||!/^session_[\w-]{1,128}$/.test(entry.id||'')||
       !Number.isInteger(entry.focusedSeconds)||entry.focusedSeconds<0||entry.focusedSeconds>86400||
       typeof entry.isFullPomodoro!=='boolean'||!Number.isFinite(entry.completedAt)||entry.completedAt<0||
       !Number.isInteger(entry.hour)||entry.hour<0||entry.hour>23||!text(entry.goalName)||
       (entry.category!==null&&!text(entry.category)))throw Error('The saved completion data cannot be read.');
    if(entry.dailyOrderDay!=null||entry.dailyOrderEndedAt!=null){
      if(typeof DailyOrdersModule==='undefined'||!DailyOrdersModule.validDay(entry.dailyOrderDay)||
         !Number.isFinite(entry.dailyOrderEndedAt)||entry.dailyOrderEndedAt<=0||entry.dailyOrderEndedAt>entry.completedAt||
         entry.focusedSeconds<=0||entry.goal?.mode==='manual')throw Error('The saved customer order date cannot be read.');
      const dayTime=Date.parse(entry.dailyOrderDay+'T00:00:00Z'),utcDay=Math.floor(entry.dailyOrderEndedAt/86400000)*86400000;
      if(Math.abs(dayTime-utcDay)>86400000)throw Error('The saved customer order date cannot be matched.');
    }
    if(entry.goal!==null){
      const goal=entry.goal;
      if(!object(goal)||!text(goal.expected)||typeof goal.award!=='boolean'||typeof goal.isLate!=='boolean'||
         !Array.isArray(goal.doneStates)||!goal.doneStates.every(v=>typeof v==='boolean')||!object(goal.rewardGoal))throw Error('The saved completion goal cannot be read.');
      const expected=JSON.parse(goal.expected),reward=goal.rewardGoal;
      const subs=expected?.subgoals||[];
      const manual=goal.mode==='manual',partial=goal.mode==='partial';
      if(!object(expected)||(!manual&&expected.completed)||(manual&&(!expected.completed||expected.pendingGoalRewardId!==entry.id||expected.pendingGoalRewardAt!==entry.completedAt||entry.focusedSeconds!==0||entry.cup!==null||entry.isFullPomodoro||!goal.award))||!text(expected.text)||!Array.isArray(subs)||
         (goal.mode!==undefined&&!manual&&!partial)||(partial&&(!goal.doneStates.length||goal.doneStates.every(Boolean)))||goal.award!==(partial?false:!expected.completionRewarded)||goal.doneStates.length!==subs.length||
         reward.text!==expected.text||reward.category!==(expected.category||null)||reward.deadline!==(expected.deadline||null)||
         !Array.isArray(reward.subgoals)||reward.subgoals.length!==subs.length||
         reward.subgoals.some((sub,i)=>!object(sub)||sub.text!==subs[i].text||sub.completed!==goal.doneStates[i]))throw Error('The saved completion goal no longer matches its original snapshot.');
    }
    if(entry.cup!==null){
      const cup=entry.cup;
      if(!object(cup)||!text(cup.drinkKey)||!text(cup.drinkType)||!text(cup.liquidColor)||!text(cup.tier)||
         cup.sessionSeconds!==entry.focusedSeconds||cup.timestamp!==entry.completedAt||cup.goalName!==entry.goalName||cup.category!==entry.category||
         (cup.customRecipe!=null&&(typeof WorkshopModule==='undefined'||!WorkshopModule.sanitizeRecipe(cup.customRecipe))))throw Error('The saved drink snapshot cannot be read.');
    }
    if(JSON.stringify(entry).length>1500000)throw Error('The completion data is too large to save.');
    return entry;
  }
  function hasPending(){try{return localStorage.getItem(KEY)!==null;}catch(_){return true;}}
  function read(){const raw=localStorage.getItem(KEY);return raw===null?null:validate(JSON.parse(raw));}
  function begin(entry){
    requireWriter();
    const pending=read();
    if(pending){if(pending.id!==entry.id)throw Error('Another focus completion must be saved first.');return pending;}
    validate(entry);assertRecoveryOwnership(entry);GoalsModule.validateTimerGoal(entry);
    localStorage.setItem(KEY,JSON.stringify(entry)); // No award before this succeeds.
    return entry;
  }
  function assertRecoveryOwnership(entry){
    // Manual goal rewards may be committed while an unrelated, paused focus
    // timer remains saved. They never consume timer recovery.
    if(entry.goal?.mode==='manual')return false;
    const raw=localStorage.getItem(SESSION_KEY);
    if(raw!==null){
      let saved;try{saved=JSON.parse(raw);}catch(_){throw Error('The saved focus recovery could not be matched. Download pending details and reload before awarding this completion.');}
      if(saved?.sessionId&&saved.sessionId!==entry.id)throw Error('Another saved focus session exists. No new completion rewards were applied; keep both records and reload.');
    }
    return raw!==null;
  }
  function clearConsumedRecovery(entry){
    if(assertRecoveryOwnership(entry)){
      localStorage.removeItem(SESSION_KEY);
      if(localStorage.getItem(SESSION_KEY)!==null)throw Error('Could not clear the consumed focus recovery.');
    }
  }
  function applyPending(){
    requireWriter();const entry=read();if(!entry)return null;
    assertRecoveryOwnership(entry);GoalsModule.validateTimerGoal(entry);
    const stats=StatsModule.applyCompletionOnce(entry);requireWriter();
    const xp=XPModule.applyCompletionOnce(entry,stats);requireWriter();
    const orderBonus=entry.focusedSeconds>0||entry.goal?.award?(ShopModule.creditCompletionOnce(entry.id,xp.beanDelta,entry)||0):0;
    requireWriter();DrinkShelfModule.addCompletionCupOnce(entry);
    requireWriter();GoalsModule.applyTimerGoalOnce(entry);
    requireWriter();clearConsumedRecovery(entry);
    localStorage.removeItem(KEY);
    if(localStorage.getItem(KEY)!==null)throw Error('Could not finalize the saved completion.');
    return {entry,...xp,orderBonus,beanDelta:xp.beanDelta+orderBonus};
  }
  function present(result){
    if(!result||!canWrite())return;
    // Presentation is not part of the transaction. Failure to animate or render
    // never retries an already durable reward.
    try{document.dispatchEvent(new CustomEvent('letsfocus:datasave',{detail:{key:'letsfocus_stats'}}));StatsModule.renderStats();}catch(_){}
    try{XPModule.presentCompletion(result);}catch(_){}
    try{ShopModule.updateBeanDisplay();}catch(_){}
    try{DrinkShelfModule.presentCompletion();}catch(_){}
  }
  let dialog=null;
  function closeBlocked(){
    if(!dialog)return;const current=dialog;dialog=null;
    document.removeEventListener?.('letsfocus:writerlost',closeBlocked);
    if(current.open)current.close();current.remove();
  }
  function showBlocked(message,retry,draft){
    if(!canWrite())return;
    closeBlocked();dialog=document.createElement('dialog');dialog.id='completionPendingDialog';dialog.className='main-action-dialog';
    dialog.setAttribute('aria-labelledby','completionPendingTitle');
    const heading=document.createElement('h2');heading.id='completionPendingTitle';heading.textContent='Your focus progress is waiting to be saved';
    const detail=document.createElement('p');detail.setAttribute('role','status');detail.textContent=message;
    const note=document.createElement('p');note.textContent='Free browser storage if needed, then retry. Do not reset your timer, import a backup or clear this site while saving is pending.';
    const retryButton=document.createElement('button');retryButton.type='button';retryButton.textContent='Retry saving';
    retryButton.onclick=()=>{if(!canWrite())return;closeBlocked();retry();};
    const download=document.createElement('button');download.type='button';download.textContent='Download pending details';
    download.onclick=()=>{try{
      const raw=localStorage.getItem(KEY)||JSON.stringify(draft||{});
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const link=document.createElement('a');
      link.href=url;link.download='letsfocus-pending-completion.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(_){detail.textContent='Could not download pending details. Keep this tab open and check browser storage.';}};
    dialog.append(heading,detail,note,retryButton,download);
    dialog.addEventListener('cancel',event=>event.preventDefault());
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    document.addEventListener('letsfocus:writerlost',closeBlocked,{once:true});
    document.body.append(dialog);dialog.showModal();retryButton.focus();
  }
  return { newId, hasPending, read, begin, applyPending, present, showBlocked };
})();
