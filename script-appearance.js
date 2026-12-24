// Device-local visual preference; never included with study rewards or backups.
const AppearanceModule = (() => {
  const KEY='letsfocus_appearance_v1';
  const modes=['system','light','dark'];
  const normalize=value=>modes.includes(value)?value:'system';
  const media=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
  let preference='system',status='';
  const resolve=()=>preference==='system'?(media?.matches?'dark':'light'):preference;
  function read(){try{return normalize(localStorage.getItem(KEY));}catch{return 'system';}}
  function paint(){
    document.documentElement.dataset.appearance=resolve();
    document.documentElement.dataset.appearancePreference=preference;
    document.querySelectorAll('[data-appearance-select]').forEach(el=>{el.value=preference;});
    document.querySelectorAll('[data-appearance-status]').forEach(el=>{el.textContent=status;});
  }
  function setPreference(next){
    if(!modes.includes(next))return false;
    if(typeof TabGuardModule!=='undefined'&&!TabGuardModule.canWrite()){paint();return false;}
    preference=next;status='';
    try{localStorage.setItem(KEY,next);}catch{status='Appearance changed for this visit. Browser storage is unavailable.';}
    paint();return true;
  }
  function init(){
    document.querySelectorAll('[data-appearance-select]').forEach(el=>{
      if(el.dataset.appearanceBound)return;
      el.dataset.appearanceBound='true';
      el.addEventListener('change',()=>setPreference(el.value));
    });
    paint();
  }
  function sync(){preference=read();status='';paint();}
  preference=read();paint(); // parser-blocking head script: correct first paint, no writes.
  const mediaChanged=()=>{if(preference==='system')paint();};
  if(media?.addEventListener)media.addEventListener('change',mediaChanged);
  else media?.addListener?.(mediaChanged);
  window.addEventListener('storage',e=>{if(e.key===KEY)sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  document.addEventListener('letsfocus:ready',init);
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,setPreference,resolve,getPreference:()=>preference,init};
})();
