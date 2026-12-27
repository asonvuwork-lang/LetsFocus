// Read-only, UTC weekly collection from the existing stats, shelf and XP log.
const CafeJournalModule = (() => {
  const DAY = 86400000;
  const dateKey = ms => new Date(ms).toISOString().slice(0,10);
  const stamp = ms => typeof ms==='number' && Number.isFinite(ms) && Math.abs(ms)<=8.64e15;
  const dayKey = key => typeof key==='string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(Date.parse(key+'T00:00:00Z')) && dateKey(Date.parse(key+'T00:00:00Z'))===key;
  const time = value => Number.isFinite(value)&&value>0?value:0;
  const startOfWeek = ms => {
    const d=new Date(ms);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.getTime();
  };
  const parseRecord = key => {try{return JSON.parse(localStorage.getItem(key)||'null');}catch(_){return null;}};
  const list = value => Array.isArray(value)?value:[];
  const logGoal = entry => {
    if(!entry||typeof entry.reason!=='string'||typeof entry.date!=='string')return null;
    const match=entry.reason.match(/^Goal completed(?: \(late redemption\))?: ([\s\S]*)$/);
    const ms=Date.parse(entry.date);
    if(!match||!stamp(ms))return null;
    return {ms,name:match[1].replace(/ \(daily cap reached\)$/,'')||'Untitled goal'};
  };
  function collect(stats,shelf,xp,now=Date.now(),week=startOfWeek(now)){
    const daily=stats?.daily&&typeof stats.daily==='object'?stats.daily:{};
    const cups=[],seen=new Set();
    for(const cup of list(shelf)){
      if(!cup||!stamp(cup.timestamp)||typeof cup.drinkKey!=='string')continue;
      if(typeof cup.sessionId==='string'&&cup.sessionId){
        if(seen.has(cup.sessionId))continue;
        seen.add(cup.sessionId);
      }
      cups.push(cup);
    }
    const goals=list(xp?.xpLog).map(logGoal).filter(Boolean);
    const current=startOfWeek(now);
    let oldest=current;
    for(const key of Object.keys(daily))if(dayKey(key)&&time(daily[key]))oldest=Math.min(oldest,startOfWeek(Date.parse(key+'T00:00:00Z')));
    for(const cup of cups)oldest=Math.min(oldest,startOfWeek(cup.timestamp));
    for(const goal of goals)oldest=Math.min(oldest,startOfWeek(goal.ms));
    week=Math.min(current,Math.max(oldest,week));
    const inWeek=ms=>ms>=week&&ms<week+7*DAY;
    const days=Array.from({length:7},(_,i)=>{
      const ms=week+i*DAY,key=dateKey(ms);
      return {ms,key,seconds:time(daily[key]),today:key===dateKey(now)};
    });
    return {week,current,oldest,days,seconds:days.reduce((sum,d)=>sum+d.seconds,0),
      cups:cups.filter(c=>inWeek(c.timestamp)).sort((a,b)=>b.timestamp-a.timestamp),
      goals:goals.filter(g=>inWeek(g.ms)).sort((a,b)=>b.ms-a.ms)};
  }
  const format=(ms,options)=>new Intl.DateTimeFormat(undefined,{...options,timeZone:'UTC'}).format(ms);
  function duration(seconds){
    const s=Math.floor(seconds),h=Math.floor(s/3600),m=Math.floor(s/60)%60;
    return h? h+'h '+m+'m':m?m+'m'+(s%60?' '+s%60+'s':''):s+'s';
  }
  const aliases={coffee:'☕ Coffee',matcha:'🍵 Matcha',milktea:'🧋 Milk Tea',oj:'🍊 Orange Juice',chamomile:'🫖 Chamomile Tea',smoothie:'🥤 Smoothie',lemonade:'🍋 Lemonade'};
  function drinkGroups(cups,catalogue){
    const names=new Map(catalogue.map(d=>[d.id,d]));
    const groups=new Map();
    for(const cup of cups){
      const signature=typeof cup.customRecipe?.name==='string'&&cup.customRecipe.name.trim();
      const key=aliases[cup.drinkKey]||cup.drinkKey;
      const drink=names.get(key);
      const name=signature||drink?.name||'Saved drink';
      const emoji=signature?'✦':drink?.emoji||'☕';
      const identity=signature?'signature:'+key+':'+name:key;
      if(!groups.has(identity))groups.set(identity,{name,emoji,count:0,goal:'',category:'',cup});
      const group=groups.get(identity);group.count++;
      if(!group.goal&&typeof cup.goalName==='string'&&cup.goalName.trim())group.goal=cup.goalName;
      if(!group.category&&typeof cup.category==='string'&&cup.category.trim())group.category=cup.category;
    }
    return [...groups.values()];
  }
  let panel,selectedWeek=null;
  const node=(tag,className,text)=>{
    const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;
  };
  const get=id=>document.getElementById(id);
  function render(){
    if(!panel?.open)return;
    const now=Date.now(),data=collect(parseRecord('letsfocus_stats'),parseRecord('letsfocus_shelf'),parseRecord('letsfocus_xp'),now,selectedWeek??startOfWeek(now));
    if(selectedWeek!==null)selectedWeek=data.week;
    get('journalPrevious').disabled=data.week<=data.oldest;
    get('journalNext').disabled=data.week>=data.current;
    get('journalWeek').textContent=format(data.week,{month:'short',day:'numeric',year:'numeric'})+' – '+format(data.week+6*DAY,{month:'short',day:'numeric',year:'numeric'});
    const metrics=get('journalMetrics');metrics.replaceChildren();
    for(const [name,value] of [['Focus time',duration(data.seconds)],['Saved cups',String(data.cups.length)],['Goals logged',String(data.goals.length)]]){
      const metric=node('div');metric.append(node('dt','',name),node('dd','',value));metrics.append(metric);
    }
    const days=get('journalDays');days.replaceChildren();
    const max=Math.max(1,...data.days.map(d=>d.seconds));
    for(const d of data.days){
      const li=node('li',d.today?'journal-today':'');
      const label=node('span','journal-day-name',format(d.ms,{weekday:'short'}));
      const bar=node('span','journal-bar');bar.setAttribute('aria-hidden','true');
      const fill=node('span');fill.style.height=(d.seconds?Math.max(8,Math.min(100,d.seconds/max*100)):0)+'%';bar.append(fill);
      li.append(label,bar,node('span','journal-day-time',duration(d.seconds)));
      if(d.today)li.setAttribute('aria-current','date');
      days.append(li);
    }
    const brews=get('journalBrews');brews.replaceChildren();
    const catalogue=typeof ShopModule!=='undefined'?ShopModule.getCollectionDrinks():[];
    for(const d of drinkGroups(data.cups,catalogue)){
      const li=node('li','journal-brew'),icon=node('span','journal-cup');icon.setAttribute('aria-hidden','true');
      const visual=typeof DrinkShelfModule!=='undefined'?DrinkShelfModule.journalCup(d.cup):null;
      if(visual)icon.append(visual);else icon.textContent=d.emoji;
      const info=node('div','journal-brew-info');info.append(node('strong','',d.name),node('span','',d.count+' '+(d.count===1?'cup':'cups')));
      if(d.goal)info.append(node('small','', 'Goal linked: '+d.goal));
      if(d.category)info.append(node('small','', 'Category: '+d.category));
      li.append(icon,info);brews.append(li);
    }
    get('journalEmptyBrews').hidden=data.cups.length!==0;
    const goals=get('journalGoals');goals.replaceChildren();
    for(const goal of data.goals){
      const li=node('li'),check=node('span','journal-check','✓');check.setAttribute('aria-hidden','true');
      li.append(check,node('span','',goal.name),node('time','',format(goal.ms,{month:'short',day:'numeric'})));li.lastChild.dateTime=dateKey(goal.ms);goals.append(li);
    }
    get('journalEmptyGoals').hidden=data.goals.length!==0;
  }
  function init(){
    panel=get('cafeJournal');if(!panel)return;
    panel.addEventListener('toggle',render);
    get('journalPrevious').addEventListener('click',()=>{selectedWeek=(selectedWeek??startOfWeek(Date.now()))-7*DAY;render();});
    get('journalNext').addEventListener('click',()=>{const next=(selectedWeek??startOfWeek(Date.now()))+7*DAY;selectedWeek=next>=startOfWeek(Date.now())?null:next;render();});
    document.addEventListener('letsfocus:datasave',render);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
    window.addEventListener('pageshow',render);
    render();
  }
  document.addEventListener('letsfocus:interactive',init);
  return {collect,drinkGroups,startOfWeek,duration,render};
})();
