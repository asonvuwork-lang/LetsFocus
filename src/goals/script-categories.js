// =============================================
// CATEGORIES MODULE
// =============================================
const CategoriesModule = (function () {
  // Encode saved values before inserting them into HTML or quoted attributes.
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }


  const STORAGE_KEY = 'letsfocus_categories_v2';

  // Legacy base-drink list kept for getDrink() fallback compatibility
  const DRINKS = ['☕ Coffee', '🍵 Matcha', '🧋 Milk Tea', '🍊 Orange Juice', '🫖 Chamomile Tea', '🥤 Smoothie', '🍋 Lemonade', '🎲 Random'];

  // Full catalogue: base drinks + all shop collection drinks
  // drinkId matches DRINK_KEY_TO_RECIPE keys in script-drink.js
  const ALL_DRINKS = [
    // ── Base drinks (no shop unlock required) ──
    { id: '☕ Coffee',        label: '☕ Coffee',              rarity: 'base',      emoji: '☕' },
    { id: '🍵 Matcha',        label: '🍵 Matcha',              rarity: 'base',      emoji: '🍵' },
    { id: '🧋 Milk Tea',      label: '🧋 Milk Tea',            rarity: 'base',      emoji: '🧋' },
    { id: '🍊 Orange Juice',  label: '🍊 Orange Juice',        rarity: 'base',      emoji: '🍊' },
    { id: '🫖 Chamomile Tea', label: '🫖 Chamomile Tea',       rarity: 'base',      emoji: '🫖' },
    { id: '🥤 Smoothie',      label: '🥤 Smoothie',            rarity: 'base',      emoji: '🥤' },
    { id: '🍋 Lemonade',      label: '🍋 Lemonade',            rarity: 'base',      emoji: '🍋' },
    { id: '🎲 Random',        label: '🎲 Random',              rarity: 'base',      emoji: '🎲' },
    // ── Common collection ──
    { id: 'espresso',         label: 'Espresso',               rarity: 'common',    emoji: '☕' },
    { id: 'americano',        label: 'Americano',              rarity: 'common',    emoji: '🖤' },
    { id: 'flat_white',       label: 'Flat White',             rarity: 'common',    emoji: '🥛' },
    { id: 'hot_choc',         label: 'Hot Chocolate',          rarity: 'common',    emoji: '🍫' },
    // ── Uncommon collection ──
    { id: 'matcha_latte',     label: 'Matcha Latte',           rarity: 'uncommon',  emoji: '🍵' },
    { id: 'egg_coffee',       label: 'Egg Coffee',             rarity: 'uncommon',  emoji: '🥚' },
    { id: 'boba',             label: 'Brown Sugar Boba',       rarity: 'uncommon',  emoji: '🧋' },
    { id: 'caramel_mac',      label: 'Caramel Macchiato',      rarity: 'uncommon',  emoji: '🍮' },
    { id: 'latte',            label: 'Latte',                  rarity: 'uncommon',  emoji: '🥛' },
    { id: 'cappuccino',       label: 'Cappuccino',             rarity: 'uncommon',  emoji: '☁️' },
    { id: 'macchiato',        label: 'Macchiato',              rarity: 'uncommon',  emoji: '🫘' },
    // ── Rare collection ──
    { id: 'ca_phe_sua_da',    label: 'Vietnamese Coffee',         rarity: 'rare',      emoji: '🧊' },
    { id: 'lavender_latte',   label: 'Lavender Honey Latte',   rarity: 'rare',      emoji: '🪻' },
    { id: 'dalgona',          label: 'Dalgona Coffee',         rarity: 'rare',      emoji: '☁️' },
    { id: 'iced_matcha',      label: 'Iced Matcha',            rarity: 'rare',      emoji: '🌿' },
    { id: 'mocha',            label: 'Mocha',                  rarity: 'rare',      emoji: '🍫' },
    { id: 'irish_coffee',     label: 'Irish Coffee',           rarity: 'rare',      emoji: '🍀' },
    { id: 'vienna_coffee',    label: 'Vienna Coffee',          rarity: 'rare',      emoji: '🍦' },
    // ── Epic collection ──
    { id: 'rose_gold',        label: 'Rose Gold Latte',        rarity: 'epic',      emoji: '🌹' },
    { id: 'galaxy_brew',      label: 'Galaxy Cold Brew',       rarity: 'epic',      emoji: '🌌' },
    { id: 'midnight_esp',     label: 'Midnight Espresso',      rarity: 'epic',      emoji: '🌑' },
    { id: 'cherry_blossom',   label: 'Cherry Blossom Latte',   rarity: 'epic',      emoji: '🌸' },
    { id: 'affogato',         label: 'Affogato',               rarity: 'epic',      emoji: '🍨' },
    // ── Legendary collection ──
    { id: 'barista_secret',   label: "Barista's Secret Brew",  rarity: 'legendary', emoji: '🔮' },
    { id: 'golden_hour',      label: 'Golden Hour Latte',      rarity: 'legendary', emoji: '✨' },
    { id: 'aurora_brew',      label: 'Aurora Brew',            rarity: 'legendary', emoji: '🌈' },
    { id: 'the_void',         label: 'The Void',               rarity: 'legendary', emoji: '🕳️' },
    // Code-exclusive — not in shop/gacha pool, only via 'YouDeserveIt' code
    { id: 'birthday_cake',    label: 'Birthday Cake',          rarity: 'legendary', emoji: '🎂', codeExclusive: true },
  ];

  const RARITY_STYLE = {
    base:      { chalk: '#c4b49a', label: 'Base'      },
    common:    { chalk: '#d4c5a9', label: 'Common'    },
    uncommon:  { chalk: '#7ec8c8', label: 'Uncommon'  },
    rare:      { chalk: '#c39bd3', label: 'Rare'      },
    epic:      { chalk: '#f0a500', label: 'Epic'      },
    legendary: { chalk: '#ffd700', label: 'Legendary' },
  };

  // Stage options shown in the editor
  const STAGES = [
    { id: 'auto',        label: '🔄 Auto',        desc: 'Best stage based on owned equipment' },
    { id: 'house',       label: '🏠 House',        desc: 'No equipment needed — always available' },
    { id: 'signature',   label: '✦ Signature',    desc: 'Requires some equipment' },
    { id: 'mastercraft', label: '👑 Mastercraft',  desc: 'Requires full equipment set' },
  ];

  const DEFAULTS = [
    { id: 'study',    name: 'Study',    color: '#5a8a6a', drink: '🍵 Matcha' },
    { id: 'work',     name: 'Work',     color: '#6b4423', drink: '☕ Coffee' },
    { id: 'fitness',  name: 'Fitness',  color: '#c17f3a', drink: '🍊 Orange Juice' },
    { id: 'creative', name: 'Creative', color: '#7a5c8a', drink: '🧋 Milk Tea' },
    { id: 'personal', name: 'Personal', color: '#4a7a8a', drink: '🫖 Chamomile Tea' },
    { id: 'other',    name: 'Other',    color: '#8a6a5a', drink: '🎲 Random' },
  ];

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : JSON.parse(JSON.stringify(DEFAULTS));
    } catch(e) { return JSON.parse(JSON.stringify(DEFAULTS)); }
  }

  function save(cats) {
    requireWriter();
    if (hasPendingRename()) throw Error('Finish saving the pending category rename first.');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cats));
    document.dispatchEvent(new CustomEvent('letsfocus:datasave', { detail: { key: STORAGE_KEY } }));
  }

  // Category names are the persisted association in existing goals. Preserve that
  // schema and record only the old/new category identity, not a second copy of
  // all goals. A single-writer replay changes matching associations idempotently.
  const RENAME_KEY = 'letsfocus_pending_category_rename_v1';
  const nameKey = value => typeof value === 'string' ? value.toLowerCase() : null;
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  function requireWriter() {
    if (typeof TabGuardModule !== 'undefined' && !TabGuardModule.canWrite())
      throw Error('Editing access was lost. Reload before saving your category.');
  }
  function hasPendingRename() {
    try { return localStorage.getItem(RENAME_KEY) !== null; } catch (_) { return true; }
  }
  function readRename() {
    const raw = localStorage.getItem(RENAME_KEY);
    if (raw === null) return null;
    const entry = JSON.parse(raw);
    const valid = c => c && !Array.isArray(c) &&
      (typeof c.id === 'string' || Number.isFinite(c.id)) &&
      typeof c.name === 'string' && !!c.name.trim();
    if (entry?.version !== 1 || !valid(entry.before) || !valid(entry.after) ||
        entry.before.id !== entry.after.id || entry.before.name === entry.after.name)
      throw Error('The saved category rename cannot be read.');
    return entry;
  }
  function loadRenameCategories() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return JSON.parse(JSON.stringify(DEFAULTS));
    const cats = JSON.parse(raw);
    if (!Array.isArray(cats) || cats.some(c=>!c || typeof c.name!=='string'))
      throw Error('The saved categories cannot be read safely.');
    return cats;
  }
  function checkedCategory(cats, before, after) {
    const candidates = cats.filter(c => c.id === before.id);
    if (candidates.length !== 1 ||
        (!same(candidates[0],before) && !same(candidates[0],after)))
      throw Error('The category changed since editing began. Reopen the editor before saving.');
    if (cats.some(c => c.id !== before.id && nameKey(c.name) === nameKey(before.name)))
      throw Error('Another category has the original name. No goal associations were changed because they are ambiguous.');
    if (cats.some(c => c.id !== before.id && nameKey(c.name) === nameKey(after.name)))
      throw Error('That category name is already in use.');
    return candidates[0];
  }
  function replayRename() {
    requireWriter();
    const entry = readRename();
    if (!entry) return null;
    const {before,after} = entry;
    // Re-read durable records, never replace them with a stale editor snapshot.
    const cats = loadRenameCategories();
    const current = checkedCategory(cats,before,after);
    const oldName = nameKey(before.name);
    let changed = false;
    function updateGoal(goal) {
      if (!goal || typeof goal !== 'object' || Array.isArray(goal))
        throw Error('The saved goals cannot be read safely.');
      if (nameKey(goal.category) === oldName && goal.category !== after.name) { goal.category = after.name; changed = true; }
      if (Array.isArray(goal.subgoals)) goal.subgoals.forEach(updateGoal);
    }
    const raw = localStorage.getItem('goals');
    if (raw !== null) {
      const goals = JSON.parse(raw);
      if (!Array.isArray(goals)) throw Error('The saved goals cannot be read safely.');
      goals.forEach(updateGoal);
      if (changed) {
        requireWriter(); localStorage.setItem('goals',JSON.stringify(goals));
      }
    }
    // The early deadline shift is also a live category-name selection. Keep
    // the user's selection intact without rewriting history or deadlines.
    const shiftRaw = localStorage.getItem('letsfocus_early_shift');
    if (shiftRaw !== null) {
      let shift;
      try { shift = JSON.parse(shiftRaw); } catch (_) {}
      if (Array.isArray(shift?.categories) && shift.categories.some(c=>nameKey(c)===oldName && c!==after.name)) {
        shift.categories = shift.categories.map(c=>nameKey(c)===oldName?after.name:c);
        requireWriter(); localStorage.setItem('letsfocus_early_shift',JSON.stringify(shift));
      }
    }
    if (!same(current,after)) {
      requireWriter();
      localStorage.setItem(STORAGE_KEY,JSON.stringify(cats.map(c=>c.id===before.id?after:c)));
    }
    requireWriter(); localStorage.removeItem(RENAME_KEY);
    if (hasPendingRename()) throw Error('Could not finalize the saved category rename.');
    return entry;
  }
  function blockRename(error) {
    if (typeof TabGuardModule !== 'undefined') TabGuardModule.block(
      'Your category rename is waiting to be saved. '+(error?.message||'Check browser storage.')+
      ' Reload to finish it before changing any study data.');
  }
  function saveExistingCategory(existing, changes) {
    requireWriter();
    if (hasPendingRename()) throw Error('Finish saving the pending category rename first.');
    const cats = loadRenameCategories();
    const updated = {...existing,...changes,id:existing.id};
    if (existing.name === updated.name) {
      if (cats.filter(c=>c.id===existing.id).length !== 1 ||
          !cats.some(c=>same(c,existing))) throw Error('Reopen the editor; this category changed.');
      save(cats.map(c=>c.id===existing.id?updated:c)); return null;
    }
    checkedCategory(cats,existing,existing);
    if (cats.some(c=>c.id!==existing.id&&nameKey(c.name)===nameKey(updated.name)))
      throw Error('That category name is already in use.');
    if ((typeof CompletionJournalModule !== 'undefined' && CompletionJournalModule.hasPending()) ||
        (typeof GoalsModule !== 'undefined' && (!GoalsModule.canMutate() || GoalsModule.hasUncommittedGoalReward())) ||
        (typeof MainControlsModule !== 'undefined' && MainControlsModule.hasPendingUndo?.()) ||
        (typeof TimerModule !== 'undefined' && (TimerModule.hasActiveSession?.() || TimerModule.getPendingSession?.() || TimerModule.hasPendingCompletion?.())))
      throw Error('Finish or discard any saved session, and finish any pending goal action before renaming.');
    const entry = {version:1,before:existing,after:updated};
    // No live record changes before the durable intent succeeds.
    requireWriter(); localStorage.setItem(RENAME_KEY,JSON.stringify(entry));
    let result;
    try { result = replayRename(); }
    catch (error) { blockRename(error); throw error; }
    if (typeof GoalsModule !== 'undefined') GoalsModule.onCategoryRenamed(existing.name,updated.name);
    for (const key of ['goals',STORAGE_KEY])
      document.dispatchEvent(new CustomEvent('letsfocus:datasave',{detail:{key}}));
    return result;
  }

  function getAll() { return load(); }

  function getByName(name) {
    if (!name) return null;
    return load().find(c => c.name.toLowerCase() === name.toLowerCase()) || null;
  }

  function getColor(name) {
    const cat = getByName(name);
    return cat && /^#[0-9a-f]{6}$/i.test(cat.color) ? cat.color : '#8a6a5a';
  }

  function isDrinkAvailable(drinkId, ownedDrinks){
    const entry=ALL_DRINKS.find(d=>d.id===drinkId);
    if(!entry)return false;
    if(entry.rarity==='base')return true;
    const owned=ownedDrinks??(typeof ShopModule!=='undefined'?ShopModule.getOwned().drinks:[]);
    return Array.isArray(owned)&&owned.includes(drinkId);
  }

  function getDrink(name) {
    const cat = getByName(name);
    if (!cat) return null;
    const drinkId = cat.drink;
    if (!isDrinkAvailable(drinkId) || drinkId === '🎲 Random') {
      // Random from base drinks only (excluding Random itself)
      const pool = DRINKS.filter(d => d !== '🎲 Random');
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return drinkId;
  }

  // Returns the forced stage ('house'|'signature'|'mastercraft') or null for auto
  function getStage(name) {
    const cat = getByName(name);
    if (!cat || !cat.stage || cat.stage === 'auto') return null;
    return cat.stage;
  }

  // ---- Render the Categories Tab ----
  function renderTab() {
    const container = document.getElementById('categoriesTabContent');
    if (!container) return;
    const cats = load();

    container.innerHTML = `
      <div class="cat-tab-header">
        <h2>🏷️ Categories</h2>
        <p class="cat-tab-subtitle">Manage your goal categories, colors and drink pairings</p>
      </div>
      <div class="cat-list" id="catList"></div>
      <button class="cat-add-btn" id="catAddBtn">+ Add Category</button>
    `;

    const list = container.querySelector('#catList');
    cats.forEach(cat => list.appendChild(buildCatRow(cat, cats)));

    container.querySelector('#catAddBtn').addEventListener('click', () => {
      showCatEditor(null, cats);
    });
  }

  function buildCatRow(cat, cats) {
    const row = document.createElement('div');
    row.className = 'cat-row';
    const color = /^#[0-9a-f]{6}$/i.test(cat.color) ? cat.color : '#8b6f47';
    const r = parseInt(color.slice(1,3),16), g = parseInt(color.slice(3,5),16), b = parseInt(color.slice(5,7),16);
    const tint = `rgba(${r},${g},${b},0.08)`;
    const border = `rgba(${r},${g},${b},0.2)`;
    row.style.background = tint;
    row.style.borderColor = border;

    // Resolve drink display info
    const drinkEntry = ALL_DRINKS.find(d => d.id === cat.drink);
    const drinkLabel = drinkEntry ? `${drinkEntry.emoji} ${drinkEntry.label}${isDrinkAvailable(cat.drink)?'':' · 🔒 Locked (base drink until unlocked)'}` : '🎲 Random';
    const drinkRarityStyle = drinkEntry ? RARITY_STYLE[drinkEntry.rarity] : RARITY_STYLE.base;

    // Stage badge
    const stageId = cat.stage || 'auto';
    const stageEntry = STAGES.find(s => s.id === stageId) || STAGES[0];

    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;width:100%;">
        <div class="cat-row-color-dot" style="background:${color};" title="${escapeHTML(cat.color)}"></div>
        <div class="cat-row-info">
          <span class="cat-row-name">${escapeHTML(cat.name)}</span>
          <span class="cat-row-drink" style="color:${drinkRarityStyle.chalk}">${escapeHTML(drinkLabel)}</span>
          <span class="cat-row-stage">${stageEntry.label}</span>
        </div>
      </div>
      <div class="cat-row-actions">
        <button class="cat-row-btn edit-btn" aria-label="Edit ${escapeHTML(cat.name)}" title="Edit">✏️</button>
        <button class="cat-row-btn delete-btn" aria-label="Delete ${escapeHTML(cat.name)}" title="Delete">🗑</button>
      </div>
    `;

    row.querySelector('.edit-btn').addEventListener('click', () => showCatEditor(cat, cats));
    row.querySelector('.delete-btn').addEventListener('click', async () => {
      const ok = await showConfirm(`Delete category "${cat.name}"? Goals in this category will become uncategorized.`);
      if (!ok) return;
      const updated = cats.filter(c => c.id !== cat.id);
      save(updated);
      renderTab();
      if (typeof GoalsModule !== 'undefined') GoalsModule.onCategoryDeleted(cat.name);
    });

    return row;
  }

  function showCatEditor(existing, cats) {
    const modal = document.createElement('div');
    modal.className = 'cat-editor-modal-bg';
    const isNew = !existing;
    const current = existing || { id: Date.now().toString(), name: '', color: '#8b6f47', drink: '🎲 Random', stage: 'auto' };

    // Find the drink entry for display
    const currentDrinkEntry = ALL_DRINKS.find(d => d.id === current.drink) || ALL_DRINKS[7]; // default Random
    const currentStage = current.stage || 'auto';
    const ownedDrinks=typeof ShopModule!=='undefined'?(ShopModule.getOwned().drinks||[]):[];
    const currentLocked=!!current.drink&&currentDrinkEntry.id===current.drink&&!isDrinkAvailable(current.drink,ownedDrinks);

    // Group drinks by rarity for section headers
    const rarityOrder = ['base', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
    const grouped = {};
    rarityOrder.forEach(r => { grouped[r] = ALL_DRINKS.filter(d => d.rarity === r); });

    modal.innerHTML = `
      <div class="cat-editor-modal cat-editor-modal-wide">
        <h3 class="cat-editor-title">${isNew ? '+ New Category' : '✏️ Edit Category'}</h3>

        <label class="cat-editor-label" for="catNameInput">Name</label>
        <input class="cat-editor-input" id="catNameInput" type="text" value="${escapeHTML(current.name)}" placeholder="e.g. Study, Work, Fitness…" maxlength="30">

        <label class="cat-editor-label" for="catColorPicker">Color</label>
        <div class="cat-color-row">
          <input type="color" id="catColorPicker" value="${escapeHTML(current.color)}" class="cat-color-native">
          <div class="cat-color-presets">
            ${['#5a8a6a','#6b4423','#c17f3a','#7a5c8a','#4a7a8a','#8a6a5a','#c0392b','#2980b9','#27ae60','#8e44ad','#d35400','#16a085']
              .map(c => `<button type="button" class="cat-color-swatch ${c === current.color ? 'active' : ''}" data-color="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c===current.color}"></button>`).join('')}
          </div>
        </div>

        <label class="cat-editor-label" for="catDrinkSelected">Session Drink</label>
        <button type="button" class="cat-drink-selected" id="catDrinkSelected" aria-expanded="false" aria-controls="catDrinkCatalogue">
          <span class="cat-drink-sel-emoji">${currentDrinkEntry.emoji}</span>
          <span class="cat-drink-sel-name">${currentDrinkEntry.label}</span>
          <span class="cat-drink-sel-rarity" style="color:${RARITY_STYLE[currentDrinkEntry.rarity].chalk}">${currentLocked?'🔒 Locked':RARITY_STYLE[currentDrinkEntry.rarity].label}</span>
          <span class="cat-drink-sel-arrow" aria-hidden="true">▼</span>
        </button>
        <p class="cat-editor-hint" id="catDrinkLockHint" ${currentLocked?'':'hidden'}>Your saved drink is locked. Sessions use a free drink until you unlock it.</p>
        <div class="cat-drink-catalogue hidden" id="catDrinkCatalogue">
          ${rarityOrder.map(rarity => `
            <div class="cat-drink-section">
              <div class="cat-drink-section-header" style="color:${RARITY_STYLE[rarity].chalk}">${RARITY_STYLE[rarity].label}</div>
              <div class="cat-drink-section-grid">
                ${grouped[rarity].map(d => {
                  const locked=!isDrinkAvailable(d.id,ownedDrinks);
                  return `
                  <button type="button" class="cat-drink-catalogue-btn ${d.id === current.drink&&!locked ? 'active' : ''}"
                    data-id="${d.id}" data-emoji="${d.emoji}" data-label="${d.label}" data-rarity="${d.rarity}"
                    title="${d.label}${locked?' — Locked':''}" ${locked?'disabled':''}>
                    <span class="cat-dc-emoji">${d.emoji}</span>
                    <span class="cat-dc-name">${d.label}</span>
                    ${locked?`<span class="cat-dc-lock">🔒 ${d.codeExclusive?'Code unlock':'Locked'}</span>`:''}
                  </button>`;}).join('')}
              </div>
            </div>`).join('')}
        </div>

        <label class="cat-editor-label" style="margin-top:1rem;">Session Stage</label>
        <p class="cat-editor-hint">Override the drink stage shown during focus sessions.</p>
        <div class="cat-stage-grid" id="catStageGrid">
          ${STAGES.map(s => `
            <button class="cat-stage-btn ${s.id === currentStage ? 'active' : ''}" data-stage="${s.id}">
              <span class="cat-stage-label">${s.label}</span>
              <span class="cat-stage-desc">${s.desc}</span>
            </button>`).join('')}
        </div>

        <div class="cat-editor-actions">
          <button class="cat-editor-save">Save</button>
          <button class="cat-editor-cancel">Cancel</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    const closeEditor=()=>{if(typeof CafeA11y!=='undefined')CafeA11y.close(modal);modal.remove();};
    if(typeof CafeA11y!=='undefined')CafeA11y.open(modal,{label:isNew?'New category':'Edit category',cancel:closeEditor,initial:'#catNameInput'});

    // ── Color picker ──
    const colorPicker = modal.querySelector('#catColorPicker');
    const swatches = modal.querySelectorAll('.cat-color-swatch');
    let chosenColor = current.color;

    colorPicker.addEventListener('input', (e) => {
      chosenColor = e.target.value;
      swatches.forEach(s => {s.classList.toggle('active', s.dataset.color === chosenColor);s.setAttribute('aria-pressed',String(s.dataset.color===chosenColor));});
    });
    swatches.forEach(s => {
      s.addEventListener('click', () => {
        chosenColor = s.dataset.color;
        colorPicker.value = chosenColor;
        swatches.forEach(sw => {sw.classList.toggle('active', sw.dataset.color === chosenColor);sw.setAttribute('aria-pressed',String(sw.dataset.color===chosenColor));});
      });
    });

    // ── Drink catalogue toggle ──
    let chosenDrink = currentDrinkEntry.id;
    const drinkSelected = modal.querySelector('#catDrinkSelected');
    const drinkCatalogue = modal.querySelector('#catDrinkCatalogue');

    drinkSelected.addEventListener('click', () => {
      drinkCatalogue.classList.toggle('hidden');
      drinkSelected.setAttribute('aria-expanded',String(!drinkCatalogue.classList.contains('hidden')));
      drinkSelected.querySelector('.cat-drink-sel-arrow').textContent =
        drinkCatalogue.classList.contains('hidden') ? '▼' : '▲';
    });

    modal.querySelectorAll('.cat-drink-catalogue-btn').forEach(btn => {
      btn.setAttribute('aria-pressed',String(btn.dataset.id===chosenDrink));
      btn.addEventListener('click', () => {
        if(btn.disabled||!isDrinkAvailable(btn.dataset.id))return;
        chosenDrink = btn.dataset.id;
        modal.querySelector('#catDrinkLockHint').hidden=true;
        // Update selected display
        drinkSelected.querySelector('.cat-drink-sel-emoji').textContent = btn.dataset.emoji;
        drinkSelected.querySelector('.cat-drink-sel-name').textContent  = btn.dataset.label;
        const rs = RARITY_STYLE[btn.dataset.rarity];
        drinkSelected.querySelector('.cat-drink-sel-rarity').textContent  = rs.label;
        drinkSelected.querySelector('.cat-drink-sel-rarity').style.color = rs.chalk;
        // Mark active
        modal.querySelectorAll('.cat-drink-catalogue-btn').forEach(b => {b.classList.toggle('active', b.dataset.id === chosenDrink);b.setAttribute('aria-pressed',String(b.dataset.id===chosenDrink));});
        // Close catalogue
        drinkCatalogue.classList.add('hidden');
        drinkSelected.setAttribute('aria-expanded','false');drinkSelected.focus();
        drinkSelected.querySelector('.cat-drink-sel-arrow').textContent = '▼';
      });
    });

    // ── Stage picker ──
    let chosenStage = currentStage;
    modal.querySelectorAll('.cat-stage-btn').forEach(btn => {
      btn.setAttribute('aria-pressed',String(btn.dataset.stage===chosenStage));
      btn.addEventListener('click', () => {
        chosenStage = btn.dataset.stage;
        modal.querySelectorAll('.cat-stage-btn').forEach(b => {b.classList.toggle('active', b.dataset.stage === chosenStage);b.setAttribute('aria-pressed',String(b.dataset.stage===chosenStage));});
      });
    });

    // ── Modal actions ──
    modal.querySelector('.cat-editor-cancel').addEventListener('click', closeEditor);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeEditor(); });

    modal.querySelector('.cat-editor-save').addEventListener('click', () => {
      const name = modal.querySelector('#catNameInput').value.trim();
      if (!name) { showCustomAlert('Please enter a category name.'); return; }
      if(load().some(c=>c.id!==current.id&&String(c.name).trim().toLowerCase()===name.toLowerCase())){showCustomAlert('A category with that name already exists. Choose a different name.');return;}
      if(chosenDrink!==current.drink&&!isDrinkAvailable(chosenDrink)){showCustomAlert('Unlock that drink before selecting it.');return;}
      const updated = isNew
        ? [...cats, { id: current.id, name, color: chosenColor, drink: chosenDrink, stage: chosenStage }]
        : cats.map(c => c.id === current.id ? { ...c, name, color: chosenColor, drink: chosenDrink, stage: chosenStage } : c);
      try {
        if (isNew) save(updated);
        else saveExistingCategory(current,{name,color:chosenColor,drink:chosenDrink,stage:chosenStage});
      } catch (error) {
        if (!hasPendingRename()) showCustomAlert(error.message || 'Could not save category. Check browser storage.');
        return;
      }
      closeEditor();
      renderTab();
      document.getElementById('catAddBtn')?.focus();
      if (typeof GoalsModule !== 'undefined') GoalsModule.renderGoals();
    });
  }

  // ---- Inject color into category badges everywhere ----
  function injectCategoryStyles() {
    let styleEl = document.getElementById('cat-dynamic-styles');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'cat-dynamic-styles';
      document.head.appendChild(styleEl);
    }
    const cats = load();
    const rules = cats.map(cat => {
      const name = CSS.escape(String(cat.name));
      const color = /^#[0-9a-f]{6}$/i.test(cat.color) ? cat.color : "#8b6f47";
      return `.goal-category[data-cat="${name}"] { background: ${color}22; color: #4a3429; border-color: ${color}55; }
              .filter-tag[data-cat="${name}"].active { background: ${color}33; color: #4a3429; border-color: ${color}; }
              .cat-bill[data-cat="${name}"] { background: ${color}18; border-color: ${color}44; }`;
    }).join('\n');
    styleEl.textContent = rules;
  }

  function init() {
    injectCategoryStyles();
    // Re-inject when tab is opened
    document.querySelectorAll('.tab-btn[data-tab="categories"]').forEach(btn => {
      btn.addEventListener('click', () => { renderTab(); injectCategoryStyles(); });
    });
  }

  return { init, getAll, getByName, getColor, getDrink, isDrinkAvailable, getStage, renderTab, injectCategoryStyles, hasPendingRename, replayRename, blockRename, DRINKS, ALL_DRINKS };
})();
