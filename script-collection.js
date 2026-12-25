// =============================================
// COLLECTION MODULE — My Collection Tab
// =============================================
const CollectionModule = (function () {

  // Decorative names and café recipe notes only; the craft manifest owns eligibility.
  const DRINK_DETAILS = {
    espresso:       { tier1:'☕ House Espresso',       tier2:'🥛 Signature Shot',        tier3:'👑 Mastercraft Ristretto',
                      recipe:{ ingredients:['18g espresso grounds','30ml water','optional: sugar'], method:'Pull a 9-bar shot for 25–30s. Serve immediately.', time:'Anytime', temp:'90–96°C' } },
    americano:      { tier1:'☕ House Americano',      tier2:'🥛 Long Black',             tier3:'👑 Reserve Americano',
                      recipe:{ ingredients:['2 shots espresso','180ml hot water'], method:'Pull shots, pour hot water first then shots on top.', time:'Morning', temp:'88°C' } },
    flat_white:     { tier1:'☕ House Flat White',     tier2:'🥛 Cortado',               tier3:'👑 Latte Art Flat White',
                      recipe:{ ingredients:['2 ristretto shots','120ml whole milk'], method:'Steam milk to 60°C, pour over shots in a tight spiral.', time:'Morning', temp:'60°C' } },
    hot_choc:       { tier1:'☕ Hot Chocolate',        tier2:'🥛 Dark Mocha',            tier3:'👑 Barista Mocha',
                      recipe:{ ingredients:['2 tbsp cocoa powder','200ml milk','sugar to taste','cream'], method:'Heat milk, whisk in cocoa, top with steamed foam.', time:'Evening', temp:'65°C' } },
    matcha_latte:   { tier1:'🍵 House Matcha',         tier2:'🥛 Matcha Latte',          tier3:'👑 Ceremonial Matcha',
                      recipe:{ ingredients:['2 tsp ceremonial matcha','30ml hot water','150ml steamed oat milk'], method:'Whisk matcha into a smooth paste with water, then pour steamed milk over.', time:'Afternoon', temp:'75°C' } },
    egg_coffee:     { tier1:'🥚 House Egg Coffee',     tier2:'🥛 Cà Phê Trứng',         tier3:'👑 Hanoi Reserve',
                      recipe:{ ingredients:['2 egg yolks','2 tsp condensed milk','1 shot robusta espresso'], method:'Beat yolks with condensed milk until pale and fluffy. Pour over espresso.', time:'Morning', temp:'70°C' } },
    boba:           { tier1:'🧋 House Boba',           tier2:'🥛 Brown Sugar Boba',      tier3:'👑 Mastercraft Boba',
                      recipe:{ ingredients:['50g tapioca pearls','200ml oat milk','brown sugar syrup','ice'], method:'Cook pearls 20min, caramelise syrup, layer over crushed ice and milk.', time:'Afternoon', temp:'Cold' } },
    caramel_mac:    { tier1:'☕ House Macchiato',      tier2:'🥛 Caramel Macchiato',     tier3:'👑 Mastercraft Macchiato',
                      recipe:{ ingredients:['vanilla syrup','150ml whole milk','2 shots espresso','caramel drizzle'], method:'Foam milk over vanilla syrup, pour shots through foam, finish with caramel.', time:'Afternoon', temp:'65°C' } },
    ca_phe_sua_da:  { tier1:'🧊 Iced Coffee',          tier2:'🥛 Vietnamese Coffee',        tier3:'👑 Saigon Reserve',
                      recipe:{ ingredients:['robusta dark roast','2 tbsp condensed milk','crushed ice'], method:'Brew through phin filter directly onto condensed milk. Pour over crushed ice.', time:'Morning', temp:'Cold' } },
    lavender_latte: { tier1:'💜 Lavender Milk',        tier2:'🥛 Lavender Honey Latte',  tier3:'👑 Floral Reserve',
                      recipe:{ ingredients:['1 tbsp lavender syrup','2 shots espresso','200ml oat milk','honey'], method:'Extract lavender essence, combine with espresso and steamed oat milk.', time:'Afternoon', temp:'65°C' } },
    dalgona:        { tier1:'☁️ Whipped Coffee',       tier2:'🥛 Dalgona',               tier3:'👑 Reserve Dalgona',
                      recipe:{ ingredients:['2 tbsp instant coffee','2 tbsp sugar','2 tbsp hot water','200ml milk','ice'], method:'Whip coffee, sugar, water until stiff peaks. Spoon over iced milk.', time:'Afternoon', temp:'Cold' } },
    iced_matcha:    { tier1:'🌿 Iced Green Tea',       tier2:'🥛 Iced Matcha',           tier3:'👑 Ceremonial Iced Matcha',
                      recipe:{ ingredients:['2 tsp ceremonial matcha','30ml cold water','200ml oat milk','ice'], method:'Whisk matcha into a paste, pour over ice and oat milk.', time:'Afternoon', temp:'Cold' } },
    rose_gold:      { tier1:'🌹 Rose Milk',            tier2:'🥛 Rose Gold Latte',       tier3:'👑 Atelier Rose',
                      recipe:{ ingredients:['rose water','edible gold flakes','oat milk','espresso'], method:'Distil rose petals, combine with espresso and foamed oat milk, finish with gold.', time:'Evening', temp:'65°C' } },
    galaxy_brew:    { tier1:'🌌 Cold Brew',            tier2:'🥛 Galaxy Cold Brew',      tier3:'👑 Nebula Reserve',
                      recipe:{ ingredients:['coarse single-origin grounds','600ml cold water','butterfly pea flower','tonic'], method:'Steep 18 hours in cold brew tower, add butterfly pea infusion for colour shift.', time:'Anytime', temp:'Cold' } },
    midnight_esp:   { tier1:'🌑 Dark Espresso',        tier2:'🥛 Midnight Pull',         tier3:'👑 The Midnight Espresso',
                      recipe:{ ingredients:['darkest roast grounds','18g','pinch of activated charcoal'], method:'Ultra-dark roast pulled at 92°C. Finish with edible gold flake dusting.', time:'Night', temp:'92°C' } },
    cherry_blossom: { tier1:'🌸 Sakura Milk',          tier2:'🥛 Cherry Blossom Latte',  tier3:'👑 Spring Reserve',
                      recipe:{ ingredients:['sakura extract','cherry syrup','200ml steamed oat milk','matcha swirl'], method:'Press cherry blossoms, combine extract with steamed milk and a matcha swirl.', time:'Spring morning', temp:'65°C' } },
    barista_secret: { tier1:'🔮 Mystery Brew',         tier2:'🥛 The Secret',            tier3:"👑 The Barista's Secret",
                      recipe:{ ingredients:['?','?','?','time'], method:'Known only to those who have mastered all other brews.', time:'Only when ready', temp:'Perfect' } },
    golden_hour:    { tier1:'✨ Gilded Milk',           tier2:'🥛 Golden Latte',          tier3:'👑 Golden Hour Reserve',
                      recipe:{ ingredients:['turmeric','ginger','edible gold flakes','oat milk','light roast espresso'], method:'Pour over with golden milk blend, finish with edible gold dust at sunset.', time:'Sunset', temp:'70°C' } },
    aurora_brew:    { tier1:'🌈 Rainbow Milk',         tier2:'🥛 Aurora Latte',          tier3:'👑 Aurora Reserve',
                      recipe:{ ingredients:['butterfly pea','hibiscus','citrus','cold brew','oat milk'], method:'Layer colour-shifting extracts with cold brew. The siphon reveals the aurora effect.', time:'Any', temp:'Cold' } },
    the_void:       { tier1:'🕳️ Black Coffee',         tier2:'🥛 The Deep Dark',         tier3:'👑 The Void',
                      recipe:{ ingredients:['activated charcoal','triple espresso','48h cold brew','nothing else'], method:"Some things cannot be explained. Brew with patience. Or don't.", time:'When all is lost', temp:'Absolute zero' } },
  };

  const RARITY_ORDER = ['common','uncommon','rare','epic','legendary'];
  const RARITY_META = {
    common:    { label:'Common',    chalk:'#d4c5a9', icon:'☕' },
    uncommon:  { label:'Uncommon',  chalk:'#7ec8c8', icon:'🥛' },
    rare:      { label:'Rare',      chalk:'#c39bd3', icon:'🌟' },
    epic:      { label:'Epic',      chalk:'#f0a500', icon:'💎' },
    legendary: { label:'Legendary', chalk:'#ffd700', icon:'👑' },
  };

  let collectionView = 'collected';
  let favoritesOnly = false;
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function viewControls() {
    return `<div class="col-view-controls" aria-label="Collection views">
      <button type="button" data-collection-view="collected" aria-pressed="${collectionView==='collected'}">Collected drinks</button>
      <button type="button" data-collection-view="recipes" aria-pressed="${collectionView==='recipes'}">My recipes</button>
      ${collectionView==='recipes' ? `<button type="button" id="colFavoritesFilter" aria-pressed="${favoritesOnly}">♡ Favorites</button>` : ''}
    </div>`;
  }
  function wireViews(container) {
    container.querySelectorAll('[data-collection-view]').forEach(button => button.addEventListener('click', () => {
      collectionView = button.dataset.collectionView; renderCollectionTab();
      container.querySelector(`[data-collection-view="${collectionView}"]`)?.focus();
    }));
    container.querySelector('#colFavoritesFilter')?.addEventListener('click',()=>{ favoritesOnly=!favoritesOnly; renderCollectionTab(); container.querySelector('#colFavoritesFilter')?.focus(); });
    container.querySelectorAll('[data-open-workshop]').forEach(button=>button.addEventListener('click',()=>document.querySelector('.tab-btn[data-tab="workshop"]')?.click()));
  }
  function renderRecipes(container) {
    const available = typeof WorkshopModule !== 'undefined';
    const recipes = available ? WorkshopModule.getRecipes().filter(recipe=>!favoritesOnly||recipe.favorite) : [];
    container.innerHTML = `<div class="col-page"><div class="col-header"><div><h2 class="col-title">🎨 My recipes</h2><p class="col-subtitle">Your signature drinks, ready for another focus session.</p></div></div>${viewControls()}<div class="col-recipe-grid" id="colRecipeGrid"></div><p class="col-recipe-status" role="status" aria-live="polite" id="colRecipeStatus"></p></div>`;
    wireViews(container);
    const grid=container.querySelector('#colRecipeGrid');
    if (!recipes.length) {
      grid.innerHTML=`<div class="col-empty-recipes"><h3>${favoritesOnly?'No favorites yet':'Your recipe book is waiting'}</h3><p>${favoritesOnly?'Tap the heart on a saved recipe to keep it here.':'Create a drink in the Workshop, then save the recipe to brew it again.'}</p><button type="button" data-open-workshop>Visit Workshop</button></div>`;
      grid.querySelector('[data-open-workshop]').addEventListener('click',()=>document.querySelector('.tab-btn[data-tab="workshop"]')?.click());
    }
    recipes.forEach(recipe=>{
      const card=document.createElement('article');card.className='col-signature-card';card.dataset.recipeId=recipe.id;
      card.innerHTML=`<div class="col-signature-preview"></div><span class="col-signature-label">Signature recipe</span><h3>${escapeHTML(recipe.name)}</h3><p class="col-recipe-ingredients">${[recipe.base,recipe.flavor,recipe.cream,recipe.topping].filter(value=>value&&value!=='none').map(escapeHTML).join(' · ')}</p><div class="col-recipe-actions"><button type="button" class="col-recipe-favorite" aria-pressed="${!!recipe.favorite}">${recipe.favorite?'♥ Favorited':'♡ Favorite'}</button><button type="button" class="col-recipe-brew">Brew this</button><button type="button" class="col-recipe-edit">Edit recipe</button><button type="button" class="col-recipe-delete">Delete recipe</button></div><div class="col-delete-confirm" hidden><p>Delete this saved recipe? Completed drinks on your shelf stay.</p><button type="button" class="col-delete-yes">Delete recipe</button><button type="button" class="col-delete-no">Keep recipe</button></div>`;
      card.querySelector('.col-signature-preview').innerHTML=WorkshopModule.renderPreview(recipe,100,{animate:false});
      card.querySelector('.col-recipe-favorite').addEventListener('click',()=>{try{if(!WorkshopModule.toggleFavorite(recipe.id)){container.querySelector('#colRecipeStatus').textContent='Could not save that change. Please try again.';return;}renderCollectionTab();const updated=[...container.querySelectorAll('.col-signature-card')].find(node=>node.dataset.recipeId===recipe.id);(updated?.querySelector('.col-recipe-favorite')||container.querySelector('#colFavoritesFilter'))?.focus();}catch(e){container.querySelector('#colRecipeStatus').textContent='Could not save that change. Please try again.';}});
      card.querySelector('.col-recipe-brew').addEventListener('click',()=>WorkshopModule.brewRecipe(recipe.id));
      card.querySelector('.col-recipe-edit').addEventListener('click',()=>WorkshopModule.editRecipe(recipe.id));
      const confirmation=card.querySelector('.col-delete-confirm');
      card.querySelector('.col-recipe-delete').addEventListener('click',()=>{confirmation.hidden=false;card.querySelector('.col-delete-no').focus();});
      card.querySelector('.col-delete-no').addEventListener('click',()=>{confirmation.hidden=true;card.querySelector('.col-recipe-delete').focus();});
      card.querySelector('.col-delete-yes').addEventListener('click',()=>{try{if(!WorkshopModule.deleteRecipe(recipe.id)){container.querySelector('#colRecipeStatus').textContent='Could not delete that recipe. Please try again.';return;}renderCollectionTab();container.querySelector('[data-collection-view="recipes"]')?.focus();}catch(e){container.querySelector('#colRecipeStatus').textContent='Could not delete that recipe. Please try again.';}});
      grid.appendChild(card);
    });
  }
  function renderCollectionTab() {
    const container = document.getElementById('collectionTabContent');
    if (!container) return;
    if (collectionView==='recipes') { renderRecipes(container); return; }
    const catalog = ShopModule.getCollectionDrinks ? ShopModule.getCollectionDrinks() : ShopModule.DRINKS;

    const owned    = ShopModule.getOwned();
    const ownedD = [...new Set([...(owned.drinks || []),...catalog.filter(drink=>drink.starter).map(drink=>drink.id)])].filter(id=>catalog.some(drink=>drink.id===id));
    const ownedE   = owned.equipment || [];
    const activeD  = owned.activeDrink;

    const totalOwned = ownedD.length + ownedE.length;
    const totalAll   = catalog.length + ShopModule.EQUIPMENT.length;
    const discovered = ShopModule.getDiscoveredDrinkCount ? ShopModule.getDiscoveredDrinkCount() : 0;

    container.innerHTML = `
      <div class="col-page">
        <div class="col-header">
          <div>
            <h2 class="col-title">🍵 My Collection</h2>
            <p class="col-subtitle">Tap an owned drink to view its recipe and tiers</p>
          </div>
          <div class="col-progress-pill">
            ${totalOwned} / ${totalAll} collected
          </div>
        </div>

        ${viewControls()}
        <div class="col-workshop-achievement"><div><strong>🎨 Creative Barista ${discovered>=8?'— Unlocked':''}</strong><p>Collect 8 different shop drinks to unlock the Drink Workshop. Free house recipes stay yours.</p><progress max="8" value="${Math.min(8,discovered)}" aria-label="Workshop achievement progress"></progress> <span>${Math.min(8,discovered)} / 8 discovered</span></div><button type="button" data-open-workshop>${discovered>=8?'Open Workshop':'Preview Workshop'}</button></div>
        <div class="col-body">
          <!-- DRINKS — one shelf per rarity -->
          <section class="col-section">
            <h3 class="col-section-title">🍹 Drinks</h3>
            <div id="col-drinks-sections"></div>
          </section>

          <!-- EQUIPMENT — single shelf -->
          <section class="col-section">
            <h3 class="col-section-title">🔧 Equipment (${ownedE.length}/${ShopModule.EQUIPMENT.length})</h3>
            <div class="col-shelf col-shelf-equipment" id="col-equipment-shelf">
              <div class="col-shelf-label">
                <span class="col-shelf-label-icon">🔧</span>
                <span class="col-shelf-label-text">Tools & Equipment</span>
                <span class="col-rarity-count">${ownedE.length}/${ShopModule.EQUIPMENT.length}</span>
              </div>
              <div class="col-shelf-cards" id="col-equip-cards"></div>
              <div class="col-shelf-plank"></div>
            </div>
          </section>
        </div>

        <!-- Info panel slide-up -->
        <div class="col-info-panel hidden" id="colInfoPanel"></div>
      </div>
    `;

    wireViews(container);
    // ---- Drinks shelves by rarity ----
    const drinksBySections = document.getElementById('col-drinks-sections');
    RARITY_ORDER.forEach(rarity => {
      const group = catalog.filter(d => d.rarity === rarity);
      if (!group.length) return;
      const meta = RARITY_META[rarity];
      const ownedInGroup = group.filter(d => ownedD.includes(d.id)).length;

      const shelf = document.createElement('div');
      shelf.className = `col-shelf col-shelf-${rarity}`;
      shelf.innerHTML = `
        <div class="col-shelf-label">
          <span class="col-shelf-label-icon">${meta.icon}</span>
          <span class="col-shelf-label-text" style="color:${meta.chalk}">${meta.label}</span>
          <span class="col-rarity-count">${ownedInGroup}/${group.length}</span>
        </div>
        <div class="col-shelf-cards" id="col-row-${rarity}"></div>
        <div class="col-shelf-plank"></div>
      `;
      drinksBySections.appendChild(shelf);

      const row = shelf.querySelector(`#col-row-${rarity}`);
      group.forEach(drink => {
        const isOwn    = ownedD.includes(drink.id);
        const isActive = activeD === drink.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.disabled = !isOwn;
        card.className = `col-drink-card col-rarity-${rarity}${isOwn ? ' col-owned' : ' col-locked'}${isActive ? ' col-active' : ''}`;
        card.innerHTML = `
          <div class="col-rarity-dot" style="background:${meta.chalk}"></div>
          <div class="col-drink-emoji">${isOwn ? drink.emoji : '?'}</div>
          <div class="col-drink-name">${isOwn ? drink.name : '???'}</div>
          ${isActive ? '<div class="col-active-badge">Active</div>' : drink.starter ? '<div class="col-active-badge">House recipe</div>' : ''}
          ${!isOwn   ? '<div class="col-lock-icon">🔒</div>'       : ''}
        `;
        if (isOwn) card.addEventListener('click', () => showDrinkInfo(drink, ownedE, activeD));
        row.appendChild(card);
      });
    });

    // ---- Equipment shelf cards ----
    const equipCards = document.getElementById('col-equip-cards');
    ShopModule.EQUIPMENT.forEach(eq => {
      const isOwn = ownedE.includes(eq.id);
      const item = document.createElement('div');
      item.className = `col-drink-card col-rarity-equipment${isOwn ? ' col-owned' : ' col-locked'}`;
      item.title = isOwn ? `${eq.name} — ${eq.desc}` : 'Not yet unlocked';
      item.innerHTML = `
        <div class="col-drink-emoji">${isOwn ? eq.emoji : '🔒'}</div>
        <div class="col-drink-name">${isOwn ? eq.name : '???'}</div>
      `;
      equipCards.appendChild(item);
    });
  }

  // Same profile and shop IDs as the timer's renderer. Only show supported
  // stages, and require every tool for that stage rather than guessing from
  // the first item in an old, combined equipment list.
  function getTierRows(drink, ownedEquip) {
    const profile = typeof DrinkCraftProfiles !== 'undefined' ? DrinkCraftProfiles[drink.id] : null;
    const owned = new Set(Array.isArray(ownedEquip) ? ownedEquip : []);
    const details = DRINK_DETAILS[drink.id] || {};
    const rows = [
      { id:'house', label:'House', icon:'☕', name:details.tier1 || 'House '+drink.name, requires:[], unlocked:true },
    ];
    for (const [i,id,label,icon] of [[2,'signature','Signature','🥛'],[3,'mastercraft','Mastercraft','👑']]) {
      const requires = profile?.gear?.[id];
      if (!Array.isArray(profile?.variants?.[id]?.stages) || !Array.isArray(requires) || !requires.length) continue;
      rows.push({id,label,icon,name:details['tier'+i] || label+' '+drink.name,requires,unlocked:requires.every(item=>owned.has(item))});
    }
    return rows;
  }

  function showDrinkInfo(drink, ownedEquip, activeDrinkId) {
    const panel = document.getElementById('colInfoPanel');
    if (!panel) return;

    const rows = getTierRows(drink, ownedEquip);
    const currentTier = [...rows].reverse().find(row=>row.unlocked);
    const profile = typeof DrinkCraftProfiles !== 'undefined' ? DrinkCraftProfiles[drink.id] : null;
    const details = DRINK_DETAILS[drink.id] || {};
    const craftRecipe = currentTier.id==='house' ? profile : profile?.variants?.[currentTier.id];
    const ingredients = craftRecipe?.ingredients || details.recipe?.ingredients || [];
    const method = craftRecipe?.stages?.map(stage=>stage.title).join('. ') || details.recipe?.method || '';
    const isActive = activeDrinkId === drink.id;
    const owned = new Set(Array.isArray(ownedEquip) ? ownedEquip : []);

    const eqTag = (id) => {
      const eq = ShopModule.EQUIPMENT.find(e => e.id === id);
      const own = owned.has(id);
      const name = escapeHTML(eq?.name || id);
      return `<span class="col-eq-tag${own ? ' owned' : ' locked'}" aria-label="${own ? 'Owned' : 'Required'}: ${name}">${own ? escapeHTML(eq?.emoji || '✓') : '🔒'} ${name}</span>`;
    };

    panel.classList.remove('hidden');
    panel.innerHTML = `
      <div class="col-panel-handle"></div>
      <button class="col-panel-close" id="colPanelClose">✕</button>
      <div class="col-panel-inner">
        <div class="col-panel-left">
          <div class="col-panel-emoji">${drink.emoji}</div>
          <h3 class="col-panel-name">${drink.name}</h3>
          <p class="col-panel-desc">${drink.desc}</p>

          <div class="col-tiers">
            ${rows.map(row => `
              <div class="col-tier${row.unlocked ? ' unlocked' : ''}" data-tier="${row.id}">
                <div class="col-tier-icon">${row.icon}</div>
                <div class="col-tier-body">
                  <div class="col-tier-label">${row.label} · ${row.unlocked ? 'Unlocked' : 'Locked'}</div>
                  <div class="col-tier-name">${escapeHTML(row.name)}</div>
                  <div class="col-tier-reqs">
                    ${row.requires.length ? row.requires.map(eqTag).join('') : '<span class="col-tier-free">No equipment needed</span>'}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <button class="col-set-active${isActive ? ' is-active' : ''}" id="colSetActive" data-id="${drink.id}">
            ${isActive ? '✓ Currently Active' : '☕ Set as Active Drink'}
          </button>
        </div>

        <div class="col-panel-right">
          <h4 class="col-recipe-title">📜 ${escapeHTML(currentTier.name)}</h4>
          <p class="col-recipe-label">Best available brew · ${currentTier.label}</p>
          ${ingredients.length ? `
            <div class="col-recipe-block">
              <div class="col-recipe-label">Ingredients</div>
              <ul class="col-recipe-list">${ingredients.map(i=>`<li>${escapeHTML(i)}</li>`).join('')}</ul>
            </div>
            <div class="col-recipe-block">
              <div class="col-recipe-label">Brewing stages</div>
              <p class="col-recipe-method">${escapeHTML(method)}</p>
            </div>
            ${details.recipe ? `<div class="col-recipe-meta">
              <span>⏰ ${escapeHTML(details.recipe.time)}</span>
              <span>🌡️ ${escapeHTML(details.recipe.temp)}</span>
            </div>` : ''}
          ` : '<p class="col-recipe-unknown">Recipe classified ☕</p>'}
        </div>
      </div>
    `;

    panel.querySelector('#colPanelClose').addEventListener('click', () => panel.classList.add('hidden'));
    panel.querySelector('#colSetActive').addEventListener('click', () => {
      ShopModule.setActiveDrink(drink.id);
      renderCollectionTab();
    });
  }

  function init() {
    if (typeof window !== 'undefined') window.addEventListener('letsfocus:workshop-changed',()=>{if(collectionView==='recipes')renderCollectionTab();});
    document.querySelectorAll('.tab-btn[data-tab="collection"]').forEach(btn => {
      btn.addEventListener('click', () => renderCollectionTab());
    });
  }

  return { init, renderCollectionTab };
})();
