// External popup controller: compatible with script-src self.
(function () {
"use strict";
const SYNC_KEY = 'letsfocus_timer_sync';
const CMD_KEY = 'letsfocus_timer_cmd';
const DRINK_SYNC_KEY = 'letsfocus_drink_sync';
const audios = {};
const initial = JSON.parse(document.getElementById("poInitialState").textContent);
const popupLinkId=initial.state.popupLinkId;
let sessionId=initial.state.sessionId;
let poRunning=!!initial.state.running;
let poBrewing=initial.state.brewing!==false;
let poRemaining=initial.state.remaining;
let poTotal=initial.state.total;
let poDrinkPct=initial.drinkPct;
let poLastDrinkPct=poDrinkPct;
let poDrinkVisual=initial.drinkVisual;
let connected=initial.state.active===true&&typeof popupLinkId==='string'&&typeof sessionId==='string';
let detached=false, stale=false, seq=0, pending=null, lastSync=Date.now();
const ACK_TIMEOUT=6000, LIVE_TIMEOUT=12000;
const statusEl=document.getElementById('poSyncStatus');
const startBtn=document.getElementById('poStartBtn');
const resetBtn=document.getElementById('poResetBtn');
const buildPoCupSVG=TimerModule.renderPopOutCup;

function pad(n){return String(n).padStart(2,'0');}
function available(){return connected&&!detached&&!stale&&!pending;}
function syncDrinkPlayback(){
  const cupEl=document.getElementById('poDrinkCup');
  if(cupEl)cupEl.dataset.running=String(available()&&poRunning&&poBrewing);
  const running=connected&&!detached&&!stale&&poRunning;
  startBtn.textContent=running?'⏸ Pause':'▶ Start';
  startBtn.classList.toggle('pause',running);
  startBtn.disabled=!available()||(!poRunning&&poRemaining<=0);
  resetBtn.disabled=!available();
}
function setStatus(value){if(statusEl.textContent!==value)statusEl.textContent=value;}
function stopSounds(){
  for(const audio of Object.values(audios))audio.pause();
  document.querySelectorAll('.po-sound-btn').forEach(btn=>{btn.classList.remove('active');btn.setAttribute('aria-pressed','false');});
}
function disconnect(message,permanent=false){
  connected=false;stale=false;pending=null;poRunning=false;
  if(permanent)detached=true;
  stopSounds();setStatus(message);syncDrinkPlayback();
}
function openerAlive(){
  try{return !!window.opener&&!window.opener.closed;}catch(_){return false;}
}
function updateDrinkCup(pct){
  const cupEl=document.getElementById('poDrinkCup');
  const labelEl=document.getElementById('poDrinkLabel');
  if(cupEl&&pct!==poLastDrinkPct)cupEl.innerHTML=buildPoCupSVG(poDrinkVisual,pct);
  poLastDrinkPct=pct;
  syncDrinkPlayback();
  if(labelEl)labelEl.textContent=poDrinkVisual
    ?(poDrinkVisual.label+(poDrinkVisual.tier==='mastercraft'?' 👑':poDrinkVisual.tier==='signature'?' ✦':''))
    :'No drink yet — start a session';
}
function updateDisplay(rem){
  const h=Math.floor(rem/3600),m=Math.floor((rem%3600)/60),s=rem%60;
  document.getElementById('poDisplay').textContent=pad(h)+':'+pad(m)+':'+pad(s);
  const pct=poTotal>0?Math.max(0,Math.min(100,(poTotal-rem)/poTotal*100)):0;
  document.getElementById('poProgressFill').style.width=pct+'%';
  document.getElementById('poPct').textContent=Math.round(pct)+'%';
  updateDrinkCup(poDrinkPct);
}
function loadDrinkVisual(){
  try{poDrinkVisual=JSON.parse(localStorage.getItem(DRINK_SYNC_KEY));poLastDrinkPct=-1;}catch(_){}
}
function applySync(data){
  if(detached||!data)return;
  if(data.popupLinkId!==popupLinkId){
    // A newly opened main document owns this site's timer; the old popup
    // must not attach itself to that unrelated session.
    disconnect('Main timer changed. Reopen Pop Out from LetsFocus.',true);return;
  }
  if(!Number.isFinite(data.remaining)||data.remaining<0||
     !Number.isFinite(data.total)||data.total<0||typeof data.sessionId!=='string')return;
  const newSession=sessionId!==data.sessionId||!connected;
  sessionId=data.sessionId;lastSync=Date.now();stale=false;
  poRemaining=Math.floor(data.remaining);poTotal=data.total;
  poBrewing=data.brewing!==false;
  if(Number.isFinite(data.drinkPct))poDrinkPct=data.drinkPct;
  if(data.active!==true||data.action==='hide'||data.action==='complete'){
    disconnect('No active focus session. Return to the main window.');
    updateDisplay(poRemaining);return;
  }
  connected=true;poRunning=!!data.running;
  if(newSession)loadDrinkVisual();
  let refused=false;
  if(pending&&data.popupAck===pending.seq){refused=data.popupAccepted!==true;pending=null;}
  updateDisplay(poRemaining);
  setStatus(pending?'Waiting for the main timer…':refused?'The main timer could not apply that action. Try again.':'Synced with main window');
}

window.addEventListener('storage',e=>{
  if(detached)return;
  if(e.key===DRINK_SYNC_KEY){
    if(!connected)return;
    try{poDrinkVisual=JSON.parse(e.newValue);poLastDrinkPct=-1;updateDrinkCup(poDrinkPct);}catch(_){}
    return;
  }
  if(e.key!==SYNC_KEY)return;
  if(!e.newValue){disconnect('Main timer unavailable. Reopen Pop Out from LetsFocus.',true);return;}
  if(!openerAlive()){disconnect('Main window closed. Reopen Pop Out from LetsFocus.',true);return;}
  try{applySync(JSON.parse(e.newValue));}catch(_){}
});
window.addEventListener('message',e=>{
  if(e.source===window.opener&&e.data?.type==='letsfocus-popup-unavailable'&&e.data.popupLinkId===popupLinkId)
    disconnect('Main timer unavailable. Reopen Pop Out from LetsFocus.',true);
});

// The main document is the only clock. Never decrement here or predict
// start/pause/reset before a main-window acknowledgment. Monitor the link
// quietly, even when the timer is paused, without touching time/progress.
function checkConnection(){
  if(detached)return;
  if(!openerAlive()){disconnect('Main window closed. Reopen Pop Out from LetsFocus.',true);return;}
  const now=Date.now();
  if(pending&&now-pending.sentAt>=ACK_TIMEOUT){
    pending=null;stale=true;setStatus('No reply from main timer. Return to the main window.');syncDrinkPlayback();
  }else if(connected&&poRunning&&!stale&&now-lastSync>=LIVE_TIMEOUT){
    stale=true;setStatus('Waiting for a fresh timer update from the main window.');syncDrinkPlayback();
  }
}
function sendCmd(cmd){
  checkConnection();
  if(!available())return;
  pending={seq:++seq,sentAt:Date.now()};
  setStatus('Waiting for the main timer…');syncDrinkPlayback();
  try{localStorage.setItem(CMD_KEY,JSON.stringify({cmd,seq,popupLinkId,sessionId,ts:Date.now()}));}
  catch(_){disconnect('Browser sync unavailable. Reopen Pop Out from LetsFocus.',true);}
}
startBtn.addEventListener('click',()=>{
  if(!poRunning&&poRemaining<=0)return;
  sendCmd(poRunning?'pause':'start');
});
resetBtn.addEventListener('click',()=>sendCmd('reset'));

document.getElementById('poExpand').addEventListener('click', () => { window.resizeTo(520, 720); });

// Sounds
document.querySelectorAll('.po-sound-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const sound = btn.dataset.sound, url = btn.dataset.url;
    if (!audios[sound]) { audios[sound] = new Audio(url); audios[sound].loop = true; }
    if (!audios[sound].paused) { audios[sound].pause(); btn.classList.remove('active'); }
    else { audios[sound].play(); btn.classList.add('active'); }
  });
});
document.querySelectorAll('.po-vol-slider').forEach(slider => {
  slider.addEventListener('input', (e) => {
    const sound = e.target.dataset.sound;
    if (audios[sound]) audios[sound].volume = e.target.value / 100;
    const vols = JSON.parse(localStorage.getItem('letsfocus_volumes') || '{}');
    vols[sound] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    localStorage.setItem('letsfocus_volumes', JSON.stringify(vols));
  });
});

// The initial markup carries the main timer's snapshot. A detached window
// must not offer controls even if that snapshot was running.
if(!connected||!openerAlive())disconnect('Main timer unavailable. Reopen Pop Out from LetsFocus.',true);
else setStatus('Synced with main window');
updateDisplay(poRemaining);
const watch=setInterval(checkConnection,1000);
window.addEventListener('beforeunload',()=>{clearInterval(watch);stopSounds();});

// White noise collapsible toggle (collapsed by default)
document.getElementById('poSoundsToggle').addEventListener('click', () => {
  const body = document.getElementById('poSoundsBody');
  const arrow = document.getElementById('poSoundsArrow');
  const isOpen = body.classList.toggle('expanded');
  arrow.classList.toggle('open', isOpen);
});

})();
