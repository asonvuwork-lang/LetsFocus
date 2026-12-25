// Daily customer orders are part of the atomic shop wallet, not a second
// currency store. Only the completion journal may claim a serving bonus.
const DailyOrdersModule = (() => {
  const HISTORY_LIMIT=366;
  const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const sessionId=v=>typeof v==='string'&&/^session_[\w-]{1,128}$/.test(v);
  function localDay(at=Date.now()){
    const d=new Date(at);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function validDay(v){
    if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
    const d=new Date(v+'T00:00:00Z');
    return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
  }
  const eligibleDrinks=(owned=[])=>ShopModule.getCollectionDrinks().filter(d=>d.starter||owned.includes(d.id));
  function assertState(state,owned=[]){
    const available=new Set(eligibleDrinks(owned).map(d=>d.id));
    if(!object(state)||state.version!==1||!object(state.days)||Object.keys(state.days).length>HISTORY_LIMIT||
       (state.retiredThrough!==null&&!validDay(state.retiredThrough)))throw Error('Saved daily orders cannot be read.');
    const servedIds=new Set();
    for(const [day,orders] of Object.entries(state.days)){
      if(!validDay(day)||(state.retiredThrough&&day<=state.retiredThrough)||!Array.isArray(orders)||orders.length!==3)throw Error('Saved daily orders cannot be read.');
      const drinks=new Set();
      for(const [i,order] of orders.entries()){
        const bands=[[5,7],[8,10],[11,15]],min=bands[i][0],max=bands[i][1];
        if(!object(order)||!available.has(order.drinkId)||drinks.has(order.drinkId)||
           !Number.isInteger(order.minutes)||order.minutes<min||order.minutes>max||order.bonus!==order.minutes||
           (order.servedBy!==null&&(!sessionId(order.servedBy)||servedIds.has(order.servedBy))))throw Error('Saved daily orders cannot be read.');
        drinks.add(order.drinkId);if(order.servedBy)servedIds.add(order.servedBy);
      }
    }
    return state;
  }
  // A different local date gets a different shuffled set; every first visit
  // freezes that day's choices so purchases, refreshes and retries cannot reroll.
  function generate(day,owned){
    const pool=eligibleDrinks(owned).map(d=>d.id).sort();
    let seed=2166136261;
    for(const ch of day+'|'+pool.join('|'))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
    const random=()=>{
      seed=(seed+0x6D2B79F5)>>>0;
      let t=Math.imul(seed^(seed>>>15),seed|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
    return [[5,7],[8,10],[11,15]].map(([min,max])=>{
      const drinkId=pool.splice(Math.floor(random()*pool.length),1)[0];
      const minutes=min+Math.floor(random()*(max-min+1));
      return {drinkId,minutes,bonus:minutes,servedBy:null};
    });
  }
  // Works on the wallet object supplied by ShopModule. No storage access here.
  function ensureDay(data,day){
    if(!validDay(day))throw Error('Daily order date is invalid.');
    const owned=Array.isArray(data.owned_drinks)?data.owned_drinks:[];
    const state=Object.hasOwn(data,'daily_orders')?assertState(data.daily_orders,owned):{version:1,retiredThrough:null,days:{}};
    if(state.retiredThrough&&day<=state.retiredThrough)return {orders:[],created:false};
    if(Object.hasOwn(state.days,day))return {orders:state.days[day],created:false};
    state.days[day]=generate(day,owned);
    const days=Object.keys(state.days).sort();
    while(days.length>HISTORY_LIMIT){const oldest=days.shift();delete state.days[oldest];state.retiredThrough=oldest;}
    data.daily_orders=state;
    return {orders:state.days[day]||[],created:true};
  }
  function claim(data,entry){
    if(!entry?.dailyOrderDay||!entry.cup||entry.cup.customRecipe||entry.goal?.mode==='manual'||entry.focusedSeconds<300)return 0;
    const {orders}=ensureDay(data,entry.dailyOrderDay);
    // A replay can never claim another order, even when the timer's selected
    // drink or clock has changed after the original completion.
    if(Object.values(data.daily_orders?.days||{}).some(day=>day.some(o=>o.servedBy===entry.id)))return 0;
    const order=orders.find(o=>o.drinkId===entry.cup.drinkKey&&!o.servedBy&&entry.focusedSeconds>=o.minutes*60);
    if(!order)return 0;
    order.servedBy=entry.id;
    return order.bonus;
  }
  let panel=null,opener=null,closeButton=null,goalTab=null,mainPage=null,refreshTimer=null,lastSignature=null;
  const canWrite=()=>typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();
  function goalsVisible(){
    return !!opener&&!!mainPage&&!mainPage.classList.contains('hidden')&&!!goalTab&&goalTab.classList.contains('active');
  }
  function closePanel(restoreFocus=true){
    if(!panel?.open)return;
    panel.close();
    opener.setAttribute('aria-expanded','false');
    if(restoreFocus&&goalsVisible()&&canWrite())opener.focus({preventScroll:true});
  }
  function openPanel(){
    if(!panel||panel.open||!goalsVisible()||!canWrite()||document.querySelector('dialog[open]'))return;
    const config=document.getElementById('timerConfirmOverlay');
    if(config&&!config.classList.contains('hidden'))return;
    render();
    if(!canWrite()||!goalsVisible()||document.querySelector('dialog[open]'))return;
    panel.showModal();
    opener.setAttribute('aria-expanded','true');
    panel.scrollTop=0;
    closeButton.focus({preventScroll:true});
  }
  function brewOrder(drinkId){
    if(!canWrite())return;
    // Release the native modal top layer before entering the goal-less timer.
    closePanel(false);
    if(!TimerModule.startDailyOrder(drinkId)&&goalsVisible()&&canWrite()){
      render();
      opener.focus({preventScroll:true});
    }
  }
  function updateBadge(count){
    opener.querySelector('#dailyOrdersBadge').textContent=count===null?'—':count+'/3';
    opener.setAttribute('aria-label',count===null?"Today's orders unavailable":"Today's orders: "+count+' of 3 served');
  }
  function render(){
    if(!panel||!opener||!canWrite())return;
    const status=panel.querySelector('#dailyOrdersStatus'),list=panel.querySelector('#dailyOrdersList'),progress=panel.querySelector('#dailyOrdersProgress');
    try{
      const day=localDay(),orders=ShopModule.getDailyOrders(day);
      const pending=typeof TimerModule!=='undefined'&&(TimerModule.hasActiveSession?.()||TimerModule.getPendingSession?.()||TimerModule.hasPendingCompletion?.());
      const signature=JSON.stringify([day,orders,pending?true:false]);
      if(signature===lastSignature)return;
      lastSignature=signature;
      const served=orders.filter(o=>o.servedBy).length, remaining=orders.reduce((sum,o)=>sum+(o.servedBy?0:o.bonus),0);
      updateBadge(orders.length?served:null);
      progress.textContent=orders.length?`${served}/3 served · ${remaining} bonus beans available`:'Orders unavailable for this date';
      status.textContent=pending?'Finish or discard your saved session before opening an order timer. You can still match an order in your regular session.':'Choose Brew to open a prepared timer with no goal; regular sessions count too. The finished drink and actual focus time count toward the day the timer ends (orders refresh at local midnight).';
      list.replaceChildren();
      for(const order of orders){
        const drink=ShopModule.getCollectionDrinks().find(d=>d.id===order.drinkId);
        const row=document.createElement('li');row.className='customer-order'+(order.servedBy?' customer-order-served':'');
        const icon=document.createElement('span');icon.className='customer-order-icon';icon.setAttribute('aria-hidden','true');icon.textContent=drink.emoji;
        const info=document.createElement('div');info.className='customer-order-info';
        const name=document.createElement('strong');name.textContent=drink.name;
        const detail=document.createElement('span');detail.textContent=`${order.minutes} min or more · +${order.bonus} beans`;info.append(name,detail);
        const action=document.createElement(order.servedBy?'span':'button');
        if(order.servedBy){action.className='customer-order-done';action.textContent='✓ Served';}
        else{action.className='customer-order-brew';action.type='button';action.textContent='Brew';action.disabled=!!pending;
          action.setAttribute('aria-label',`Brew ${drink.name} (at least ${order.minutes} minutes)`);
          action.addEventListener('click',()=>brewOrder(order.drinkId));
        }
        row.append(icon,info,action);list.append(row);
      }
    }catch(error){
      lastSignature=null;updateBadge(null);progress.textContent='Orders unavailable';status.textContent='Daily orders could not be saved. Your existing progress is unchanged. Try again after freeing browser storage.';list.replaceChildren();
    }
  }
  function scheduleDayRefresh(){
    clearTimeout(refreshTimer);
    if(!panel||document.hidden||!canWrite())return;
    const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    refreshTimer=setTimeout(()=>{render();scheduleDayRefresh();},Math.max(1000,next-now+250));
  }
  function init(){
    panel=document.getElementById('dailyOrders');
    opener=document.getElementById('dailyOrdersBtn');closeButton=document.getElementById('dailyOrdersClose');
    goalTab=document.getElementById('tab-goals');mainPage=document.getElementById('mainPage');
    if(!panel||!opener||!closeButton||!goalTab||!mainPage||!canWrite())return;
    render();scheduleDayRefresh();
    opener.addEventListener('click',openPanel);
    closeButton.addEventListener('click',()=>closePanel());
    panel.addEventListener('cancel',event=>{event.preventDefault();closePanel();});
    panel.addEventListener('close',()=>{if(!panel.open)opener.setAttribute('aria-expanded','false');});
    // Clicking the backdrop is an optional dismissal; the close button and Escape
    // remain available. Do not close when an in-panel drag merely ends outside.
    let outsideDown=false;
    const outside=event=>{const r=panel.getBoundingClientRect();return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;};
    panel.addEventListener('pointerdown',event=>{outsideDown=event.target===panel&&outside(event);});
    panel.addEventListener('click',event=>{if(outsideDown&&event.target===panel&&outside(event))closePanel();outsideDown=false;});
    const observer=new MutationObserver(()=>{if(!goalsVisible())closePanel(false);});
    for(const node of [mainPage,goalTab])observer.observe(node,{attributes:true,attributeFilter:['class']});
    document.querySelector('.tab-btn[data-tab="goals"]')?.addEventListener('click',render);
    document.addEventListener('letsfocus:sessionchange',render);
    document.addEventListener('letsfocus:datasave',render);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();scheduleDayRefresh();});
    window.addEventListener('pageshow',()=>{render();scheduleDayRefresh();});
    document.addEventListener('letsfocus:writerlost',()=>{closePanel(false);clearTimeout(refreshTimer);},{once:true});
  }
  function presentBonus(dialog,bonus){
    if(!Number.isInteger(bonus)||bonus<=0||bonus>15)return;
    const stats=dialog.querySelector('.completion-stats');if(!stats)return;
    const note=document.createElement('p');note.className='completion-order-bonus';
    note.textContent=`✓ Customer order served · includes +${bonus} bonus beans`;
    const next=dialog.querySelector('.completion-next');
    if(next)next.prepend(note);else stats.after(note);
  }
  document.addEventListener('letsfocus:interactive',init);
  return {localDay,validDay,assertState,generate,ensureDay,claim,render,presentBonus};
})();
