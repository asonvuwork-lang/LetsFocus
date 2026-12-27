// Explicit private backups. No automatic upload or account-to-account merge.
const CloudSaveModule = (() => {
  const types={goals:'array',letsfocus_categories_v2:'array',letsfocus_stats:'object',letsfocus_xp:'object',letsfocus_volumes:'object',letsfocus_shelf:'array',letsfocus_shop:'object',letsfocus_beans:'number',letsfocus_session_notes:'array'};
  const recoveryKey='letsfocus_cloud_recovery';
  const legacyCodesKey='letsfocus_codes_redeemed';
  const pendingRecoveryKey='letsfocus_restore_pending_v1';
  const quarantinePrefix='letsfocus_invalid_recovery';
  const archivePrefix='letsfocus_recovery_archive';
  let generation=0,busy=false;
  const maxBytes=1500000;
  function invalid(){throw new Error('This save contains invalid data.');}
  function object(value){return !!value&&typeof value==='object'&&!Array.isArray(value);}
  function number(value){return typeof value==='number'&&Number.isFinite(value);}
  function bounded(value){
    // Inspect before stringify so hostile nesting cannot exhaust the call stack.
    const queue=[[value,0]],seen=new Set();let count=0;
    while(queue.length){const [item,depth]=queue.pop();if(++count>100000||depth>24)invalid();
      if(item===null||typeof item==='string'||typeof item==='boolean')continue;
      if(typeof item==='number'){if(!Number.isFinite(item))invalid();continue;}
      if(typeof item!=='object'||seen.has(item))invalid();seen.add(item);
      for(const [key,child] of Object.entries(item)){if(['__proto__','constructor','prototype'].includes(key))invalid();queue.push([child,depth+1]);}
    }
    if(new TextEncoder().encode(JSON.stringify(value)).length>maxBytes)throw new Error('This save is too large. Use a local backup instead.');
  }
  function fields(value,rules){if(!object(value))invalid();for(const [key,test] of Object.entries(rules))if(Object.hasOwn(value,key)&&value[key]!==null&&!test(value[key]))invalid();}
  const string=v=>typeof v==='string',bool=v=>typeof v==='boolean';
  const identifier=v=>string(v)||number(v),strings=v=>Array.isArray(v)&&v.every(string);
  function records(value,check){if(!Array.isArray(value))invalid();value.forEach(item=>{if(!object(item))invalid();check(item);});}
  function numericMap(value){return object(value)&&Object.values(value).every(number);}
  function goal(value){if(!object(value)||!string(value.text))invalid();fields(value,{id:identifier,text:string,category:string,completed:bool,completionRewarded:bool,deadline:string,priority:string,recurring:string,lastResetDate:string,lastResetWeek:string,lastRefreshedDate:string,refreshedToday:bool,recurrenceCalendarVersion:number,pendingGoalRewardId:string,pendingGoalRewardAt:number,_lastTimerCompletionId:string});if(Object.hasOwn(value,'subgoals')&&value.subgoals!==null)records(value.subgoals,goal);}
  function workshopRecipe(value){
    if(!object(value))invalid();
    const choices={cup:['glass','mug','stem'],base:['coffee','matcha','milk','berry'],flavor:['vanilla','caramel','rose','cocoa'],cream:['none','foam','whipped'],topping:['none','pearls','petals','cocoa']};
    if(!string(value.id)||!/^recipe_[a-zA-Z0-9_-]{1,80}$/.test(value.id)||!string(value.name)||!value.name.trim()||value.name.length>40)invalid();
    for(const [key,options] of Object.entries(choices))if(!options.includes(value[key]))invalid();
    if(typeof value.favorite!=='boolean'||!number(value.createdAt)||value.createdAt<0)invalid();
    // Optional for older recipes; supplied customization must be safe to render in SVG.
    for(const key of ['color','accentColor'])if(Object.hasOwn(value,key)&&value[key]!==null&&(!string(value[key])||!/^#[0-9a-f]{6}$/i.test(value[key])))invalid();
    for(const [key,options] of Object.entries({effect:['marble','bubbles','shimmer','still'],motion:['gentle','lively','off']}))if(Object.hasOwn(value,key)&&!options.includes(value[key]))invalid();
  }
  function workshop(value){
    if(!object(value)||value.version!==1||!Array.isArray(value.recipes)||value.recipes.length>40)invalid();
    value.recipes.forEach(workshopRecipe);
    if(new Set(value.recipes.map(r=>r.id)).size!==value.recipes.length)invalid();
    if(value.selectedRecipeId!=null&&(!string(value.selectedRecipeId)||!value.recipes.some(r=>r.id===value.selectedRecipeId)))invalid();
  }
  function validateValue(key,value){
    bounded(value);const type=types[key];
    if((type==='array'&&!Array.isArray(value))||(type==='object'&&!object(value))||(type==='number'&&(!number(value)||value<0)))invalid();
    if(key==='goals')records(value,goal);
    if(key==='letsfocus_categories_v2')records(value,item=>{if(!string(item.name))invalid();fields(item,{id:identifier,name:string,color:string,drink:string,stage:string});});
    if(key==='letsfocus_shelf')records(value,item=>{fields(item,{drinkKey:string,drinkType:string,liquidColor:string,tier:string,sessionSeconds:number,goalName:string,category:string,timestamp:number,sessionId:string});if(item.customRecipe!=null)workshopRecipe(item.customRecipe);});
    if(key==='letsfocus_session_notes')records(value,item=>fields(item,{text:string,date:string}));
    if(key==='letsfocus_volumes'&&!Object.values(value).every(v=>(number(v)||(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))))&&Number(v)>=0&&Number(v)<=100))invalid();
    if(key==='letsfocus_stats'){
      fields(value,{totalSeconds:number,sessionsCompleted:number,goalsCompleted:number,streak:number,lastSessionDate:string,daily:numericMap,_lastCompletionId:string});
      if(value.bestSession!=null)fields(value.bestSession,{seconds:number,goal:string,date:string});
    }
    if(key==='letsfocus_xp'){
      fields(value,{totalXP:number,totalFocusSeconds:number,sessionsCompleted:number,goalsCompleted:number,earlyBirdSessions:number,nightSessions:number,pomoCycles:number,overdueStreak:number,lateGoalsCompleted:number,studyGoalsDone:number,categoryMasterCount:number,onTimeGoals:number,fullSubgoalGoals:number,weeklyGoalDays:number,goalsToday:number,todayEarlySession:bool,todayEveningSession:bool,allDayAchiever:bool,comebackKid:bool,dailyXP:numericMap,categoryCount:numericMap,unlockedAchievements:strings,goalDays:v=>object(v)&&Object.values(v).every(bool),_lastCompletionId:string,_lastCompletionBeanDelta:v=>number(v)&&v>=0,_lastCompletionOldXP:number,_lastCompletionAchievements:string});
      if(value.xpLog!=null)records(value.xpLog,item=>fields(item,{amount:number,reason:string,date:string}));
      for(const [field,item] of Object.entries(value))if(!['dailyXP','categoryCount','unlockedAchievements','goalDays','xpLog'].includes(field)&&item!==null&&typeof item==='object')invalid();
    }
    if(key==='letsfocus_shop'){
      fields(value,{owned_drinks:strings,owned_equipment:strings,redeemed_codes:strings,code_drinks:strings,_lastCompletionId:string,active_drink:string,slots_date:string,bean_balance:v=>number(v)&&v>=0});
      if(Object.hasOwn(value,'bean_balance')&&(!number(value.bean_balance)||value.bean_balance<0))invalid();
      for(const field of ['code_drinks','redeemed_codes'])if(Object.hasOwn(value,field)&&!strings(value[field]))invalid();
      if(Object.hasOwn(value,'daily_orders')){
        if(typeof DailyOrdersModule==='undefined')invalid();
        DailyOrdersModule.assertState(value.daily_orders,Array.isArray(value.owned_drinks)?value.owned_drinks:[]);
        if(!number(value.bean_balance)||value.bean_balance<0)invalid();
      }
      if(Object.hasOwn(value,'_lastCompletionOrderBonus')&&(!Number.isInteger(value._lastCompletionOrderBonus)||value._lastCompletionOrderBonus<0||value._lastCompletionOrderBonus>15))invalid();
      if(value.workshop!=null)workshop(value.workshop);
      if(value.rollHistory!=null)records(value.rollHistory,item=>fields(item,{id:string,name:string,rarity:string,emoji:string,isNew:bool,ts:number}));
      if(value.slots!=null)records(value.slots,item=>fields(item,{id:string,type:string,owned:bool,discount:number,comboId:string,comboBonus:number}));
    }
  }
  function validate(payload){
    bounded(payload);
    if(!payload||payload.version!==1||!object(payload.data))throw new Error('This save has an unsupported format.');
    for(const [key,value] of Object.entries(payload.data)){
      if(!Object.hasOwn(types,key))throw new Error('This save contains unsupported data.');
      if(value===null)continue;
      if(typeof value!=='string')invalid();
      validateValue(key,JSON.parse(value));
    }
    if(Object.keys(payload.data).length!==Object.keys(types).length)throw new Error('This save is incomplete.');
    const shop=JSON.parse(payload.data.letsfocus_shop);
    if(shop?.daily_orders&&JSON.parse(payload.data.letsfocus_beans)!==shop.bean_balance)throw new Error('This save has mismatched order and bean balances.');

    return payload;
  }
  // Keep literal browser bytes for rollback, including malformed JSON. Never
  // require the currently damaged data to pass validation before repairing it.
  function rawSnapshot(){
    const data={};for(const key of Object.keys(types))data[key]=localStorage.getItem(key);
    const snapshot={version:1,data};
    const legacyCodesRaw=localStorage.getItem(legacyCodesKey);
    // Preserve literal legacy bytes in raw diagnostics/quarantine, not as a
    // second authoritative portable backup field.
    if(legacyCodesRaw!==null)snapshot.legacyCodesRaw=legacyCodesRaw;
    return snapshot;
  }
  function legacyCodes(raw){
    if(raw==null)return null;
    try{
      const codes=JSON.parse(raw);
      if(!Array.isArray(codes))return null;
      return [...new Set(codes.filter(string).map(code=>code.replace(/\s+/g,'').toLowerCase()).filter(Boolean))];
    }catch(_){return null;}
  }
  function canonicalSnapshot(payload,foldCodes=true){
    const result={version:1,data:{...payload.data}};
    try {
      let shop=JSON.parse(result.data.letsfocus_shop);
      if(number(shop?.bean_balance)&&shop.bean_balance>=0)result.data.letsfocus_beans=JSON.stringify(shop.bean_balance);
      if(foldCodes&&(shop===null||object(shop))&&!Object.hasOwn(shop||{},'redeemed_codes')){
        const codes=legacyCodes(payload.legacyCodesRaw);
        if(codes!==null){shop=shop||{};shop.redeemed_codes=codes;result.data.letsfocus_shop=JSON.stringify(shop);}
      }
    } catch (_) {}
    return result;
  }
  function capture(){return validate(canonicalSnapshot(rawSnapshot()));}
  function invalidKeys(){
    const snapshot=canonicalSnapshot(rawSnapshot());
    return Object.keys(types).filter(key=>{
      const raw=snapshot.data[key];
      if(raw===null)return false;
      try{validateValue(key,JSON.parse(raw));return false;}catch(_){return true;}
    });
  }
  // Portable backups retain the original separate beans field. If a new shop
  // record has an atomic wallet balance, align it with the explicit backup value.
  function normalizeWallet(payload){
    const result={version:1,data:{...payload.data}};
    const shop=JSON.parse(result.data.letsfocus_shop);
    if(object(shop)&&Object.hasOwn(shop,'bean_balance')){
      shop.bean_balance=JSON.parse(result.data.letsfocus_beans)??0;
      result.data.letsfocus_shop=JSON.stringify(shop);
    }
    return result;
  }
  function normalizeRedemptions(payload,providedKeys,legacyPresent){
    if(!providedKeys.includes('letsfocus_shop'))return payload;
    const result={version:1,data:{...payload.data}};
    const shop=JSON.parse(result.data.letsfocus_shop);
    // Explicitly replacing the shop with a pre-redemption backup must not
    // resurrect redemption markers from the destination browser's old mirror.
    if(object(shop)&&!Object.hasOwn(shop,'redeemed_codes')){
      shop.redeemed_codes=[];result.data.letsfocus_shop=JSON.stringify(shop);
    }else if(shop===null&&legacyPresent)result.data.letsfocus_shop=JSON.stringify({redeemed_codes:[]});
    return result;
  }
  function mirrorRestoredCodes(target,providedKeys){
    if(!providedKeys.includes('letsfocus_shop'))return;
    try{
      const shop=JSON.parse(target.data.letsfocus_shop);
      if(!Array.isArray(shop?.redeemed_codes))return;
      const previous=localStorage.getItem(legacyCodesKey);
      if(previous!==null&&legacyCodes(previous)===null)return; // retain unreadable raw legacy bytes
      if(previous!==null||shop.redeemed_codes.length)localStorage.setItem(legacyCodesKey,JSON.stringify(shop.redeemed_codes));
    }catch(_){} // Canonical rewards and markers remain saved even if the mirror cannot be updated.
  }
  function restoreBytes(snapshot){
    for(const [key,value] of Object.entries(snapshot.data)){
      if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    }
  }
  function rollback(snapshot){
    for(const [key,value] of Object.entries(snapshot.data)){
      try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(_){}
    }
    try{return Object.entries(snapshot.data).every(([key,value])=>localStorage.getItem(key)===value);}catch(_){return false;}
  }
  function preserveRaw(prefix,raw){
    let key=prefix,index=0;
    while(localStorage.getItem(key)!==null){
      if(localStorage.getItem(key)===raw)return key;
      key=prefix+'_'+Date.now()+'_'+(++index);
    }
    localStorage.setItem(key,raw);return key;
  }
  function quarantine(snapshot){
    try{return preserveRaw(quarantinePrefix,JSON.stringify(snapshot));}
    catch(_){throw new Error('Could not preserve the damaged browser data. Download raw recovery data and free browser storage before trying again.');}
  }
  function finalizePendingRecovery(){
    const pending=localStorage.getItem(pendingRecoveryKey);
    if(pending===null)return;
    try{
      let valid=true;try{validate(JSON.parse(pending));}catch(_){valid=false;}
      if(valid){
        const prior=localStorage.getItem(recoveryKey);
        if(prior!==null&&prior!==pending)preserveRaw(archivePrefix,prior);
        // Promote the recovered bytes, not a capture of the possibly damaged live state.
        localStorage.setItem(recoveryKey,pending);
      }else preserveRaw(quarantinePrefix,pending);
      localStorage.removeItem(pendingRecoveryKey);
    }catch(_){throw new Error('Browser data was restored, but the recovery copy could not be finalized. Free storage and recover again before continuing.');}
  }
  function readRecovery(){
    let found=false;
    for(const key of [pendingRecoveryKey,recoveryKey]){
      const raw=localStorage.getItem(key);if(raw===null)continue;found=true;
      try{return validate(JSON.parse(raw));}catch(_){}
    }
    throw new Error(found?'The previous browser copy is damaged. Import a valid backup instead.':'No previous browser copy is available yet.');
  }
  function requiresRecovery(){return localStorage.getItem(pendingRecoveryKey)!==null;}
  function hasRecoveryCopy(){
    try{readRecovery();return true;}catch(_){return false;}
  }
  function rawRecoveryArchive(){
    const saved={};
    for(const key of [pendingRecoveryKey,recoveryKey,quarantinePrefix,archivePrefix,'letsfocus_pending_completion_v1','letsfocus_pending_category_rename_v1','letsfocus_session_recovery_v1','letsfocus_codes_redeemed']){
      const value=localStorage.getItem(key);if(value!==null)saved[key]=value;
    }
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(quarantinePrefix+'_')||key?.startsWith(archivePrefix+'_'))saved[key]=localStorage.getItem(key);
    }
    return {version:1,current:rawSnapshot(),recovery:saved};
  }
  function isUsablePending(raw){
    if(raw===null)return false;
    try{validate(JSON.parse(raw));return true;}catch(_){return false;}
  }
  function interruptedRepairKeys(raw){
    if(raw===null||isUsablePending(raw))return [];
    try{
      const marker=JSON.parse(raw);
      if(marker.rawRecovery===true&&Array.isArray(marker.repairKeys)&&marker.repairKeys.every(key=>Object.hasOwn(types,key)))return marker.repairKeys;
    }catch(_){}
    // Unknown older/damaged markers require a complete repair, not a partial import.
    return Object.keys(types);
  }
  function restore(payload,keepRecovery,providedKeys=Object.keys(types)){
    const validated=validate(payload);
    const previous=rawSnapshot(),pending=localStorage.getItem(pendingRecoveryKey);
    const target=validate(normalizeRedemptions(normalizeWallet(validated),providedKeys,previous.legacyCodesRaw!==undefined));
    const pendingUsable=isUsablePending(pending),rawPending=pending!==null&&!pendingUsable;
    if(!keepRecovery&&pendingUsable)throw new Error('A previous restore did not finish. Recover the previous browser copy before importing another backup.');
    if(!keepRecovery&&rawPending&&interruptedRepairKeys(pending).some(key=>!providedKeys.includes(key)))throw new Error('This backup does not replace all data affected by the interrupted restore. Choose the complete backup used earlier or recover the previous browser copy.');
    let validPrevious=null;
    // Structurally valid values may still be previous partial writes; do not
    // promote them into a good recovery copy while a raw marker is unresolved.
    if(!rawPending)try{validPrevious=validate(canonicalSnapshot(previous));}catch(_){}
    const promote=!keepRecovery&&!!validPrevious;
    let newMarker=false;
    if(promote){
      localStorage.setItem(pendingRecoveryKey,JSON.stringify(validPrevious));newMarker=true;
    }else if(!pendingUsable){
      // Even malformed current data (and recover-previous retries) needs a
      // durable pre-mutation marker. Otherwise failed rollback could leave a
      // syntactically valid mixture of old/new keys that boots as healthy.
      const quarantineKey=quarantine(previous);
      const repairKeys=[...new Set([...interruptedRepairKeys(pending),...Object.keys(types).filter(key=>previous.data[key]!==target.data[key])])];
      localStorage.setItem(pendingRecoveryKey,JSON.stringify({version:1,rawRecovery:true,quarantineKey,repairKeys}));
      newMarker=pending===null;
    }else if(!validPrevious){
      quarantine(previous);
    }
    try{
      restoreBytes(target);
      if(promote)localStorage.setItem(recoveryKey,JSON.stringify(validPrevious));
    }catch(error){
      const restored=rollback(previous);
      // An earlier interrupted transaction remains unresolved, even if this
      // attempt returned exactly to its pre-attempt (potentially mixed) state.
      if(restored&&newMarker)try{localStorage.removeItem(pendingRecoveryKey);}catch(_){}
      throw new Error(restored?'Restore failed. Your previous data was retained.':'Restore failed. Recovery data is saved on this device. Free storage and use Recover previous browser copy or download raw recovery data.');
    }
    if(promote)try{localStorage.removeItem(pendingRecoveryKey);}catch(_){}
    else finalizePendingRecovery();
    mirrorRestoredCodes(target,providedKeys);
  }
  function apply(payload){restore(payload,false);}
  function recoverPrevious(){restore(readRecovery(),true);}
  function importBackupText(text){
    if(typeof text!=='string'||new TextEncoder().encode(text).length>maxBytes)throw new Error('This backup is too large.');
    const backup=JSON.parse(text);bounded(backup);if(!object(backup))invalid();
    const names={goals:'goals',categories:'letsfocus_categories_v2',stats:'letsfocus_stats',xp:'letsfocus_xp',volumes:'letsfocus_volumes',shop:'letsfocus_shop',shelf:'letsfocus_shelf',beans:'letsfocus_beans',notes:'letsfocus_session_notes'};
    const next=canonicalSnapshot(rawSnapshot(),false),providedKeys=[];
    for(const [name,key] of Object.entries(names))if(Object.hasOwn(backup,name)){validateValue(key,backup[name]);next.data[key]=JSON.stringify(backup[name]);providedKeys.push(key);}
    if(!providedKeys.length)throw new Error('This file contains no supported backup data.');
    // Orders and the beans they awarded must roll back/restore together. An
    // old partial shop-only or beans-only import cannot split this wallet.
    const shopProvided=providedKeys.includes('letsfocus_shop'),beansProvided=providedKeys.includes('letsfocus_beans');
    let previousHasOrders=false;try{previousHasOrders=!!JSON.parse(localStorage.getItem('letsfocus_shop'))?.daily_orders;}catch(_){}
    let targetHasOrders=false;try{targetHasOrders=!!JSON.parse(next.data.letsfocus_shop)?.daily_orders;}catch(_){}
    if((previousHasOrders||targetHasOrders)&&shopProvided!==beansProvided)throw new Error('Import both shop and beans together to keep customer order rewards consistent.');
    if(shopProvided&&beansProvided&&targetHasOrders&&backup.shop.bean_balance!==backup.beans)throw new Error('This backup has mismatched order and bean balances.');

    // Partial old backups retain all untouched fields; refuse to silently discard
    // a damaged field that the selected backup does not actually replace.
    const remaining=Object.keys(types).filter(key=>{
      if(next.data[key]===null)return false;
      try{validateValue(key,JSON.parse(next.data[key]));return false;}catch(_){return true;}
    });
    if(remaining.length)throw new Error('This backup does not replace all damaged data. Choose a complete backup or recover the previous browser copy.');
    restore(next,false,providedKeys);
  }
  function assertCurrent(id,stamp){if(SupabaseModule.uid()!==id||generation!==stamp)throw new Error('Your account changed. Reopen Account to continue.');}
  function mount(parent){
    const section=document.createElement('section');section.className='cloud-save-controls';
    section.innerHTML='<h3>Private cloud save</h3><p>Save goals, categories, study totals, XP, drinks, Workshop recipes and favorites, beans, session notes, and volume settings to this account. Saves are manual; active timers and panel layouts stay on this device.</p><p class="cloud-status" role="status">Check for a saved copy before choosing what to keep.</p><button type="button" data-cloud="check">Check cloud save</button><button type="button" data-cloud="save" disabled>Save this browser to cloud</button><button type="button" data-cloud="restore" disabled>Restore cloud save</button><button type="button" data-cloud="undo">Recover previous browser copy</button>';
    parent.append(section);const status=section.querySelector('.cloud-status'),buttons=[...section.querySelectorAll('button')];let remote,checked=false;
    const id=SupabaseModule.uid(),stamp=generation;
    function enable(){buttons.forEach(b=>b.disabled=busy);buttons[1].disabled=busy||!checked;buttons[2].disabled=busy||!checked||!remote;buttons[3].disabled=busy||!hasRecoveryCopy();}
    let cancelConfirmation;
    function confirmAction(message){return new Promise(resolve=>{const box=document.createElement('div');box.className='cloud-confirm';const text=document.createElement('p');text.textContent=message;const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='Confirm';no.textContent='Cancel';const finish=value=>{box.remove();cancelConfirmation=null;resolve(value);};yes.onclick=()=>finish(true);no.onclick=()=>finish(false);cancelConfirmation=()=>finish(false);box.append(text,yes,no);section.append(box);no.focus();});}
    async function run(action){if(busy)return;busy=true;enable();try{assertCurrent(id,stamp);await action();}catch(error){status.textContent=error.message;checked=false;}finally{busy=false;if(section.isConnected)enable();}}
    buttons[0].onclick=()=>run(async()=>{const {data,error}=await SupabaseModule.getClient().from('cloud_saves').select('revision,payload,updated_at').eq('user_id',id).maybeSingle();assertCurrent(id,stamp);if(error)throw new Error('Could not read your cloud save. Check your connection and try again.');remote=data;checked=true;status.textContent=data?`Cloud copy saved ${new Date(data.updated_at).toLocaleString()}. Choose which copy to keep.`:'No cloud copy yet. Your browser data has not been uploaded.';});
    buttons[1].onclick=()=>run(async()=>{if(!await confirmAction('Upload this browser’s study data to your signed-in account? This replaces your previous cloud copy. Other accounts cannot read it.'))return;assertCurrent(id,stamp);const payload=capture();const {data,error}=await SupabaseModule.getClient().rpc('save_private_cloud',{expected_revision:remote?.revision||0,new_payload:payload});assertCurrent(id,stamp);if(error)throw new Error(error.message==='Please wait five seconds between cloud saves'?'Please wait five seconds before saving again, then check the cloud copy.':'Save failed or another device saved first. Check the cloud copy again before retrying.');if(!data?.[0])throw new Error('The save could not be confirmed. Check the cloud copy.');remote={...data[0],payload};status.textContent='Saved to your account. Later changes need another save.';});
    async function restore(payload){if(typeof TimerModule!=='undefined'&&TimerModule.getPendingSession())throw new Error('Finish or discard your saved focus session before restoring.');if(!await confirmAction('Replace this browser’s study data? A recovery copy will be kept on this device. Close other LetsFocus tabs first.'))return;assertCurrent(id,stamp);apply(payload);location.reload();}
    buttons[2].onclick=()=>run(()=>restore(remote.payload));buttons[3].onclick=()=>run(async()=>{if(typeof TimerModule!=='undefined'&&TimerModule.getPendingSession())throw new Error('Finish or discard your saved focus session before restoring.');if(!await confirmAction('Recover the previous browser copy? The saved recovery snapshot is kept. Close other LetsFocus tabs first.'))return;assertCurrent(id,stamp);recoverPrevious();location.reload();});enable();
    return ()=>{cancelConfirmation?.();section.remove();};
  }
  if(typeof SupabaseModule!=='undefined'){let lastId=null;SupabaseModule.onAuthChange(user=>{const next=user?.id||null;if(next!==lastId){generation++;lastId=next;}});}
  return {mount,capture,validate,apply,importBackupText,invalidKeys,hasRecoveryCopy,recoverPrevious,rawRecoveryArchive,requiresRecovery};
})();
