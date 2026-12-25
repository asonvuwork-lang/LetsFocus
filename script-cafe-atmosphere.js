// A device-local view of the café. Never changes timer, recipe, audio or reward data.
const CafeAtmosphereModule = (() => {
  const KEY='letsfocus_cafe_atmosphere_v1';
  const descriptions=Object.freeze({
    classic:'Original walnut and warm honey light.',
    rainy:'Rain-streaked windows over a quiet street.',
    morning:'Soft sunlight and a green garden beyond the glass.',
    midnight:'Moonlight and distant city lights.',
    snowy:'Frosted windows and snow-covered evergreens.'
  });
  const valid=value=>typeof value==='string'&&Object.hasOwn(descriptions,value);
  const normalize=value=>valid(value)?value:'classic';
  let preference='classic',status='';
  function read(){try{return normalize(localStorage.getItem(KEY));}catch{return 'classic';}}
  function paint(){
    document.documentElement.dataset.cafeAtmosphere=preference;
    document.querySelectorAll('[data-cafe-atmosphere-select]').forEach(el=>{el.value=preference;});
    document.querySelectorAll('[data-cafe-atmosphere-description]').forEach(el=>{el.textContent=descriptions[preference]+' Visual only — your sound mix stays as it is.';});
    document.querySelectorAll('[data-cafe-atmosphere-status]').forEach(el=>{el.textContent=status;});
  }
  function setPreference(next){
    if(!valid(next)||document.getElementById('sessionMenuDialog')?.hasAttribute('data-tour-preview')||
       (typeof TabGuardModule!=='undefined'&&!TabGuardModule.canWrite())){paint();return false;}
    if(next===preference){paint();return true;}
    preference=next;status='';
    try{localStorage.setItem(KEY,next);}catch{status='Atmosphere changed for this visit. Browser storage is unavailable.';}
    paint();return true;
  }
  function init(){
    document.querySelectorAll('[data-cafe-atmosphere-select]').forEach(el=>{
      if(el.dataset.cafeAtmosphereBound)return;
      el.dataset.cafeAtmosphereBound='true';
      el.addEventListener('change',()=>setPreference(el.value));
    });
    paint();
  }
  function sync(){preference=read();status='';paint();}
  preference=read();paint(); // Parser-blocking head script; correct first paint without writes.
  window.addEventListener('storage',e=>{if(e.key===KEY)sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
  document.addEventListener('letsfocus:ready',init);
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,setPreference,getPreference:()=>preference,init};
})();
