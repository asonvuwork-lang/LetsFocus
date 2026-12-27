// Signature recipes stay inside the existing shop backup; no network is needed.
const WorkshopModule = (() => {
  'use strict';
  const KEY = 'letsfocus_shop', LIMIT = 40;
  const choices = {
    cup: { glass: 'Tall glass', mug: 'Café mug', stem: 'Dessert glass' },
    base: { coffee: 'Coffee', matcha: 'Matcha', milk: 'Milk', berry: 'Berry smoothie' },
    flavor: { vanilla: 'Vanilla', caramel: 'Caramel', rose: 'Rose', cocoa: 'Cocoa' },
    cream: { none: 'No cream', foam: 'Soft foam', whipped: 'Whipped cream' },
    topping: { none: 'No topping', pearls: 'Boba pearls', petals: 'Flower petals', cocoa: 'Cocoa dust' }
  };
  const effects = {marble:'Silky marbling',bubbles:'Rising bubbles',shimmer:'Pearl shimmer',still:'Smooth blend'};
  const motions = {gentle:'Gentle',lively:'Lively',off:'Still · no animation'};
  const palettes = [{name:'Rose cloud',color:'#d99bad',accentColor:'#fff0d8'},{name:'Jade latte',color:'#88a36c',accentColor:'#f2dfb4'},{name:'Golden caramel',color:'#b47a45',accentColor:'#ffe0a1'},{name:'Twilight berry',color:'#9074ad',accentColor:'#ecc1d2'}];
  const defaults = { color:null, accentColor:null, effect:'marble', motion:'gentle', cup:'glass', base:'coffee', flavor:'vanilla', cream:'foam', topping:'none' };
  let draft = {...defaults, name:'My signature drink'}, initialized = false, sequence = 0;
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function clean(input = {}) {
    const out = {};
    for (const key of Object.keys(choices)) out[key] = Object.hasOwn(choices[key], input[key]) ? input[key] : defaults[key];
    out.id = typeof input.id === 'string' && /^recipe_[a-zA-Z0-9_-]{1,80}$/.test(input.id) ? input.id : '';
    out.name = (typeof input.name === 'string' ? input.name : '').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40) || 'My signature drink';
    for (const key of ['color','accentColor']) out[key] = typeof input[key] === 'string' && /^#[0-9a-f]{6}$/i.test(input[key]) ? input[key].toLowerCase() : null;
    out.effect = Object.hasOwn(effects,input.effect) ? input.effect : defaults.effect;
    out.motion = Object.hasOwn(motions,input.motion) ? input.motion : defaults.motion;
    out.favorite = input.favorite === true;
    out.createdAt = Number.isFinite(input.createdAt) && input.createdAt >= 0 ? input.createdAt : 0;
    return out;
  }
  function sanitizeRecipe(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    if (Object.keys(choices).some(key => !Object.hasOwn(choices[key],input[key]))) return null;
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 40) return null;
    if (['color','accentColor'].some(key => input[key] != null && (typeof input[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(input[key])))) return null;
    if (input.effect !== undefined && !Object.hasOwn(effects,input.effect)) return null;
    if (input.motion !== undefined && !Object.hasOwn(motions,input.motion)) return null;
    return clean(input);
  }
  function readShop() {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Shop data needs to be restored before saving recipes.');
    return data;
  }
  function getRecipes() {
    try {
      const rows = readShop().workshop?.recipes;
      if (!Array.isArray(rows)) return [];
      const seen = new Set();
      return rows.slice(0,LIMIT).map(sanitizeRecipe).filter(r => r && r.id && !seen.has(r.id) && seen.add(r.id));
    } catch (_) { return []; }
  }
  function getProgress() {
    if (typeof ShopModule !== 'undefined' && typeof ShopModule.getDiscoveredDrinkCount === 'function') {
      const count = ShopModule.getDiscoveredDrinkCount();
      return {count,required:8,unlocked:count >= 8};
    }
    let drinks = [];
    try { drinks = ShopModule.getOwned().drinks; } catch (_) {}
    const catalog = new Set(typeof ShopModule !== 'undefined' ? ShopModule.DRINKS.map(d=>d.id) : []);
    const count = new Set((Array.isArray(drinks) ? drinks : []).filter(id=>catalog.has(id))).size;
    return {count, required:8, unlocked:count >= 8};
  }
  function notify(message) {
    const status = document.getElementById('workshopStatus');
    if (status) status.textContent = message;
    else if (typeof showCustomAlert === 'function') showCustomAlert(message);
  }
  function persist(recipes, selectedRecipeId) {
    try {
      const data = readShop();
      data.workshop = {version:1, recipes, selectedRecipeId:selectedRecipeId || null};
      localStorage.setItem(KEY, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent('letsfocus:workshop-changed'));
      return true;
    } catch (_) { notify('Your recipe could not be saved. Check browser storage and try again.'); return false; }
  }
  function getSelectedRecipe() {
    try { return getRecipes().find(r=>r.id === readShop().workshop?.selectedRecipeId) || null; } catch (_) { return null; }
  }
  function saveRecipe(input) {
    if (!getProgress().unlocked) { notify('Collect 8 different shop drinks to unlock your Workshop.'); return null; }
    const recipe = sanitizeRecipe(input), recipes = getRecipes();
    if (!recipe) { notify('Choose valid ingredients, colors and motion before saving.'); return null; }
    const index = recipe.id ? recipes.findIndex(r=>r.id === recipe.id) : -1;
    if (index < 0 && recipes.length >= LIMIT) { notify('Your recipe book holds 40 drinks. Remove a recipe before adding another.'); return null; }
    if (index < 0) {
      recipe.id = 'recipe_' + Date.now().toString(36) + '_' + (++sequence).toString(36) + '_' + Math.random().toString(36).slice(2,9);
      recipe.createdAt = Date.now(); recipes.push(recipe);
    } else { recipe.createdAt = recipes[index].createdAt; recipes[index] = recipe; }
    return persist(recipes, getSelectedRecipe()?.id) ? {...recipe} : null;
  }
  function toggleFavorite(id) {
    const recipes = getRecipes(), recipe = recipes.find(r=>r.id === id);
    if (!recipe) return false;
    recipe.favorite = !recipe.favorite;
    return persist(recipes, getSelectedRecipe()?.id);
  }
  function deleteRecipe(id) {
    const recipes = getRecipes();
    if (!recipes.some(r=>r.id === id)) return false;
    const selected = getSelectedRecipe()?.id;
    return persist(recipes.filter(r=>r.id !== id), selected === id ? null : selected);
  }
  function editRecipe(id) {
    const recipe = getRecipes().find(r=>r.id === id);
    if (!recipe || !getProgress().unlocked) return false;
    draft = {...recipe};
    document.querySelector?.('[data-tab="workshop"]')?.click();
    render();
    document.getElementById('workshopForm')?.elements.name.focus();
    return true;
  }
  function brewRecipe(id) {
    if (!getProgress().unlocked) { notify('Collect 8 different shop drinks to unlock your Workshop.'); return false; }
    const recipe = getRecipes().find(r=>r.id === id);
    if (!recipe) return false;
    if (typeof TimerModule !== 'undefined' && TimerModule.hasActiveSession?.()) { notify('Finish your current session before choosing another recipe.'); return false; }
    if (typeof TimerModule === 'undefined' || typeof TimerModule.brewRecipe !== 'function') { notify('The timer is unavailable. Reload the page and try again.'); return false; }
    if (TimerModule.getPendingSession?.()) { notify('Finish or discard your saved session before choosing another recipe.'); return false; }
    const previous = getSelectedRecipe()?.id;
    if (!persist(getRecipes(),id)) return false;
    if (!TimerModule.brewRecipe({...recipe})) { persist(getRecipes(),previous); notify('Your session could not open. Finish any saved session and try again.'); return false; }
    window.dispatchEvent(new CustomEvent('letsfocus:brew-recipe', {detail:{...recipe}}));
    return true;
  }
  function renderPreview(input, progress = 100, options = {}) {
    if (typeof WorkshopRenderer !== 'undefined') return WorkshopRenderer.render(clean(input),progress,typeof options === 'string' ? {id:options} : options);
    const r = clean(input), p = Math.max(0,Math.min(100,Number(progress)||0));
    const uid = 'workshop-' + (++sequence), top = 250 - Math.min(p / 80,1) * 176;
    const base = r.color || {coffee:'#956348',matcha:'#94ad6a',milk:'#f4e6ce',berry:'#c283a0'}[r.base];
    const flavor = r.accentColor || {vanilla:'#fff1cd',caramel:'#c18a49',rose:'#e5a5b5',cocoa:'#694638'}[r.flavor];
    const shape = r.cup === 'mug' ? 'M62 72H218V224Q218 248 194 248H86Q62 248 62 224Z' : r.cup === 'stem' ? 'M55 72H225L205 191Q198 218 140 220Q82 218 75 191Z' : 'M62 72H218L201 247H79Z';
    const pearls = r.topping === 'pearls' && p > 15 ? Array.from({length:10},(_,i)=>`<circle cx="${91+(i%5)*24}" cy="${225-Math.floor(i/5)*19}" r="8" fill="#513729" opacity=".85"/>`).join('') : '';
    const garnish = p > 88 ? r.topping === 'petals' ? '<g fill="#d888a1"><ellipse cx="108" cy="64" rx="12" ry="5" transform="rotate(-28 108 64)"/><ellipse cx="168" cy="57" rx="11" ry="5" transform="rotate(30 168 57)"/><ellipse cx="146" cy="70" rx="8" ry="4"/></g>' : r.topping === 'cocoa' ? '<g fill="#79513a"><circle cx="110" cy="62" r="2"/><circle cx="142" cy="54" r="2"/><circle cx="165" cy="65" r="2"/><circle cx="128" cy="68" r="1.5"/></g>' : '' : '';
    const cream = p > 80 && r.cream !== 'none' ? r.cream === 'whipped' ? '<path d="M72 78Q63 60 92 57Q83 43 113 42Q111 27 142 23Q132 42 160 43Q188 43 182 58Q211 58 208 78Z" fill="#fff6e6" stroke="#e6d5bd" stroke-width="2"/><path d="M95 58Q139 67 181 57M115 43Q137 49 160 44" fill="none" stroke="#e6d5bd" stroke-width="2"/>' : '<ellipse cx="140" cy="75" rx="74" ry="12" fill="#fff6e6"/>' : '';
    return `<svg class="workshop-cup" viewBox="0 0 280 290" role="img" aria-label="${escape(r.name)} · ${Math.round(p)}% brewed"><defs><clipPath id="${uid}-clip"><path d="${shape}"/></clipPath><linearGradient id="${uid}-fill" x2=".2" y2="1"><stop stop-color="${flavor}"/><stop offset=".6" stop-color="${base}"/><stop offset="1" stop-color="${base}"/></linearGradient><filter id="${uid}-soft"><feGaussianBlur stdDeviation="9"/></filter></defs><ellipse cx="140" cy="272" rx="85" ry="10" fill="#6b5035" opacity=".12"/>${r.cup === 'mug' ? '<path d="M218 101C272 92 275 201 216 197" fill="none" stroke="#c9b699" stroke-width="13"/>' : ''}${r.cup === 'stem' ? '<path d="M140 218V258M108 262H172" stroke="#c9b699" stroke-width="7" stroke-linecap="round"/>' : ''}<path d="${shape}" fill="#fffaf0" fill-opacity=".3" stroke="#c9b699" stroke-width="3"/><g clip-path="url(#${uid}-clip)"><rect x="55" y="${top}" width="175" height="190" fill="url(#${uid}-fill)"/><g opacity=".55" filter="url(#${uid}-soft)"><ellipse cx="108" cy="${top+50}" rx="28" ry="48" fill="${flavor}"/><ellipse cx="178" cy="${top+112}" rx="32" ry="32" fill="${flavor}"/></g>${pearls}<path d="M79 88L91 222" stroke="white" stroke-width="8" opacity=".28" stroke-linecap="round"/></g>${cream ? `<g opacity="${Math.min(1,(p-80)/10)}">${cream}</g>` : ''}${garnish ? `<g opacity="${Math.min(1,(p-88)/12)}">${garnish}</g>` : ''}<ellipse cx="140" cy="74" rx="77" ry="6" fill="none" stroke="#fffaf1" stroke-width="3" opacity=".75"/></svg>`;
  }
  function ingredientColors() {
    return {color:draft.color || {coffee:'#956348',matcha:'#94ad6a',milk:'#f4e6ce',berry:'#c283a0'}[draft.base],accentColor:draft.accentColor || {vanilla:'#fff1cd',caramel:'#c18a49',rose:'#e5a5b5',cocoa:'#694638'}[draft.flavor]};
  }
  function hueColor(hue) {
    const h = ((hue % 360) + 360) % 360 / 60, c = .6, x = c * (1-Math.abs(h%2-1));
    const channels = h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];
    return '#' + channels.map(v=>Math.round((v+.3)*255).toString(16).padStart(2,'0')).join('');
  }
  function colorHue(hex) {
    const [r,g,b] = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255), max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
    return d ? ((60*(max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4))+360)%360 : 0;
  }
  function customizationMarkup() {
    const colors = ingredientColors();
    return `<fieldset class="workshop-customization"><legend>Color & movement</legend><p class="workshop-help">Start with a palette, or mix your own. Your colors stay with the saved recipe.</p><div class="workshop-palettes">${palettes.map((p,i)=>`<button type="button" data-palette="${i}" aria-pressed="${draft.color===p.color&&draft.accentColor===p.accentColor}" class="workshop-palette"><span aria-hidden="true" style="background:linear-gradient(120deg,${p.color},${p.accentColor})"></span>${p.name}</button>`).join('')}</div><div class="workshop-color-mixer"><div class="workshop-wheel-wrap"><div class="workshop-color-wheel" id="workshopColorWheel" role="slider" tabindex="0" aria-label="Color wheel hue" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${Math.round(colorHue(colors.color))%360}"><span class="workshop-wheel-center" aria-hidden="true" style="background:${colors.color}"></span><span class="workshop-wheel-marker" aria-hidden="true"></span></div><label class="workshop-station"><span>Apply wheel to</span><select id="workshopColorTarget"><option value="color">Drink color</option><option value="accentColor">Swirl color</option></select></label></div><div class="workshop-color-fields"><label class="workshop-station"><span>Drink color</span><input type="color" name="color" value="${colors.color}" aria-describedby="workshopColorHint"></label><label class="workshop-station"><span>Swirl color</span><input type="color" name="accentColor" value="${colors.accentColor}" aria-describedby="workshopColorHint"></label><button type="button" id="workshopResetColors">Use ingredient colors</button><small id="workshopColorHint">Tap a swatch for all colors, including pale and dark shades. Arrow keys adjust the wheel.</small></div></div><div class="workshop-stations"><label class="workshop-station"><span>Drink effect</span><select name="effect">${Object.entries(effects).map(([v,l])=>`<option value="${v}"${(draft.effect||defaults.effect)===v?' selected':''}>${l}</option>`).join('')}</select></label><label class="workshop-station"><span>Movement</span><select name="motion">${Object.entries(motions).map(([v,l])=>`<option value="${v}"${(draft.motion||defaults.motion)===v?' selected':''}>${l}</option>`).join('')}</select></label></div><p class="workshop-help">Movement respects your device’s reduced-motion setting. Effects appear as your drink fills.</p></fieldset>`;
  }
  function render() {
    const root = document.getElementById('workshopRoot');
    if (!root) return;
    const progress = getProgress();
    if (!progress.unlocked) {
      root.innerHTML = `<section class="workshop-locked"><span class="workshop-eyebrow">Creative Barista achievement</span><h2>Your next chapter: the Drink Workshop</h2><p>Collect 8 different shop drinks to start creating your own signature recipes.</p><progress max="8" value="${Math.min(8,progress.count)}" aria-label="Drinks discovered"></progress><p>${progress.count} / 8 unique shop drinks collected</p><div class="workshop-locked-preview">${renderPreview({...defaults,name:'Your future signature drink'})}</div><p>Cups, flavors, cream and finishing touches—made by you.</p></section>`;
      return;
    }
    root.innerHTML = `<section class="workshop"><header><span class="workshop-eyebrow">Creative Barista · unlocked</span><h2>Your signature, in a cup</h2><p>Create a recipe, then bring it to life during your next focus session.</p></header><div class="workshop-layout"><div class="workshop-preview" id="workshopPreview">${renderPreview(draft)}<span class="workshop-badge">Signature</span><p>Finished drink preview</p></div><form id="workshopForm"><div class="workshop-stations">${Object.entries(choices).map(([key,options],i)=>`<label class="workshop-station"><span>${i+1}. ${key === 'flavor' ? 'Flavor swirl' : key[0].toUpperCase()+key.slice(1)}</span><select name="${key}">${Object.entries(options).map(([value,label])=>`<option value="${value}"${draft[key]===value?' selected':''}>${label}</option>`).join('')}</select></label>`).join('')}<label class="workshop-station"><span>6. Give it a name</span><input name="name" maxlength="40" required value="${escape(draft.name)}" autocomplete="off"></label></div>${customizationMarkup()}<label class="workshop-favorite"><input type="checkbox" name="favorite"${draft.favorite?' checked':''}> Add to my favorites</label><div class="workshop-actions"><button type="submit">${draft.id ? 'Save changes' : 'Save recipe'}</button><button type="button" id="workshopSaveBrew">Save & brew</button><button type="button" id="workshopNew">New recipe</button></div><p id="workshopStatus" role="status" aria-live="polite"></p><p class="workshop-help">Saved recipes appear in My Collection. Your ingredients are free to experiment with.</p></form></div></section>`;
    const form = root.querySelector('#workshopForm');
    const preview = () => { root.querySelector('#workshopPreview').innerHTML = renderPreview(draft) + '<span class="workshop-badge">Signature</span><p>Finished drink preview</p>'; };
    const wheel = root.querySelector('#workshopColorWheel');
    const target = root.querySelector('#workshopColorTarget');
    const syncColors = () => {
      const colors=ingredientColors(), color=colors[target.value], hue=Math.round(colorHue(color))%360;
      for (const key of ['color','accentColor']) form.elements[key].value=colors[key];
      wheel.setAttribute('aria-valuenow',String(hue));
      wheel.setAttribute('aria-valuetext',`${hue} degrees, ${color}`);
      wheel.style.setProperty('--wheel-angle',`${hue}deg`);
      wheel.querySelector('.workshop-wheel-center').style.background=color;
      root.querySelectorAll('[data-palette]').forEach(button=>{const p=palettes[Number(button.dataset.palette)];button.setAttribute('aria-pressed',String(draft.color===p.color&&draft.accentColor===p.accentColor));});
    };
    const update = event => {
      for (const key of Object.keys(choices)) draft[key] = form.elements[key].value;
      draft.name = form.elements.name.value; draft.favorite = form.elements.favorite.checked;
      draft.effect=form.elements.effect.value;draft.motion=form.elements.motion.value;
      if (event && ['color','accentColor'].includes(event.target.name)) draft[event.target.name]=event.target.value;
      syncColors();
      if (!event || !['name','favorite'].includes(event.target.name)) preview();
      else if (event.target.name === 'name') root.querySelector('#workshopPreview svg')?.setAttribute('aria-label',`${draft.name || 'My signature drink'} · finished drink`);
    };
    form.addEventListener('input',update);
    const chooseHue = hue => {draft[target.value]=hueColor(hue);syncColors();preview();};
    const pointerHue = event => {const box=wheel.getBoundingClientRect();chooseHue(Math.atan2(event.clientX-box.left-box.width/2,-(event.clientY-box.top-box.height/2))*180/Math.PI);};
    wheel.addEventListener('pointerdown',event=>{if(event.button!==0)return;wheel.focus();wheel.setPointerCapture(event.pointerId);pointerHue(event);});
    wheel.addEventListener('pointermove',event=>{if(wheel.hasPointerCapture(event.pointerId))pointerHue(event);});
    wheel.addEventListener('pointerup',event=>{if(wheel.hasPointerCapture(event.pointerId))wheel.releasePointerCapture(event.pointerId);});
    wheel.addEventListener('keydown',event=>{const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:15,PageDown:-15}[event.key];if(delta || event.key==='Home' || event.key==='End'){event.preventDefault();chooseHue(event.key==='Home'?0:event.key==='End'?359:Number(wheel.getAttribute('aria-valuenow'))+delta*(event.shiftKey?10:1));}});
    target.addEventListener('change',syncColors);
    root.querySelectorAll('[data-palette]').forEach(button=>button.addEventListener('click',()=>{const p=palettes[Number(button.dataset.palette)];draft.color=p.color;draft.accentColor=p.accentColor;syncColors();preview();}));
    root.querySelector('#workshopResetColors').addEventListener('click',()=>{draft.color=null;draft.accentColor=null;syncColors();preview();notify('Colors now follow your ingredients.');});
    syncColors();
    const save = brew => { update(); if (!form.reportValidity()) return; const saved = saveRecipe(draft); if (!saved) return; draft = {...saved}; form.querySelector('[type=submit]').textContent = 'Save changes'; notify('Recipe saved to My Collection.'); if (brew) brewRecipe(saved.id); };
    form.addEventListener('submit',e=>{e.preventDefault();save(false);});
    root.querySelector('#workshopNew').addEventListener('click',()=>{draft = {...defaults,name:'My signature drink'};render();document.getElementById('workshopForm').elements.name.focus();});
    root.querySelector('#workshopSaveBrew').addEventListener('click',()=>save(true));
  }
  function init() {
    if (initialized) return; initialized = true;
    window.addEventListener('storage',e=>{if (e.key === KEY || e.key === null) render();});
    render();
  }
  return {sanitizeRecipe,editRecipe,init,render,getRecipes,getProgress,getSelectedRecipe,saveRecipe,toggleFavorite,deleteRecipe,brewRecipe,renderPreview, getRecipe:id=>getRecipes().find(r=>r.id===id)||null};
})();
