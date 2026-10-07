// Account identity is separate from this browser's study data.
const AuthModule = (() => {
  let initialized=false, notice='';
  function bootApp(){if(initialized)return;initialized=true;document.dispatchEvent(new CustomEvent('letsfocus:ready'));}
  function refreshButton(){const b=document.getElementById('accountBtn');if(b){b.textContent=SupabaseModule.getUser()?'Account':'Sign in';b.title='Account options';}}
  function openAccount(){
    if(document.getElementById('accountDialog'))return;
    const previous=document.activeElement,dialog=document.createElement('dialog');
    dialog.id='accountDialog';dialog.className='account-dialog';dialog.setAttribute('aria-labelledby','accountTitle');dialog.setAttribute('aria-describedby','accountDescription');
    dialog.innerHTML='<span class="account-eyebrow">YOUR FOCUS CAFÉ</span><h2 id="accountTitle">A place for your progress</h2><p id="accountDescription"></p><p class="account-local-note">Study data stays in this browser unless you explicitly save or restore a private cloud copy. Calendar and live rooms are not connected yet. On a shared computer, use a separate browser profile to keep local study data private.</p><p class="account-status" role="status"></p><button type="button" class="account-primary"></button><button type="button" class="account-continue">Close</button>';
    const status=dialog.querySelector('.account-status'),primary=dialog.querySelector('.account-primary');
    let unmountCloud;
    function update(){unmountCloud?.();unmountCloud=null;const u=SupabaseModule.getUser();dialog.querySelector('#accountDescription').textContent=u?`Signed in as ${u.email||'your Google account'}.`:'Continue with Google, or keep studying as a guest.';primary.textContent=u?'Sign out of this tab':'Continue with Google';refreshButton();if(u&&typeof CloudSaveModule!=='undefined')unmountCloud=CloudSaveModule.mount(dialog);}
    status.textContent=notice;update();
    const unsubscribe=SupabaseModule.onAuthChange(update);
    primary.onclick=async()=>{primary.disabled=true;status.textContent='Please wait…';try{if(SupabaseModule.getUser()){await SupabaseModule.signOut();status.textContent='Signed out. Local study data remains on this device.';}else await SupabaseModule.signInWithGoogle();}catch(error){status.textContent=error.message;}finally{primary.disabled=false;}};
    dialog.querySelector('.account-continue').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('close',()=>{unsubscribe();unmountCloud?.();dialog.remove();previous?.focus();},{once:true});
    document.body.append(dialog);dialog.showModal();primary.focus();
  }
  function init(){document.getElementById('accountBtn')?.addEventListener('click',openAccount);document.getElementById('accountBtn')?.setAttribute('aria-haspopup','dialog');SupabaseModule.onAuthChange(refreshButton);refreshButton();bootApp();SupabaseModule.init().catch(error=>{notice=error.message;openAccount();});}
  return {init,bootApp,openAccount};
})();
