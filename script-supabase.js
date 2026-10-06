// Authentication only. Study data remains local until cloud sync is separately enabled.
const SupabaseModule = (() => {
  const projectUrl = 'https://ipntjmcqlottizmmhytr.supabase.co';
  const publicKey = 'sb_publishable_t_wM-ojZ4HE8wEL0PxWiGg_cgaEhwyp';
  let client, user = null, initialization;
  const listeners = new Set();
  const unavailable = async () => { throw new Error('Cloud saving is not enabled.'); };
  function notify(next) { user=next; for(const listener of listeners)listener(user); }
  function callbackUrl() {
    // Fixed same-page destination: never accept an arbitrary next/redirect query parameter.
    const url=new URL(location.href);url.search='';url.hash='';return url.href;
  }
  function init() {
    if(initialization)return initialization;
    initialization=(async()=>{
      if(!globalThis.supabase?.createClient)throw new Error('Sign-in could not load. Please try again.');
      // A static site cannot issue HttpOnly cookies. Use tab-lifetime storage, not persistent localStorage.
      if(!client){client=globalThis.supabase.createClient(projectUrl,publicKey,{auth:{flowType:'pkce',storage:sessionStorage,storageKey:'letsfocus-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
      client.auth.onAuthStateChange((_event,session)=>notify(session?.user||null));}
      const url=new URL(location.href),code=url.searchParams.get('code');
      const failed=url.searchParams.has('error');
      if(code||failed){
        for(const key of ['code','error','error_code','error_description'])url.searchParams.delete(key);
        history.replaceState(null,'',url.pathname+url.search+url.hash);
        if(failed)throw new Error('Google sign-in was cancelled or could not finish. You can continue as a guest.');
        const result=await client.auth.exchangeCodeForSession(code);
        if(result.error)throw new Error('Sign-in could not finish. Please start again in this tab.');
      }
      const {data,error}=await client.auth.getSession();
      if(error)throw new Error('Your session could not be restored. Please sign in again.');
      notify(data.session?.user||null);
      return user;
    })();
    initialization.catch(()=>{initialization=null;});
    return initialization;
  }
  async function signInWithGoogle(){
    await init();
    const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callbackUrl(),scopes:'openid email profile',queryParams:{prompt:'select_account'}}});
    if(error)throw new Error('Google sign-in could not start. Please try again.');
  }
  async function signOut(){await init();const {error}=await client.auth.signOut({scope:'local'});if(error)throw new Error('Could not sign out. Please try again.');notify(null);}
  return {init,signInWithGoogle,signOut,getUser:()=>user,uid:()=>user?.id||null,getClient:()=>client,
    getSession:async()=>{await init();return (await client.auth.getSession()).data.session;},
    onAuthChange(fn){listeners.add(fn);return()=>listeners.delete(fn);},scheduleSyncUp(){},
    syncAllUp:unavailable,syncAllDown:unavailable,migrateLocalData:unavailable,saveSessionNote:unavailable};
})();
