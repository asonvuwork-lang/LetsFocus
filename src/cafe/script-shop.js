// =============================================
// SHOP MODULE — Beans Economy & Daily Shop
// =============================================
const ShopModule = (function () {
  // Encode saved values before inserting them into HTML or quoted attributes.
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }


  const STORAGE_KEY = 'letsfocus_shop';
  const BEANS_KEY   = 'letsfocus_beans';

  // ---- Full catalogue ----
  const DRINKS = [
    { id: 'espresso',       name: 'Espresso',              rarity: 'common',    cost: 25,  emoji: '☕', desc: 'A sharp, focused shot.' },
    { id: 'americano',      name: 'Americano',             rarity: 'common',    cost: 28,  emoji: '🖤', desc: 'Long and smooth.' },
    { id: 'flat_white',     name: 'Flat White',            rarity: 'common',    cost: 27,  emoji: '🥛', desc: 'Velvet meets espresso.' },
    { id: 'hot_choc',       name: 'Hot Chocolate',         rarity: 'common',    cost: 30,  emoji: '🍫', desc: 'Cozy comfort in a cup.' },
    { id: 'matcha_latte',   name: 'Matcha Latte',          rarity: 'uncommon',  cost: 50,  emoji: '🍵', desc: 'Earthy green serenity.' },
    { id: 'egg_coffee',     name: 'Egg Coffee',            rarity: 'uncommon',  cost: 55,  emoji: '🥚', desc: 'A Hanoi classic.' },
    { id: 'boba',           name: 'Brown Sugar Boba',      rarity: 'uncommon',  cost: 58,  emoji: '🧋', desc: 'Chewy pearls of joy.' },
    { id: 'caramel_mac',    name: 'Caramel Macchiato',     rarity: 'uncommon',  cost: 60,  emoji: '🍮', desc: 'Sweet caramel swirls.' },
    { id: 'ca_phe_sua_da',  name: 'Vietnamese Coffee',        rarity: 'rare',      cost: 80,  emoji: '🧊', desc: 'Cà phê sữa đá · condensed milk and ice.' },
    { id: 'lavender_latte', name: 'Lavender Honey Latte',  rarity: 'rare',      cost: 82,  emoji: '🪻', desc: 'Floral and dreamy.' },
    { id: 'dalgona',        name: 'Dalgona Coffee',        rarity: 'rare',      cost: 84,  emoji: '☁️', desc: 'Whipped to perfection.' },
    { id: 'iced_matcha',    name: 'Iced Matcha',           rarity: 'rare',      cost: 85,  emoji: '🌿', desc: 'Cool and vibrant.' },
    { id: 'rose_gold',      name: 'Rose Gold Latte',       rarity: 'epic',      cost: 120, emoji: '🌹', desc: 'Blush tones and magic.' },
    { id: 'galaxy_brew',    name: 'Galaxy Cold Brew',      rarity: 'epic',      cost: 125, emoji: '🌌', desc: 'Steeped in stardust.' },
    { id: 'midnight_esp',   name: 'Midnight Espresso',     rarity: 'epic',      cost: 128, emoji: '🌑', desc: 'Dark, intense, eternal.' },
    { id: 'cherry_blossom', name: 'Cherry Blossom Latte',  rarity: 'epic',      cost: 130, emoji: '🌸', desc: 'Fleeting beauty in a cup.' },
    { id: 'barista_secret', name: "Barista's Secret Brew", rarity: 'legendary', cost: 200, emoji: '🔮', desc: 'No one knows the recipe.' },
    { id: 'golden_hour',    name: 'Golden Hour Latte',     rarity: 'legendary', cost: 210, emoji: '✨', desc: 'Bottled sunset.' },
    { id: 'aurora_brew',    name: 'Aurora Brew',           rarity: 'legendary', cost: 220, emoji: '🌈', desc: 'Northern lights, liquid.' },
    { id: 'the_void',       name: 'The Void',              rarity: 'legendary', cost: 230, emoji: '🕳️', desc: 'Stare into it. It pours back.' },
    // New drinks (from enhanced recipe engine)
    { id: 'latte',          name: 'Latte',                 rarity: 'uncommon',  cost: 55,  emoji: '🥛', desc: 'Silky milk, velvety espresso.' },
    { id: 'cappuccino',     name: 'Cappuccino',            rarity: 'uncommon',  cost: 58,  emoji: '☁️', desc: 'Equal thirds of perfection.' },
    { id: 'macchiato',      name: 'Macchiato',             rarity: 'uncommon',  cost: 52,  emoji: '🫘', desc: 'Espresso stained with foam.' },
    { id: 'mocha',          name: 'Mocha',                 rarity: 'rare',      cost: 78,  emoji: '🍫', desc: 'Coffee meets chocolate.' },
    { id: 'irish_coffee',   name: 'Irish Coffee',          rarity: 'rare',      cost: 80,  emoji: '🍀', desc: 'Warmth with a little kick.' },
    { id: 'vienna_coffee',  name: 'Vienna Coffee',         rarity: 'rare',      cost: 82,  emoji: '🍦', desc: 'Crowned with whipped cream.' },
    { id: 'affogato',       name: 'Affogato',              rarity: 'epic',      cost: 115, emoji: '🍨', desc: 'Espresso drowns the gelato.' },
  ];

  // Starter recipes stay free and outside the shop's weighted purchase pool.
  const STARTER_DRINKS = [
    ['☕ Coffee','Coffee','☕'], ['🍵 Matcha','Matcha','🍵'], ['🧋 Milk Tea','Milk Tea','🧋'],
    ['🍊 Orange Juice','Orange Juice','🍊'], ['🫖 Chamomile Tea','Chamomile Tea','🫖'],
    ['🥤 Smoothie','Smoothie','🥤'], ['🍋 Lemonade','Lemonade','🍋'],
  ].map(([id,name,emoji]) => ({id,name,emoji,rarity:'common',starter:true,desc:'A complimentary house recipe. Always available.'}));
  const EXCLUSIVE_DRINKS = [{id:'birthday_cake',name:'Birthday Cake',emoji:'🎂',rarity:'legendary',desc:'A celebration in a cup.'}];
  function getCollectionDrinks() { return [...STARTER_DRINKS,...DRINKS,...EXCLUSIVE_DRINKS]; }
  function getDiscoveredDrinkCount() {
    const known = new Set([...DRINKS,...EXCLUSIVE_DRINKS].map(drink => drink.id));
    return new Set(getOwned().drinks.filter(id => known.has(id))).size;
  }
  function notifyCollectionChange() {
    if (typeof XPModule !== 'undefined') XPModule.checkAchievements(XPModule.load());
  }

  const EQUIPMENT = [
    { id: 'ice_bucket',       name: 'Ice Bucket',         cost: 80,  emoji: '🪣', desc: 'Essential for iced drinks.' },
    { id: 'frother',          name: 'Milk Frother',       cost: 100, emoji: '🫧', desc: 'Velvety foam on command.' },
    { id: 'syrup_shelf',      name: 'Syrup Shelf',        cost: 120, emoji: '🍶', desc: 'Endless flavour options.' },
    { id: 'boba_cooker',      name: 'Boba Cooker',        cost: 130, emoji: '🫕', desc: 'Perfect pearls every time.' },
    { id: 'steam_wand',       name: 'Steam Wand',         cost: 150, emoji: '💨', desc: 'Pro-grade microfoam.' },
    { id: 'crushed_ice',      name: 'Crushed Ice Maker',  cost: 160, emoji: '❄️', desc: 'Snow-fine ice, instantly.' },
    { id: 'espresso_machine', name: 'Espresso Machine',   cost: 180, emoji: '⚙️', desc: 'The heart of the café.' },
    { id: 'petal_press',      name: 'Petal Press',        cost: 200, emoji: '🌺', desc: 'Extract floral essences.' },
    { id: 'pour_over',        name: 'Pour Over Set',      cost: 200, emoji: '☕', desc: 'Ritual precision brewing.' },
    { id: 'oat_dispenser',    name: 'Oat Milk Dispenser', cost: 170, emoji: '🌾', desc: 'Barista oat, on tap.' },
    { id: 'cold_brew_tower',  name: 'Cold Brew Tower',    cost: 220, emoji: '🗼', desc: '24-hour drip perfection.' },
    { id: 'gold_flake',       name: 'Gold Flake Jar',     cost: 250, emoji: '✨', desc: 'A touch of opulence.' },
    { id: 'siphon',           name: 'Siphon Brewer',      cost: 280, emoji: '🧪', desc: 'Science meets ceremony.' },
  ];

  // Rarity weights by rank level (1-10)
  const RARITY_TABLE = [
    { common:65, uncommon:25, rare:9,  epic:1,  legendary:0  }, // lv1
    { common:65, uncommon:25, rare:9,  epic:1,  legendary:0  }, // lv2
    { common:50, uncommon:30, rare:15, epic:4,  legendary:1  }, // lv3
    { common:50, uncommon:30, rare:15, epic:4,  legendary:1  }, // lv4
    { common:35, uncommon:30, rare:22, epic:10, legendary:3  }, // lv5
    { common:35, uncommon:30, rare:22, epic:10, legendary:3  }, // lv6
    { common:20, uncommon:28, rare:30, epic:17, legendary:5  }, // lv7
    { common:20, uncommon:28, rare:30, epic:17, legendary:5  }, // lv8
    { common:10, uncommon:20, rare:30, epic:28, legendary:12 }, // lv9
    { common:10, uncommon:20, rare:30, epic:28, legendary:12 }, // lv10
  ];

  const COMBO_PAIRS = [
    { items:['espresso_machine','gold_flake'],  name:'The Gilded Shot',    bonus:15 },
    { items:['cold_brew_tower','ice_bucket'],   name:'Arctic Drip Kit',    bonus:20 },
    { items:['boba_cooker','syrup_shelf'],      name:'Bubble Factory',     bonus:18 },
    { items:['siphon','pour_over'],             name:'The Alchemist Set',  bonus:25 },
    { items:['steam_wand','frother'],           name:'Foam Artisan Kit',   bonus:15 },
    { items:['petal_press','oat_dispenser'],    name:'The Garden Brew',    bonus:20 },
  ];

  const RARITY_META = {
    common:    { label:'Common',    chalk:'#d4c5a9', glow:'rgba(212,193,169,0.3)' },
    uncommon:  { label:'Uncommon',  chalk:'#7ec8c8', glow:'rgba(126,200,200,0.3)' },
    rare:      { label:'Rare',      chalk:'#c39bd3', glow:'rgba(195,155,211,0.35)' },
    epic:      { label:'Epic',      chalk:'#f0a500', glow:'rgba(240,165,0,0.3)'   },
    legendary: { label:'Legendary', chalk:'#ffd700', glow:'rgba(255,215,0,0.45)'  },
    equipment: { label:'Equipment', chalk:'#a8c5a0', glow:'rgba(168,197,160,0.3)' },
  };

  // ---- Storage ----
  function loadShopForWrite() {
    const raw=localStorage.getItem(STORAGE_KEY);
    const data=raw===null?{}:JSON.parse(raw);
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Shop data needs to be recovered before saving.');
    return data;
  }
  function loadShop() { try { return loadShopForWrite(); } catch (_) { return {}; } }
  function saveShop(d) { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); }
  function getBeans(data = loadShop()) {
    // The wallet and inventory now use the same atomic storage record. Older
    // browser data still reads from the original separate beans key.
    if(Number.isFinite(data.bean_balance)&&data.bean_balance>=0)return data.bean_balance;
    try { return Math.max(0, parseInt(localStorage.getItem(BEANS_KEY)||'0',10)||0); } catch (_) { return 0; }
  }
  function saveWallet(data,balance) {
    if(!Number.isFinite(balance)||balance<0)throw Error('Invalid bean balance.');
    data.bean_balance=balance;
    saveShop(data); // Commit ownership, history, refunds and resulting balance together.
    // Keep the old key as a compatibility mirror; its failure cannot undo the
    // already committed wallet and must not be reported as a failed purchase.
    try { localStorage.setItem(BEANS_KEY,String(balance)); } catch (_) {}
  }
  function creditCompletionOnce(id,delta,entry){
    const data=loadShopForWrite();
    if(data._lastCompletionId===id)return data._lastCompletionOrderBonus||0;
    if(!Number.isFinite(delta)||delta<0)throw Error('Invalid completion bean credit.');
    const bonus=typeof DailyOrdersModule!=='undefined'?DailyOrdersModule.claim(data,entry):0;
    data._lastCompletionId=id;
    data._lastCompletionOrderBonus=bonus;
    saveWallet(data,getBeans(data)+delta+bonus); // Order marker and balance commit together.
    return bonus;
  }
  function getDailyOrders(day){
    const data=loadShopForWrite();
    if(typeof DailyOrdersModule==='undefined')return [];
    // No order creation while another journal is waiting to be applied.
    const pending=(typeof CompletionJournalModule!=='undefined'&&CompletionJournalModule.hasPending())||
      (typeof TimerModule!=='undefined'&&TimerModule.hasPendingCompletion?.());
    if(pending)return data.daily_orders?.days?.[day]||[];
    if(typeof TabGuardModule!=='undefined'&&!TabGuardModule.canWrite())return [];
    const {orders,created}=DailyOrdersModule.ensureDay(data,day);
    if(created)saveWallet(data,getBeans(data)); // Snapshot existing balance atomically with the order board.
    return orders;
  }

  function getOwned(d = loadShop()) {
    return { drinks: Array.isArray(d.owned_drinks) ? d.owned_drinks : [], equipment: Array.isArray(d.owned_equipment) ? d.owned_equipment : [], activeDrink: d.active_drink||null };
  }
  function isOwned(id) { const o=getOwned(); return o.drinks.includes(id)||o.equipment.includes(id); }

  // ---- Beans earning ----
  function awardBeans(amount, reason) {
    const d=loadShopForWrite();
    saveWallet(d,getBeans(d)+amount);
    updateBeanDisplay();
    showBeansToast('+' + amount + ' ☕ ' + reason);
  }

  function showBeansToast(msg) {
    const t = document.createElement('div');
    t.className = 'beans-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2500);
  }

  // Reconcile rendered offers against the authoritative wallet record, not
  // the owned flag saved when today's menu was generated. Update in place:
  // a full shop redraw would throw away an unfinished Mystery Brews reveal.
  const fullOffers=[],sideOffers=[];
  function ownsOffer(owned,slot) {
    return (slot.type==='drink'?owned.drinks:owned.equipment).includes(slot.id);
  }
  function setOfferHidden(el,hidden) {
    if(!el)return;
    el.hidden=hidden;
    if(hidden)el.classList?.add('hidden');else el.classList?.remove('hidden');
  }
  function syncOfferCards(owned=getOwned()) {
    for(const offer of fullOffers){
      if(offer.card.isConnected===false)continue;
      const value=ownsOffer(owned,offer.slot);
      if(value===offer.owned)continue;
      const hadFocus=document.activeElement===offer.button;
      offer.owned=value;
      if(value)offer.card.classList.add('chalk-owned');else offer.card.classList.remove('chalk-owned');
      setOfferHidden(offer.discount,value);setOfferHidden(offer.price,value);
      setOfferHidden(offer.button,value);setOfferHidden(offer.stamp,!value);
      if(offer.button)offer.button.disabled=value;
      // A newly owned product can no longer be ordered. Don't leave keyboard
      // focus on a hidden control; move it to the visible confirmation.
      if(value&&hadFocus&&offer.stamp){offer.stamp.tabIndex=-1;offer.stamp.focus?.({preventScroll:true});}
    }
    for(const offer of sideOffers){
      if(offer.row.isConnected===false)continue;
      const value=ownsOffer(owned,offer.slot);
      if(value===offer.owned)continue;
      offer.owned=value;
      if(value)offer.row.classList.add('owned');else offer.row.classList.remove('owned');
      setOfferHidden(offer.oldPrice,value);
      if(offer.costEl)offer.costEl.textContent=value?'✓':offer.cost+' ☕';
    }
  }
  function updateBeanDisplay() {
    const d=loadShop(),n=getBeans(d);
    document.querySelectorAll('.beans-count').forEach(el => el.textContent = n.toLocaleString());
    syncOfferCards(getOwned(d));
    updateRollButtons(n);
  }

  // ---- Daily shop slots ----
  function todayUTC() { return new Date().toISOString().slice(0,10); }

  function canUseShop(){
    return (typeof TabGuardModule==='undefined'||TabGuardModule.canWrite())&&
      (typeof CompletionJournalModule==='undefined'||!CompletionJournalModule.hasPending())&&
      (typeof TimerModule==='undefined'||!TimerModule.hasPendingCompletion?.());
  }
  function priceOf(slot){return slot.discount?Math.floor(slot.cost*(1-slot.discount/100)):slot.cost;}
  function getShopSlots(day=todayUTC()) {
    const d = loadShopForWrite();
    if (d.slots_date === day && Array.isArray(d.slots) && d.slots.length === 4) {
      // Stored slots may come from a backup: descriptions and SVG identifiers must
      // come from the shipped catalog, never from serialized display markup.
      const owned=getOwned(d);
      const restored = d.slots.map(slot => {
        if (!slot || typeof slot !== 'object') return null;
        const item = [...DRINKS, ...EQUIPMENT].find(item => item.id === slot.id);
        if (!item) return null;
        const type=DRINKS.some(drink=>drink.id===item.id)?'drink':'equipment';
        return { ...item, type,
          owned: ownsOffer(owned,{id:item.id,type}), discount: Number.isFinite(slot.discount) ? Math.max(0, Math.min(100, slot.discount)) : 0,
          comboId: typeof slot.comboId === 'string' ? slot.comboId : '',
          comboBonus: Number.isFinite(slot.comboBonus) ? Math.max(0, slot.comboBonus) : 0 };
      });
      if (restored.every(Boolean)) return restored;
    }
    if(!canUseShop())throw Error('Shop restock is waiting for safe editing access.');
    const slots = generateSlots();
    d.slots_date = day;
    d.slots = slots;
    saveShop(d);
    return slots;
  }

  function getUserLevel() {
    const xp = JSON.parse(localStorage.getItem('letsfocus_xp')||'{}').totalXP || 0;
    const RANK_XP = [0,100,250,500,900,1400,2000,3000,4500,7000];
    let level = 1;
    for (let i=0;i<RANK_XP.length;i++) { if (xp >= RANK_XP[i]) level = i+1; }
    return Math.max(1, Math.min(10, level));
  }

  function rollRarity(level) {
    const w = RARITY_TABLE[level-1];
    const roll = Math.random()*100; let cum=0;
    for (const [r,wt] of [['common',w.common],['uncommon',w.uncommon],['rare',w.rare],['epic',w.epic],['legendary',w.legendary]]) {
      cum += wt; if (roll < cum) return r;
    }
    return 'common';
  }

  function generateSlots() {
    const level    = getUserLevel();
    const owned    = getOwned();
    const allOwned = [...owned.drinks, ...owned.equipment];
    const slots = [];
    const used  = new Set();

    // 15% combo chance — 2 equipment items linked
    if (Math.random() < 0.15) {
      const eligible = COMBO_PAIRS.filter(cp =>
        cp.items.every(id => EQUIPMENT.find(e => e.id === id) && !allOwned.includes(id))
      );
      if (eligible.length) {
        const combo = eligible[Math.floor(Math.random() * eligible.length)];
        combo.items.forEach(id => {
          const item = EQUIPMENT.find(e => e.id === id);
          if (item && slots.length < 2) {
            slots.push({ ...item, type:'equipment', comboId:combo.name, comboBonus:combo.bonus,
                         owned: allOwned.includes(id), discount: calcTimeDiscount(id) });
            used.add(id);
          }
        });
      }
    }

    // Fill remaining slots — alternate drinks and equipment roughly 70/30
    while (slots.length < 4) {
      const rarity   = rollRarity(level);
      const useDrink = Math.random() < 0.7;

      // Primary candidates: drinks or equipment matching rarity
      let candidates = useDrink
        ? DRINKS.filter(d => !used.has(d.id) && d.rarity === rarity)
        : EQUIPMENT.filter(e => !used.has(e.id));

      // Fallback 1: same type, any rarity
      if (!candidates.length) {
        candidates = useDrink
          ? DRINKS.filter(d => !used.has(d.id))
          : EQUIPMENT.filter(e => !used.has(e.id));
      }
      // Fallback 2: anything unused
      if (!candidates.length) {
        candidates = [...DRINKS, ...EQUIPMENT].filter(x => !used.has(x.id));
      }
      if (!candidates.length) break;

      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const type = DRINKS.find(d => d.id === pick.id) ? 'drink' : 'equipment';
      slots.push({ ...pick, type, owned: allOwned.includes(pick.id), discount: calcTimeDiscount(pick.id) });
      used.add(pick.id);
    }
    return slots;
  }

  function calcTimeDiscount(id) {
    const h = new Date().getHours();
    if (['espresso','americano','ca_phe_sua_da'].includes(id) && h>=6 && h<10) return 30;
    if (['lavender_latte','hot_choc','dalgona'].includes(id) && h>=20 && h<23) return 20;
    return 0;
  }

  function msUntilMidnightUTC() {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()+1)) - now;
  }

  // ---- Buy ----
  function shopSaveError() {
    showCustomAlert('Your purchase could not be saved. No beans were charged. Check browser storage and try again.');
  }
  function tryCollectionRefresh() {
    try { notifyCollectionChange(); } catch (_) {
      // Ownership is already durable. A later refresh can update achievements;
      // never describe a successfully committed purchase as unsaved.
    }
  }
  function isVisibleOffer(container){return !!container&&!document.hidden&&!container.closest?.('.hidden,[hidden]');}
  function refreshVisibleOffers(){
    const full=document.getElementById('shopTabContent'),side=document.getElementById('sideShopContent');
    if(!canUseShop())return;
    // The roll results must remain visible until the current reveal finishes.
    if(!isRolling&&isVisibleOffer(full))try{renderShopTab();}catch(_){}
    if(isVisibleOffer(side))try{renderSideShop();}catch(_){}
  }
  function staleOffer(){
    refreshVisibleOffers();
    showCustomAlert('These specials have changed. Choose your item again. No beans were charged.');
    return false;
  }
  function buyItem(slotIndex,expectedId,expectedDay=todayUTC(),expectedPrice=null) {
    if(!canUseShop())return false;
    let slot;
    try {
      const day=todayUTC();
      // A matching ID alone is not enough: yesterday's card may advertise a
      // different discount even when the same item reappears in the same slot.
      if(expectedDay!==day)return staleOffer();
      const slots=getShopSlots(day);slot=slots[slotIndex];
      const d=loadShopForWrite();
      if(!slot||d.slots_date!==day||todayUTC()!==day||
        (expectedId&&slot.id!==expectedId)||(expectedPrice!==null&&priceOf(slot)!==expectedPrice))return staleOffer();
      const owned=slot.type==='drink'?d.owned_drinks:d.owned_equipment;
      if(Array.isArray(owned)&&owned.includes(slot.id)){try{updateBeanDisplay();}catch(_){}showCustomAlert('You already own this!');return false;}
      const cost=priceOf(slot);
      const beans=getBeans(d);
      if(beans<cost){showCustomAlert('Not enough ☕ beans!\nYou need '+cost+' but have '+beans+'.\n\nEarn beans by focusing and completing goals.');return false;}
      if(slot.type==='drink')d.owned_drinks=[...(owned||[]),slot.id];
      else d.owned_equipment=[...(owned||[]),slot.id];
      slots[slotIndex].owned=true;d.slots=slots;
      if(!canUseShop())return false;
      if(todayUTC()!==day)return staleOffer();
      saveWallet(d,beans-cost);
    } catch (_) { shopSaveError(); return false; }
    // Presentation failures cannot undo (or retry) an already committed order.
    tryCollectionRefresh();
    try { updateBeanDisplay();showBeansToast('🛍️ Purchased: '+slot.name+'!'); }
    catch (_) { showCustomAlert('Purchase saved. Reopen the shop or Collection to see your item.'); }
    return true;
  }

  function setActiveDrink(drinkId) {
    if(!canUseShop())return;
    const d = loadShopForWrite(); d.active_drink = drinkId; saveShop(d);
  }

  // ---- Side shop (in aside) ----
  function renderSideShop() {
    const container = document.getElementById('sideShopContent');
    if (!container||!canUseShop()) return;
    const day=todayUTC();
    const slots = getShopSlots(day).slice(0,3); // show first 3 in sidebar
    const owned = getOwned();
    updateBeanDisplay();

    sideOffers.length=0;
    container.innerHTML = '';
    slots.forEach((slot, i) => {
      const isOwnedNow = ownsOffer(owned,slot);
      const cost = slot.discount ? Math.floor(slot.cost*(1-slot.discount/100)) : slot.cost;
      const meta = RARITY_META[slot.rarity || 'equipment'];
      const row = document.createElement('div');
      row.className = 'side-shop-row' + (isOwnedNow ? ' owned' : '');
      row.innerHTML = `
        <span class="side-shop-emoji">${slot.emoji}</span>
        <div class="side-shop-info">
          <div class="side-shop-name">${slot.name}</div>
          <div class="side-shop-rarity" style="color:${meta.chalk}">${meta.label}</div>
        </div>
        <div class="side-shop-price-col">
          ${slot.discount ? `<span class="side-shop-old${isOwnedNow?' hidden':''}" ${isOwnedNow?'hidden':''}>${slot.cost}</span>` : ''}
          <span class="side-shop-cost">${isOwnedNow ? '✓' : cost + ' ☕'}</span>
        </div>
      `;
      const offer={row,slot,cost,owned:isOwnedNow,oldPrice:row.querySelector?.('.side-shop-old'),costEl:row.querySelector?.('.side-shop-cost')};
      sideOffers.push(offer);
      row.addEventListener('click', () => {if(!offer.owned)buyItem(i,slot.id,day,cost);});
      container.appendChild(row);
    });

    // Countdown
    const cdEl = document.createElement('div');
    cdEl.className = 'side-shop-countdown';
    cdEl.id = 'sideShopCountdown';
    container.appendChild(cdEl);
    _sideDisplayDay=day;
    updateSideCountdown(false);
    if(!_sideCountdownTimer)_sideCountdownTimer=setInterval(()=>updateSideCountdown(),1000);
  }

  // Date-aware countdowns refresh only a visible shop; no hidden-page writes,
  // no refresh during a pending completion, and no repeated quota alerts.
  let _sideCountdownTimer=null,_sideDisplayDay=null,_sideRestockAttempt=-Infinity;
  function updateSideCountdown(allowRefresh=true) {
    const el = document.getElementById('sideShopCountdown');
    if (!el) { clearInterval(_sideCountdownTimer); _sideCountdownTimer = null; return; }
    if(_sideDisplayDay!==todayUTC()){
      el.textContent='Restock ready';
      if(allowRefresh&&isVisibleOffer(document.getElementById('sideShopContent'))&&canUseShop()&&Date.now()-_sideRestockAttempt>=10000){
        _sideRestockAttempt=Date.now();try{renderSideShop();}catch(_){el.textContent='Restock unavailable. Reopen the shop to retry.';}
      }
      return;
    }
    const ms = msUntilMidnightUTC();
    const h = Math.floor(ms/3600000), m = Math.floor((ms%3600000)/60000), s = Math.floor((ms%60000)/1000);
    el.textContent = `Restock ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (!_sideCountdownTimer) _sideCountdownTimer = setInterval(()=>updateSideCountdown(), 1000);
  }

  // ---- Full Shop Tab — chalkboard menu style ----
  let _fullCountdownTimer = null;
  let _fullRestockAttempt=-Infinity;
  const fullCardRAFs=new Map();
  function renderShopTab() {
    const container = document.getElementById('shopTabContent');
    if (!container||!canUseShop()) return;
    const day=todayUTC();
    const beans = getBeans();
    const slots = getShopSlots(day);
    const owned=getOwned();
    fullOffers.length=0;
    for(const handle of fullCardRAFs.values())cancelAnimationFrame(handle);
    fullCardRAFs.clear();
    updateBeanDisplay();

    container.innerHTML = `
      <div class="chalkboard-shop">
        <div class="chalk-header">
          <div class="chalk-title-row">
            <h2 class="chalk-title">☕ Today's Specials</h2>
            <div class="chalk-beans-display">
              <span class="chalk-beans-icon">☕</span>
              <span class="chalk-beans-val beans-count">${beans.toLocaleString()}</span>
              <span class="chalk-beans-label">beans</span>
            </div>
          </div>
          <div class="chalk-subtitle">Hand-picked for you · Restock in <span id="shopCountdownInline">—</span></div>
          <div class="chalk-earn-hint">Earn: +1/min focus · +10 goal · +20 Pomodoro · +25 achievement</div>
        </div>

        <div class="chalk-menu-board">
          <div class="chalk-divider-top"></div>
          <div class="chalk-slots" id="chalkSlots"></div>
          <div class="chalk-divider-bottom"></div>
        </div>

        <div class="chalk-footer-note">✦ Rarity and prices change daily at midnight UTC ✦</div>
      </div>
    `;

    const slotsEl = container.querySelector('#chalkSlots');
    // Track RAF handles per card to cancel cleanly on mouseleave
    const cardRAFs = fullCardRAFs;

    slots.forEach((slot, i) => {
      const isOwnedNow = ownsOffer(owned,slot);
      const cost = slot.discount ? Math.floor(slot.cost*(1-slot.discount/100)) : slot.cost;
      const rarKey = slot.rarity || 'equipment';
      const meta = RARITY_META[rarKey];
      const isDrink = slot.type === 'drink';
      const uid = slot.id + '_' + i;

      const card = document.createElement('div');
      card.className = `chalk-card chalk-rarity-${rarKey}${isOwnedNow ? ' chalk-owned' : ''}${slot.comboId ? ' chalk-combo' : ''}`;

      // Cup preview HTML (drinks only) — shows at 100% by default
      const cupPreviewHTML = isDrink ? `
        <div class="chalk-cup-preview" id="cupPreview_${uid}">
          ${typeof DrinkModule !== 'undefined'
            ? DrinkModule.generateShopCupSVG(slot.id, 100, uid)
            : `<div style="font-size:3rem;line-height:1">${slot.emoji}</div>`}
        </div>
        <div class="chalk-cup-label">preview</div>
      ` : `<div class="chalk-card-emoji">${slot.emoji}</div>`;

      card.innerHTML = `
        ${slot.comboId ? `<div class="chalk-combo-tag">🔗 Combo Set</div>` : ''}
        ${cupPreviewHTML}
        <div class="chalk-card-rarity-pill" style="background:${meta.glow}22;border-color:${meta.chalk}55;color:${meta.chalk}">
          ${meta.label}
        </div>
        <div class="chalk-card-name">${slot.name}</div>
        <div class="chalk-card-desc">${slot.desc}</div>
        ${slot.discount ? `
          <div class="chalk-discount${isOwnedNow?' hidden':''}" ${isOwnedNow?'hidden':''}>-${slot.discount}% ${slot.discount>=30 ? '☕ Morning deal' : '🌙 Evening deal'}</div>
          <div class="chalk-price-row${isOwnedNow?' hidden':''}" ${isOwnedNow?'hidden':''}>
            <span class="chalk-price-old">${slot.cost} ☕</span>
            <span class="chalk-price-final">${cost} ☕</span>
          </div>
        ` : `<div class="chalk-price-row${isOwnedNow?' hidden':''}" ${isOwnedNow?'hidden':''}><span class="chalk-price-final">${cost} ☕</span></div>`}
        <div class="chalk-owned-stamp${isOwnedNow?'':' hidden'}" ${isOwnedNow?'':'hidden'}>✓ In Your Collection</div>
        <button class="chalk-buy-btn${isOwnedNow?' hidden':''}" data-index="${i}" ${isOwnedNow?'hidden disabled':''}>Order</button>
        ${slot.comboId ? `<div class="chalk-combo-note">Part of <em>${escapeHTML(slot.comboId)}</em></div>` : ''}
      `;

      // ---- Hover fill animation (drinks only, desktop only) ----
      if (isDrink && typeof DrinkModule !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
        const cupEl = card.querySelector(`#cupPreview_${uid}`);

        card.addEventListener('mouseenter', () => {
          // Cancel any existing RAF for this card
          if (cardRAFs.has(card)) {
            cancelAnimationFrame(cardRAFs.get(card));
            cardRAFs.delete(card);
          }
          const DURATION = 2200; // ms for 0 → 100%
          const start = performance.now();

          function tick(now) {
            const elapsed = now - start;
            const pct = Math.min(100, (elapsed / DURATION) * 100);
            if (cupEl) cupEl.innerHTML = DrinkModule.generateShopCupSVG(slot.id, pct, uid);
            if (pct < 100) {
              cardRAFs.set(card, requestAnimationFrame(tick));
            } else {
              cardRAFs.delete(card);
            }
          }
          cardRAFs.set(card, requestAnimationFrame(tick));
        });

        card.addEventListener('mouseleave', () => {
          // Cancel fill animation
          if (cardRAFs.has(card)) {
            cancelAnimationFrame(cardRAFs.get(card));
            cardRAFs.delete(card);
          }
          // Snap back to full cup
          if (cupEl) cupEl.innerHTML = DrinkModule.generateShopCupSVG(slot.id, 100, uid);
        });
      }

      const offer={card,slot,owned:isOwnedNow,price:card.querySelector('.chalk-price-row'),
        discount:card.querySelector('.chalk-discount'),button:card.querySelector('.chalk-buy-btn'),
        stamp:card.querySelector('.chalk-owned-stamp')};
      fullOffers.push(offer);
      offer.button.addEventListener('click', () => {if(!offer.owned)buyItem(i,slot.id,day,cost);});
      slotsEl.appendChild(card);
    });

    // countdown
    clearInterval(_fullCountdownTimer);
    const updateFull = (allowRefresh=true) => {
      const el = document.getElementById('shopCountdownInline');
      if (!el) { clearInterval(_fullCountdownTimer); return; }
      if(day!==todayUTC()){
        el.textContent=isRolling?'Restock after your reveal':'Restock ready';
        if(allowRefresh&&!isRolling&&isVisibleOffer(container)&&canUseShop()&&Date.now()-_fullRestockAttempt>=10000){
          const hadFocus=container.contains?.(document.activeElement);
          _fullRestockAttempt=Date.now();
          try {
            renderShopTab();
            // A new day's menu replaces the old order buttons. Keep keyboard
            // users in the menu rather than focusing a detached purchase button.
            if(hadFocus){const heading=container.querySelector('.chalk-title');if(heading){heading.tabIndex=-1;heading.focus?.({preventScroll:true});}}
          }catch(_){el.textContent='Restock unavailable. Reopen the shop to retry.';}
        }
        return;
      }
      const ms = msUntilMidnightUTC();
      const h=Math.floor(ms/3600000),m=Math.floor((ms%3600000)/60000),s=Math.floor((ms%60000)/1000);
      el.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    };
    updateFull(false);
    _fullCountdownTimer = setInterval(()=>updateFull(), 1000);

    // ---- Roll panel (below the 4 daily slots) ----
    renderRollPanel(container);
  }

  // =============================================
  // ROLL SYSTEM — Mystery Brews
  // =============================================
  const ROLL_COST_SINGLE = 30;
  const ROLL_COST_TEN    = 250;
  const ROLL_REFUND_DUPE = 8;
  const ROLL_HISTORY_MAX = 10;

  // Rarity weights for rolling (flat, level-independent for simplicity & fairness)
  const ROLL_WEIGHTS = { common: 55, uncommon: 28, rare: 12, epic: 4, legendary: 1 };

  let isRolling = false; // prevent double-clicks during animation

  function rollRarityForGacha() {
    const r = Math.random() * 100;
    let cum = 0;
    for (const [rarity, weight] of Object.entries(ROLL_WEIGHTS)) {
      cum += weight;
      if (r < cum) return rarity;
    }
    return 'common';
  }

  function pickDrinkByRarity(rarity) {
    const pool = DRINKS.filter(d => d.rarity === rarity);
    if (!pool.length) return DRINKS[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function stageRoll(d) {
    const rarity=rollRarityForGacha(),drink=pickDrinkByRarity(rarity);
    const owned=Array.isArray(d.owned_drinks)?d.owned_drinks:[];
    const isNew=!owned.includes(drink.id);
    if(isNew)d.owned_drinks=[...owned,drink.id];

    // Stage every draw, including duplicate refunds and history, without any writes.
    if(!Array.isArray(d.rollHistory))d.rollHistory=[];
    d.rollHistory.unshift({id:drink.id,rarity:drink.rarity,emoji:drink.emoji,name:drink.name,isNew,ts:Date.now()});
    d.rollHistory=d.rollHistory.slice(0,ROLL_HISTORY_MAX);
    d.rollCount=(Number.isSafeInteger(d.rollCount)&&d.rollCount>=0?d.rollCount:0)+1;
    return {drink,isNew,rarity};
  }
  function doRolls(count,cost) {
    if(isRolling||!canUseShop())return false;
    let results;
    try {
      const d=loadShopForWrite(),beans=getBeans(d);
      if(beans<cost){showBeansToast('Need '+(cost-beans)+' more ☕ beans');return false;}
      isRolling=true;
      results=Array.from({length:count},()=>stageRoll(d));
      const refund=results.filter(result=>!result.isNew).length*ROLL_REFUND_DUPE;
      saveWallet(d,beans-cost+refund);
    } catch (_) {
      isRolling=false;
      try{updateRollButtons();}catch(_){}
      shopSaveError();return false;
    }

    const finish=()=>{
      // Always release the lock, even if the user left the shop or the reveal failed.
      isRolling=false;
      try{updateRollHistory();updateBeanDisplay();}catch(_){}
    };
    tryCollectionRefresh();
    try {
      updateBeanDisplay();
      renderRollReveal(results,finish);
    } catch (_) {
      finish();
      showCustomAlert('Roll saved. Reopen the shop or Collection to see your results.');
    }
    return true;
  }
  function doSingleRoll() { return doRolls(1,ROLL_COST_SINGLE); }
  function doTenRoll() { return doRolls(10,ROLL_COST_TEN); }

  function renderRollReveal(results, onDone) {
    const stage = document.getElementById('rollRevealStage');
    if (!stage) { onDone(); return; }

    const RARITY_META_R = {
      common:    { chalk: '#d4c5a9', label: 'Common'    },
      uncommon:  { chalk: '#7ec8c8', label: 'Uncommon'  },
      rare:      { chalk: '#c39bd3', label: 'Rare'      },
      epic:      { chalk: '#f0a500', label: 'Epic'      },
      legendary: { chalk: '#ffd700', label: 'Legendary' },
    };

    stage.innerHTML = '<div class="roll-reveal-cards" id="rollRevealCards"></div>';
    const container = stage.querySelector('#rollRevealCards');

    results.forEach((result, i) => {
      const meta = RARITY_META_R[result.rarity] || RARITY_META_R.common;
      const card = document.createElement('div');
      card.className = `roll-card rarity-${result.rarity}`;
      card.innerHTML = `
        <div class="roll-card-emoji">${result.drink.emoji}</div>
        <div class="roll-card-name">${result.drink.name}</div>
        <div class="roll-card-rarity" style="color:${meta.chalk}">${meta.label}</div>
        <div class="roll-card-badge ${result.isNew ? 'new-badge' : 'dupe-badge'}">
          ${result.isNew ? '✨ New!' : `+${ROLL_REFUND_DUPE} ☕`}
        </div>
      `;
      container.appendChild(card);

      // Staggered flip animation
      setTimeout(() => {
        card.classList.add('roll-card-flip');
      }, i * 140);
    });

    // All cards revealed — call onDone
    const totalDelay = results.length * 140 + 600;
    setTimeout(onDone, totalDelay);
  }

  function updateRollButtons(beans=getBeans()) {
    const singleBtn = document.getElementById('rollSingleBtn');
    const tenBtn    = document.getElementById('rollTenBtn');
    const needEl    = document.getElementById('rollNeedMsg');

    if (!singleBtn) return;

    const canSingle = beans >= ROLL_COST_SINGLE;
    const canTen    = beans >= ROLL_COST_TEN;

    singleBtn.disabled = !canSingle || isRolling;
    if(tenBtn)tenBtn.disabled = !canTen || isRolling;

    if (needEl) {
      if (!canSingle) {
        needEl.textContent = `You need ${ROLL_COST_SINGLE - beans} more beans for a single roll`;
        needEl.style.display = 'block';
      } else if (!canTen) {
        needEl.textContent = `You need ${ROLL_COST_TEN - beans} more beans for 10× roll`;
        needEl.style.display = 'block';
      } else {
        needEl.style.display = 'none';
      }
    }
  }

  function updateRollHistory() {
    const strip = document.getElementById('rollHistoryStrip');
    if (!strip) return;
    const d = loadShop();
    const history = d.rollHistory || [];
    if (!history.length) { strip.innerHTML = ''; return; }

    strip.innerHTML = history.map(h => `
      <div class="roll-history-pip rarity-${escapeHTML(h.rarity)}" title="${escapeHTML(h.name)}">
        ${escapeHTML(h.emoji)}
        <span class="pip-tip">${escapeHTML(h.name)} · ${escapeHTML(h.rarity)}${h.isNew ? ' · ✨ New' : ''}</span>
      </div>
    `).join('');
  }

  function renderRollPanel(container) {
    const beans = getBeans();
    const canSingle = beans >= ROLL_COST_SINGLE;
    const canTen    = beans >= ROLL_COST_TEN;
    const d = loadShop();
    const history = d.rollHistory || [];

    const panel = document.createElement('div');
    panel.className = 'roll-panel';
    panel.innerHTML = `
      <div class="roll-panel-header">
        <div class="roll-panel-title">🎰 Mystery Brews</div>
        <div class="roll-panel-sub">Roll for a random drink · Duplicates refund ${ROLL_REFUND_DUPE} ☕ beans</div>
      </div>

      <div class="roll-btn-row">
        <button class="roll-btn roll-btn-single" id="rollSingleBtn" ${!canSingle || isRolling ? 'disabled' : ''}>
          ☕ Roll ×1
          <span class="roll-btn-cost">${ROLL_COST_SINGLE} beans</span>
        </button>
        <button class="roll-btn roll-btn-ten" id="rollTenBtn" ${!canTen || isRolling ? 'disabled' : ''}>
          ✨ Roll ×10
          <span class="roll-btn-cost">${ROLL_COST_TEN} beans · save 50</span>
        </button>
      </div>

      ${!canSingle ? `<div class="roll-btn-need" id="rollNeedMsg">You need ${ROLL_COST_SINGLE - beans} more beans for a single roll</div>` : '<div class="roll-btn-need" id="rollNeedMsg" style="display:none"></div>'}

      <div class="roll-reveal-stage" id="rollRevealStage"></div>

      ${history.length ? `
        <div class="roll-history-label">Recent rolls</div>
        <div class="roll-history-strip" id="rollHistoryStrip">
          ${history.map(h => `
            <div class="roll-history-pip rarity-${escapeHTML(h.rarity)}">
              ${escapeHTML(h.emoji)}
              <span class="pip-tip">${escapeHTML(h.name)} · ${escapeHTML(h.rarity)}${h.isNew ? ' · ✨ New' : ''}</span>
            </div>
          `).join('')}
        </div>
      ` : `<div class="roll-history-strip" id="rollHistoryStrip"></div>`}
    `;

    container.appendChild(panel);

    panel.querySelector('#rollSingleBtn').addEventListener('click', doSingleRoll);
    panel.querySelector('#rollTenBtn').addEventListener('click', doTenRoll);
  }

  // =============================================
  // END ROLL SYSTEM
  // =============================================

  // =============================================
  // CODE REDEMPTION SYSTEM
  // =============================================
  const CODES_KEY = 'letsfocus_codes_redeemed';
  const SECRET_CODES = {
    'MasterBrew': {
      reward: 'master_collection',
      message: '👑 All drinks unlocked, including Birthday Cake! All equipment is yours — every recipe can reach Mastercraft. Choose Auto or Mastercraft in your category settings.',
    },
    'YouDeserveIt': {
      reward:  'drink',
      drinkId: 'birthday_cake',
      message: '🎂 Birthday Cake unlocked! Check your Collection.',
    },
  };

  const normalizeCode = code => String(code ?? '').replace(/\s+/g, '').toLowerCase();
  function getRedeemedCodes(data=loadShop()) {
    // Modern records contain rewards AND their redemption markers in one
    // authoritative write. A restored empty list deliberately overrides a
    // stale legacy mirror; otherwise a pre-redemption backup cannot redeem.
    let source=data.redeemed_codes;
    if(!Object.hasOwn(data,'redeemed_codes')){
      try{source=JSON.parse(localStorage.getItem(CODES_KEY)||'[]');}catch(_){source=[];}
    }
    return [...new Set((Array.isArray(source)?source:[]).filter(code=>typeof code==='string').map(normalizeCode).filter(Boolean))];
  }
  function shopSnapshotForBackup(){
    const data=loadShopForWrite();
    return {...data,redeemed_codes:getRedeemedCodes(data)};
  }

  function redeemCodeResult(code, registry = SECRET_CODES, now = Date.now()) {
    if(!canUseShop())return {ok:false,status:'storage',message:'Finish saving your study data before redeeming a code.'};
    const normalised = normalizeCode(code);
    if (!normalised) return { ok: false, status: 'empty', message: 'Enter a code first.' };
    const matchKey = Object.keys(registry).find(k => normalizeCode(k) === normalised);
    if (!matchKey) return { ok: false, status: 'unknown', message: 'Code not recognised. Check the spelling and try again.' };
    let d;
    try{
      d=loadShopForWrite();
      for(const key of ['owned_drinks','owned_equipment','code_drinks','redeemed_codes']){
        if(d[key]!=null&&(!Array.isArray(d[key])||!d[key].every(value=>typeof value==='string')))throw Error('Invalid saved collection');
      }
    }catch(_){return {ok:false,status:'storage',message:'Your collection needs recovery before redeeming a code.'};}
    if (getRedeemedCodes(d).includes(normalised)) {
      return { ok: false, status: 'redeemed', message: 'You already redeemed this code. Your rewards are in your Collection.' };
    }
    const entry = registry[matchKey];
    if (entry.expiresAt && Date.parse(entry.expiresAt) <= now) {
      return { ok: false, status: 'expired', message: 'This code has expired. Try another code.' };
    }
    // Unlock the drink reward
    if (entry.reward === 'drink') {
      if (!d.owned_drinks) d.owned_drinks = [];
      if (!d.owned_drinks.includes(entry.drinkId)) {
        d.owned_drinks.push(entry.drinkId);
      }
      // Also mark in code-exclusive list for collection rendering
      if (!Array.isArray(d.code_drinks)) d.code_drinks = [];
      if (!d.code_drinks.includes(entry.drinkId)) {
        d.code_drinks.push(entry.drinkId);
      }
    }
    if (entry.reward === 'master_collection') {
      const exclusiveDrinks = Object.values(SECRET_CODES)
        .filter(reward => reward.reward === 'drink').map(reward => reward.drinkId);
      d.owned_drinks = [...new Set([...(d.owned_drinks || []), ...DRINKS.map(drink => drink.id), ...exclusiveDrinks])];
      d.owned_equipment = [...new Set([...(d.owned_equipment || []), ...EQUIPMENT.map(item => item.id)])];
      d.code_drinks = [...new Set([...(d.code_drinks || []), ...exclusiveDrinks])];
    }
    // Save the reward and its redemption marker together; retries cannot duplicate rewards.
    d.redeemed_codes = [...new Set([...getRedeemedCodes(d), normalised])];
    try { saveShop(d); }
    catch(e) { return { ok: false, status: 'storage', message: 'Your browser could not save this reward. Free some browser storage or allow site storage, then try again.' }; }
    try { localStorage.setItem(CODES_KEY, JSON.stringify(d.redeemed_codes)); } catch(e) {}
    try{if(typeof CollectionModule!=='undefined')CollectionModule.renderCollectionTab();if(typeof CategoriesModule!=='undefined')CategoriesModule.renderTab();}catch(_){}
    tryCollectionRefresh();
    try{updateBeanDisplay();}catch(_){}
    return { ok: true, status: 'success', message: entry.message };
  }

  function redeemCode(code) {
    const result = redeemCodeResult(code);
    showCustomAlert(result.message);
    return result.ok;
  }

  function getCodeDrinks() {
    const d = loadShop();
    return Array.isArray(d.code_drinks)?d.code_drinks:[];
  }

  function showCodeModal() {
    const existing = document.getElementById('codeRedeemModal');
    if (existing) { existing.remove(); return; }

    const modal = document.createElement('div');
    modal.id = 'codeRedeemModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'codeRedeemTitle');
    const opener = document.activeElement;
    const close = () => { modal.remove(); opener?.focus(); };
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(40,22,10,0.72);
      z-index:20000;display:flex;align-items:center;justify-content:center;
      backdrop-filter:blur(4px);
    `;
    modal.innerHTML = `
      <div style="
        background:rgba(245,241,235,0.98);border-radius:20px;
        padding:2rem 2.2rem;max-width:380px;width:90%;
        box-shadow:0 20px 60px rgba(0,0,0,0.4);
        border:2px solid rgba(139,111,71,0.25);
        text-align:center;
        font-family:'Playfair Display',serif;
      ">
        <div style="font-size:2.8rem;margin-bottom:0.6rem;">🎟️</div>
        <h2 id="codeRedeemTitle" style="color:#4a3429;font-size:1.5rem;margin-bottom:0.4rem;">Redeem a Code</h2>
        <p style="font-family:'Source Sans Pro',sans-serif;font-size:0.85rem;color:#8b6f47;margin-bottom:1.4rem;">
          Enter a special code to unlock exclusive drinks.
        </p>
        <input id="codeRedeemInput" type="text" aria-label="Redeem code" aria-describedby="codeRedeemFeedback" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Enter your code…"
          style="
            width:100%;padding:12px 16px;
            border:2px solid rgba(139,111,71,0.25);border-radius:12px;
            font-family:'Source Sans Pro',sans-serif;font-size:1rem;
            background:rgba(245,241,235,0.9);color:#4a3429;
            margin-bottom:1rem;box-sizing:border-box;
            transition:border-color 0.2s ease;outline:none;
          "/>
        <p id="codeRedeemFeedback" role="status" aria-live="polite" style="font-family:Arial,sans-serif;font-size:0.9rem;line-height:1.5;color:#74452c;min-height:1.5em;margin:0 0 1rem;"></p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="codeRedeemSubmit" style="
            background:linear-gradient(135deg,#8b6f47,#6b5139);
            color:#f5f1eb;border:none;padding:12px 28px;
            border-radius:12px;font-family:'Playfair Display',serif;
            font-size:1rem;font-weight:600;cursor:pointer;flex:1;
          ">Redeem</button>
          <button id="codeRedeemCancel" style="
            background:rgba(245,241,235,0.8);color:#6b5139;
            border:2px solid rgba(139,111,71,0.25);padding:12px 20px;
            border-radius:12px;font-family:'Playfair Display',serif;
            font-size:1rem;cursor:pointer;
          ">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const input = modal.querySelector('#codeRedeemInput');
    input.focus();
    input.addEventListener('focus', () => input.style.borderColor = 'rgba(139,111,71,0.6)');
    input.addEventListener('blur',  () => input.style.borderColor = 'rgba(139,111,71,0.25)');

    const submitButton = modal.querySelector('#codeRedeemSubmit');
    const cancelButton = modal.querySelector('#codeRedeemCancel');
    const feedback = modal.querySelector('#codeRedeemFeedback');
    const submit = () => {
      const result = redeemCodeResult(input.value);
      feedback.textContent = result.message;
      input.setAttribute('aria-invalid', String(!result.ok));
      input.style.borderColor = result.ok ? '#567044' : '#b64c32';
      if (result.ok) {
        input.disabled = true;
        submitButton.hidden = true;
        cancelButton.textContent = 'Done';
        cancelButton.focus();
      } else input.focus();
    };
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      input.style.borderColor = 'rgba(139,111,71,0.6)';
      feedback.textContent = '';
    });
    submitButton.addEventListener('click', submit);
    cancelButton.addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    modal.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' && e.target === input) { e.preventDefault(); submit(); }
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const controls = [input, submitButton, cancelButton].filter(el => !el.disabled && !el.hidden);
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function init() {
    updateBeanDisplay();
    // Wire the Enter Code button in the sidebar
    document.getElementById('enterCodeBtn')?.addEventListener('click', showCodeModal);
  }

  return { init, awardBeans, creditCompletionOnce, getDailyOrders, getBeans, getOwned, isOwned, setActiveDrink,
           renderShopTab, renderSideShop, updateBeanDisplay, DRINKS, EQUIPMENT,
           doSingleRoll, doTenRoll, redeemCode, getCodeDrinks, showCodeModal, getCollectionDrinks, getDiscoveredDrinkCount, shopSnapshotForBackup };
})();
