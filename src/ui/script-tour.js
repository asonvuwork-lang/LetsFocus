// =============================================
// GUIDED TOUR MODULE
// =============================================
const TourModule = (function () {

  const STORAGE_KEY     = 'letsfocus_tour_done';
  const SESSION_KEY     = 'letsfocus_tour_step';

  // Tour targets are deliberately compact so the card can sit beside each feature.
  const STEPS = [
    // ── 1. Welcome ─────────────────────────────────────────────────────────────
    {
      tab: 'goals',
      target: null,
      title: '☕ Welcome to LetsFocus!',
      text: 'Your personal focus café — where every work session brews something delicious. Let\'s take a quick tour of everything.',
      bullets: [
        '🎯 Set goals and focus with a timer',
        '☕ Earn beans and roll for collectible drinks',
        '🏅 Level up through 10 barista ranks',
        '🍵 Enjoy 35 built-in drinks (7 starters, 27 shop drinks and 1 exclusive)',
      ],
      position: 'center',
    },

    // ── 2. Adding goals ────────────────────────────────────────────────────────
    {
      tab: 'goals',
      target: '#newGoalInput',
      title: '✏️ Add Your First Goal',
      text: 'Enter a goal name and tap + or press Enter. The toolbar has a few handy extras:',
      bullets: [
        '🏷️ Pick Category — colour + drink pairing for the goal',
        '📅 Deadline — shows up on the Deadlines tab with urgency colours',
        '🔁 Recurring goals auto-reset daily or weekly',
        'Use Sort and Filter to find the next goal to work on',
      ],
      position: 'bottom',
    },

    // ── 3. Goal views ─────────────────────────────────────────────────
    {
      tab: 'goals',
      target: '#viewListBtn', fallback: '.goal-view-toggle',
      title: '☰ List, 📋 Board & ☕ Focus',
      text: 'Choose how to see your goals with these three buttons.',
      bullets: [
        '☰ List view — compact, sortable and filterable',
        '📋 Board view — goals become sticky bills on a corkboard',
        '☕ Focus view — set up a session with or without a goal',
        '🎨 Bill colour matches the category; tap a bill for Mark Done and move controls',
      ],
      position: 'bottom',

    },

    // ── 4. Templates ───────────────────────────────────────────────────────────
    {
      tab: 'goals',
      target: '#templatesBtn',
      title: '📋 Goal Templates',
      text: 'Don\'t want to start from scratch? Load a pre-built goal set in one click.',
      bullets: [
        '📚 Study Session, 💼 Work Day, 🏋️ Fitness Week',
        '🎨 Creative Sprint, 🧘 Personal Development, ☀️ Morning Routine',
        'Skips any duplicates — safe to load on an existing list',
      ],
      position: 'bottom',
    },

    // ── 5. Focus session + drink (MERGED) ──────────────────────────────────────
    {
      tab: 'goals',
      target: '#coffeeCup',
      title: '⏱ Focus Sessions & Your Drink',
      text: 'Use Focus to set up a session with or without a goal. The coffee cup also opens the session setup. A drink is prepared as the timer runs.',
      bullets: [
        '⚙ Custom time or 🍅 Pomodoro (25 min work → 5 min break × 4)',
        'Choose your duration and drink, then Open timer; press Start when ready',
        'See your chosen drink brew through distinct preparation stages',
        'Completion offers a break, continued focus or finishing the session',
      ],
      position: 'left',
    },

    {
      page: 'timer', target: '#startPauseBtn', fallback: '.timer-controls-large',
      title: '⏯ A Timer That Follows Your Pace',
      text: 'This is a preview of your focus space. The tour does not start or reset a session.',
      bullets: ['Start or pause here; your drink holds its progress while paused', 'Tap the time digits or Edit time to change a Custom timer', 'Find Pop Out in Session menu or the Full controls toolbar'], position: 'bottom',
    },
    {
      page: 'timer', target: '#sessionMenuBtn', fallback: ['#drinkProgressBox .drink-progress-header', '#timerLayoutPreset', '#startPauseBtn'],
      title: '🥤 Make Each Session Your Own',
      text: 'In Calm view, Session menu keeps the extra controls together. In Full controls, use the toolbar and panels directly.',
      bullets: ['Choose Change drink, or pin goal, sounds, quote or recipe under Show on main display', 'Choose Full controls or Edit layout to customize your saved arrangement; with a photo selected, Clear beside Session menu switches between sharp and soft', 'Pop Out floats the timer in a separate window where supported'], position: 'left',
    },
    {
      page: 'timer', menuPreview: true, target: '#drinkSwapBtn', fallback: ['#sessionMenuDialog #sessionFullViewBtn','#timerLayoutPreset','#startPauseBtn'],
      title: '🌿 Inside Your Session Controls',
      text: 'Here is a read-only preview. In Calm view, extra controls stay in Session menu unless pinned; Full controls keeps its own layout.',
      bullets: ['Change drink selects an available recipe; equipment unlocks eligible Signature and Mastercraft tiers', 'Ambient sounds has individual toggles, volumes and Café, Rainy Day, Forest and Deep Work presets', 'Choose Café atmosphere for a scene, solid colour or private photo. Photo style offers original, colour tint or ink outline.'], position: 'left',
    },
    // ── 6. Beans & Shop widget ─────────────────────────────────────────────────
    {
      tab: 'goals',
      target: '.shop-side-beans', fallback: '#openShopPageBtn',
      title: '☕ Beans — Your Currency',
      text: 'Earn beans through focus, goals and achievements. Today’s orders, beside Focus on Goals, opens three optional drink requests for bonus beans.',
      bullets: [
        '⏱ Earn beans for focused minutes and a session completion bonus',
        '🎯 +10 beans for completing a goal',
        '🏅 +25 beans per achievement unlocked',
        '🍅 +20 bonus beans for finishing a Pomodoro cycle',
      ],
      position: 'left',
    },

    // ── 7. Shop page ───────────────────────────────────────────────────────────
    {
      page: 'shop',
      target: '.chalk-title', fallback: '.chalk-header',
      title: '🛒 The Shop — Daily Specials & Mystery Brews',
      text: 'Spend your beans here. The shop has two sections — daily deals and a gacha roll system.',
      bullets: [
        '🎲 4 daily slots refresh every midnight UTC — drinks & equipment at fixed prices',
        '💎 Rarity tiers: Common → Uncommon → Rare → Epic → Legendary',
        '🎰 Mystery Brews — roll ×1 for 30 beans or ×10 for 250 (50 beans saved!)',
        '🔧 Equipment unlocks Signature & Mastercraft recipe stages for your drinks',
      ],
      position: 'bottom',
    },

    {
      page: 'shop', target: '.roll-panel-title', fallback: '.roll-panel-header',
      title: '🎲 Mystery Brews', text: 'Choose a single roll or a bundle to discover collectible drinks.',
      bullets: ['Check the bean cost before rolling', 'Duplicate drinks return some beans', 'Daily specials offer a direct purchase instead'], position: 'top',
    },
    // ── 8. My Collection ───────────────────────────────────────────────────────
    {
      tab: 'collection',
      target: '.col-title',
      fallback: '.tab-btn[data-tab="collection"]',
      title: '🍵 My Collection',
      text: 'Every drink you\'ve unlocked lives here — organised by rarity tier on wooden shelves.',
      bullets: [
        '🟤 Common → 🟢 Uncommon → 🔵 Rare → 🟣 Epic → 🌟 Legendary',
        'Collect unique drinks and create your own recipes',
        '🔒 Locked drinks show as ??? — a hint of what\'s waiting',
        '👑 Eligible recipes unlock Signature and Mastercraft stages with equipment',
      ],
      position: 'top',

    },

    // ── 9. Deadlines ───────────────────────────────────────────────────────────
    {
      tab: 'deadlines',
      target: '.deadlines-header h2',
      fallback: '.tab-btn[data-tab="deadlines"]',
      title: '📅 Deadlines & Overdue Streak',
      text: 'Every goal with a deadline shows here with a live urgency colour. Miss too many and your XP starts dropping.',
      bullets: [
        '🟢 Safe (>5 days) · 🟡 Soon (3–5 days) · 🟠 Urgent (0–2 days) · 🔴 Overdue',
        '⚡ Early Shift adds a buffer before your actual deadlines',
        '⚠️ Repeated overdue checks deduct 5–35 XP per goal, depending on the streak',
        '💪 Completing a late goal still earns 50% Redemption XP',
      ],
      position: 'top',
    },

    // ── 10. Stats & XP ─────────────────────────────────────────────────────────
    {
      tab: 'stats',
      target: '#xpRankBadge',
      fallback: '.tab-btn[data-tab="stats"]',
      title: '📊 Stats & Barista Rank',
      text: 'Track your focus journey and watch your barista rank climb.',
      bullets: [
        '☕ XP for every minute focused, goal completed, and session finished',
        '🏅 10 ranks: Café Newcomer → Legend of the Brew',
        '📈 7-day bar chart of daily focus time',
        '☕ Drink Shelf — every completed session adds a mini cup to your wall',
      ],
      position: 'top',
    },

    // ── 11. Achievements ───────────────────────────────────────────────────────
    {
      tab: 'achievements',
      target: '#achievementsTabContent .ach-tab-title',
      fallback: '.tab-btn[data-tab="achievements"]',
      title: '🏅 Achievements',
      text: 'Track achievements across collection, goals, streaks and other categories. Earn bonus XP and beans when they unlock.',
      bullets: [
        '🔥 Streak — 3, 7, 14, 30-day focus streaks',
        '⏱ Focus Time — 1h, 5h, 10h, 25h total focused',
        '🍅 Pomodoro — first cycle, 10 cycles, 50 cycles',
        '⏰ Deadlines — complete goals on time, recover from overdue streaks',
      ],
      position: 'top',
    },

    // ── 12. Categories ─────────────────────────────────────────────────────────
    {
      tab: 'categories',
      target: '.cat-tab-header h2',
      fallback: '.tab-btn[data-tab="categories"]',
      title: '🏷️ Categories',
      text: 'Categories give your goals a colour and a matching drink for your focus sessions.',
      bullets: [
        '🎨 Pick any colour — shows on goal cards, filter pills, and board bills',
        '🥤 Pair a drink — that drink fills during sessions using this category',
        '6 defaults (Study, Work, Fitness, Creative, Personal, Other) — add your own',
        '🔍 Filter your goal list by one or more categories at once',
      ],
      position: 'top',
    },

    // ── 13. Drink Workshop ─────────────────────────────────────────────────────
    {
      tab: 'workshop',
      target: '#workshopRoot h2',
      fallback: '.tab-btn[data-tab="workshop"]',
      title: '🧑‍🍳 Your Drink Workshop',
      text: 'Discover 8 different collectible drinks beyond the free starters to earn Creative Barista and open your Workshop. Design a signature recipe, save favorites in My Collection, and brew it during a focus session.',
      bullets: [
        'Choose cup, base, flavor, cream and finishing touches',
        'Preview and name your own recipe; save it for later or Save & brew',
        'Your saved recipes appear in My Collection',
      ],
      position: 'top',
    },

    {
      tab: 'goals', target: '#goalSettingsBtn', title: '💾 Keep a Backup',
      text: 'The settings gear beside your goal controls contains Export Data and Import Data.',
      bullets: ['Export a backup before switching browsers or devices', 'Import a saved file to restore your data'], position: 'bottom',
    },
    {
      tab: 'goals', target: '#enterCodeBtn', title: '🎟️ Redeem a Café Treat',
      text: 'Have a promo code? Enter Code beside the shop lets you redeem it.',
      bullets: ['Check your collection after unlocking a new drink', 'Pair unlocked drinks with categories for future sessions'], position: 'left',
    },
    // ── 14. Help button / finish ────────────────────────────────────────────────
    {
      tab: 'goals',
      target: '#helpBtn',
      title: '❓ Replay This Tour Anytime',
      text: 'Tap or click ? on the main page to replay the guide. On a physical keyboard, these shortcuts are available on the timer page:',
      bullets: [
        'Space — pause / resume timer',
        'R — reset timer',
        'Esc — go back to goals',
        'Tap the time digits or Edit time to edit remaining time',
      ],
      position: 'bottom',
      isLast: true,
    },
  ];


  let currentStep = 0, overlay = null, frame = 0, observer = null, saved = null;
  let highlightedTarget = null, previewDrawer = null, settleTimer = 0, recenter = false;
  const pageIds = ['mainPage', 'shopPage', 'timerPage'];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, Math.max(lo, hi)));
  const margins = viewport => viewport.insets || {left:12,right:12,top:12,bottom:12};
  const overlapArea = (x,y,w,h,r) => !r ? 0 :
    Math.max(0,Math.min(x+w,r.right)-Math.max(x,r.left)) *
    Math.max(0,Math.min(y+h,r.bottom)-Math.max(y,r.top));

  // Evaluate all four sides against real (clipped) target geometry. Safe
  // insets are supplied by the overlay, not assumed from a screen model.
  function placeCard(rect, width, height, viewport, preferred = 'bottom') {
    const { width:W, height:H } = viewport, m=margins(viewport), gap=12;
    const cx = clamp((W-width)/2,m.left,W-width-m.right);
    const cy = clamp((H-height)/2,m.top,H-height-m.bottom);
    if (!rect) return { x:cx, y:cy, side:'center', score:0, overlap:0 };
    const rx = (rect.left+rect.right-width)/2, ry=(rect.top+rect.bottom-height)/2;
    const positions = { bottom:[rx,rect.bottom+gap], top:[rx,rect.top-height-gap], right:[rect.right+gap,ry], left:[rect.left-width-gap,ry] };
    return Object.entries(positions).map(([side,[x,y]]) => {
      const px = clamp(x,m.left,W-width-m.right), py = clamp(y,m.top,H-height-m.bottom);
      const overlap=overlapArea(px,py,width,height,rect);
      return { x:px, y:py, side, overlap, score:overlap*100 + Math.abs(x-px)+Math.abs(y-py)+(side===preferred?0:8) };
    }).sort((a,b)=>a.score-b.score)[0];
  }
  function switchTab(name) {
    const btn = document.querySelector(`.tab-btn[data-tab="${name}"]`);
    if (btn && !btn.classList.contains('active')) btn.click();
  }
  function targetFor(step) {
    for (const selector of [step.target,...(Array.isArray(step.fallback)?step.fallback:[step.fallback])]) {
      const el = selector && document.querySelector(selector);
      if (!el?.getClientRects().length) continue;
      const r=el.getBoundingClientRect();
      if (r.width>0 && r.height!==0 && (typeof getComputedStyle==='undefined'||getComputedStyle(el).visibility!=='hidden')) return el;
    }
    return null;
  }
  function viewportGeometry(layout, visual, insets={left:12,right:12,top:12,bottom:12}) {
    // iOS browser chrome, rotation, pinch zoom and the on-screen keyboard can
    // make the visual viewport substantially smaller than the layout viewport.
    const left=Math.max(0,visual?.offsetLeft||0), top=Math.max(0,visual?.offsetTop||0);
    return {left,top,width:Math.max(1,Math.min(visual?.width||layout.width,layout.width-left)),
      height:Math.max(1,visual?.height||layout.height),insets};
  }
  function getViewport() {
    const css=getComputedStyle(overlay), n=prop=>parseFloat(css[prop])||12;
    return viewportGeometry({width:document.documentElement.clientWidth,height:window.innerHeight},window.visualViewport,
      {left:n('paddingLeft'),right:n('paddingRight'),top:n('paddingTop'),bottom:n('paddingBottom')});
  }
  // A scroll container may clip part of the target; never spotlight an
  // invisible region. The ring and guide use the overlay's local coordinates.
  function clippedRect(el,viewport) {
    if(!el)return null;
    const r=el.getBoundingClientRect(), {left:x,top:y,width:W,height:H}=viewport;
    let left=Math.max(r.left,x),right=Math.min(r.right,x+W),top=Math.max(r.top,y),bottom=Math.min(r.bottom,y+H);
    for(let ancestor=el.parentElement;ancestor&&ancestor!==document.body;ancestor=ancestor.parentElement) {
      const css=getComputedStyle(ancestor), box=ancestor.getBoundingClientRect();
      if(ancestor===previewDrawer) {
        const header=ancestor.querySelector('.session-menu-header')?.getBoundingClientRect();
        if(header&&el.closest('.session-menu-body'))top=Math.max(top,header.bottom);
      }
      if(/auto|scroll|hidden|clip/.test(css.overflowX)){left=Math.max(left,box.left);right=Math.min(right,box.right);}
      if(/auto|scroll|hidden|clip/.test(css.overflowY)){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);}
    }
    if(right-left<1||bottom-top<1)return null;
    const pad=6;
    return {left:clamp(left-x-pad,0,W),right:clamp(right-x+pad,0,W),top:clamp(top-y-pad,0,H),bottom:clamp(bottom-y+pad,0,H)};
  }
  function revealTarget(target, viewport) {
    target.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    const r=target.getBoundingClientRect();
    // Some nested/animated tab sections settle a few pixels above the
    // visible viewport after start-alignment. Center only a clipped,
    // reasonably compact target; don't penalize the normal top alignment.
    if(r.height<viewport.height*.85&&(r.top<viewport.top||r.bottom>viewport.top+viewport.height))
      target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  }
  function setTarget(target, scroll=false, viewport) {
    if(target!==highlightedTarget){
      highlightedTarget?.classList.remove('tour-current-target');
      if(highlightedTarget) observer?.unobserve?.(highlightedTarget);
      highlightedTarget=target;
      target?.classList.add('tour-current-target');
      if(target)observer?.observe(target);
    }
    if(target&&scroll)revealTarget(target,viewport);
  }
  function closePreviewDrawer() {
    if(!previewDrawer)return;
    // Only close a dialog that the tour opened. Never change Calm/Full mode.
    const dialog=previewDrawer; previewDrawer=null;
    if(dialog.open)dialog.close();
    dialog.removeAttribute('data-tour-preview');
  }
  function showPreviewDrawer(step) {
    if(!step.menuPreview||!document.getElementById('timerPage')?.classList.contains('session-calm'))return;
    const dialog=document.getElementById('sessionMenuDialog');
    if(!dialog||dialog.open||typeof dialog.show!=='function')return;
    try {
      // A non-modal preview does not escape the page's inert state or cover
      // the tour in the browser's native top layer; it cannot play sounds,
      // modify preferences or start a timer. The live dialog is reused as-is.
      dialog.setAttribute('data-tour-preview','');
      dialog.show();
      previewDrawer=dialog;
      dialog.scrollTop=0;
    } catch (_) {
      dialog.removeAttribute('data-tour-preview');
    }
  }
  function scheduleLayout(event) {
    if (typeof Node!=='undefined'&&event?.target instanceof Node && overlay?.contains(event.target)) return;
    if (!overlay || frame) return;
    frame=requestAnimationFrame(()=>{frame=0;positionSpotlight();});
  }
  function onViewportChange() { recenter=true;scheduleLayout(); }

  // Short landscape viewports need to keep the guide text scrollable and
  // all navigation tappable without covering the highlighted feature.
  function cardVariants(rect,viewport,width,height) {
    const {width:W,height:H}=viewport,m=margins(viewport),gap=12;
    const variants=[[width,height]];
    if(!rect)return variants;
    const vSpace=Math.max(rect.top-m.top-gap,H-rect.bottom-m.bottom-gap);
    if(vSpace>=Math.min(138,height)&&vSpace<height)variants.push([width,vSpace]);
    const hSpace=Math.max(rect.left-m.left-gap,W-rect.right-m.right-gap);
    if(hSpace>=Math.min(214,width)&&hSpace<width)variants.push([hSpace,height]);
    return variants;
  }
  function positionSpotlight() {
    if (!overlay) return;
    const step=STEPS[currentStep],tip=overlay.querySelector('#tourTooltip'),viewport=getViewport();
    const {width:W,height:H,left:x,top:y,insets:m}=viewport;
    overlay.classList.toggle('tour-small-height',H<260);
    Object.assign(overlay.style,{left:`${x}px`,top:`${y}px`,width:`${W}px`,height:`${H}px`});
    // Async content (e.g. the Achievements tab) can replace a heading.
    // Rebind and reveal the new node rather than leaving a stale spotlight.
    const target=targetFor(step);
    const needsScroll=target!==highlightedTarget||recenter;
    recenter=false;
    setTarget(target,needsScroll,viewport);
    let rect=clippedRect(target,viewport);
    const mask=overlay.querySelector('#tourMask'),ring=overlay.querySelector('#tourHighlight');
    mask.setAttribute('viewBox',`0 0 ${W} ${H}`);
    let path=`M0 0H${W}V${H}H0Z`;
    ring.style.display=rect?'block':'none';
    if(rect){
      const {left:l,right:r,top:t,bottom:b}=rect,k=Math.min(12,(r-l)/2,(b-t)/2);
      path+=` M${l+k} ${t}H${r-k}Q${r} ${t} ${r} ${t+k}V${b-k}Q${r} ${b} ${r-k} ${b}H${l+k}Q${l} ${b} ${l} ${b-k}V${t+k}Q${l} ${t} ${l+k} ${t}Z`;
      Object.assign(ring.style,{left:`${l}px`,top:`${t}px`,width:`${r-l}px`,height:`${b-t}px`});
    }
    mask.firstElementChild.setAttribute('d',path);
    const maxW=Math.max(1,Math.min(380,W-m.left-m.right)),maxH=Math.max(1,H-m.top-m.bottom);
    const measure=(w,h)=>{
      tip.style.width=`${w}px`;tip.style.maxHeight=`${h}px`;
      const tw=tip.offsetWidth,th=tip.offsetHeight,p=placeCard(rect,tw,th,viewport,step.position);
      return {...p,w,h,tw,th};
    };
    let best=measure(maxW,maxH);
    // Usually the unmodified card already fits. If not, measure a vertically
    // shorter card or a narrower sidebar and choose minimum overlap first.
    if(best.overlap>0){
      const choices=[best,...cardVariants(rect,viewport,maxW,maxH).slice(1).map(([w,h])=>measure(w,h))];
      choices.sort((a,b)=>a.overlap-b.overlap || b.tw*b.th-a.tw*a.th || a.score-b.score);
      best=measure(choices[0].w,choices[0].h);
    }
    tip.style.left=`${best.x}px`;tip.style.top=`${best.y}px`;
    tip.dataset.side=best.side;
    overlay.classList.add('tour-ready');
  }

  function showStep(idx) {
    if (!overlay) return;
    currentStep=clamp(idx,0,STEPS.length-1);
    const step=STEPS[currentStep];
    try{sessionStorage.setItem(SESSION_KEY,String(currentStep));}catch(_){}
    clearTimeout(settleTimer);settleTimer=0;
    closePreviewDrawer();setTarget(null);
    const page=step.page==='shop'?'shopPage':step.page==='timer'?'timerPage':'mainPage';
    pageIds.forEach(id=>document.getElementById(id)?.classList.toggle('hidden',id!==page));
    if(page==='shopPage'&&typeof ShopModule!=='undefined')ShopModule.renderShopTab();
    if(step.tab)switchTab(step.tab);
    // These two tabs normally render after an 80 ms deferred tab handler.
    // Render immediately and rebind after the deferred handler settles.
    if(step.tab==='achievements'&&typeof XPModule!=='undefined')XPModule.renderAchievementTab();
    if(step.tab==='stats'&&typeof XPModule!=='undefined')XPModule.renderXPBar();
    showPreviewDrawer(step);
    overlay.querySelector('#tourStepCounter').textContent=`STEP ${currentStep+1} / ${STEPS.length}`;
    overlay.querySelector('#tourTitle').textContent=step.title;
    overlay.querySelector('#tourText').textContent=step.text;
    const bullets=overlay.querySelector('#tourBullets');bullets.replaceChildren();
    (step.bullets||[]).forEach(text=>{const li=document.createElement('li');li.className='tour-bullet';li.textContent=text;bullets.append(li);});
    const prev=overlay.querySelector('#tourPrev'),next=overlay.querySelector('#tourNext');
    prev.disabled=currentStep===0;
    next.textContent=currentStep===STEPS.length-1?'Finish ✓':'Next →';
    if(prev.disabled&&document.activeElement===prev)next.focus({preventScroll:true});
    overlay.querySelector('#tourProgress').style.width=`${(currentStep+1)/STEPS.length*100}%`;
    overlay.querySelector('#tourJump').value=String(currentStep);
    const copy=overlay.querySelector('.tour-copy');copy.scrollTop=0;
    // Update quickly and once more after deferred content/layout. Starting
    // with a fresh position prevents the previous tab's scroll leaking here.
    recenter=true;positionSpotlight();scheduleLayout();
    if(!overlay.contains(document.activeElement))next.focus({preventScroll:true});
    settleTimer=setTimeout(()=>{
      settleTimer=0;
      if(!overlay)return;
      const target=targetFor(STEPS[currentStep]),viewport=getViewport(),r=target?.getBoundingClientRect();
      if(r&&r.height<viewport.height*.85&&(r.top<viewport.top||r.bottom>viewport.top+viewport.height))recenter=true;
      scheduleLayout();
    },120);
  }

  function onKey(e) {
    if(!overlay)return;
    // Keep real timer shortcuts (including R and Space) away from the preview.
    e.stopImmediatePropagation();
    if(e.key==='Escape'){e.preventDefault();stop();return;}
    if(e.key==='Tab'){
      const stops=[...overlay.querySelectorAll('button:not(:disabled),select,.tour-copy')].filter(el=>el.getClientRects().length);
      const i=stops.indexOf(document.activeElement);
      if(i<0||(e.shiftKey&&i===0)||(!e.shiftKey&&i===stops.length-1)){
        e.preventDefault();(stops[e.shiftKey?stops.length-1:0]||overlay.querySelector('#tourNext')).focus();
      }
      return;
    }
    // Preserve native select arrow navigation and scrolling/reading the copy.
    if(e.target?.closest?.('select,.tour-copy'))return;
    if(['ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();next();}
    else if(['ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();showStep(currentStep-1);}
  }
  function next(){if(currentStep===STEPS.length-1)stop();else showStep(currentStep+1);}
  const canPresent=()=>typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();
  function start(fromStep=0) {
    if(overlay||!canPresent()||document.querySelector('dialog[open]')||document.getElementById('mainPage')?.inert)return;
    saved={focus:document.activeElement,scrollX:window.scrollX,scrollY:window.scrollY,tab:document.querySelector('.tab-btn.active')?.dataset.tab,
      scrolls:[...document.querySelectorAll('body *')].filter(el=>el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth).map(el=>[el,el.scrollLeft,el.scrollTop]),
      pages:pageIds.map(id=>({id,hidden:document.getElementById(id)?.classList.contains('hidden')})),inert:[]};
    const welcome=document.getElementById('firstVisitWelcome');if(welcome)welcome.hidden=true;
    overlay=document.createElement('div');overlay.id='tourOverlay';
    overlay.innerHTML=`<svg id="tourMask" aria-hidden="true" preserveAspectRatio="none"><path fill-rule="evenodd"/></svg>
      <div id="tourHighlight" aria-hidden="true"></div>
      <section id="tourTooltip" class="tour-tooltip" role="dialog" aria-modal="true" aria-labelledby="tourTitle" aria-describedby="tourText">
        <div class="tour-progress-track" aria-hidden="true"><div id="tourProgress"></div></div>
        <div class="tour-step-row"><div id="tourStepCounter" class="tour-tooltip-step"></div><select id="tourJump" aria-label="Jump to a tour step"></select></div>
        <div class="tour-copy" tabindex="0" aria-label="Tour instructions"><div aria-live="polite" aria-atomic="true"><h2 id="tourTitle" class="tour-tooltip-title"></h2><p id="tourText" class="tour-tooltip-text"></p></div>
        <ul id="tourBullets" class="tour-bullets"></ul></div>
        <div class="tour-tooltip-actions"><button id="tourSkip" class="tour-btn-skip">Close tour</button><div class="tour-btn-row"><button id="tourPrev" class="tour-btn-prev">← Back</button><button id="tourNext" class="tour-btn-next">Next →</button></div></div>
      </section>`;
    document.body.append(overlay);
    document.body.classList.add('tour-presenting');
    [...document.body.children].filter(el=>el!==overlay&&el.id!=='writerGuardDialog'&&!['SCRIPT','STYLE','LINK'].includes(el.tagName)).forEach(el=>{saved.inert.push([el,el.inert]);el.inert=true;});
    const jump=overlay.querySelector('#tourJump');
    STEPS.forEach((step,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${i+1}. ${step.title}`;jump.append(option);});
    jump.addEventListener('change',()=>showStep(Number(jump.value)));
    overlay.querySelector('#tourSkip').onclick=()=>stop();
    overlay.querySelector('#tourPrev').onclick=()=>showStep(currentStep-1);
    overlay.querySelector('#tourNext').onclick=next;
    observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(scheduleLayout):null;
    // Observe only the target. Observing the card while measuring variants
    // can create a feedback loop on subsequent animation frames.
    window.addEventListener('resize',onViewportChange);
    window.addEventListener('scroll',scheduleLayout,true);
    window.visualViewport?.addEventListener('resize',onViewportChange);
    window.visualViewport?.addEventListener('scroll',scheduleLayout);
    document.addEventListener('keydown',onKey,true);
    document.fonts?.ready.then(()=>scheduleLayout());
    showStep(Number.isInteger(fromStep)?fromStep:0);
    overlay.querySelector('#tourNext').focus({preventScroll:true});
  }
  function stop(restore=true) {
    if(!overlay)return;
    clearTimeout(settleTimer);settleTimer=0;
    cancelAnimationFrame(frame);frame=0;setTarget(null);closePreviewDrawer();observer?.disconnect();observer=null;
    window.removeEventListener('resize',onViewportChange);window.removeEventListener('scroll',scheduleLayout,true);
    window.visualViewport?.removeEventListener('resize',onViewportChange);
    window.visualViewport?.removeEventListener('scroll',scheduleLayout);
    document.removeEventListener('keydown',onKey,true);
    overlay.remove();overlay=null;
    document.body.classList.remove('tour-presenting');
    saved.inert.forEach(([el,value])=>{el.inert=el.id==='writerGuardDialog'?false:value;});
    if(!restore||!canPresent()){saved=null;return;}
    if(saved.tab)switchTab(saved.tab);
    saved.pages.forEach(({id,hidden})=>document.getElementById(id)?.classList.toggle('hidden',hidden));
    saved.scrolls.forEach(([el,left,top])=>el.scrollTo({left,top,behavior:'instant'}));
    window.scrollTo({left:saved.scrollX,top:saved.scrollY,behavior:'instant'});
    const focus=saved.focus;
    if(focus?.isConnected&&focus!==document.body&&focus.getClientRects?.().length)focus.focus({preventScroll:true});
    else document.getElementById('helpBtn')?.focus({preventScroll:true});
    saved=null;
    try{localStorage.setItem(STORAGE_KEY,'1');sessionStorage.removeItem(SESSION_KEY);}catch(_){}
  }
  function init() {
    document.addEventListener?.('letsfocus:writerlost',()=>stop(false));
    document.getElementById('helpBtn')?.addEventListener('click',()=>start(0));
    const welcome=document.getElementById('firstVisitWelcome');
    if(welcome){
      try{welcome.hidden=!!localStorage.getItem(STORAGE_KEY);}catch{welcome.hidden=false;}
      document.getElementById('welcomeTourBtn')?.addEventListener('click',()=>start(0));
      document.getElementById('welcomeDismissBtn')?.addEventListener('click',()=>{
        if(!canPresent())return;
        welcome.hidden=true;
        try{localStorage.setItem(STORAGE_KEY,'1');sessionStorage.removeItem(SESSION_KEY);}catch{}
      });
    }
  }
  return { init, start, stop };
})();
