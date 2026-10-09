// Account identity is separate from this browser's study data.
const AuthModule = (() => {
  let initialized=false, notice='';
  const localKeys=['goals','categories','timerData','letsfocus_categories_v2','letsfocus_stats','letsfocus_xp','letsfocus_volumes','letsfocus_shelf','letsfocus_shop','letsfocus_beans','letsfocus_session_notes','letsfocus_cloud_recovery','letsfocus_session_recovery_v1','letsfocus_timer_sync','letsfocus_timer_cmd','letsfocus_drink_sync','letsfocus_bill_positions','letsfocus_early_shift','letsfocus_deadline_reminders','letsfocus_focus_next','letsfocus_timer_layout_v1','letsfocus_codes_redeemed','letsfocus_tour_done','letsfocus_visited','letsfocus_daily_quote'];
  function hasSession(){return typeof TimerModule!=='undefined'&&(TimerModule.hasActiveSession?.()||TimerModule.getPendingSession?.());}
  async function clearOnSignOut(confirmed){
    if(!confirmed)return false;
    if(hasSession())throw new Error('Finish or end your current saved session before clearing this browser.');
    if(!SupabaseModule.getUser())throw new Error('Sign in before using this option.');
    await SupabaseModule.signOut();
    // Never erase unrelated storage on the same origin, including other GitHub Pages apps.
    try{for(const key of localKeys)localStorage.removeItem(key);sessionStorage.removeItem('letsfocus_tour_step');}
    catch{throw new Error('Signed out, but browser data could not be fully cleared. Use your browser’s site-data settings before leaving this device.');}
    return true;
  }
  function bootApp(){if(initialized)return;initialized=true;document.dispatchEvent(new CustomEvent('letsfocus:ready'));}
  function refreshButton(){const b=document.getElementById('accountBtn');if(b){b.textContent=SupabaseModule.getUser()?'Account':'Sign in';b.title='Account options';}}
  function openAccount(){
    if(document.getElementById('accountDialog'))return;
    const previous=document.activeElement,dialog=document.createElement('dialog');
    dialog.id='accountDialog';dialog.className='account-dialog';dialog.setAttribute('aria-labelledby','accountTitle');dialog.setAttribute('aria-describedby','accountDescription');
    dialog.innerHTML='<span class="account-eyebrow">YOUR FOCUS CAFÉ</span><h2 id="accountTitle">A place for your progress</h2><p id="accountDescription"></p><p class="account-local-note">Study data stays in this browser unless you explicitly save or restore a private cloud copy. Calendar and live rooms are not connected yet. On a shared computer, use a separate browser profile to keep local study data private.</p><p class="account-status" role="status"></p><button type="button" class="account-primary"></button><button type="button" class="account-continue">Close</button>';
    const status=dialog.querySelector('.account-status'),primary=dialog.querySelector('.account-primary');
    let unmountCloud, cloudAccountId=null;
    function update(){const u=SupabaseModule.getUser();const nextId=u?.id||null;dialog.querySelector('#accountDescription').textContent=u?`Signed in as ${u.email||'your Google account'}.`:'Continue with Google, or keep studying as a guest.';primary.textContent=u?'Sign out of this tab':'Continue with Google';refreshButton();if(nextId!==cloudAccountId){unmountCloud?.();unmountCloud=null;cloudAccountId=nextId;if(u&&typeof CloudSaveModule!=='undefined')unmountCloud=CloudSaveModule.mount(dialog);}}
    const clearButton=document.createElement('button');clearButton.type='button';clearButton.className='account-continue';clearButton.textContent='Sign out and clear study data from this browser';
    const confirmation=document.createElement('div');confirmation.hidden=true;
    const warning=document.createElement('p');warning.textContent='This permanently removes this browser’s goals, notes, drinks, progress and recovery copies. Your cloud copy stays saved. Close other LetsFocus tabs and pop-out windows first so they cannot save old data again.';
    const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.className='account-primary';confirmButton.textContent='Clear browser data and sign out';
    const cancelButton=document.createElement('button');cancelButton.type='button';cancelButton.className='account-continue';cancelButton.textContent='Cancel';
    confirmation.append(warning,confirmButton,cancelButton);dialog.append(clearButton,confirmation);
    let privacyAccountId=SupabaseModule.getUser()?.id||null,confirmedAccountId=null;
    clearButton.onclick=()=>{if(hasSession()){status.textContent='Finish or end your current saved session before clearing this browser.';return;}confirmedAccountId=SupabaseModule.getUser()?.id||null;confirmation.hidden=false;confirmButton.focus();};
    cancelButton.onclick=()=>{confirmedAccountId=null;confirmation.hidden=true;clearButton.focus();};
    confirmButton.onclick=async()=>{if(!confirmedAccountId||confirmedAccountId!==SupabaseModule.getUser()?.id)return;confirmButton.disabled=true;primary.disabled=true;clearButton.disabled=true;try{if(await clearOnSignOut(true))location.reload();}catch(error){status.textContent=error.message;}finally{confirmButton.disabled=false;primary.disabled=false;clearButton.disabled=false;confirmation.hidden=true;}};
    const updatePrivacy=()=>{const nextId=SupabaseModule.getUser()?.id||null;clearButton.hidden=!nextId;if(nextId!==privacyAccountId||!nextId){confirmedAccountId=null;confirmation.hidden=true;}privacyAccountId=nextId;};
    updatePrivacy();const unsubscribePrivacy=SupabaseModule.onAuthChange(updatePrivacy);
    status.textContent=notice;update();
    const unsubscribe=SupabaseModule.onAuthChange(update);
    primary.onclick=async()=>{primary.disabled=true;status.textContent='Please wait…';try{if(SupabaseModule.getUser()){await SupabaseModule.signOut();status.textContent='Signed out. Local study data remains on this device.';}else await SupabaseModule.signInWithGoogle();}catch(error){status.textContent=error.message;}finally{primary.disabled=false;}};
    dialog.querySelector('.account-continue').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('close',()=>{unsubscribe();unsubscribePrivacy();unmountCloud?.();dialog.remove();previous?.focus();},{once:true});
    document.body.append(dialog);dialog.showModal();primary.focus();
  }
  function init(){document.getElementById('accountBtn')?.addEventListener('click',openAccount);document.getElementById('accountBtn')?.setAttribute('aria-haspopup','dialog');SupabaseModule.onAuthChange(refreshButton);refreshButton();bootApp();SupabaseModule.init().catch(error=>{notice=error.message;openAccount();});}
  return {init,bootApp,openAccount,clearOnSignOut};
})();
