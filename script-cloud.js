// Explicit private backups. No automatic upload or account-to-account merge.
const CloudSaveModule = (() => {
  const types={goals:'array',letsfocus_categories_v2:'array',letsfocus_stats:'object',letsfocus_xp:'object',letsfocus_volumes:'object',letsfocus_shelf:'array',letsfocus_shop:'object',letsfocus_beans:'number',letsfocus_session_notes:'array'};
  const recoveryKey='letsfocus_cloud_recovery';
  let generation=0,busy=false;
  function validate(payload){
    if(!payload||payload.version!==1||!payload.data||Array.isArray(payload.data)||typeof payload.data!=='object')throw new Error('This save has an unsupported format.');
    if(new TextEncoder().encode(JSON.stringify(payload)).length>1500000)throw new Error('This save is too large. Use a local backup instead.');
    for(const [key,value] of Object.entries(payload.data)){
      if(!Object.hasOwn(types,key))throw new Error('This save contains unsupported data.');
      if(value===null)continue;
      if(typeof value!=='string')throw new Error('This save contains invalid data.');
      const parsed=JSON.parse(value),type=types[key];
      if((type==='array'&&!Array.isArray(parsed))||(type==='object'&&(!parsed||typeof parsed!=='object'||Array.isArray(parsed)))||(type==='number'&&(!Number.isFinite(parsed)||parsed<0)))throw new Error('This save contains invalid data.');
    }
    if(Object.keys(payload.data).length!==Object.keys(types).length)throw new Error('This save is incomplete.');
    return payload;
  }
  function capture(){const data={};for(const key of Object.keys(types))data[key]=localStorage.getItem(key);return validate({version:1,data});}
  function apply(payload){validate(payload);const previous=capture();localStorage.setItem(recoveryKey,JSON.stringify(previous));try{for(const [key,value] of Object.entries(payload.data)){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}}catch(error){for(const [key,value] of Object.entries(previous.data)){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}throw new Error('Restore failed. Your previous data was retained.');}}
  function assertCurrent(id,stamp){if(SupabaseModule.uid()!==id||generation!==stamp)throw new Error('Your account changed. Reopen Account to continue.');}
  function mount(parent){
    const section=document.createElement('section');section.className='cloud-save-controls';
    section.innerHTML='<h3>Private cloud save</h3><p>Save goals, categories, study totals, XP, drinks, beans, session notes, and volume settings to this account. Saves are manual; active timers and panel layouts stay on this device.</p><p class="cloud-status" role="status">Check for a saved copy before choosing what to keep.</p><button type="button" data-cloud="check">Check cloud save</button><button type="button" data-cloud="save" disabled>Save this browser to cloud</button><button type="button" data-cloud="restore" disabled>Restore cloud save</button><button type="button" data-cloud="undo">Recover previous browser copy</button>';
    parent.append(section);const status=section.querySelector('.cloud-status'),buttons=[...section.querySelectorAll('button')];let remote,checked=false;
    const id=SupabaseModule.uid(),stamp=generation;
    function enable(){buttons.forEach(b=>b.disabled=busy);buttons[1].disabled=busy||!checked;buttons[2].disabled=busy||!checked||!remote;buttons[3].disabled=busy||!localStorage.getItem(recoveryKey);}
    let cancelConfirmation;
    function confirmAction(message){return new Promise(resolve=>{const box=document.createElement('div');box.className='cloud-confirm';const text=document.createElement('p');text.textContent=message;const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='Confirm';no.textContent='Cancel';const finish=value=>{box.remove();cancelConfirmation=null;resolve(value);};yes.onclick=()=>finish(true);no.onclick=()=>finish(false);cancelConfirmation=()=>finish(false);box.append(text,yes,no);section.append(box);no.focus();});}
    async function run(action){if(busy)return;busy=true;enable();try{assertCurrent(id,stamp);await action();}catch(error){status.textContent=error.message;checked=false;}finally{busy=false;if(section.isConnected)enable();}}
    buttons[0].onclick=()=>run(async()=>{const {data,error}=await SupabaseModule.getClient().from('cloud_saves').select('revision,payload,updated_at').eq('user_id',id).maybeSingle();assertCurrent(id,stamp);if(error)throw new Error('Could not read your cloud save. Check your connection and try again.');remote=data;checked=true;status.textContent=data?`Cloud copy saved ${new Date(data.updated_at).toLocaleString()}. Choose which copy to keep.`:'No cloud copy yet. Your browser data has not been uploaded.';});
    buttons[1].onclick=()=>run(async()=>{if(!await confirmAction('Upload this browser’s study data to your signed-in account? This replaces your previous cloud copy. Other accounts cannot read it.'))return;assertCurrent(id,stamp);const payload=capture();const {data,error}=await SupabaseModule.getClient().rpc('save_private_cloud',{expected_revision:remote?.revision||0,new_payload:payload});assertCurrent(id,stamp);if(error)throw new Error('Save failed or another device saved first. Check the cloud copy again before retrying.');if(!data?.[0])throw new Error('The save could not be confirmed. Check the cloud copy.');remote={...data[0],payload};status.textContent='Saved to your account. Later changes need another save.';});
    async function restore(payload){if(typeof TimerModule!=='undefined'&&TimerModule.getPendingSession())throw new Error('Finish or discard your saved focus session before restoring.');if(!await confirmAction('Replace this browser’s study data? A recovery copy will be kept on this device. Close other LetsFocus tabs first.'))return;assertCurrent(id,stamp);apply(payload);location.reload();}
    buttons[2].onclick=()=>run(()=>restore(remote.payload));buttons[3].onclick=()=>run(()=>restore(JSON.parse(localStorage.getItem(recoveryKey))));enable();
    return ()=>{cancelConfirmation?.();section.remove();};
  }
  if(typeof SupabaseModule!=='undefined'){let lastId=null;SupabaseModule.onAuthChange(user=>{const next=user?.id||null;if(next!==lastId){generation++;lastId=next;}});}
  return {mount,capture,validate,apply};
})();
