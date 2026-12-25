// Break-room scenery is a local visual preference, with no network, weather
// lookup, audio or influence over timer state / accounting.
const BreakWindowModule=(()=>{
  const KEY='letsfocus_break_window_v1';
  const choices={auto:'Auto seasonal',surprise:'Surprise me',rainy:'Rainy street',morning:'Morning garden',moonlit:'Moonlit city',snowy:'Snowy forest',christmas:'Christmas cottage'};
  const scenes=['rainy','morning','moonlit','snowy','christmas'];
  const captions={rainy:'Rain outside, warmth inside.',morning:'Soft light over the garden.',moonlit:'A quiet city after dark.',snowy:'Snow settles among the evergreens.',christmas:'A little winter cottage, lit for Christmas.'};
  const valid=value=>typeof value==='string'&&Object.hasOwn(choices,value);
  const normalize=value=>valid(value)?value:'auto';
  function read(){try{return normalize(localStorage.getItem(KEY));}catch(_){return 'auto';}}
  let preference=read();
  const mounts=new Set();
  function resolve(value=preference,date=new Date(),random=Math.random){
    if(value==='surprise')return scenes[Math.min(scenes.length-1,Math.max(0,Math.floor(random()*scenes.length)))];
    if(scenes.includes(value))return value;
    const month=date.getMonth(),day=date.getDate(),hour=date.getHours();
    if(month===11&&day>=20&&day<=26)return 'christmas';
    if(month===11||month===0||month===1)return 'snowy';
    if(hour>=19||hour<6)return 'moonlit';
    if(hour<12)return 'morning';
    return 'rainy'; // An atmospheric illustration, not a weather prediction.
  }
  function setPreference(value){
    if(!valid(value)||(typeof TabGuardModule!=='undefined'&&!TabGuardModule.canWrite()))return false;
    preference=value;let saved=true;
    try{localStorage.setItem(KEY,value);}catch(_){saved=false;}
    for(const mount of mounts)mount.refresh({storageFailed:!saved});
    return true;
  }
  function mount(host,{controlsHost=host}={}){
    if(!host||!controlsHost)return {refresh(){},destroy(){}};
    host.classList.add('break-scenic-window');
    const art=document.createElement('div');art.className='break-window-art';art.setAttribute('aria-hidden','true');
    const caption=document.createElement('p');caption.className='break-window-caption';
    host.append(art,caption);
    const controls=document.createElement('label');controls.className='break-window-control';
    const label=document.createElement('span');label.textContent='Window view';
    const select=document.createElement('select');select.setAttribute('aria-label','Break window view');
    for(const [value,name] of Object.entries(choices)){const option=document.createElement('option');option.value=value;option.textContent=name;select.append(option);}
    const status=document.createElement('small');status.textContent='Auto uses local season and time, not live weather.';
    controls.append(label,select,status);controlsHost.append(controls);
    let lastPreference=null,scene=null;
    function refresh({newBreak=false,storageFailed=false}={}){
      // Surprise is stable for this mounted break, not rerolled by timers,
      // theme changes, refresh callbacks or viewport resizing.
      if(newBreak||lastPreference!==preference||!scene){scene=resolve();lastPreference=preference;}
      select.value=preference;host.dataset.breakWindowScene=scene;caption.textContent=captions[scene];
      status.textContent=storageFailed?'View changed for this visit. Browser storage is unavailable.':'Auto uses local season and time, not live weather.';
    }
    const handle={refresh,destroy(){mounts.delete(handle);art.remove();caption.remove();controls.remove();host.classList.remove('break-scenic-window');delete host.dataset.breakWindowScene;}};
    select.addEventListener('change',()=>{if(!setPreference(select.value))refresh();});
    mounts.add(handle);refresh();return handle;
  }
  window.addEventListener('storage',event=>{if(event.key===KEY){preference=read();for(const m of mounts)m.refresh();}});
  return {resolve,normalize,setPreference,mount,getPreference:()=>preference};
})();
