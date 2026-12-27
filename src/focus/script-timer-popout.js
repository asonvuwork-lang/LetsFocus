// External popup controller: compatible with script-src self.
(function () {
"use strict";
const SYNC_KEY = 'letsfocus_timer_sync';
const CMD_KEY = 'letsfocus_timer_cmd';
const DRINK_SYNC_KEY = 'letsfocus_drink_sync';
const audios = {};
const initial = JSON.parse(document.getElementById("poInitialState").textContent);
let poRunning = initial.state.running;
let poBrewing = initial.state.brewing !== false;
let poRemaining = initial.state.remaining;
let poTotal = initial.state.total;
let poDrinkPct = initial.drinkPct;
let poLastDrinkPct = poDrinkPct;
let poInterval = null;
let poDrinkVisual = initial.drinkVisual;

const buildPoCupSVG = TimerModule.renderPopOutCup;

function pad(n) { return String(n).padStart(2,'0'); }
function syncDrinkPlayback() {
  const cupEl = document.getElementById('poDrinkCup');
  if (cupEl) cupEl.dataset.running = String(poRunning && poBrewing);
  const btn = document.getElementById('poStartBtn');
  if (btn) {
    btn.textContent = poRunning ? '⏸ Pause' : '▶ Start';
    btn.classList.toggle('pause', poRunning);
  }
}
function updateDrinkCup(pct) {
  const cupEl = document.getElementById('poDrinkCup');
  const labelEl = document.getElementById('poDrinkLabel');
  if (cupEl && pct !== poLastDrinkPct) cupEl.innerHTML = buildPoCupSVG(poDrinkVisual, pct);
  poLastDrinkPct = pct;
  syncDrinkPlayback();
  if (labelEl) labelEl.textContent = poDrinkVisual
    ? (poDrinkVisual.label + (poDrinkVisual.tier === 'mastercraft' ? ' 👑' : poDrinkVisual.tier === 'signature' ? ' ✦' : ''))
    : 'No drink yet — start a session';
}
function updateDisplay(rem) {
  const h = Math.floor(rem/3600), m = Math.floor((rem%3600)/60), s = rem%60;
  document.getElementById('poDisplay').textContent = pad(h)+':'+pad(m)+':'+pad(s);
  const pct = poTotal > 0 ? (poTotal - rem) / poTotal * 100 : 0;
  document.getElementById('poProgressFill').style.width = pct + '%';
  document.getElementById('poPct').textContent = Math.round(pct) + '%';
  updateDrinkCup(poDrinkPct);
}

// Listen for main window sync
window.addEventListener('storage', (e) => {
  if (e.key === DRINK_SYNC_KEY) {
    try {
      poDrinkVisual = JSON.parse(e.newValue);
      poLastDrinkPct = -1;
      const pct = poTotal > 0 ? (poTotal - poRemaining) / poTotal * 100 : 0;
      updateDrinkCup(poDrinkPct);
    } catch(err) {}
    return;
  }
  if (e.key !== SYNC_KEY) return;
  try {
    const data = JSON.parse(e.newValue);
    poRemaining = data.remaining;
    poTotal = data.total;
    poBrewing = data.brewing !== false;
    if (Number.isFinite(data.drinkPct)) poDrinkPct = data.drinkPct;
    if (data.running !== poRunning) {
      poRunning = data.running;
      const btn = document.getElementById('poStartBtn');
      if (poRunning) { btn.textContent = '⏸ Pause'; btn.classList.add('pause'); startLocalTick(); }
      else { btn.textContent = '▶ Start'; btn.classList.remove('pause'); clearInterval(poInterval); }
    }
    if (data.action === 'complete') { clearInterval(poInterval); poRunning = false; }
    updateDisplay(poRemaining);
    document.getElementById('poSyncStatus').textContent = '🔄 Synced ' + new Date().toLocaleTimeString();
  } catch(err) {}
});

function sendCmd(cmd, extra) {
  localStorage.setItem(CMD_KEY, JSON.stringify({ cmd, ts: Date.now(), ...extra }));
}

function startLocalTick() {
  clearInterval(poInterval);
  poInterval = setInterval(() => {
    poRemaining--;
    if (poRemaining <= 0) { clearInterval(poInterval); poRemaining = 0; poRunning = false; }
    updateDisplay(poRemaining);
  }, 1000);
}

document.getElementById('poStartBtn').addEventListener('click', () => {
  poRunning = !poRunning;
  const btn = document.getElementById('poStartBtn');
  if (poRunning) { btn.textContent = '⏸ Pause'; btn.classList.add('pause'); startLocalTick(); sendCmd('toggle'); }
  else { btn.textContent = '▶ Start'; btn.classList.remove('pause'); clearInterval(poInterval); sendCmd('toggle'); }
  syncDrinkPlayback();
});

document.getElementById('poResetBtn').addEventListener('click', () => { sendCmd('reset'); clearInterval(poInterval); poRunning = false; syncDrinkPlayback(); document.getElementById('poStartBtn').textContent = '▶ Start'; document.getElementById('poStartBtn').classList.remove('pause'); });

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

// Init if already running
if (poRunning) { startLocalTick(); document.getElementById('poStartBtn').classList.add('pause'); }
updateDisplay(poRemaining);
window.addEventListener('beforeunload', () => { Object.values(audios).forEach(a => a.pause()); });

// White noise collapsible toggle (collapsed by default)
document.getElementById('poSoundsToggle').addEventListener('click', () => {
  const body = document.getElementById('poSoundsBody');
  const arrow = document.getElementById('poSoundsArrow');
  const isOpen = body.classList.toggle('expanded');
  arrow.classList.toggle('open', isOpen);
});

})();
