// =============================================
// GOALS MODULE
// =============================================

const GoalsModule = (function() {
  // Encode saved values before inserting them into HTML or quoted attributes.
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }


  let goals = [], lastSavedGoals = null, snapshotValid = false;
  // The initial read is harmless and is repeated only after acquiring the
  // writer lock. A corrupt value is left intact for the guest recovery UI.
  function reloadSnapshot() {
    goals = []; lastSavedGoals = null; snapshotValid = false;
    try {
      lastSavedGoals = localStorage.getItem('goals');
      const saved = JSON.parse(lastSavedGoals);
      if (lastSavedGoals === null || Array.isArray(saved)) { goals = saved || []; snapshotValid = true; }
    } catch (_) {}
  }
  reloadSnapshot();
  function canMutate() {
    if (typeof TabGuardModule !== 'undefined' && !TabGuardModule.canWrite()) return false;
    if(typeof CompletionJournalModule!=='undefined'&&CompletionJournalModule.hasPending())return false;
    if(typeof CategoriesModule!=='undefined'&&CategoriesModule.hasPendingRename?.())return false;
    try {
      if (snapshotValid && localStorage.getItem('goals') === lastSavedGoals) return true;
    } catch (_) {}
    if (typeof TabGuardModule !== 'undefined') TabGuardModule.block();
    return false;
  }
  let selectedCategory = null;
  let selectedGoalId = null;
  let selectedParentId = null;
  let sortBy = 'none';
  let sortDirection = 'asc';
  let activeFilters = [];
  let completionFilter = null;
  let noDeadlineFilter = false;

  // ---- Deadlines tab view state ----
  let deadlineScope='all', deadlineQuery='';
  let deadlinesView = 'list'; // 'list' | 'column'

  // ---- Priority constants ----
  const PRIORITIES = {
    crucial:    { label: 'Crucial',     color: '#ef4444', soft: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.55)',   outline: '#ef4444' },
    upcoming:   { label: 'Upcoming',    color: '#f59e0b', soft: 'rgba(245,158,11,0.10)',  border: 'rgba(245,158,11,0.50)',  outline: '#f59e0b' },
    interested: { label: 'Interested',  color: '#3b82f6', soft: 'rgba(59,130,246,0.09)',  border: 'rgba(59,130,246,0.40)',  outline: '#60a5fa' },
    someday:    { label: 'Someday',     color: '#6b7280', soft: 'rgba(107,114,128,0.08)', border: 'rgba(107,114,128,0.35)', outline: '#9ca3af' },
  };
  const PRIORITY_ORDER = ['crucial', 'upcoming', 'interested', 'someday'];

  // ---- Early-shift config ----
  const EARLY_SHIFT_KEY = 'letsfocus_early_shift';
  function loadEarlyShift() {
    try { return JSON.parse(localStorage.getItem(EARLY_SHIFT_KEY) || 'null'); } catch(e) { return null; }
  }
  function saveEarlyShift(cfg) {
    if (!canMutate()) return false;
    localStorage.setItem(EARLY_SHIFT_KEY, JSON.stringify(cfg));
  }

  // Returns the DISPLAY deadline for a goal (shifted if applicable), never mutates goal.deadline
  function getDisplayDeadline(goal) {
    if (!goal.deadline) return null;
    const cfg = loadEarlyShift();
    if (!cfg || !cfg.enabled) return goal.deadline;

    // Only shift if:
    //  1. Goal category is in the selected categories (or categories list is empty = all)
    //  2. Deadline is > 7 days from today
    //  3. The config was set at least 1 day ago
    const today = new Date(); today.setHours(0,0,0,0);
    const configuredDate = new Date(cfg.configuredAt + 'T00:00:00');
    const dayAfterConfig = new Date(configuredDate); dayAfterConfig.setDate(dayAfterConfig.getDate() + 1);
    if (today < dayAfterConfig) return goal.deadline; // not yet active

    const dl = new Date(goal.deadline + 'T00:00:00');
    const daysAway = Math.round((dl - today) / 86400000);
    if (daysAway <= 7) return goal.deadline; // too close — don't shift

    const catMatch = !cfg.categories || cfg.categories.length === 0 ||
      (goal.category && cfg.categories.includes(goal.category));
    if (!catMatch) return goal.deadline;

    // Shift by cfg.days (1 or 2)
    const shifted = new Date(dl);
    shifted.setDate(shifted.getDate() - (cfg.days || 1));
    return `${shifted.getFullYear()}-${String(shifted.getMonth()+1).padStart(2,'0')}-${String(shifted.getDate()).padStart(2,'0')}`;
  }

  function saveData() {
    if (!canMutate()) return false;
    const serialized = JSON.stringify(goals);
    localStorage.setItem('goals', serialized);
    lastSavedGoals = serialized;
    document.dispatchEvent(new CustomEvent('letsfocus:datasave', { detail: { key: 'goals' } }));
    if (typeof DrinkModule !== 'undefined') setTimeout(() => DrinkModule.renderBillBoard(), 50);
  }

  function getCategoryList() {
    if (typeof CategoriesModule !== 'undefined') return CategoriesModule.getAll().map(c => c.name);
    return JSON.parse(localStorage.getItem('categories') || '["Work","Personal","Fitness"]');
  }

  function getCategoryColor(name) {
    if (!name) return null;
    if (typeof CategoriesModule !== 'undefined') return CategoriesModule.getColor(name);
    return '#8a6a5a';
  }

  function localDayKey(date=new Date()){
    return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  }
  function localWeekKey(date=new Date()){
    // Keep the original Sunday weekly cadence, using a real local-calendar
    // week start so New Year and daylight-saving changes do not double-reset.
    const start=new Date(date.getFullYear(),date.getMonth(),date.getDate());
    start.setDate(start.getDate()-start.getDay());return localDayKey(start);
  }
  function legacyWeekKey(date){
    const onejan=new Date(date.getFullYear(),0,1);
    return date.getFullYear()+'-W'+Math.ceil((((date-onejan)/86400000)+onejan.getDay()+1)/7);
  }
  function setRecurrence(goal,mode,now=new Date()){
    const next=mode==='daily'||mode==='weekly'?mode:null;
    if(goal.recurring===next)return;
    goal.recurring=next;goal.refreshedToday=false;goal.lastRefreshedDate=null;
    goal.recurrenceCalendarVersion=2;
    if(next==='daily')goal.lastResetDate=localDayKey(now);
    if(next==='weekly')goal.lastResetWeek=localWeekKey(now);
  }
  function checkRecurringGoals(now=new Date()){
    if(!canMutate()||hasUncommittedGoalReward()||(typeof MainControlsModule!=='undefined'&&MainControlsModule.hasPendingUndo?.()))return false;
    const today=localDayKey(now),week=localWeekKey(now);
    let changed=false;
    for(const goal of goals){
      if(!['daily','weekly'].includes(goal.recurring))continue;
      const daily=goal.recurring==='daily',field=daily?'lastResetDate':'lastResetWeek',period=daily?today:week;
      let previous=goal[field],reset=false;
      if(goal.recurrenceCalendarVersion!==2){
        // Legacy daily keys were UTC. Conservatively keep today's work if the
        // old key could refer to either the current local or UTC day; only an
        // unambiguously older period refreshes on migration.
        const currentLegacy=daily?now.toISOString().slice(0,10):legacyWeekKey(now);
        if(daily)reset=typeof previous==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(previous)&&previous<today&&previous!==currentLegacy;
        else if(typeof previous==='string'&&/^\d{4}-W\d{1,2}$/.test(previous)){
          const [year,number]=previous.split('-W').map(Number),[currentYear,currentNumber]=currentLegacy.split('-W').map(Number);
          reset=year<currentYear||(year===currentYear&&number<currentNumber);
        }
        goal.recurrenceCalendarVersion=2;goal[field]=period;goal.lastRefreshedDate=null;changed=true;
      }else if(typeof previous!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(previous)){
        goal[field]=period;changed=true;
      }else if(previous<period){reset=true;goal[field]=period;changed=true;}
      // Never reset twice because the device clock moved backwards.
      if(reset){
        goal.completed=false;goal.completionRewarded=false;
        (goal.subgoals||[]).forEach(sub=>sub.completed=false);
        goal.lastRefreshedDate=today;changed=true;
      }
      const refreshed=goal.lastRefreshedDate===today;
      if(goal.refreshedToday!==refreshed){goal.refreshedToday=refreshed;changed=true;}
    }
    if(changed)saveData();
    return changed;
  }
  function refreshRecurringGoals(){
    if(checkRecurringGoals()){renderGoals();updateMainProgress();renderDeadlinesTab();}
  }

  function onCategoryRenamed(oldName,newName) {
    reloadSnapshot();
    const rename = value => typeof value === 'string' && value.toLowerCase() === oldName.toLowerCase() ? newName : value;
    selectedCategory = rename(selectedCategory);
    activeFilters = [...new Set(activeFilters.map(rename))];
    renderPickCategories(); renderFilterCategories(); renderGoals();
    renderDeadlinesTab(); updateMainProgress();
    if (typeof DrinkModule !== 'undefined') DrinkModule.renderBillBoard();
    if (typeof CategoriesModule !== 'undefined') CategoriesModule.injectCategoryStyles();
  }

  function onCategoryDeleted(catName) {
    if (!canMutate()) return;
    goals.forEach(g => { if (g.category === catName) g.category = null; });
    saveData(); renderGoals();
  }

  function addGoalProgrammatic(text, category) {
    if (!canMutate()) return;
    goals.push({ id: Date.now() + Math.random(), text, category: category || null, completed: false, subgoals: [], deadline: null, priority: null });
    saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab();
  }

  function getGoals() { return goals; }
  function getCompletionRate() {
    if (!goals.length) return 0;
    return Math.round((goals.filter(g => g.completed).length / goals.length) * 100);
  }

  // ---- Deadline urgency helpers (use display deadline) ----
  function getDeadlineUrgency(deadline) {
    if (!deadline) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const dl = new Date(deadline + 'T00:00:00');
    const diff = Math.round((dl - today) / (1000 * 60 * 60 * 24));
    if (diff < 0)  return 'overdue';
    if (diff <= 2) return 'urgent';
    if (diff <= 5) return 'soon';
    return 'safe';
  }

  function getDeadlineDaysLabel(deadline) {
    if (!deadline) return '';
    const today = new Date(); today.setHours(0,0,0,0);
    const dl = new Date(deadline + 'T00:00:00');
    const diff = Math.round((dl - today) / (1000 * 60 * 60 * 24));
    if (diff < 0)  return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Due today!';
    if (diff === 1) return 'Due tomorrow!';
    return `${diff}d left`;
  }

  function formatDeadlineDisplay(deadline) {
    if (!deadline) return '';
    const d = new Date(deadline + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // ---- Priority pill renderer ----
  function buildPriorityPill(priority) {
    if (!priority) return '';
    const p = PRIORITIES[priority];
    if (!p) return '';
    return `<span class="goal-priority-pill priority-${priority}">${p.label}</span>`;
  }

  // ---- Shared completion logic (Goals-tab checkbox + Deadlines-tab popover) ----
  // Never call this without also calling saveData()/updateMainProgress()/renderGoals()/
  // renderDeadlinesTab() afterward — this only mutates goal state + fires XP/stats.
  function refreshGoalViews(){saveData();updateMainProgress();renderGoals();renderDeadlinesTab();}
  function offerUndo(message,undo,commit){
    if (!canMutate()) return;
    if(typeof MainControlsModule!=='undefined')MainControlsModule.offerUndo(message,()=>{if(!canMutate())return;undo();refreshGoalViews();},commit||updateMainProgress);
    else commit?.();
  }
  function hasUncommittedGoalReward(){return goals.some(goal=>goal.completed&&!goal.completionRewarded&&typeof goal.pendingGoalRewardId==='string');}
  function manualGoalEntry(goal){
    const completedAt=goal.pendingGoalRewardAt,when=new Date(completedAt),subs=goal.subgoals||[];
    const day=new Date(completedAt);day.setHours(0,0,0,0);
    const doneStates=subs.map(sub=>!!sub.completed);
    const rewardGoal={text:goal.text,category:goal.category||null,deadline:goal.deadline||null,
      subgoals:subs.map((sub,i)=>({text:sub.text,completed:doneStates[i]}))};
    return {version:1,id:goal.pendingGoalRewardId,focusedSeconds:0,isFullPomodoro:false,completedAt,hour:when.getHours(),
      goalName:goal.text,category:goal.category||null,cup:null,
      goal:{mode:'manual',expected:JSON.stringify(goal),award:true,isLate:!!(goal.deadline&&new Date(goal.deadline+'T00:00:00')<day),doneStates,rewardGoal}};
  }
  function resumePendingGoalRewards(present=false){
    if(typeof CompletionJournalModule==='undefined')return [];
    const results=[];
    const pending=CompletionJournalModule.read();
    if(pending){
      if(pending.goal?.mode!=='manual')throw Error('Save the pending focus session before awarding another goal.');
      results.push(CompletionJournalModule.applyPending());
    }
    while(hasUncommittedGoalReward()){
      if(!canMutate())throw Error('Goal changes could not be saved safely. Reload to retry.');
      const goal=goals.find(g=>g.completed&&!g.completionRewarded&&typeof g.pendingGoalRewardId==='string');
      let persisted=JSON.parse(localStorage.getItem('goals')||'[]').find(g=>g.pendingGoalRewardId===goal.pendingGoalRewardId);
      if(!persisted){
        // A quota failure might have prevented the original checked-state write.
        // Never begin an award against an unpersisted pending marker.
        saveData();persisted=JSON.parse(localStorage.getItem('goals')||'[]').find(g=>g.pendingGoalRewardId===goal.pendingGoalRewardId);
        if(!persisted)throw Error('The checked goal could not be saved. Retry before awarding it.');
      }
      const entry=manualGoalEntry(persisted);
      CompletionJournalModule.begin(entry);results.push(CompletionJournalModule.applyPending());
    }
    if(present&&results.length){
      results.forEach(result=>CompletionJournalModule.present(result));
      updateMainProgress();renderGoals();renderDeadlinesTab();
    }
    return results;
  }
  function applyGoalCompletion(goal, checked, reversible=true, doneStates=null) {
    if (!canMutate()) return;
    if(typeof MainControlsModule!=='undefined')MainControlsModule.commitUndo();
    if (!canMutate()) return;
    const previous={completed:goal.completed,subs:(goal.subgoals||[]).map(s=>s.completed),pendingId:goal.pendingGoalRewardId,pendingAt:goal.pendingGoalRewardAt};
    goal.completed=checked;(goal.subgoals||[]).forEach((s,i)=>s.completed=doneStates?.[i]??checked);
    const journaled=typeof CompletionJournalModule!=='undefined';
    if(journaled&&checked&&!previous.completed&&!goal.completionRewarded&&!goal.pendingGoalRewardId){
      // The pending award belongs to the same durable goal write as the
      // checkbox. Reload before Undo expiry cannot lose or duplicate it.
      goal.pendingGoalRewardId=CompletionJournalModule.newId();goal.pendingGoalRewardAt=Date.now();
    }
    const award=()=>{
      if(previous.completed||!checked||goal.completionRewarded)return;
      if(journaled){
        const retry=()=>{try{resumePendingGoalRewards(true);}
          catch(err){CompletionJournalModule.showBlocked(err.message||'Goal rewards are still waiting to be saved.',retry,goal.pendingGoalRewardId?manualGoalEntry(goal):null);}};
        retry();return;
      }
      // Standalone legacy module consumers have no completion coordinator.
      // The guest entry point always includes it before enabling goal controls.
      if(!canMutate())return;
      goal.completionRewarded=true;
      const today=new Date();today.setHours(0,0,0,0);
      const isLate=goal.deadline&&new Date(goal.deadline+'T00:00:00')<today;
      if(typeof XPModule!=='undefined')XPModule.onGoalComplete(goal,isLate,XPModule.getOverdueStreak());
      if(typeof StatsModule!=='undefined')StatsModule.recordGoalComplete();saveData();updateMainProgress();
    };
    if(!reversible){if(journaled)saveData();award();return;}
    // A standalone module without an Undo host must persist before applying.
    if(journaled&&typeof MainControlsModule==='undefined')saveData();
    offerUndo(checked?'Goal completed':'Goal reopened',()=>{
      goal.completed=previous.completed;(goal.subgoals||[]).forEach((sg,i)=>sg.completed=previous.subs[i]??false);
      if(previous.pendingId===undefined)delete goal.pendingGoalRewardId;else goal.pendingGoalRewardId=previous.pendingId;
      if(previous.pendingAt===undefined)delete goal.pendingGoalRewardAt;else goal.pendingGoalRewardAt=previous.pendingAt;
    },award);
  }

  // A subgoal can reopen its parent without unchecking unrelated tasks.
  // Last subgoal completion shares the same durable pending award and Undo
  // as the parent checkbox, including reload/retry before Undo expires.
  function setSubgoalCompleted(goalId,subgoalId,checked){
    if(!canMutate())return false;
    if(typeof MainControlsModule!=='undefined')MainControlsModule.commitUndo();
    if(!canMutate())return false;
    const goal=typeof goalId==='object'?goals.find(g=>g===goalId):goals.find(g=>String(g.id)===String(goalId));
    const sub=typeof subgoalId==='object'?goal?.subgoals?.find(s=>s===subgoalId):goal?.subgoals?.find(s=>String(s.id)===String(subgoalId));
    checked=!!checked;
    if(!sub||!!sub.completed===checked)return false;
    const states=goal.subgoals.map(s=>s===sub?checked:!!s.completed);
    const complete=states.every(Boolean);
    if(!!goal.completed!==complete)applyGoalCompletion(goal,complete,true,states);
    else{
      const previous=sub.completed;
      sub.completed=checked;
      offerUndo('Subgoal updated',()=>{if(goals.includes(goal)&&goal.subgoals.includes(sub))sub.completed=previous;});
    }
    refreshGoalViews();return true;
  }

  // ---- Rendering ----
  function renderGoals() {
    const container = document.getElementById('goalsContainer');
    if (!container) return;
    const focused = document.activeElement;
    const focusedRow = focused?.closest?.('.goal-item');
    const focusedId = focusedRow?.dataset.id;
    const focusedControl = focused?.dataset?.control;
    const rowIndex = focusedRow ? [...container.children].indexOf(focusedRow) : -1;
    container.innerHTML = '';

    let filtered = [...goals];
    if (activeFilters.length > 0) filtered = filtered.filter(g => activeFilters.includes(g.category));
    if (completionFilter === 'completed') filtered = filtered.filter(g => g.completed);
    else if (completionFilter === 'incomplete') filtered = filtered.filter(g => !g.completed);
    if (noDeadlineFilter) filtered = filtered.filter(g => !g.deadline);

    if (filtered.length === 0) {
      container.innerHTML = `<p class="no-goals-message">${activeFilters.length || completionFilter || noDeadlineFilter ? 'No goals match filters' : 'No goals yet. Add your first goal!'}</p>`;
      if (focusedId) document.getElementById('newGoalInput')?.focus?.();
      return;
    }

    filtered.forEach(goal => {
      const displayDl = getDisplayDeadline(goal);
      const urgency = getDeadlineUrgency(displayDl);
      const el = document.createElement('div');
      el.className = `goal-item ${goal.completed ? 'completed' : ''} ${selectedGoalId === goal.id ? 'selected' : ''} ${urgency && !goal.completed ? 'deadline-' + urgency : ''}`;
      if (goal.priority && !goal.completed) el.classList.add('priority-' + goal.priority);
      el.dataset.id = goal.id;

      const content = document.createElement('div');
      content.className = 'goal-content';

      const chk = document.createElement('input');
      chk.type = 'checkbox'; chk.className = 'goal-checkbox'; chk.checked = goal.completed;
      chk.setAttribute('aria-label', `Complete ${goal.text}`); chk.dataset.control='complete';
      chk.addEventListener('change', function() {
        applyGoalCompletion(goal, this.checked);
        saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab();
      });

      const span = document.createElement('button');
      span.type = 'button'; span.dataset.control='expand'; span.setAttribute('aria-expanded', String(selectedGoalId === goal.id));
      span.setAttribute('aria-label',`Goal details: ${goal.text}`);
      span.className = `goal-text ${goal.completed ? 'completed' : ''}`;
      span.textContent = goal.text;
      span.addEventListener('click', e=>{e.stopPropagation();selectedGoalId=selectedGoalId===goal.id?null:goal.id;renderGoals();});

      content.appendChild(chk);
      content.appendChild(span);

      if (goal.priority) {
        const pill = document.createElement('span');
        pill.className = `goal-priority-pill priority-${goal.priority}`;
        pill.textContent = PRIORITIES[goal.priority]?.label || goal.priority;
        content.appendChild(pill);
      }

      if (goal.category) {
        const catBadge = document.createElement('span');
        catBadge.className = 'goal-category';
        catBadge.textContent = goal.category;
        catBadge.dataset.cat = goal.category;
        const color = getCategoryColor(goal.category);
        if (color) {
          catBadge.style.background = color + '22';
          catBadge.style.color = '#4a3429';
          catBadge.style.borderColor = color + '55';
        }
        content.appendChild(catBadge);
      }

      if (goal.recurring) {
        const recBadge = document.createElement('span');
        recBadge.className = 'goal-recurring-badge';
        recBadge.title = `Resets ${goal.recurring}`;
        recBadge.textContent = goal.recurring === 'daily' ? '↺ Daily' : '↺ Weekly';
        if (goal.refreshedToday) {
          recBadge.classList.add('refreshed');
          recBadge.title = '✨ Refreshed today';
        }
        content.appendChild(recBadge);
      }

      if (displayDl && !goal.completed) {
        const badgeWrap = document.createElement('span');
        badgeWrap.className='goal-deadline-wrap';
        badgeWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';

        const ringWrap = document.createElement('span');
        ringWrap.className = 'deadline-ring-wrap';
        const daysLeft = Math.ceil((new Date(displayDl + 'T00:00:00') - new Date()) / 86400000);
        const totalDays = Math.ceil((new Date(displayDl + 'T00:00:00') - new Date(goal.id)) / 86400000) || 30;
        const pct = Math.max(0, Math.min(1, daysLeft / Math.max(totalDays, 1)));
        const r = 11, circ = 2 * Math.PI * r;
        const strokeColor = urgency === 'overdue' ? '#ef4444' : urgency === 'urgent' ? '#f97316' : urgency === 'soon' ? '#f59e0b' : '#22c55e';
        ringWrap.innerHTML = `<svg class="deadline-ring-svg" viewBox="0 0 28 28">
          <circle class="deadline-ring-bg" cx="14" cy="14" r="${r}"/>
          <circle class="deadline-ring-fill" cx="14" cy="14" r="${r}"
            stroke="${strokeColor}"
            stroke-dasharray="${circ}"
            stroke-dashoffset="${circ * (1 - pct)}"/>
        </svg>`;
        badgeWrap.appendChild(ringWrap);

        const badge = document.createElement('button');
        badge.type='button'; badge.dataset.control='deadline';
        badge.setAttribute('aria-label',`Change deadline for ${goal.text}`);
        badge.className = `deadline-badge deadline-badge-${urgency}`;
        badge.title = 'Click to change deadline';
        const isShifted = displayDl !== goal.deadline;
        badge.innerHTML = `📅 ${formatDeadlineDisplay(displayDl)}${isShifted ? ' <span class="deadline-shifted-tag" title="Shifted earlier to help you finish ahead of time">⚡</span>' : ''} <span class="deadline-days">(${getDeadlineDaysLabel(displayDl)})</span>`;
        badge.addEventListener('click', (e) => {
          e.stopPropagation();
          openInlineDeadlinePicker(goal, badge);
        });
        badgeWrap.appendChild(badge);
        content.appendChild(badgeWrap);
      }

      const del = document.createElement('button');
      del.className = 'delete-goal-btn'; del.innerHTML = '&times;';
      del.setAttribute('aria-label',`Delete ${goal.text}`); del.dataset.control='delete';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        if(typeof MainControlsModule!=='undefined')MainControlsModule.commitUndo();
        const position=goals.indexOf(goal);
        goals = goals.filter(g => g.id !== goal.id);
        offerUndo('Goal deleted',()=>{if(!goals.some(g=>g.id===goal.id))goals.splice(Math.min(position,goals.length),0,goal);});
        if (selectedGoalId === goal.id) selectedGoalId = null;
        saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab();
      });
      content.appendChild(del);
      el.appendChild(content);

      // Inline deadline setter
      if (!goal.deadline && !goal.completed) {
        const setDl = document.createElement('span');
        setDl.className = `goal-set-deadline-inline ${selectedGoalId === goal.id ? '' : 'hidden'}`;
        setDl.innerHTML = `<button class="set-deadline-link" data-control="set-deadline">📅 Set deadline</button><input type="date" aria-label="Goal deadline" data-control="deadline-input" class="inline-deadline-input hidden">`;
        setDl.querySelector('.set-deadline-link').addEventListener('click', (e) => {
          e.stopPropagation();
          const inp = setDl.querySelector('.inline-deadline-input');
          inp.classList.toggle('hidden');
          if (!inp.classList.contains('hidden')) inp.focus();
        });
        setDl.querySelector('.inline-deadline-input').addEventListener('change', (e) => {
          goal.deadline = e.target.value || null;
          saveData(); renderGoals(); renderDeadlinesTab();
        });
        content.appendChild(setDl);
      }

      // Priority selector (shown when goal is selected)
      if (!goal.completed && selectedGoalId === goal.id) {
        const prioRow = document.createElement('div');
        prioRow.className = 'goal-priority-row';
        prioRow.innerHTML = `
          <span class="goal-priority-label">🎯 Priority:</span>
          <button class="goal-prio-btn ${!goal.priority ? 'active' : ''}" data-val="">None</button>
          ${PRIORITY_ORDER.map(p => `<button class="goal-prio-btn prio-${p} ${goal.priority === p ? 'active' : ''}" data-val="${p}">${PRIORITIES[p].label}</button>`).join('')}
        `;
        prioRow.querySelectorAll('.goal-prio-btn').forEach(btn => {
          btn.dataset.control='priority:'+btn.dataset.val; btn.setAttribute('aria-pressed',String((goal.priority||'')===btn.dataset.val));
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            goal.priority = btn.dataset.val || null;
            saveData(); renderGoals();
          });
        });
        el.appendChild(prioRow);
      }

      // Recurring toggle
      if (!goal.completed && selectedGoalId === goal.id) {
        const recRow = document.createElement('div');
        recRow.className = 'goal-recurring-row';
        recRow.innerHTML = `
          <span class="goal-recurring-label">↺ Repeat:</span>
          <button class="goal-rec-btn ${!goal.recurring ? 'active' : ''}" data-val="">None</button>
          <button class="goal-rec-btn ${goal.recurring === 'daily' ? 'active' : ''}" data-val="daily">Daily</button>
          <button class="goal-rec-btn ${goal.recurring === 'weekly' ? 'active' : ''}" data-val="weekly">Weekly</button>
        `;
        recRow.querySelectorAll('.goal-rec-btn').forEach(btn => {
          btn.dataset.control='repeat:'+btn.dataset.val; btn.setAttribute('aria-pressed',String((goal.recurring||'')===btn.dataset.val));
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if(!canMutate())return;
            setRecurrence(goal,btn.dataset.val||null);
            saveData(); renderGoals();
          });
        });
        el.appendChild(recRow);
      }

      // Subgoals
      if (goal.subgoals && goal.subgoals.length) {
        const prog = document.createElement('div'); prog.className = 'goal-progress-container';
        const progBar = document.createElement('div'); progBar.className = 'goal-progress-bar';
        const progFill = document.createElement('div'); progFill.className = 'goal-progress';
        progFill.style.width = calcSubgoalProgress(goal) + '%';
        progBar.appendChild(progFill); prog.appendChild(progBar); el.appendChild(prog);

        const subs = document.createElement('div'); subs.className = 'subgoals-container';
        goal.subgoals.forEach(sg => {
          const subEl = document.createElement('div'); subEl.className = 'subgoal-item';
          const sChk = document.createElement('input'); sChk.type = 'checkbox'; sChk.className = 'goal-checkbox'; sChk.checked = sg.completed;
          sChk.setAttribute('aria-label',`Complete subgoal ${sg.text}`); sChk.dataset.control='sub-complete:'+sg.id;
          sChk.addEventListener('change', function() {
            if(!setSubgoalCompleted(goal,sg,this.checked))this.checked=!!sg.completed;
          });
          const sSpan = document.createElement('span'); sSpan.className = `goal-text ${sg.completed ? 'completed' : ''}`; sSpan.textContent = sg.text;
          const sDel = document.createElement('button'); sDel.className = 'delete-goal-btn'; sDel.innerHTML = '&times;';
          sDel.setAttribute('aria-label',`Delete subgoal ${sg.text}`); sDel.dataset.control='sub-delete:'+sg.id;
          sDel.addEventListener('click', (e) => {
            e.stopPropagation();
            const position=goal.subgoals.indexOf(sg);
            goal.subgoals = goal.subgoals.filter(s => s.id !== sg.id);
            offerUndo('Subgoal deleted',()=>{if(goals.includes(goal)&&!goal.subgoals.includes(sg))goal.subgoals.splice(position,0,sg);});
            saveData(); renderGoals();
          });
          subEl.appendChild(sChk); subEl.appendChild(sSpan);
          if (sg.category) { const b = document.createElement('span'); b.className = 'goal-category'; b.textContent = sg.category; subEl.appendChild(b); }
          subEl.appendChild(sDel); subs.appendChild(subEl);
        });
        el.appendChild(subs);
      }

      // Inline add subgoal
      if (!goal.completed && selectedGoalId === goal.id) {
        const addSubRow = document.createElement('div');
        addSubRow.className = 'goal-add-subgoal-row';
        addSubRow.innerHTML = `
          <input type="text" class="subgoal-inline-input" aria-label="Subgoal name" data-control="sub-input" placeholder="Add a subgoal…" autocomplete="off">
          <button class="subgoal-inline-add" data-control="sub-add" aria-label="Add subgoal">+</button>
        `;
        const subInp = addSubRow.querySelector('.subgoal-inline-input');
        const subAdd = addSubRow.querySelector('.subgoal-inline-add');
        const doAdd = () => {
          const txt = subInp.value.trim();
          if (!txt) return;
          if (!goal.subgoals) goal.subgoals = [];
          goal.subgoals.push({ id: Date.now().toString(), text: txt, completed: false });
          saveData(); renderGoals();
        };
        subAdd.addEventListener('click', (e) => { e.stopPropagation(); doAdd(); });
        subInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); doAdd(); } });
        subInp.addEventListener('click', (e) => e.stopPropagation());
        el.appendChild(addSubRow);
      }

      if (selectedGoalId === goal.id) {
        const actions=document.createElement('div'); actions.className='goal-move-actions';
        const i=goals.indexOf(goal);
        for(const [delta,label] of [[-1,'Move up'],[1,'Move down']]){
          const button=document.createElement('button');button.type='button';button.textContent=label;
          button.dataset.control=delta<0?'move-up':'move-down';
          button.setAttribute('aria-label',`${label}: ${goal.text}`);
          button.disabled=i+delta<0||i+delta>=goals.length;
          button.onclick=()=>{goals.splice(i,1);goals.splice(i+delta,0,goal);saveData();renderGoals();};
          actions.append(button);
        }
        el.append(actions);
      }

      // Drag handle
      const dragHandle = document.createElement('span');
      dragHandle.className = 'drag-handle';
      dragHandle.innerHTML = '⠿';
      dragHandle.title = 'Drag to reorder';
      el.insertBefore(dragHandle, el.firstChild);

      el.setAttribute('draggable', 'true');
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', goal.id);
        setTimeout(() => el.classList.add('dragging'), 0);
      });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drag-over'); });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        const fromId = e.dataTransfer.getData('text/plain');
        const toId = goal.id;
        if (fromId === toId) return;
        const fromIdx = goals.findIndex(g => g.id === fromId);
        const toIdx = goals.findIndex(g => g.id === toId);
        if (fromIdx === -1 || toIdx === -1) return;
        const [moved] = goals.splice(fromIdx, 1);
        goals.splice(toIdx, 0, moved);
        saveData(); renderGoals();
      });

      content.addEventListener('click', (e) => {
        if (!e.target.closest('button,input,select,.floating-deadline-picker')) {
          selectedGoalId = selectedGoalId === goal.id ? null : goal.id;
          renderGoals();
        }
      });

      container.appendChild(el);
    });

    if (focusedId) {
      const row=[...container.children].find(el=>el.dataset.id===focusedId) || container.children[Math.min(rowIndex,container.children.length-1)];
      const controls=row ? [...row.querySelectorAll('[data-control]')] : [];
      const next=controls.find(el=>el.dataset.control===focusedControl&&!el.disabled) || controls.find(el=>el.dataset.control==='expand');
      (next||document.getElementById('newGoalInput'))?.focus?.({preventScroll:true});
    }
    renderParentGoalDropdown();
  }

  // ---- Bill Board (board view) with priority outlines ----
  // This patch applies priority outline to bills via inline style on the note element.
  // It hooks into DrinkModule.renderBillBoard via saveData triggering the timeout.
  // We override here to inject priority borders post-render.
  function applyPriorityOutlinesToBoard() {
    setTimeout(() => {
      const board = document.getElementById('billBoard');
      if (!board) return;
      goals.forEach(goal => {
        if (!goal.priority) return;
        const note = board.querySelector(`.bill-square[data-goal-id="${goal.id}"]`);
        if (!note) return;
        const p = PRIORITIES[goal.priority];
        if (!p) return;
        note.style.boxShadow = `inset 0 0 0 3px ${p.outline}, 2px 3px 8px rgba(0,0,0,0.35)`;
        note.style.outline = 'none';
      });
    }, 80);
  }

  function openInlineDeadlinePicker(goal, badgeEl) {
    document.querySelectorAll('.floating-deadline-picker').forEach(el => el.remove());
    const picker = document.createElement('div');
    picker.className = 'floating-deadline-picker';
    picker.innerHTML = `
      <label>Change deadline</label>
      <input type="date" aria-label="Change deadline" value="${escapeHTML(goal.deadline || '')}">
      <div class="fdp-actions">
        <button class="fdp-save">Save</button>
        <button class="fdp-remove">Remove</button>
        <button class="fdp-cancel">Cancel</button>
      </div>`;
    const anchor = badgeEl.parentElement;
    anchor.style.position = 'relative';
    anchor.appendChild(picker);
    picker.querySelector('input').focus();
    picker.querySelector('.fdp-save').addEventListener('click', (e) => {
      e.stopPropagation();
      const val = picker.querySelector('input').value;
      goal.deadline = val || null;
      saveData(); renderGoals(); renderDeadlinesTab(); picker.remove();
    });
    picker.querySelector('.fdp-remove').addEventListener('click', (e) => {
      e.stopPropagation();
      goal.deadline = null;
      saveData(); renderGoals(); renderDeadlinesTab(); picker.remove();
    });
    picker.querySelector('.fdp-cancel').addEventListener('click', (e) => {
      e.stopPropagation(); picker.remove(); badgeEl.focus();
    });
    picker.addEventListener('keydown', e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();picker.remove();badgeEl.focus();}});
  }

  function calcSubgoalProgress(goal) {
    if (!goal.subgoals || !goal.subgoals.length) return 0;
    return (goal.subgoals.filter(s => s.completed).length / goal.subgoals.length) * 100;
  }

  let _allDoneCelebrated = false;

  function updateMainProgress() {
    const bar = document.querySelector('.progress');
    const clearBtn = document.getElementById('clearAllGoalsBtn');
    if (!bar) return;
    const completed = goals.filter(g => g.completed).length;
    const percent = goals.length ? Math.round(completed / goals.length * 100) : 0;
    const text = document.getElementById('brewProgressText');
    const number = document.getElementById('brewProgressPercent');
    const track = document.getElementById('brewProgressBar');
    const message = !goals.length ? 'Add your first goal to start brewing' : completed === goals.length ? `Your brew is complete · ${completed} of ${goals.length} goals` : `${completed} of ${goals.length} goals complete`;
    if (text) text.textContent = message;
    if (number) number.textContent = `${percent}%`;
    if (track) {
      const wasComplete = track.getAttribute('aria-valuenow') === '100';
      track.setAttribute('aria-valuenow', String(percent));
      track.setAttribute('aria-valuetext', message);
      track.style.setProperty('--brew-scale', String(goals.length ? completed / goals.length : 0));
      track.classList.toggle('brew-complete', percent === 100);
      if (percent === 100 && !wasComplete) {
        track.classList.add('brew-celebrate');
        setTimeout(() => track.classList.remove('brew-celebrate'), 1000);
      }
    }
    if (!goals.length) {
      bar.style.width = '0%';
      if (clearBtn) clearBtn.classList.add('hidden');
      _allDoneCelebrated = false;
      return;
    }
    const pct = goals.filter(g => g.completed).length / goals.length * 100;
    bar.style.width = pct + '%';
    const allDone = goals.every(g => g.completed);
    if (clearBtn) clearBtn.classList.toggle('hidden', !allDone);

    if (!allDone) {
      _allDoneCelebrated = false;
      return;
    }

    const timerPageVisible = !document.getElementById('timerPage')?.classList.contains('hidden');
    if (typeof MainControlsModule!=='undefined'&&MainControlsModule.hasPendingUndo())return;
    if (!_allDoneCelebrated && !timerPageVisible) {
      _allDoneCelebrated = true;
      triggerCelebration();
    }
  }

  // ================================================================
  // DEADLINES TAB
  // ================================================================
  function deadlineDays(goal){return typeof MainControlsModule!=='undefined'?MainControlsModule.dueDays(getDisplayDeadline(goal)):0;}
  function deadlineMatches(goal,scope){const days=deadlineDays(goal);return scope==='all'||(scope==='overdue'&&days<0)||(scope==='today'&&days===0)||(scope==='week'&&days>=0&&days<=7)||(scope==='later'&&days>7);}
  function filteredDeadlines(){return goals.filter(g=>g.deadline&&!g.completed&&deadlineMatches(g,deadlineScope)&&`${g.text} ${g.category||''}`.toLowerCase().includes(deadlineQuery));}
  function renderDeadlineTools(){
    const header=document.querySelector('.deadlines-header');if(!header)return;
    let tools=document.getElementById('deadlineTools');
    if(!tools){
      tools=document.createElement('div');tools.id='deadlineTools';
      const filters=document.createElement('div');filters.className='deadline-summary';filters.setAttribute('aria-label','Filter deadlines');
      for(const [value,label] of Object.entries({all:'All',overdue:'Overdue',today:'Today',week:'Next 7 days',later:'Later'})){
        const button=document.createElement('button');button.dataset.scope=value;button.dataset.label=label;
        button.onclick=()=>{deadlineScope=value;renderDeadlinesTab();};filters.append(button);
      }
      const label=document.createElement('label');label.htmlFor='deadlineSearch';label.textContent='Find a deadline';
      const search=document.createElement('input');search.id='deadlineSearch';search.type='search';search.placeholder='Goal or category';search.oninput=()=>{deadlineQuery=search.value.trim().toLowerCase();renderDeadlinesTab();};
      const clear=document.createElement('button');clear.className='deadline-clear-search';clear.textContent='Clear search';clear.onclick=()=>{deadlineQuery='';search.value='';renderDeadlinesTab();search.focus();};
      tools.append(filters,label,search,clear);header.append(tools);
    }
    tools.querySelectorAll('[data-scope]').forEach(button=>{const count=goals.filter(g=>g.deadline&&!g.completed&&deadlineMatches(g,button.dataset.scope)).length;button.textContent=`${button.dataset.label} · ${count}`;button.setAttribute('aria-pressed',String(deadlineScope===button.dataset.scope));});
  }

  function renderDeadlinesTab() {
    renderDeadlineTools();
    renderOverdueNotifications();
    renderUpcomingAlerts();
    renderDeadlinesViewContent();
  }

  function renderDeadlinesViewContent() {
    if (deadlinesView === 'column') {
      renderDeadlinesColumn();
    } else {
      renderDeadlinesList();
    }
  }

  // ---- Overdue Notifications ----
  function renderOverdueNotifications() {
    const container = document.getElementById('overdueNotifications');
    if (!container) return;
    container.innerHTML = '';
    const overdueGoals = filteredDeadlines().filter(g => {
      if (g.completed) return false;
      const dl = getDisplayDeadline(g);
      return getDeadlineUrgency(dl) === 'overdue';
    });
    if (!overdueGoals.length) return;

    overdueGoals.forEach(goal => {
      const dl = getDisplayDeadline(goal);
      const card = document.createElement('div');
      card.className = 'overdue-notification-card';
      const today = new Date(); today.setHours(0,0,0,0);
      const dlDate = new Date(dl + 'T00:00:00');
      const daysOver = Math.abs(Math.round((dlDate - today) / (1000 * 60 * 60 * 24)));
      card.innerHTML = `
        <div class="overdue-icon">⏰</div>
        <div class="overdue-body">
          <div class="overdue-title">Deadline passed: <strong>${escapeHTML(goal.text)}</strong></div>
          <div class="overdue-meta">Was due ${formatDeadlineDisplay(dl)} · ${daysOver} day${daysOver !== 1 ? 's' : ''} ago</div>
        </div>
        <div class="overdue-actions">
          <button class="overdue-btn change">📅 New Date</button>
          <button class="overdue-btn remove">✕ Remove Deadline</button>
        </div>`;

      card.querySelector('.overdue-btn.change').addEventListener('click', () => {
        showDatePickerModal(goal, () => { renderGoals(); renderDeadlinesTab(); });
      });
      card.querySelector('.overdue-btn.remove').addEventListener('click', () => {
        goal.deadline = null;
        saveData(); renderGoals(); renderDeadlinesTab();
      });

      container.appendChild(card);
    });
  }

  function showDatePickerModal(goal, callback) {
    const modal = document.createElement('div');
    modal.id='appearanceDatePicker';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(74,52,41,0.5);backdrop-filter:blur(3px);z-index:10000;display:flex;align-items:center;justify-content:center;';
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:rgba(245,241,235,0.98);border-radius:16px;padding:2rem;max-width:360px;width:90%;box-shadow:0 12px 35px rgba(139,111,71,0.25);border:2px solid rgba(139,111,71,0.3);text-align:center;';
    dialog.innerHTML = `
      <p style="font-family:'Playfair Display',serif;font-size:1.1rem;color:#6b5139;margin-bottom:1rem;">📅 Set new deadline for<br><strong>${escapeHTML(goal.text)}</strong></p>
      <input type="date" id="modalDateInput" value="${escapeHTML(goal.deadline || '')}" style="width:100%;padding:10px 14px;border:2px solid rgba(139,111,71,0.3);border-radius:10px;font-size:1rem;margin-bottom:1.5rem;background:rgba(245,241,235,0.9);color:#4a3429;font-family:'Source Sans Pro',sans-serif;">
      <div style="display:flex;gap:10px;justify-content:center;">
        <button id="modalDateSave" style="background:linear-gradient(135deg,#8b6f47,#6b5139);color:#f5f1eb;border:none;padding:10px 22px;border-radius:10px;font-family:'Playfair Display',serif;cursor:pointer;font-size:1rem;">Save</button>
        <button id="modalDateCancel" style="background:rgba(245,241,235,0.8);color:#6b5139;border:2px solid rgba(139,111,71,0.3);padding:10px 22px;border-radius:10px;font-family:'Playfair Display',serif;cursor:pointer;font-size:1rem;">Cancel</button>
      </div>`;
    modal.appendChild(dialog);
    document.body.appendChild(modal);
    dialog.querySelector('#modalDateSave').addEventListener('click', () => {
      const val = dialog.querySelector('#modalDateInput').value;
      goal.deadline = val || null;
      saveData(); document.body.removeChild(modal); callback();
    });
    dialog.querySelector('#modalDateCancel').addEventListener('click', () => document.body.removeChild(modal));
    modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Set deadline');
    const dateInput=dialog.querySelector('#modalDateInput');dateInput.setAttribute('aria-label','Deadline date');dateInput.focus();
    modal.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dialog.querySelector('#modalDateCancel').click();}else if(e.key==='Enter'&&e.target===dateInput){e.preventDefault();dialog.querySelector('#modalDateSave').click();}else if(e.key==='Tab'){const controls=[dateInput,dialog.querySelector('#modalDateSave'),dialog.querySelector('#modalDateCancel')];const at=controls.indexOf(document.activeElement);e.preventDefault();controls[(at+(e.shiftKey?2:1))%3].focus();}});
  }

  // ---- Upcoming Alerts ----
  function renderUpcomingAlerts() {
    const container = document.getElementById('upcomingAlerts');
    if (!container) return;
    container.innerHTML = '';
    const alertGoals = filteredDeadlines().filter(g => {
      if (g.completed) return false;
      const dl = getDisplayDeadline(g);
      const u = getDeadlineUrgency(dl);
      return u === 'urgent' || u === 'soon';
    });
    if (!alertGoals.length) return;

    const banner = document.createElement('div');
    banner.className = 'upcoming-alerts-banner';
    banner.innerHTML = `<div class="upcoming-alerts-title">☕ Heads up — goals coming up soon</div>`;
    alertGoals.forEach(g => {
      const dl = getDisplayDeadline(g);
      const row = document.createElement('div');
      row.className = `upcoming-alert-row alert-${getDeadlineUrgency(dl)}`;
      row.innerHTML = `<span class="upcoming-alert-dot"></span><strong>${escapeHTML(g.text)}</strong><span class="upcoming-alert-when">${getDeadlineDaysLabel(dl)}</span>`;
      banner.appendChild(row);
    });
    container.appendChild(banner);
  }

  // ================================================================
  // LIST VIEW — compact rows, sorted closest to furthest
  // Completed goals are never shown here — once done, manage them on
  // the Goals tab. This keeps the Deadlines tab focused on what's left.
  // ================================================================
  function renderDeadlinesList() {
    const container = document.getElementById('deadlinesList');
    if (!container) return;
    container.innerHTML = '';

    const withDeadline = filteredDeadlines();
    const emptyTitle=document.querySelector('.deadlines-empty-title'),emptySub=document.querySelector('.deadlines-empty-sub');
    if(emptyTitle)emptyTitle.textContent=deadlineScope!=='all'||deadlineQuery?'No matching deadlines':'Nothing due — enjoy your coffee ☕';
    if(emptySub)emptySub.textContent=deadlineScope!=='all'||deadlineQuery?'Try All or clear your search.':'Add a deadline to any goal using the 📅 icon';
    const emptyEl = document.getElementById('deadlinesEmpty');
    if (!withDeadline.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');

    const sorted = [...withDeadline].sort((a, b) =>
      new Date(getDisplayDeadline(a)) - new Date(getDisplayDeadline(b)));

    sorted.forEach(goal => buildDeadlineRow(goal, container));
  }

  // ================================================================
  // COLUMN VIEW — 4 urgency columns (no Done column — completed
  // goals simply drop off the board; each column body scrolls
  // independently so the board never has to grow to fit everything)
  // ================================================================
  function renderDeadlinesColumn() {
    const container = document.getElementById('deadlinesList');
    if (!container) return;
    container.innerHTML = '';

    const withDeadline = filteredDeadlines();
    const emptyTitle=document.querySelector('.deadlines-empty-title'),emptySub=document.querySelector('.deadlines-empty-sub');
    if(emptyTitle)emptyTitle.textContent=deadlineScope!=='all'||deadlineQuery?'No matching deadlines':'Nothing due — enjoy your coffee ☕';
    if(emptySub)emptySub.textContent=deadlineScope!=='all'||deadlineQuery?'Try All or clear your search.':'Add a deadline to any goal using the 📅 icon';
    const emptyEl = document.getElementById('deadlinesEmpty');
    if (!withDeadline.length) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');

    const cols = {
      overdue: { label: '🔴 Overdue',   goals: [], class: 'col-overdue' },
      urgent:  { label: '🟠 Urgent',    goals: [], class: 'col-urgent'  },
      soon:    { label: '🟡 Soon',      goals: [], class: 'col-soon'    },
      safe:    { label: '🟢 On Track',  goals: [], class: 'col-safe'    },
    };

    withDeadline.forEach(goal => {
      const dl = getDisplayDeadline(goal);
      const u = getDeadlineUrgency(dl) || 'safe';
      cols[u].goals.push(goal);
    });

    Object.values(cols).forEach(col => {
      col.goals.sort((a, b) => new Date(getDisplayDeadline(a)) - new Date(getDisplayDeadline(b)));
    });

    const wrapper = document.createElement('div');
    wrapper.className = 'deadlines-column-view';

    Object.entries(cols).forEach(([key, col]) => {
      const colEl = document.createElement('div');
      colEl.className = `dl-column ${col.class}`;
      colEl.innerHTML = `
        <div class="dl-column-header">
          <span class="dl-column-title">${col.label}</span>
          <span class="dl-column-count">${col.goals.length}</span>
        </div>
        <div class="dl-column-body" data-col="${key}"></div>
      `;
      const body = colEl.querySelector('.dl-column-body');
      if (!col.goals.length) {
        body.innerHTML = `<div class="dl-column-empty">Nothing here ☕</div>`;
      } else {
        col.goals.forEach(goal => buildDeadlineChip(goal, body));
      }
      wrapper.appendChild(colEl);
    });

    container.appendChild(wrapper);
  }

  // ================================================================
  // COMPACT LIST ROW — click anywhere on the row to open the popover
  // ================================================================
  function buildDeadlineRow(goal, container) {
    const displayDl = getDisplayDeadline(goal);
    const urgency = getDeadlineUrgency(displayDl) || 'safe';
    const overdueStreak = typeof XPModule !== 'undefined' ? XPModule.getOverdueStreak() : 0;

    const row = document.createElement('div');
    row.className = `dl-row dl-${urgency}`;
    row.dataset.goalId = goal.id;

    const prioDot = goal.priority
      ? `<span class="dl-prio-dot" style="background:${PRIORITIES[goal.priority].color}" title="${PRIORITIES[goal.priority].label} priority"></span>`
      : '';
    const catColor = getCategoryColor(goal.category);
    const catChip = goal.category
      ? `<span class="dl-row-cat" style="background:${catColor}22;color:#4a3429;border-color:${catColor}55">${escapeHTML(goal.category)}</span>`
      : '';
    const subCount = goal.subgoals ? goal.subgoals.length : 0;
    const subDone  = goal.subgoals ? goal.subgoals.filter(s => s.completed).length : 0;
    const subMini  = subCount ? `<span class="dl-row-subcount">${subDone}/${subCount}</span>` : '';
    const isShifted = displayDl && displayDl !== goal.deadline;
    const shiftMini = isShifted ? `<span class="dl-shifted-mini" title="Deadline shifted earlier to help you finish on time">⚡</span>` : '';
    const streakBadge = (urgency === 'overdue' && overdueStreak > 0)
      ? `<span class="dl-streak-mini" title="Overdue streak reduces XP gain">🔥${overdueStreak}</span>` : '';

    row.innerHTML = `
      <div class="dl-row-accent"></div>
      <div class="dl-row-main">
        ${prioDot}
        <span class="dl-row-title">${escapeHTML(goal.text)}</span>
        ${catChip}
        ${subMini}
        ${shiftMini}
        ${streakBadge}
      </div>
      <div class="dl-row-days dl-days-${urgency}">${displayDl ? getDeadlineDaysLabel(displayDl) : ''}</div>
    `;
    row.tabIndex=0;row.setAttribute('role','group');row.setAttribute('aria-label',`${goal.text}, ${getDeadlineDaysLabel(displayDl)}`);
    row.addEventListener('keydown',e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showDeadlinePopover(goal,row);}});
    const focus=document.createElement('button');focus.className='deadline-focus-btn';focus.textContent='Focus';focus.setAttribute('aria-label',`Focus on ${goal.text}`);focus.onclick=e=>{e.stopPropagation();TimerModule.startGoal(goal.id);};row.append(focus);
    row.addEventListener('click', () => showDeadlinePopover(goal, row));
    container.appendChild(row);
  }

  // ================================================================
  // COMPACT COLUMN CHIP — click to open the popover
  // ================================================================
  function buildDeadlineChip(goal, container) {
    const displayDl = getDisplayDeadline(goal);
    const urgency = getDeadlineUrgency(displayDl) || 'safe';

    const chip = document.createElement('div');
    chip.className = `dl-chip dl-${urgency}`;
    chip.dataset.goalId = goal.id;

    const prioDot = goal.priority
      ? `<span class="dl-prio-dot" style="background:${PRIORITIES[goal.priority].color}" title="${PRIORITIES[goal.priority].label} priority"></span>`
      : '';

    chip.innerHTML = `
      ${prioDot}
      <span class="dl-chip-title">${escapeHTML(goal.text)}</span>
      <span class="dl-chip-days">${displayDl ? getDeadlineDaysLabel(displayDl) : ''}</span>
    `;
    chip.tabIndex=0;chip.setAttribute('role','group');chip.setAttribute('aria-label',`${goal.text}, ${getDeadlineDaysLabel(displayDl)}`);
    chip.addEventListener('keydown',e=>{if(e.target===chip&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showDeadlinePopover(goal,chip);}});
    const focus=document.createElement('button');focus.className='deadline-focus-btn';focus.textContent='Focus';focus.setAttribute('aria-label',`Focus on ${goal.text}`);focus.onclick=e=>{e.stopPropagation();TimerModule.startGoal(goal.id);};chip.append(focus);
    chip.addEventListener('click', () => showDeadlinePopover(goal, chip));
    container.appendChild(chip);
  }

  // ================================================================
  // SHARED POPOVER — expands a row/chip into full detail on click
  // (mirrors the Order-Board bill-popover interaction pattern)
  // ================================================================
  function showDeadlinePopover(goal, anchorEl) {
    document.getElementById('dlPopover')?.remove();

    const displayDl = getDisplayDeadline(goal);
    const urgency = getDeadlineUrgency(displayDl) || 'safe';
    const isShifted = displayDl && displayDl !== goal.deadline;
    const overdueStreak = typeof XPModule !== 'undefined' ? XPModule.getOverdueStreak() : 0;
    const catColor = getCategoryColor(goal.category);
    const subTotal = goal.subgoals ? goal.subgoals.length : 0;

    const pop = document.createElement('div');
    pop.id = 'dlPopover';
    pop.className = 'dl-popover';
    pop.innerHTML = `
      <button class="dl-pop-close">✕</button>
      <div class="dl-pop-title">${escapeHTML(goal.text)}</div>
      <div class="dl-pop-row">
        ${goal.category ? `<span class="dl-pop-cat" style="background:${catColor}22;color:#4a3429;border-color:${catColor}55">${escapeHTML(goal.category)}</span>` : ''}
        ${goal.priority ? `<span class="goal-priority-pill priority-${escapeHTML(goal.priority)}">${escapeHTML(PRIORITIES[goal.priority]?.label || "")}</span>` : ''}
      </div>
      <div class="dl-pop-date">📅 Due ${displayDl ? formatDeadlineDisplay(displayDl) : '—'} · <strong class="dl-days-${urgency}" style="padding:2px 8px;border-radius:10px;">${displayDl ? getDeadlineDaysLabel(displayDl) : ''}</strong></div>
      ${isShifted ? `<div class="dl-pop-shift-note">⚡ Shifted earlier from ${formatDeadlineDisplay(goal.deadline)} to help you finish on time</div>` : ''}
      ${(urgency === 'overdue' && overdueStreak > 0) ? `
        <div class="dl-pop-streak overdue-streak-pill" title="Overdue streak reduces XP gain">
          🔥 ${overdueStreak} overdue streak
          <span class="overdue-streak-xp">−${overdueStreak >= 7 ? 35 : overdueStreak >= 4 ? 20 : overdueStreak >= 2 ? 10 : 5} XP/goal</span>
        </div>` : ''}
      ${subTotal ? `
        <div class="dl-pop-sub">${goal.subgoals.filter(s => s.completed).length}/${subTotal} subtasks done</div>
        <div class="dl-pop-sublist">${goal.subgoals.map(sg =>
          `<div class="dl-pop-subitem${sg.completed ? ' done' : ''}">${sg.completed ? '✓' : '○'} ${escapeHTML(sg.text)}</div>`
        ).join('')}</div>` : ''}
      <div class="dl-pop-actions">
        <button class="dl-pop-edit-btn">✏️ Edit date</button>
        <button class="dl-pop-done-btn">✓ Mark Done</button>
      </div>
    `;
    document.body.appendChild(pop);

    // Position as a fixed-position popover anchored to the clicked row/chip —
    // avoids clipping inside the now-scrollable column bodies. Measured AFTER
    // appending so we know its real rendered size before flipping above.
    const r = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const popW = popRect.width, popH = popRect.height;
    let left = r.left;
    if (left + popW > window.innerWidth - 12) left = window.innerWidth - popW - 12;
    if (left < 12) left = 12;
    let top = r.bottom + 8;
    if (top + popH > window.innerHeight - 12) {
      const aboveTop = r.top - popH - 8;
      top = aboveTop > 12 ? aboveTop : Math.max(12, window.innerHeight - popH - 12);
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';

    pop.querySelector('.dl-pop-close').setAttribute('aria-label','Close deadline details');
    pop.querySelector('.dl-pop-close').focus();
    pop.querySelector('.dl-pop-close').addEventListener('click', (e) => { e.stopPropagation(); pop.remove(); anchorEl.focus(); });
    pop.querySelector('.dl-pop-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      pop.remove();
      showDatePickerModal(goal, () => { renderGoals(); renderDeadlinesTab(); });
    });
    pop.querySelector('.dl-pop-done-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      applyGoalCompletion(goal, true);
      saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab();
      pop.remove();
    });

    setTimeout(() => {
      document.addEventListener('click', function h(e) {
        if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', h); }
      });
    }, 10);
  }

  // ================================================================
  // EARLY-SHIFT MODAL
  // ================================================================
  function showEarlyShiftModal() {
    const existing = document.getElementById('earlyShiftModal');
    if (existing) { if(typeof CafeA11y!=='undefined')CafeA11y.close(existing);existing.remove(); return; }

    const cfg = loadEarlyShift() || { enabled: false, categories: [], days: 1 };
    const cats = getCategoryList();

    // ---- JS-managed state — no native inputs ----
    let esEnabled = cfg.enabled;
    let esDays = cfg.days || 1;
    let selectedCats = [...(cfg.categories || [])];

    // ---- Shared button styles ----
    // pillBase has NO border — each variant sets its own so no inheritance conflict
    const pillBase    = 'font-family:\'Playfair Display\',serif;font-size:0.9rem;border-radius:22px;padding:10px 24px;cursor:pointer;transition:all 0.18s ease;font-weight:600;';
    const pillOn      = pillBase + 'background:linear-gradient(135deg,#d4a574,#8b6f47);color:#fff;border:none;box-shadow:0 4px 14px rgba(212,165,116,0.4);';
    const pillOff     = pillBase + 'background:rgba(212,165,116,0.06);color:rgba(212,165,116,0.45);border:1.5px solid rgba(212,165,116,0.22);';
    const dayActive   = pillBase + 'background:rgba(212,165,116,0.22);color:#f5e8d0;border:1.5px solid rgba(212,165,116,0.58);';
    const dayInactive = pillBase + 'background:transparent;color:rgba(212,165,116,0.42);border:1.5px solid rgba(212,165,116,0.18);';
    const catActive   = 'font-family:\'Source Sans Pro\',sans-serif;font-size:0.82rem;padding:7px 16px;border-radius:20px;cursor:pointer;transition:all 0.15s ease;border:1.5px solid rgba(212,165,116,0.60);background:rgba(212,165,116,0.20);color:#f5e8d0;font-weight:600;';
    const catInactive = 'font-family:\'Source Sans Pro\',sans-serif;font-size:0.82rem;padding:7px 16px;border-radius:20px;cursor:pointer;transition:all 0.15s ease;border:1.5px solid rgba(212,165,116,0.18);background:rgba(212,165,116,0.06);color:rgba(212,165,116,0.50);font-weight:400;';

    const modal = document.createElement('div');
    modal.id = 'earlyShiftModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(20,10,4,0.80);backdrop-filter:blur(6px);z-index:20000;display:flex;align-items:center;justify-content:center;padding:20px;';

    const box = document.createElement('div');
    box.style.cssText = `
      background: linear-gradient(170deg, #2e1a0a 0%, #3d2410 50%, #221408 100%);
      border-radius: 24px;
      padding: 2.4rem 2.6rem 2rem;
      max-width: 460px;
      width: 100%;
      box-shadow: 0 32px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(212,165,116,0.12);
      border: 1px solid rgba(212,165,116,0.20);
      font-family: 'Playfair Display', serif;
      color: #f5e8d0;
    `;

    box.innerHTML = `
      <!-- Icon + title -->
      <div style="text-align:center;margin-bottom:1.4rem;">
        <div style="font-size:2.6rem;margin-bottom:0.6rem;filter:drop-shadow(0 0 12px rgba(212,165,116,0.4));">⚡</div>
        <div style="font-size:1.55rem;font-style:italic;font-weight:700;color:#d4a574;letter-spacing:0.5px;">Early Shift</div>
        <div style="font-family:'Source Sans Pro',sans-serif;font-size:0.82rem;color:rgba(212,165,116,0.48);margin-top:0.5rem;line-height:1.55;max-width:320px;margin-left:auto;margin-right:auto;">
          Show deadlines 1–2 days earlier so you always finish ahead of time.
          Applies to goals due more than 7 days away, active the day after saving.
        </div>
      </div>

      <!-- Divider -->
      <div style="height:1px;background:rgba(212,165,116,0.12);margin-bottom:1.6rem;"></div>

      <!-- Enable toggle -->
      <div style="margin-bottom:1.6rem;">
        <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:2px;color:rgba(212,165,116,0.45);margin-bottom:10px;">Status</div>
        <div style="display:flex;gap:10px;">
          <button id="esToggleOn"  style="${esEnabled ? pillOn : pillOff}">✓ Enabled</button>
          <button id="esToggleOff" style="${esEnabled ? pillOff : pillOn}">✕ Disabled</button>
        </div>
      </div>

      <!-- Options section (fades when disabled) -->
      <div id="esOptions" style="transition:opacity 0.2s ease;${esEnabled ? '' : 'opacity:0.32;pointer-events:none;'}">

        <!-- Shift by -->
        <div style="margin-bottom:1.4rem;">
          <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:2px;color:rgba(212,165,116,0.45);margin-bottom:10px;">Shift by</div>
          <div style="display:flex;gap:10px;">
            <button id="esDay1" style="${esDays===1 ? dayActive : dayInactive}">1 day earlier</button>
            <button id="esDay2" style="${esDays===2 ? dayActive : dayInactive}">2 days earlier</button>
          </div>
        </div>

        <!-- Categories -->
        <div>
          <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:2px;color:rgba(212,165,116,0.45);margin-bottom:6px;">Apply to categories</div>
          <div style="font-family:'Source Sans Pro',sans-serif;font-size:0.75rem;color:rgba(212,165,116,0.32);margin-bottom:10px;">Leave all off to apply to every category</div>
          <div id="esCatList" style="display:flex;flex-wrap:wrap;gap:8px;">
            ${cats.map(c => `
              <button class="es-cat-pill" data-cat="${c}" style="${selectedCats.includes(c) ? catActive : catInactive}">${c}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Divider -->
      <div style="height:1px;background:rgba(212,165,116,0.12);margin:1.8rem 0 1.4rem;"></div>

      <!-- Save / Cancel -->
      <div style="display:flex;gap:10px;">
        <button id="esSave" style="
          flex:1;padding:14px;border:none;border-radius:14px;
          background:linear-gradient(135deg,#d4a574,#8b6047);
          color:#fff;font-family:'Playfair Display',serif;
          font-size:1rem;font-weight:700;cursor:pointer;
          box-shadow:0 6px 20px rgba(212,165,116,0.35);
          letter-spacing:0.3px;">
          Save Settings
        </button>
        <button id="esCancel" style="
          padding:14px 22px;border-radius:14px;
          background:rgba(212,165,116,0.08);
          border:1px solid rgba(212,165,116,0.20);
          color:rgba(212,165,116,0.55);
          font-family:'Playfair Display',serif;
          font-size:1rem;cursor:pointer;">
          Cancel
        </button>
      </div>
    `;

    modal.appendChild(box);
    document.body.appendChild(modal);

    const optionsDiv = box.querySelector('#esOptions');

    // ---- Enable / Disable toggle ----
    function refreshEnableButtons() {
      box.querySelector('#esToggleOn').style.cssText  = esEnabled ? pillOn : pillOff;
      box.querySelector('#esToggleOff').style.cssText = esEnabled ? pillOff : pillOn;
      optionsDiv.style.opacity       = esEnabled ? '1' : '0.32';
      optionsDiv.style.pointerEvents = esEnabled ? 'all' : 'none';
    }
    box.querySelector('#esToggleOn').addEventListener('click',  () => { esEnabled = true;  refreshEnableButtons(); });
    box.querySelector('#esToggleOff').addEventListener('click', () => { esEnabled = false; refreshEnableButtons(); });

    // ---- Days toggle ----
    function refreshDayButtons() {
      box.querySelector('#esDay1').style.cssText = esDays === 1 ? dayActive : dayInactive;
      box.querySelector('#esDay2').style.cssText = esDays === 2 ? dayActive : dayInactive;
    }
    box.querySelector('#esDay1').addEventListener('click', () => { esDays = 1; refreshDayButtons(); });
    box.querySelector('#esDay2').addEventListener('click', () => { esDays = 2; refreshDayButtons(); });

    // ---- Category pills ----
    box.querySelectorAll('.es-cat-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        const idx = selectedCats.indexOf(cat);
        if (idx === -1) selectedCats.push(cat);
        else selectedCats.splice(idx, 1);
        btn.style.cssText = selectedCats.includes(cat) ? catActive : catInactive;
      });
    });

    // ---- Save ----
    box.querySelector('#esSave').addEventListener('click', () => {
      const today = new Date().toISOString().slice(0, 10);
      saveEarlyShift({ enabled: esEnabled, days: esDays, categories: selectedCats, configuredAt: today });
      closeEarlyShift();
      renderDeadlinesTab();
      showCustomAlert(`⚡ Early Shift ${esEnabled ? 'enabled' : 'disabled'}! Deadlines will be ${esEnabled ? `shifted ${esDays} day${esDays > 1 ? 's' : ''} earlier` : 'shown as set'}.`);
    });

    const closeEarlyShift=()=>{if(typeof CafeA11y!=='undefined')CafeA11y.close(modal);modal.remove();};
    box.querySelector('#esCancel').addEventListener('click', closeEarlyShift);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeEarlyShift(); });
    if(typeof CafeA11y!=='undefined')CafeA11y.open(modal,{label:'Early shift',cancel:closeEarlyShift,initial:'#esToggleOn'});
  }

  // ---- Goal actions ----
  function addGoal() {
    if (!canMutate()) return;
    const input = document.getElementById('newGoalInput');
    const text = input.value.trim();
    if (!text) return;

    const deadlineInput = document.getElementById('newGoalDeadline');
    const deadline = deadlineInput ? deadlineInput.value || null : null;

    if (selectedParentId) {
      const parent = goals.find(g => g.id === selectedParentId);
      if (parent) {
        if (!parent.subgoals) parent.subgoals = [];
        parent.subgoals.push({ id: Date.now(), text, completed: false, category: parent.category });
        saveData(); renderGoals(); renderDeadlinesTab();
        input.value = '';
        if (deadlineInput) { deadlineInput.value = ''; deadlineInput.classList.add('hidden'); }
        const dlBtnSub = document.getElementById('deadlineDateToggle');
        if (dlBtnSub) dlBtnSub.innerHTML = '📅 Deadline';
        resetParentSelection();
        input.focus();
        return;
      }
    }

    goals.push({ id: Date.now(), text, category: selectedCategory, completed: false, subgoals: [], deadline: deadline, priority: null });
    saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab();
    input.value = '';
    if (deadlineInput) { deadlineInput.value = ''; deadlineInput.classList.add('hidden'); }
    const dlBtnMain = document.getElementById('deadlineDateToggle');
    if (dlBtnMain) dlBtnMain.innerHTML = '📅 Deadline';
    resetParentSelection();
    input.classList.remove('expanded');
    input.focus();
  }

  function resetParentSelection() {
    selectedParentId = null;
    document.querySelectorAll('.parent-goal-option').forEach(el => el.classList.remove('active'));
    const noneOpt = document.querySelector('.parent-goal-none');
    if (noneOpt) noneOpt.classList.add('active');
    const addBtn = document.getElementById('addGoalBtn');
    if (addBtn) addBtn.textContent = '+';
  }

  function handleAddGoal() {
    addGoal();
    document.getElementById('addGoalBtn')?.classList.add('clicked');
    setTimeout(() => document.getElementById('addGoalBtn')?.classList.remove('clicked'), 300);
  }

  function renderParentGoalDropdown() {
    const list = document.getElementById('parentGoalList');
    if (!list) return;
    list.innerHTML = '';
    const inputVal = (document.getElementById('newGoalInput')?.value || '').toLowerCase();
    const candidates = goals.filter(g => !g.completed && (!inputVal || g.text.toLowerCase().includes(inputVal)));

    if (!candidates.length) {
      list.innerHTML = '<div class="parent-goal-empty">No matching goals</div>';
      return;
    }
    candidates.forEach(g => {
      const opt = document.createElement('div');
      opt.className = `parent-goal-option ${selectedParentId === g.id ? 'active' : ''}`;
      opt.dataset.id = g.id;
      opt.innerHTML = `<span class="parent-icon">↳</span><span class="parent-goal-text">${escapeHTML(g.text)}</span>${g.category ? `<span class="goal-category" style="font-size:0.75rem;padding:2px 8px;margin-left:auto;">${escapeHTML(g.category)}</span>` : ''}`;
      opt.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectedParentId = selectedParentId === g.id ? null : g.id;
        renderParentGoalDropdown();
        const addBtn = document.getElementById('addGoalBtn');
        if (addBtn) addBtn.textContent = selectedParentId ? '↳+' : '+';
        document.querySelector('.parent-goal-none')?.classList.toggle('active', !selectedParentId);
      });
      list.appendChild(opt);
    });
  }

  function initParentGoalDropdown() {
    const input = document.getElementById('newGoalInput');
    const dropdown = document.getElementById('parentGoalDropdown');
    if (!input || !dropdown) return;

    input.addEventListener('focus', () => { renderParentGoalDropdown(); dropdown.classList.remove('hidden'); });
    input.addEventListener('input', () => { renderParentGoalDropdown(); });
    input.addEventListener('blur', () => { setTimeout(() => dropdown.classList.add('hidden'), 200); });

    const noneOpt = dropdown.querySelector('.parent-goal-none');
    if (noneOpt) {
      noneOpt.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectedParentId = null;
        renderParentGoalDropdown();
        noneOpt.classList.add('active');
        const addBtn = document.getElementById('addGoalBtn');
        if (addBtn) addBtn.textContent = '+';
      });
    }
  }

  function initDeadlineDateToggle() {
    const btn = document.getElementById('deadlineDateToggle');
    const inp = document.getElementById('newGoalDeadline');
    if (!btn || !inp) return;

    inp.classList.add('toolbar-date');

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const visible = !inp.classList.contains('hidden');
      inp.classList.toggle('hidden', visible);
      if (!visible) inp.focus();
      btn.classList.toggle('active', !visible);
    });

    inp.addEventListener('click', (e) => e.stopPropagation());
    inp.addEventListener('change', () => {
      const val = inp.value;
      if (val) {
        const d = new Date(val + 'T00:00:00');
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        btn.innerHTML = `📅 ${label}`;
      } else {
        btn.innerHTML = '📅 Deadline';
      }
      inp.classList.add('hidden');
      btn.classList.remove('active');
    });

    document.addEventListener('click', () => {
      inp.classList.add('hidden');
      btn.classList.remove('active');
    });
  }

  // ---- Categories ----
  function renderPickCategories() {
    const list = document.getElementById('pickCategoryList');
    if (!list) return;
    list.innerHTML = '';
    const cats = getCategoryList();
    const addTag = (name, isNull = false) => {
      const el = document.createElement('button');
      el.type='button';
      el.className = `category-tag ${(isNull && !selectedCategory) || selectedCategory === name ? 'active' : ''}`;
      el.textContent = isNull ? 'No Category' : name;
      el.setAttribute('aria-pressed',String(isNull?!selectedCategory:selectedCategory===name));
      if (!isNull) {
        const color = getCategoryColor(name);
        if (color) { el.style.borderLeft = `4px solid ${color}`; }
      }
      el.addEventListener('click', () => {
        selectedCategory = isNull ? null : (selectedCategory === name ? null : name);
        renderPickCategories();
        [...list.querySelectorAll('button')].find(b=>b.textContent===el.textContent)?.focus();
      });
      list.appendChild(el);
    };
    addTag(null, true);
    cats.forEach(c => addTag(c));
  }

  function renderFilterCategories() {
    const list = document.getElementById('filterCategoryList');
    if (!list) return;
    const activeLabel=list.contains(document.activeElement)?document.activeElement.textContent:null;
    list.innerHTML = '';

    const compSec = document.createElement('div'); compSec.className = 'filter-section';
    const compTitle = document.createElement('div'); compTitle.className = 'filter-section-title'; compTitle.textContent = 'Status';
    const compTags = document.createElement('div'); compTags.className = 'filter-tags';
    [['all', 'All'], ['completed', 'Completed ✓'], ['incomplete', 'Incomplete']].forEach(([val, label]) => {
      const t = document.createElement('button');
      t.className = `filter-tag ${(val === 'all' && !completionFilter) || completionFilter === val ? 'active' : ''}`;
      t.textContent = label; t.type='button'; t.setAttribute('aria-pressed',String(t.classList.contains('active')));
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        completionFilter = val === 'all' ? null : val;
        renderFilterCategories(); renderGoals();
      });
      compTags.appendChild(t);
    });
    compSec.appendChild(compTitle); compSec.appendChild(compTags); list.appendChild(compSec);

    const catSec = document.createElement('div'); catSec.className = 'filter-section';
    const catTitle = document.createElement('div'); catTitle.className = 'filter-section-title'; catTitle.textContent = 'Category';
    const catTags = document.createElement('div'); catTags.className = 'filter-tags';
    const allTag = document.createElement('button'); allTag.className = `filter-tag ${activeFilters.length === 0 ? 'active' : ''}`; allTag.textContent = 'All Categories';
    allTag.addEventListener('click', (e) => { e.stopPropagation(); activeFilters = []; renderFilterCategories(); renderGoals(); });
    catTags.appendChild(allTag);
    const categories = getCategoryList();
    categories.forEach(cat => {
      const t = document.createElement('button');
      const color = getCategoryColor(cat);
      t.className = `filter-tag ${activeFilters.includes(cat) ? 'active' : ''}`;
      t.textContent = cat;
      t.dataset.cat = cat;
      if (color && activeFilters.includes(cat)) { t.style.background = color + '33'; t.style.color = '#4a3429'; t.style.borderColor = color; }
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeFilters.includes(cat)) activeFilters = activeFilters.filter(f => f !== cat);
        else activeFilters.push(cat);
        renderFilterCategories(); renderGoals();
      });
      catTags.appendChild(t);
    });
    catSec.appendChild(catTitle); catSec.appendChild(catTags); list.appendChild(catSec);

    const dlSec = document.createElement('div'); dlSec.className = 'filter-section';
    const dlTitle = document.createElement('div'); dlTitle.className = 'filter-section-title'; dlTitle.textContent = 'Deadline';
    const dlTags = document.createElement('div'); dlTags.className = 'filter-tags';
    const dlAllTag = document.createElement('button');
    dlAllTag.className = `filter-tag ${!noDeadlineFilter ? 'active' : ''}`; dlAllTag.textContent = 'All Goals';
    dlAllTag.addEventListener('click', (e) => { e.stopPropagation(); noDeadlineFilter = false; renderFilterCategories(); renderGoals(); });
    const dlNoTag = document.createElement('button');
    dlNoTag.className = `filter-tag ${noDeadlineFilter ? 'active' : ''}`; dlNoTag.textContent = '📅 No Deadline Set';
    dlNoTag.addEventListener('click', (e) => { e.stopPropagation(); noDeadlineFilter = !noDeadlineFilter; renderFilterCategories(); renderGoals(); });
    dlTags.appendChild(dlAllTag); dlTags.appendChild(dlNoTag);
    dlSec.appendChild(dlTitle); dlSec.appendChild(dlTags); list.appendChild(dlSec);
    list.querySelectorAll('button').forEach(b=>{b.type='button';b.setAttribute('aria-pressed',String(b.classList.contains('active')));});
    if(activeLabel)[...list.querySelectorAll('button')].find(b=>b.textContent===activeLabel)?.focus();
  }

  async function addNewCategory() {
    const btn = document.querySelector('.tab-btn[data-tab="categories"]');
    if (btn) btn.click();
    else showCustomAlert('Open the Categories tab to manage categories.');
  }

  // ---- Sort ----
  function initSortDropdown() {
    const btn = document.getElementById('sortGoalsBtn');
    if (!btn) return;
    const sortDropdown = document.createElement('div');
    sortDropdown.className = 'sort-dropdown hidden'; sortDropdown.id = 'sortDropdown';

    const sortLabels = { category: 'Category', completion: 'Completion', text: 'Name', deadline: '📅 Deadline' };
    ['category', 'completion', 'text', 'deadline'].forEach(opt => {
      const el = document.createElement('button');
      el.type='button';
      el.className = `sort-option ${sortBy === opt ? 'active' : ''}`; el.dataset.sortBy = opt;
      el.setAttribute('aria-pressed',String(sortBy===opt));
      el.innerHTML = `${sortLabels[opt]} <span class="sort-arrow">${sortBy === opt ? (sortDirection === 'asc' ? '↑' : '↓') : ''}</span>`;
      el.addEventListener('click', () => {
        if (sortBy === opt) sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
        else { sortBy = opt; sortDirection = 'asc'; }
        updateSortUI(); sortGoals();
      });
      sortDropdown.appendChild(el);
    });

    btn.insertAdjacentElement('afterend', sortDropdown);
    wrapDropdown(btn, sortDropdown);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllDropdowns(btn);
      sortDropdown.classList.toggle('visible');
      sortDropdown.classList.toggle('hidden');
      btn.classList.toggle('active');btn.setAttribute('aria-expanded',String(!sortDropdown.classList.contains('hidden')));
    });
  }

  function updateSortUI() {
    document.querySelectorAll('.sort-option').forEach(opt => {
      const sb = opt.dataset.sortBy; opt.classList.toggle('active', sortBy === sb); opt.setAttribute('aria-pressed',String(sortBy===sb));
      const arrow = opt.querySelector('.sort-arrow');
      if (arrow) arrow.textContent = sortBy === sb ? (sortDirection === 'asc' ? '↑' : '↓') : '';
    });
  }

  function sortGoals() {
    if (sortBy === 'none') goals.sort((a,b) => a.id - b.id);
    else goals.sort((a,b) => {
      let cmp = 0;
      if (sortBy === 'category') cmp = (a.category||'zzz').localeCompare(b.category||'zzz');
      else if (sortBy === 'completion') cmp = a.completed === b.completed ? 0 : (a.completed ? 1 : -1);
      else if (sortBy === 'text') cmp = a.text.localeCompare(b.text);
      else if (sortBy === 'deadline') {
        const da = a.deadline ? new Date(a.deadline) : new Date('9999-12-31');
        const db = b.deadline ? new Date(b.deadline) : new Date('9999-12-31');
        cmp = da - db;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    saveData(); renderGoals();
  }

  function wrapDropdown(button, dropdown) {
    const wrapper = document.createElement('div');
    wrapper.className = 'goal-toolbar-menu';
    wrapper.style.cssText = 'position:relative;display:inline-block;';
    button.parentNode.insertBefore(wrapper, button);
    wrapper.appendChild(button); wrapper.appendChild(dropdown);
  }

  function closeAllDropdowns(except) {
    const items = [
      { btn: document.getElementById('pickCategoryToggle'), dd: document.getElementById('pickCategoryDropdown') },
      { btn: document.getElementById('sortGoalsBtn'), dd: document.getElementById('sortDropdown') },
      { btn: document.getElementById('filterCategoryBtn'), dd: document.getElementById('filterCategoryDropdown') },
    ];
    items.forEach(item => {
      if (!item.btn || !item.dd) return;
      if (item.btn !== except) {
        item.dd.classList.remove('visible'); item.dd.classList.add('hidden');
        item.btn.classList.remove('active'); item.btn.setAttribute('aria-expanded','false');
      }
    });
  }

  function checkDeadlinesOnLoad() {
    renderDeadlinesTab();
    setInterval(renderDeadlinesTab, 60 * 60 * 1000);
  }

  function init() {
    const addGoalBtn = document.getElementById('addGoalBtn');
    const newGoalInput = document.getElementById('newGoalInput');
    const pickCategoryToggle = document.getElementById('pickCategoryToggle');
    const pickCategoryDropdown = document.getElementById('pickCategoryDropdown');
    const addCategoryBtn = document.getElementById('addCategoryBtn');
    const filterCategoryBtn = document.getElementById('filterCategoryBtn');
    const filterCategoryDropdown = document.getElementById('filterCategoryDropdown');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const clearAllGoalsBtn = document.getElementById('clearAllGoalsBtn');

    if (!addGoalBtn) return;

    wrapDropdown(pickCategoryToggle, pickCategoryDropdown);
    wrapDropdown(filterCategoryBtn, filterCategoryDropdown);

    addGoalBtn.addEventListener('click', handleAddGoal);
    newGoalInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleAddGoal(); });

    pickCategoryToggle.addEventListener('click', (e) => {
      e.stopPropagation(); closeAllDropdowns(pickCategoryToggle);
      pickCategoryDropdown.classList.toggle('visible');
      pickCategoryDropdown.classList.toggle('hidden');
      pickCategoryToggle.classList.toggle('active'); pickCategoryToggle.setAttribute('aria-expanded',String(!pickCategoryDropdown.classList.contains('hidden')));
    });

    addCategoryBtn.addEventListener('click', addNewCategory);

    filterCategoryBtn.addEventListener('click', (e) => {
      e.stopPropagation(); closeAllDropdowns(filterCategoryBtn);
      filterCategoryDropdown.classList.toggle('visible');
      filterCategoryDropdown.classList.toggle('hidden');
      filterCategoryBtn.classList.toggle('active'); filterCategoryBtn.setAttribute('aria-expanded',String(!filterCategoryDropdown.classList.contains('hidden')));
    });

    clearFiltersBtn.addEventListener('click', () => {
      activeFilters = []; completionFilter = null; noDeadlineFilter = false;
      renderFilterCategories(); renderGoals();
      filterCategoryDropdown.classList.remove('visible'); filterCategoryDropdown.classList.add('hidden');
      filterCategoryBtn.classList.remove('active'); filterCategoryBtn.setAttribute('aria-expanded','false');
    });

    clearAllGoalsBtn.addEventListener('click', async () => {
      const ok = await showConfirm('Clear all goals? You can undo this immediately afterward.');
      if (ok) { if(typeof MainControlsModule!=='undefined')MainControlsModule.commitUndo();const removed=[...goals];offerUndo('Goals cleared',()=>{goals=[...removed.filter(g=>!goals.some(existing=>existing.id===g.id)),...goals];});goals = []; selectedGoalId = null; saveData(); updateMainProgress(); renderGoals(); renderDeadlinesTab(); }
    });

    document.addEventListener('click', (e) => {
      if (!pickCategoryToggle.contains(e.target) && !pickCategoryDropdown.contains(e.target)) {
        pickCategoryDropdown.classList.remove('visible'); pickCategoryDropdown.classList.add('hidden'); pickCategoryToggle.classList.remove('active'); pickCategoryToggle.setAttribute('aria-expanded','false');
      }
      if (!filterCategoryBtn.contains(e.target) && !filterCategoryDropdown.contains(e.target)) {
        filterCategoryDropdown.classList.remove('visible'); filterCategoryDropdown.classList.add('hidden'); filterCategoryBtn.classList.remove('active'); filterCategoryBtn.setAttribute('aria-expanded','false');
      }
      const sd = document.getElementById('sortDropdown');
      const sb = document.getElementById('sortGoalsBtn');
      if (sd && sb && !sb.contains(e.target) && !sd.contains(e.target)) {
        sd.classList.remove('visible'); sd.classList.add('hidden'); sb.classList.remove('active'); sb.setAttribute('aria-expanded','false');
      }
    });

    // Wire deadlines view toggle
    document.getElementById('dlViewListBtn')?.addEventListener('click', () => {
      deadlinesView = 'list';
      document.getElementById('dlViewListBtn').classList.add('active');
      document.getElementById('dlViewColBtn').classList.remove('active');
      renderDeadlinesViewContent();
    });
    document.getElementById('dlViewColBtn')?.addEventListener('click', () => {
      deadlinesView = 'column';
      document.getElementById('dlViewColBtn').classList.add('active');
      document.getElementById('dlViewListBtn').classList.remove('active');
      renderDeadlinesViewContent();
    });

    // Wire early shift button
    document.getElementById('dlEarlyShiftBtn')?.addEventListener('click', showEarlyShiftModal);

    initSortDropdown();
    initDeadlineDateToggle();
    checkRecurringGoals();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRecurringGoals();});
    setInterval(refreshRecurringGoals,60000);
    renderGoals();
    renderPickCategories();
    renderFilterCategories();
    updateMainProgress();
    checkDeadlinesOnLoad();
    // Initial focus belongs to the visitor or guided tour, not an unsolicited mobile keyboard.
  }

  function setGoalCompleted(id, completed) {
    const goal=goals.find(g=>String(g.id)===String(id));
    if (!goal || goal.completed === !!completed) return false;
    applyGoalCompletion(goal, !!completed);
    refreshGoalViews();
    return true;
  }

  // Timer completion uses a stable goal snapshot and the same durable journal
  // as the session rewards. A changed, deleted or ambiguous goal is not completed.
  function prepareTimerGoal(selected,completedAt,wantsGoalComplete=true){
    if(!selected)return null;
    if(!canMutate())throw Error('Goal data changed. Reload before saving this completion.');
    const matches=goals.filter(goal=>!goal.completed&&(selected.id!=null?goal.id===selected.id:goal.text===selected.text));
    if(matches.length!==1)return null;
    const goal=matches[0],subs=goal.subgoals||[],selectedSubs=selected.subgoals||[];
    const recurrence=goal.recurring||null,period=recurrence==='daily'?goal.lastResetDate:recurrence==='weekly'?goal.lastResetWeek:null;
    // A paused session belongs to the cycle it started in, not the next day's
    // or week's new goal. Legacy recurring saves without a period only earn focus.
    if(recurrence?(selected.recurring!==recurrence||!selected.recurrencePeriod||selected.recurrencePeriod!==period):!!selected.recurring)return null;
    if(goal.pendingGoalRewardId)return null;
    if(goal.text!==selected.text||subs.length!==selectedSubs.length||subs.some((sub,i)=>sub.text!==selectedSubs[i].text||(selectedSubs[i].id!=null&&sub.id!==selectedSubs[i].id)))return null;
    // New recovery snapshots track the starting checkbox state. When the
    // visitor edits the board while a timer is paused, untouched timer
    // checkboxes retain those newer board values. Legacy snapshots can
    // safely add a checked task, but cannot infer an intentional uncheck.
    const doneStates=selectedSubs.map((sub,i)=>typeof sub.initialDone==='boolean'
      ?(!!sub.done!==sub.initialDone?!!sub.done:!!subs[i].completed)
      :wantsGoalComplete?!!sub.done:!!sub.done||!!subs[i].completed);
    const complete=wantsGoalComplete||(subs.length>0&&doneStates.every(Boolean));
    if(!complete&&!doneStates.some((done,i)=>done!==!!subs[i].completed))return null;
    const today=new Date(completedAt);today.setHours(0,0,0,0);
    const rewardGoal={text:goal.text,category:goal.category||null,deadline:goal.deadline||null,subgoals:subs.map((sub,i)=>({text:sub.text,completed:doneStates[i]}))};
    return {...(!complete?{mode:'partial'}:{}),expected:JSON.stringify(goal),award:complete&&!goal.completionRewarded,isLate:!!(goal.deadline&&new Date(goal.deadline+'T00:00:00')<today),doneStates,rewardGoal};
  }
  function findTimerGoal(entry){
    if(!entry.goal)return null;
    const raw=localStorage.getItem('goals'),current=JSON.parse(raw||'[]');
    if(!Array.isArray(current))throw Error('Goal data cannot be read.');
    const completed=current.filter(goal=>goal?._lastTimerCompletionId===entry.id);
    if(completed.length===1)return {raw,current,goal:completed[0],alreadyApplied:true};
    const matching=current.filter(goal=>JSON.stringify(goal)===entry.goal.expected);
    if(matching.length!==1)throw Error('The saved goal changed before completion could finish. Preserve the pending completion and reload the original study data.');
    return {raw,current,goal:matching[0],alreadyApplied:false};
  }
  function validateTimerGoal(entry){findTimerGoal(entry);}
  function applyTimerGoalOnce(entry){
    const match=findTimerGoal(entry);if(!match||match.alreadyApplied)return;
    const {raw,current,goal}=match,index=current.indexOf(goal),manual=entry.goal.mode==='manual',partial=entry.goal.mode==='partial';
    const patch=(target,preserveChecks=false)=>{
      if(!preserveChecks){target.completed=!partial;(target.subgoals||[]).forEach((sub,i)=>{sub.completed=entry.goal.doneStates[i]??true;});}
      if(entry.goal.award)target.completionRewarded=true;
      target._lastTimerCompletionId=entry.id;
      if(manual){delete target.pendingGoalRewardId;delete target.pendingGoalRewardAt;}
    };
    patch(goal);
    const serialized=JSON.stringify(current);localStorage.setItem('goals',serialized);
    // Preserve live object identities while delayed Undo commits and the next
    // click handler is already holding a goal/subgoal reference.
    const live=goals[index];
    if(snapshotValid&&lastSavedGoals===raw&&live&&(live.id!=null?live.id===goal.id:live.text===goal.text)){
      patch(live,manual);lastSavedGoals=serialized;
    }else reloadSnapshot();
  }

  function completeGoalByIndex(goalIndex, subgoalDoneStates) {
    if (!canMutate()) return;
    const goal = goals[goalIndex];
    if (!goal) return;
    applyGoalCompletion(goal,true,false);
    if (goal.subgoals && goal.subgoals.length && subgoalDoneStates && subgoalDoneStates.length) {
      goal.subgoals.forEach((sg, i) => {
        if (subgoalDoneStates[i] != null) sg.completed = subgoalDoneStates[i];
      });
    }
    saveData();
  }

  return { init, renderGoals, updateMainProgress, getGoals, getCompletionRate,
           completeGoalByIndex, setGoalCompleted, setSubgoalCompleted, renderDeadlinesTab, addGoalProgrammatic,
           onCategoryDeleted, onCategoryRenamed, renderPickCategories, renderFilterCategories,
           applyPriorityOutlinesToBoard, reloadSnapshot, canMutate, prepareTimerGoal,validateTimerGoal,applyTimerGoalOnce,hasUncommittedGoalReward,resumePendingGoalRewards };
})();
