// =============================================
// DRINK SHELF MODULE
// Tracks every completed session as a cup on a
// wooden shelf — silhouettes in Stats, mini SVG
// strip below the drink cup on the timer page.
// =============================================
const DrinkShelfModule = (function () {
  // Encode saved values before inserting them into HTML or quoted attributes.
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }


  const STORAGE_KEY    = 'letsfocus_shelf';
  const SHELF_CAPACITY = 12;   // cups per shelf row
  const STRIP_COUNT    = 10;   // cups shown in timer strip

  // ---- Aura config per drink key ----
  // glow  : the halo colour
  // rarity: drives CSS animation tier
  const AURA = {
    // Base drinks
    'coffee':          { glow: '#c47820', rarity: 'base' },
    'matcha':          { glow: '#4aaa4e', rarity: 'base' },
    'milktea':         { glow: '#c4a882', rarity: 'base' },
    'oj':              { glow: '#e8820a', rarity: 'base' },
    'chamomile':       { glow: '#c8a840', rarity: 'base' },
    'smoothie':        { glow: '#b050a0', rarity: 'base' },
    'lemonade':        { glow: '#c8c820', rarity: 'base' },
    // Common shop drinks
    espresso:          { glow: '#b85020', rarity: 'common'    },
    americano:         { glow: '#7c4020', rarity: 'common'    },
    flat_white:        { glow: '#c8a070', rarity: 'common'    },
    hot_choc:          { glow: '#8c3010', rarity: 'common'    },
    // Uncommon
    matcha_latte:      { glow: '#22a040', rarity: 'uncommon'  },
    egg_coffee:        { glow: '#f0a820', rarity: 'uncommon'  },
    boba:              { glow: '#a05820', rarity: 'uncommon'  },
    caramel_mac:       { glow: '#d09020', rarity: 'uncommon'  },
    latte:             { glow: '#b89070', rarity: 'uncommon'  },
    cappuccino:        { glow: '#c07848', rarity: 'uncommon'  },
    macchiato:         { glow: '#883020', rarity: 'uncommon'  },
    // Rare
    ca_phe_sua_da:     { glow: '#d09030', rarity: 'rare'      },
    lavender_latte:    { glow: '#a060e0', rarity: 'rare'      },
    dalgona:           { glow: '#d08030', rarity: 'rare'      },
    iced_matcha:       { glow: '#30b050', rarity: 'rare'      },
    mocha:             { glow: '#901818', rarity: 'rare'      },
    irish_coffee:      { glow: '#b84020', rarity: 'rare'      },
    vienna_coffee:     { glow: '#c09060', rarity: 'rare'      },
    // Epic
    rose_gold:         { glow: '#f060a0', rarity: 'epic'      },
    galaxy_brew:       { glow: '#6028d0', rarity: 'epic'      },
    midnight_esp:      { glow: '#2030a0', rarity: 'epic'      },
    cherry_blossom:    { glow: '#f080c0', rarity: 'epic'      },
    affogato:          { glow: '#e0d0b0', rarity: 'epic'      },
    // Legendary
    barista_secret:    { glow: '#20d0c0', rarity: 'legendary' },
    golden_hour:       { glow: '#f0c020', rarity: 'legendary' },
    aurora_brew:       { glow: '#8080f0', rarity: 'legendary' },
    the_void:          { glow: '#4040a0', rarity: 'legendary' },
  };

  // Liquid display colour per drink key (for cup fill)
  const LIQUID_COLOR = {
    coffee: '#3d1f0a', matcha: '#4a7c4e', milktea: '#c4a882',
    oj: '#e8820a', chamomile: '#c8a840', smoothie: '#b050a0', lemonade: '#d4d820',
    espresso: '#1c0a04', americano: '#1e1008', flat_white: '#9a7868',
    hot_choc: '#2e1508', matcha_latte: '#3a7040', egg_coffee: '#4a3020',
    boba: '#3a1a08', caramel_mac: '#8a5030', latte: '#c0a080',
    cappuccino: '#905840', macchiato: '#2a1208', ca_phe_sua_da: '#200a04',
    lavender_latte: '#6840a0', dalgona: '#d09020', iced_matcha: '#4a7040',
    mocha: '#200808', irish_coffee: '#1a0c06', vienna_coffee: '#1c0e08',
    rose_gold: '#f090c0', galaxy_brew: '#280868', midnight_esp: '#060612',
    cherry_blossom: '#f8b0d0', affogato: '#1c0a04',
    barista_secret: '#0a7870', golden_hour: '#c08010', aurora_brew: '#380880',
    the_void: '#000000',
  };

  // ---- Persistence ----
  function load() {
    try { const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');return Array.isArray(data)?data:[]; } catch { return []; }
  }
  function save(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
  }

  function snapshotCup(sessionSeconds,goalName='',category=null,completedAt=Date.now()){
    const info=typeof DrinkModule!=='undefined'?DrinkModule.getCurrentDrinkInfo():null;
    if(!info)return null;
    return {
      customRecipe:info.customRecipe||null,drinkKey:info.drinkKey,drinkType:info.drinkType,
      liquidColor:info.liquidColor,tier:info.tier||'house',sessionSeconds:sessionSeconds||0,
      goalName:String(goalName||''),category:category?String(category):null,timestamp:completedAt
    };
  }
  function addCup(sessionSeconds,goalName='',category=null){
    const cup=snapshotCup(sessionSeconds,goalName,category);if(!cup)return;
    const data=load();data.push(cup);save(data);renderStatsShelf();renderTimerStrip();checkMilestone(data.length);
  }
  function addCompletionCupOnce(entry){
    if(!entry.cup||entry.focusedSeconds<=0)return;
    const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
    if(!Array.isArray(data))throw Error('Drink shelf cannot be read.');
    if(data.some(cup=>cup.sessionId===entry.id))return;
    data.push({...entry.cup,sessionId:entry.id});
    localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
  }
  function presentCompletion(){renderStatsShelf();renderTimerStrip();checkMilestone(load().length);}

  // ---- Helpers ----
  function getAura(cup) {
    return AURA[cup.drinkKey] || AURA[cup.drinkType] || { glow: '#d4a574', rarity: 'base' };
  }

  function getLiquidColor(cup) {
    const color = LIQUID_COLOR[cup.drinkKey] || cup.liquidColor;
    return typeof color === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ? color : '#8b6f47';
  }

  function fmtTime(secs) {
    if (!secs) return '0s';
    if(secs<60)return `${Math.floor(secs)}s`;
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  function fmtDate(ts) {
    return ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  }

  function tierEmoji(tier) {
    if (tier === 'mastercraft') return '👑';
    if (tier === 'signature')   return '✦';
    return '';
  }

  // ---- Silhouette cup SVG (stats tab) ----
  function signatureSVG(cup, uid) {
    if (!cup.customRecipe || typeof WorkshopModule === 'undefined') return '';
    const recipe = WorkshopModule.sanitizeRecipe(cup.customRecipe);
    return recipe ? WorkshopModule.renderPreview(recipe, 100, {id:uid,animate:false}) : '';
  }
  function silhouetteSVG(cup) {
    const signature = signatureSVG(cup, 'shelf-' + cup.timestamp);
    if (signature) return '<span style="display:inline-block;width:28px;height:36px">' + signature + '</span>';
    const lc   = getLiquidColor(cup);
    const aura = getAura(cup);
    const te   = tierEmoji(cup.tier);
    const gid  = `cg${escapeHTML(cup.timestamp)}`;
    return `
      <svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${lc}" stop-opacity="0.95"/>
            <stop offset="100%" stop-color="${lc}" stop-opacity="0.72"/>
          </linearGradient>
        </defs>
        <path d="M3,6 L25,6 L22,30 L6,30 Z" fill="url(#${gid})"/>
        <rect x="2" y="4" width="24" height="4" rx="2" fill="${aura.glow}" opacity="0.75"/>
        ${te ? `<text x="14" y="21" text-anchor="middle" font-size="9" opacity="0.9">${te}</text>` : ''}
      </svg>`;
  }

  // ---- Mini SVG cup (timer strip) ----
  function miniSVG(cup) {
    const signature = signatureSVG(cup, 'mini-' + cup.timestamp);
    if (signature) return '<div class="shelf-mini-cup" style="width:30px;height:38px">' + signature + '</div>';
    const lc   = getLiquidColor(cup);
    const aura = getAura(cup);
    const te   = tierEmoji(cup.tier);
    const gid  = `mg${escapeHTML(cup.timestamp)}`;
    const hasFoam = ['coffee','matcha','milktea','smoothie','cappuccino','latte',
                     'flat_white','hot_choc','dalgona','irish_coffee','vienna_coffee'].includes(cup.drinkType);
    const glowStyle = {
      legendary: `filter:drop-shadow(0 0 5px ${aura.glow}) drop-shadow(0 0 10px ${aura.glow}55)`,
      epic:      `filter:drop-shadow(0 0 4px ${aura.glow})`,
      rare:      `filter:drop-shadow(0 0 3px ${aura.glow})`,
    }[aura.rarity] || '';

    return `
      <div class="shelf-mini-cup" title="${escapeHTML(cup.drinkKey)} · ${fmtTime(cup.sessionSeconds)} · ${fmtDate(cup.timestamp)}"
        style="${glowStyle}">
        <svg width="30" height="38" viewBox="0 0 30 38" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="mc${escapeHTML(cup.timestamp)}">
              <path d="M3,6 L27,6 L24,32 L6,32 Z"/>
            </clipPath>
            <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${lc}"/>
              <stop offset="100%" stop-color="${lc}" stop-opacity="0.72"/>
            </linearGradient>
          </defs>
          <rect x="3" y="6" width="24" height="26" fill="url(#${gid})"
            clip-path="url(#mc${escapeHTML(cup.timestamp)})"/>
          ${hasFoam ? `<ellipse cx="15" cy="7" rx="11" ry="3.5" fill="rgba(255,255,255,0.28)"/>` : ''}
          <path d="M3,6 L27,6 L24,32 L6,32 Z" fill="none" stroke="${aura.glow}" stroke-width="1.5" opacity="0.8"/>
          <rect x="2" y="4" width="26" height="4" rx="2" fill="${aura.glow}" opacity="0.72"/>
          ${te ? `<text x="15" y="23" text-anchor="middle" font-size="9" opacity="0.88">${te}</text>` : ''}
        </svg>
      </div>`;
  }

  // Static tiny journal artwork uses the existing shelf's drink palette.
  // No IDs, HTML parsing, filters, external resources or animation; all
  // geometry is fixed and persisted color is accepted only as a hex color.
  function journalCup(cup) {
    if(!cup||typeof cup.drinkKey!=='string')return null;
    const starter={'☕ Coffee':'coffee','🍵 Matcha':'matcha','🧋 Milk Tea':'milktea','🍊 Orange Juice':'oj','🫖 Chamomile Tea':'chamomile','🥤 Smoothie':'smoothie','🍋 Lemonade':'lemonade'};
    const key=Object.hasOwn(starter,cup.drinkKey)?starter[cup.drinkKey]:cup.drinkKey;
    const custom=typeof WorkshopModule!=='undefined'&&cup.customRecipe?WorkshopModule.sanitizeRecipe(cup.customRecipe):null;
    if(!custom&&!Object.hasOwn(LIQUID_COLOR,key)&&key!=='birthday_cake')return null;
    const color=custom?.color|| (Object.hasOwn(LIQUID_COLOR,key)?LIQUID_COLOR[key]:'#e5b5a9');
    const liquid=typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:'#a77856';
    const aura=Object.hasOwn(AURA,key)?AURA[key].glow:'#d4a574';
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 44 50');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    function shape(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);return el;}
    const hot=['coffee','chamomile','espresso','americano','flat_white','hot_choc','latte','cappuccino','macchiato','mocha','egg_coffee'].includes(key)||custom?.cup==='mug';
    const tall=!hot&&custom?.cup!=='stem';
    const body=hot?'M8 11H32L30 37Q20 43 10 37Z':tall?'M9 8H35L30 43H14Z':'M7 11H37Q34 27 22 29Q10 27 7 11Z';
    if(hot){shape('path',{d:'M30 15Q43 12 41 24Q40 32 30 31',fill:'none',stroke:aura,'stroke-width':3});shape('ellipse',{cx:20,cy:43,rx:19,ry:3,fill:aura,opacity:.35});}
    if(!hot&&!tall){shape('path',{d:'M22 28V43M12 44H32',fill:'none',stroke:aura,'stroke-width':2});}
    shape('path',{d:body,fill:liquid,stroke:aura,'stroke-width':1.4,'stroke-linejoin':'round'});
    if(key==='aurora_brew'){
      shape('path',{d:'M11 13H33L31 27Q22 22 13 27Z',fill:'#4ac3a0'});
      shape('path',{d:'M13 27Q22 22 31 27L30 34Q22 31 14 36Z',fill:'#9d78e3'});
      for(const [cx,cy] of [[17,18],[24,30],[29,15],[20,36]])shape('circle',{cx,cy,r:1,fill:'#fff8db'});
    }else if(key==='galaxy_brew'||key==='the_void'||key==='midnight_esp'){
      for(const [cx,cy] of [[17,17],[27,26],[21,35],[29,14]])shape('circle',{cx,cy,r:1.2,fill:'#f8e6b9'});
      shape('path',{d:'M15 26Q22 19 32 25',fill:'none',stroke:aura,'stroke-width':2});
    }else if(key==='boba'||key==='milktea'){
      for(const [cx,cy] of [[18,36],[23,39],[28,35]])shape('circle',{cx,cy,r:2,fill:'#3b2018'});
    }else if(key==='golden_hour'||key==='rose_gold'||key==='cherry_blossom'||key==='lavender_latte'){
      shape('path',{d:'M12 20Q22 15 32 20',fill:'none',stroke:'#f8dfac','stroke-width':3});
      shape('circle',{cx:22,cy:18,r:2.5,fill:'#fff0cf'});
    }else if(hot||key==='matcha'||key==='matcha_latte'||key==='dalgona'){
      shape('path',{d:'M10 13Q20 24 31 13',fill:'none',stroke:'#f6dfbf','stroke-width':4,'stroke-linecap':'round'});
    }
    shape('ellipse',{cx:hot?20:22,cy:hot?11:tall?8:11,rx:hot?12:tall?13:15,ry:3,fill:aura,stroke:'#fff4d8','stroke-width':.6});
    shape('path',{d:hot?'M12 16L14 33':tall?'M14 13L17 37':'M13 17L17 23',fill:'none',stroke:'#fff','stroke-width':1.5,opacity:.38,'stroke-linecap':'round'});
    return svg;
  }

  // ---- Render stats shelf ----
  function renderStatsShelf() {
    const container = document.getElementById('shelfContainer');
    if (!container) return;
    const data = load();

    if (!data.length) {
      container.innerHTML = `<p class="shelf-empty">No cups brewed yet — finish your first focus session to start your collection ☕</p>`;
      return;
    }

    const total = data.length;
    const MILESTONES = [10, 25, 50, 100, 200, 500];
    const next = MILESTONES.find(m => m > total);
    const rows = [];
    for (let i = 0; i < data.length; i += SHELF_CAPACITY) rows.push(data.slice(i, i + SHELF_CAPACITY));

    container.innerHTML = `
      <div class="shelf-header">
        <span class="shelf-total">☕ ${total} cup${total !== 1 ? 's' : ''} brewed</span>
        ${next ? `<span class="shelf-next">${next - total} to next milestone</span>` : `<span class="shelf-next">🏆 Max milestone reached!</span>`}
      </div>
      <div class="shelf-wall">
        ${rows.map(row => `
          <div class="shelf-row">
            <div class="shelf-cups-row">
              ${row.map(cup => {
                const aura = getAura(cup);
                return `
                  <div class="shelf-cup-wrap"
                    data-key="${escapeHTML(cup.drinkKey)}"
                    data-tip="${escapeHTML(cupName(cup))} · ${fmtTime(cup.sessionSeconds)} · ${fmtDate(cup.timestamp)}${cup.tier !== 'house' ? ' · ' + escapeHTML(cup.tier) : ''}">
                    ${silhouetteSVG(cup)}
                    <div class="shelf-cup-aura rarity-${aura.rarity}"
                      style="background:${aura.glow}"></div>
                    ${cup.tier === 'mastercraft' ? `<div class="shelf-cup-crown">👑</div>` : ''}
                  </div>`;
              }).join('')}
            </div>
            <div class="shelf-plank"></div>
          </div>`).join('')}
      </div>`;

    container.querySelectorAll('.shelf-cup-wrap').forEach((el,index) => {
      makeCupInteractive(el,data[index]);
      el.addEventListener('mouseenter', e => showTip(e, el.dataset.tip));
      el.addEventListener('mouseleave', hideTip);
    });
  }

  // ---- Render timer strip ----
  function renderTimerStrip() {
    const container = document.getElementById('timerShelfStrip');
    if (!container) return;
    const data = load();
    if (!data.length) { container.innerHTML = ''; return; }

    const recent = data.slice(-STRIP_COUNT);
    const total  = data.length;

    container.innerHTML = `
      <div class="timer-shelf-inner">
        <div class="timer-shelf-label">☕ ${total} brewed</div>
        <div class="timer-shelf-cups">${recent.map(c => miniSVG(c)).join('')}</div>
        <div class="timer-shelf-plank"></div>
      </div>`;
    container.querySelectorAll('.shelf-mini-cup').forEach((el,index)=>makeCupInteractive(el,recent[index]));
  }

  function cupName(cup){if(cup.customRecipe && typeof WorkshopModule!=='undefined'){const recipe=WorkshopModule.sanitizeRecipe(cup.customRecipe);if(recipe)return recipe.name;}return (typeof ShopModule!=='undefined'?ShopModule.DRINKS.find(d=>d.id===cup.drinkKey)?.name:null)||String(cup.drinkKey||'Drink').replace(/_/g,' ');}
  function makeCupInteractive(el,cup){
    el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('aria-label',`View study session: ${cupName(cup)}, ${fmtTime(cup.sessionSeconds)}`);
    el.onclick=()=>showCup(cup);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();showCup(cup);}};
  }
  function showCup(cup){
    hideTip();document.getElementById('shelfSessionDetail')?.remove();const previous=document.activeElement;
    const dialog=document.createElement('dialog');dialog.id='shelfSessionDetail';dialog.className='shelf-session-detail';dialog.setAttribute('aria-labelledby','shelfDetailTitle');
    const visual=document.createElement('div');visual.className='shelf-detail-visual';visual.setAttribute('aria-hidden','true');visual.innerHTML=miniSVG({...cup,timestamp:'detail-'+cup.timestamp});
    const title=document.createElement('h2');title.id='shelfDetailTitle';title.textContent=cupName(cup);
    const duration=document.createElement('p');duration.className='shelf-study-duration';duration.textContent=`${fmtTime(cup.sessionSeconds)} studied`;
    const goal=document.createElement('p');goal.className='shelf-study-goal';goal.textContent=cup.goalName||'Goal not recorded for this older session';
    const category=document.createElement('p');category.textContent=cup.category?`Category: ${cup.category}`:'';
    const when=document.createElement('p');when.textContent=`${new Date(cup.timestamp).toLocaleString()} · ${cup.tier||'house'}`;
    const total=document.createElement('p');total.className='shelf-study-total';total.textContent=`Across your shelf: ${fmtTime(load().reduce((sum,c)=>sum+(Number(c.sessionSeconds)||0),0))} studied`;
    const close=document.createElement('button');close.textContent='Close';close.onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{dialog.remove();previous?.focus?.({preventScroll:true});});dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.append(visual,title,duration,goal,category,when,total,close);document.body.append(dialog);dialog.showModal();close.focus();
  }

  // ---- Milestone celebrations ----
  const _shown = new Set();
  function checkMilestone(total) {
    const M = [10, 25, 50, 100, 200, 500];
    if (!M.includes(total) || _shown.has(total)) return;
    _shown.add(total);
    if (typeof showCustomAlert !== 'undefined')
      showCustomAlert(`☕ ${total} cups brewed — you're a dedicated barista!`);
    const wall = document.querySelector('.shelf-wall');
    if (wall) {
      wall.style.transition = 'box-shadow 0.4s ease';
      wall.style.boxShadow  = '0 0 32px rgba(212,165,116,0.55)';
      setTimeout(() => { wall.style.boxShadow = ''; }, 2200);
    }
  }

  // ---- Tooltip ----
  let _tip = null;
  function showTip(e, text) {
    hideTip();
    _tip = document.createElement('div');
    _tip.className = 'shelf-tooltip';
    _tip.textContent = text;
    document.body.appendChild(_tip);
    const r = e.currentTarget.getBoundingClientRect();
    _tip.style.left = `${r.left + r.width / 2 - _tip.offsetWidth / 2}px`;
    _tip.style.top  = `${r.top - _tip.offsetHeight - 8}px`;
  }
  function hideTip() { if (_tip) { _tip.remove(); _tip = null; } }

  // ---- Init ----
  function init() {
    renderStatsShelf();
    renderTimerStrip();
  }

  return { init, addCup, renderStatsShelf, renderTimerStrip, snapshotCup, addCompletionCupOnce, presentCompletion, journalCup };
})();
