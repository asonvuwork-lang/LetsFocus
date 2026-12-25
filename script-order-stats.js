// Derived presentation only. Customer orders and their once-only session IDs
// are stored alongside beans in letsfocus_shop; no extra streak counter.
const OrderStatsModule=(()=>{
  const SHOP_KEY='letsfocus_shop';
  const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
  function previousDay(day){
    // The ledger's keys already represent local calendar dates. Use a UTC
    // calendar cursor on those labels, never subtract 24 real local hours.
    const d=new Date(day+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()-1);
    return d.toISOString().slice(0,10);
  }
  function empty(available=true){
    return {available,current:0,longest:0,totalServed:0,todayServed:0,trackedDays:0,retired:false,currentMayExtend:false};
  }
  function summarize(wallet,today=DailyOrdersModule.localDay()){
    try{
      if(!DailyOrdersModule.validDay(today)||!object(wallet))return empty(false);
      if(!Object.hasOwn(wallet,'daily_orders'))return empty();
      const ledger=DailyOrdersModule.assertState(wallet.daily_orders,Array.isArray(wallet.owned_drinks)?wallet.owned_drinks:[]);
      const counts=new Map(Object.entries(ledger.days)
        .filter(([day])=>day<=today)
        .sort(([a],[b])=>a.localeCompare(b))
        .map(([day,orders])=>[day,orders.filter(order=>order.servedBy!==null).length]));
      let totalServed=0,longest=0,run=0,lastFull=null;
      for(const [day,served] of counts){
        totalServed+=served;
        if(served!==3){run=0;lastFull=null;continue;}
        run=lastFull===previousDay(day)?run+1:1;
        longest=Math.max(longest,run);lastFull=day;
      }
      const todayServed=counts.get(today)||0;
      // A partially served (or not yet opened) today is still an opportunity.
      // Let yesterday's streak stand until the current local day closes.
      let cursor=todayServed===3?today:previousDay(today),current=0;
      while(counts.get(cursor)===3){current++;cursor=previousDay(cursor);}
      const retired=ledger.retiredThrough!==null;
      return {available:true,current,longest,totalServed,todayServed,trackedDays:counts.size,retired,
        currentMayExtend:current>0&&retired&&cursor<=ledger.retiredThrough};
    }catch(_){return empty(false);}
  }
  function readSummary(){
    try{
      const raw=localStorage.getItem(SHOP_KEY);
      return summarize(raw===null?{}:JSON.parse(raw));
    }catch(_){return empty(false);}
  }
  const days=(count,lowerBound=false)=>`${count}${lowerBound?'+':''} ${count===1&&!lowerBound?'day':'days'}`;
  function render(){
    const card=document.getElementById('orderStatsCard');
    if(!card)return;
    const summary=readSummary();
    const values={
      orderStatsCurrent:summary.available?days(summary.current,summary.currentMayExtend):'—',
      orderStatsBest:summary.available?days(summary.longest):'—',
      orderStatsTotal:summary.available?String(summary.totalServed):'—',
      orderStatsToday:summary.available?`Today ${summary.todayServed}/3 served`:'Today —'
    };
    for(const [id,value] of Object.entries(values)){
      const element=document.getElementById(id);
      if(element&&element.textContent!==value)element.textContent=value;
    }
    card.dataset.ordersComplete=String(summary.available&&summary.todayServed===3);
    const progress=document.getElementById('orderStatsNote');
    if(progress){
      const copy=summary.available
        ?'Serve all three orders in one local day to extend your streak. Yesterday’s streak stays active until today closes.'+
          (summary.retired?' Totals and best streak cover the retained history (up to 366 recorded days); a + marks a current streak that may extend further.':'')
        :'Customer order history could not be read. Your saved orders and beans have not changed.';
      if(progress.textContent!==copy)progress.textContent=copy;
    }
  }

  let started=false,refreshTimer=null;
  const active=()=>document.getElementById('tab-stats')?.classList.contains('active')&&!document.getElementById('mainPage')?.classList.contains('hidden');
  function cancelRefresh(){clearTimeout(refreshTimer);refreshTimer=null;}
  function scheduleRefresh(){
    cancelRefresh();
    if(!active()||document.hidden)return;
    const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    refreshTimer=setTimeout(()=>{refreshTimer=null;renderIfActive();scheduleRefresh();},Math.max(1000,next-now+250));
  }
  function renderIfActive(){if(active())render();}
  function visit(){renderIfActive();scheduleRefresh();}
  function init(){
    if(started||!document.getElementById('orderStatsCard'))return;
    started=true;render();scheduleRefresh();
    document.querySelectorAll('.tab-btn').forEach(btn=>btn.addEventListener('click',()=>{
      // Existing tab navigation updates its active class before this handler.
      if(btn.dataset.tab==='stats'){render();scheduleRefresh();}
      else cancelRefresh();
    }));
    document.addEventListener('letsfocus:datasave',renderIfActive);
    document.addEventListener('letsfocus:sessionchange',visit);
    document.addEventListener('visibilitychange',visit);
    window.addEventListener('pageshow',visit);
    window.addEventListener('storage',event=>{if(event.key===SHOP_KEY||event.key===null)renderIfActive();});
  }
  document.addEventListener('letsfocus:interactive',init);
  return {summarize,readSummary,render};
})();
