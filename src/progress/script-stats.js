// =============================================
// STATS MODULE
// =============================================
const StatsModule = (function () {
  const STORAGE_KEY = 'letsfocus_stats';
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch(e) { return {}; }
  }

  function saveStats(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      document.dispatchEvent(new CustomEvent('letsfocus:datasave', { detail: { key: STORAGE_KEY } }));
    } catch(e) {}
  }

  function todayKey() {
    return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  }

  function stageSession(data,durationSeconds,goalName,completedAt){
    const date=new Date(completedAt),key=date.toISOString().slice(0,10);
    data.totalSeconds=(data.totalSeconds||0)+durationSeconds;
    data.sessionsCompleted=(data.sessionsCompleted||0)+1;
    if(!data.daily)data.daily={};
    data.daily[key]=(data.daily[key]||0)+durationSeconds;
    const yesterday=new Date(date);yesterday.setUTCDate(yesterday.getUTCDate()-1);
    const prior=yesterday.toISOString().slice(0,10);
    if(data.lastSessionDate!==key)data.streak=data.lastSessionDate===prior?(data.streak||0)+1:1;
    data.lastSessionDate=key;
    if(!data.bestSession||durationSeconds>data.bestSession.seconds)data.bestSession={seconds:durationSeconds,goal:goalName,date:key};
  }
  // Legacy entry point retained for callers outside a pending timer completion.
  function recordSession(durationSeconds,goalName){
    const data=loadStats();stageSession(data,durationSeconds,goalName,Date.now());
    saveStats(data);
    if(document.getElementById('tab-stats')?.classList.contains('active'))renderStats();
  }
  function applyCompletionOnce(entry){
    const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Study totals cannot be read.');
    if(data._lastCompletionId===entry.id)return data;
    if(entry.focusedSeconds<=0&&!entry.goal?.award)return data;
    if(entry.focusedSeconds>0)stageSession(data,entry.focusedSeconds,entry.goalName,entry.completedAt);
    if(entry.goal?.award)data.goalsCompleted=(data.goalsCompleted||0)+1;
    data._lastCompletionId=entry.id;
    // Marker and totals must be one durable write. Never swallow quota errors.
    localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
    return data;
  }

  // Called by GoalsModule when a goal is completed
  function recordGoalComplete() {
    const data = loadStats();
    data.goalsCompleted = (data.goalsCompleted || 0) + 1;
    saveStats(data);
    if (document.getElementById('tab-stats')?.classList.contains('active')) renderStats();
  }

  function formatTime(secs) {
    secs=Math.max(0,Math.floor(Number(secs)||0));
    if(secs<60)return `${secs}s`;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function renderStats() {
    const data = loadStats();
    if (typeof CafeJournalModule !== 'undefined') CafeJournalModule.render();

    // Summary cards
    const totalEl = document.getElementById('statTotalTime');
    const streakEl = document.getElementById('statStreak');
    const sessionsEl = document.getElementById('statSessions');
    const goalsEl = document.getElementById('statGoalsDone');
    const bestEl = document.getElementById('statBestSession');
    const chartEl = document.getElementById('statsBarChart');

    if (totalEl) totalEl.textContent = formatTime(data.totalSeconds || 0);
    if (streakEl) streakEl.textContent = (data.streak || 0) + (data.streak === 1 ? ' day' : ' days');
    if (sessionsEl) sessionsEl.textContent = data.sessionsCompleted || 0;
    if (goalsEl) goalsEl.textContent = data.goalsCompleted || 0;

    if (bestEl) {
      if (data.bestSession) {
        const d = new Date(data.bestSession.date + 'T00:00:00Z');
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone:'UTC' });
        bestEl.textContent = `${formatTime(data.bestSession.seconds)} on ${dateStr}${data.bestSession.goal ? ' — ' + data.bestSession.goal : ''}`;
      } else {
        bestEl.textContent = 'No sessions yet — start your first focus session!';
      }
    }

    // Bar chart — last 7 days
    if (chartEl) {
      chartEl.innerHTML = '';
      const daily = data.daily || {};
      const days = [];
      // Persisted history uses UTC day keys. Derive both chart dates and
      // weekday labels in UTC, rather than mixing two calendar days.
      const now=new Date();now.setUTCHours(0,0,0,0);
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now); d.setUTCDate(d.getUTCDate() - i);
        const key = d.toISOString().slice(0, 10);
        days.push({ key, label: DAYS[d.getUTCDay()], isToday: i === 0, secs: daily[key] || 0 });
      }
      const maxSecs = Math.max(...days.map(d => d.secs), 60);
      days.forEach(day => {
        const col = document.createElement('div');
        col.className = 'stats-bar-col';
        const heightPct = Math.max((day.secs / maxSecs) * 76, day.secs > 0 ? 6 : 0);
        const val = document.createElement('div');
        val.className = 'stats-bar-val';
        val.textContent = day.secs > 0 ? formatTime(day.secs) : '';
        const bar = document.createElement('div');
        bar.className = 'stats-bar' + (day.isToday ? ' today' : '');
        bar.style.height = heightPct + 'px';
        bar.title = day.label + ' ' + day.key + ' (UTC): ' + formatTime(day.secs);
        const lbl = document.createElement('div');
        lbl.className = 'stats-bar-day';
        lbl.textContent = day.isToday ? 'Today' : day.label;
        col.appendChild(val); col.appendChild(bar); col.appendChild(lbl);
        chartEl.appendChild(col);
      });
    }
  }

  function resetStats() {
    localStorage.removeItem(STORAGE_KEY);
    renderStats();
  }

  function init() {
    // Wire stats tab activation
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === 'stats') {
          setTimeout(renderStats, 50);
          if (typeof DrinkShelfModule !== 'undefined') setTimeout(DrinkShelfModule.renderStatsShelf, 60);
        }
      });
    });
    // Reset button
    document.getElementById('statsResetBtn')?.addEventListener('click', async () => {
      const ok = await showConfirm('Reset all focus stats? This cannot be undone.');
      if (ok) resetStats();
    });
    // Render once on load so stats are populated immediately
    setTimeout(renderStats, 300);
  }

  return { init, recordSession, recordGoalComplete, renderStats, applyCompletionOnce };
})();
