// Presentation only: session accounting stays in TimerModule.
const SessionCompletionModule = (() => {
  let active = null;
  const canPresent=()=>typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();
  document.addEventListener?.('letsfocus:writerlost',()=>active?.close(false));
  // Finish the one-shot purely visual reveal if the tab goes into the
  // background. Returning refreshes only an active break countdown; it
  // never replays the reveal or changes the saved focus session.
  document.addEventListener?.('visibilitychange',()=>{if(document.hidden)active?.settleReveal?.();else active?.refreshBreak?.();});
  function formatDuration(seconds) {
    const value = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(value / 3600), minutes = Math.floor(value % 3600 / 60), remainder = value % 60;
    return hours ? `${hours}h ${minutes}m` : minutes ? `${minutes}m ${remainder}s` : `${remainder}s`;
  }
  // Explain only the exact saved completion. The daily first-session
  // component is the remaining 0 or 10 beans after all explicit components
  // reconcile. Unknown legacy amounts retain the total without a guess.
  function rewardBreakdown(result) {
    const entry=result?.entry,total=result?.beanDelta,order=result?.orderBonus,ids=result?.achievementIds;
    if(!entry||!Number.isInteger(total)||total<0||!Number.isInteger(order)||order<0||
       !Number.isInteger(entry.focusedSeconds)||entry.focusedSeconds<0||typeof entry.isFullPomodoro!=='boolean'||
       (entry.goal&&typeof entry.goal.award!=='boolean')||typeof ids!=='string')return null;
    const achievements=ids?ids.split(','):[];
    if(achievements.some(id=>!id)||new Set(achievements).size!==achievements.length)return null;
    const minutes=Math.floor(entry.focusedSeconds/60),pomo=entry.focusedSeconds>0&&entry.isFullPomodoro?20:0,
      goal=entry.goal?.award?10:0,achievementBeans=25*achievements.length;
    const welcome=total-minutes-pomo-goal-achievementBeans-order;
    if(welcome!==0&&(welcome!==10||entry.focusedSeconds<=0))return null;
    const rows=[];
    if(entry.focusedSeconds>0)rows.push({label:`Focus time · ${minutes} full ${minutes===1?'minute':'minutes'}`,beans:minutes});
    if(welcome)rows.push({label:'First session today · once per day',beans:welcome});
    if(achievementBeans)rows.push({label:`${achievements.length} new ${achievements.length===1?'achievement':'achievements'} · one-time`,beans:achievementBeans});
    if(goal)rows.push({label:'Goal completion',beans:goal});
    if(pomo)rows.push({label:'Full Pomodoro bonus',beans:pomo});
    if(order)rows.push({label:'Customer order served',beans:order});
    return rows;
  }
  function show(options = {}) {
    if (!canPresent()) return;
    if (active) active.close();
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'session-completion';
    dialog.setAttribute('aria-labelledby', 'sessionCompletionTitle');
    dialog.innerHTML = `<div class="completion-heading">
        <p class="completion-eyebrow">A moment well spent</p>
        <h2 id="sessionCompletionTitle"></h2><p class="completion-goal"></p>
      </div>
      <div class="completion-room">
        <div class="completion-window" aria-hidden="true"><div class="completion-break-window" hidden></div><div class="completion-drink"></div></div>
        <p class="completion-rarity" hidden></p>
        <p class="completion-counter-caption">A little moment at your café counter</p>
        <div class="completion-break-window-controls" hidden></div>
      </div>
      <div class="completion-stats"><div><strong class="completion-time"></strong><span>focused</span></div><div><strong class="completion-beans"></strong><span>beans earned</span></div><dl class="completion-reward-breakdown" aria-label="Beans earned breakdown" hidden></dl></div>
      <div class="completion-next">
        <div class="completion-break-clock" hidden><span>Break remaining</span><strong class="completion-countdown" role="timer" aria-label="Time left in break" aria-live="off">5:00</strong></div>
        <p class="completion-message" role="status">Enjoy your creation. Choose what feels right next.</p>
        <div class="completion-actions"><button type="button" data-action="break">Take a 5-min break</button><button type="button" data-action="continue">Continue</button><button type="button" data-action="finish">Finish</button></div>
      </div>`;
    dialog.querySelector('h2').textContent = options.goalComplete ? 'Goal complete!' : 'Your session is complete';
    dialog.querySelector('.completion-goal').textContent = options.goal || 'Time for yourself';
    dialog.querySelector('.completion-time').textContent = formatDuration(options.focusedSeconds);
    const beansEarned=Math.max(0, Math.floor(Number(options.beansEarned) || 0));
    dialog.querySelector('.completion-beans').textContent = `+${beansEarned}`;
    const breakdown=options.completionResult?.beanDelta===beansEarned?rewardBreakdown(options.completionResult):null;
    if(breakdown?.length){
      const list=dialog.querySelector('.completion-reward-breakdown');
      // All labels are fixed application text or bounded numerical counts;
      // no goal names or other user content enter this markup.
      list.innerHTML=breakdown.map(row=>`<dt>${row.label}</dt><dd>+${row.beans}</dd>`).join('');
      list.hidden=false;
    }else if(typeof DailyOrdersModule!=='undefined')DailyOrdersModule.presentBonus(dialog,options.dailyOrderBonus);
    const source = document.querySelector('#drinkScene');
    if (source && source.childElementCount) {
      // Present the actual rendered stage, not a simulated 100% brew. An early
      // goal completion can legitimately have a partially prepared drink.
      const artwork=source.querySelector?.('svg[data-drink-craft="true"]');
      const rarity=artwork?.getAttribute('data-rarity');
      if(['rare','epic','legendary'].includes(rarity)){
        const id=artwork.getAttribute('data-drink-id');
        const profile=typeof DrinkCraftProfiles!=='undefined'&&Object.hasOwn(DrinkCraftProfiles,id)?DrinkCraftProfiles[id]:null;
        dialog.classList.add('completion-showcase');
        dialog.setAttribute('data-rarity',rarity);
        const complete=Number(artwork.getAttribute('data-progress'))===100;
        dialog.setAttribute('data-brew-finished',String(complete));
        const label=dialog.querySelector('.completion-rarity');
        label.hidden=false;
        label.textContent=rarity[0].toUpperCase()+rarity.slice(1)+(profile?' · '+profile.name:'');
        if(complete)dialog.querySelector('.completion-eyebrow').textContent='Your finished creation';
      }
      const clone = source.cloneNode(true);
      const ids = new Map();
      [clone, ...clone.querySelectorAll('[id]')].forEach(node => { if (node.id) { const old = node.id; node.id = `completion-${old}`; ids.set(old,node.id); } });
      // SVG paint servers must point at the cloned drink, never the live timer.
      [clone, ...clone.querySelectorAll('*')].forEach(node => {
        for (const attribute of [...node.attributes]) {
          let value = attribute.value;
          for (const [old, replacement] of ids) {
            value = value.split(`url(#${old})`).join(`url(#${replacement})`);
            if ((attribute.name === 'href' || attribute.name === 'xlink:href') && value === `#${old}`) value = `#${replacement}`;
          }
          if(['aria-labelledby','aria-describedby'].includes(attribute.name))value=value.split(/\s+/).map(id=>ids.get(id)||id).join(' ');
          node.setAttribute(attribute.name,value);
        }
      });
      dialog.querySelector('.completion-drink').append(clone);
    } else dialog.querySelector('.completion-drink').textContent = '☕';
    let interval = null, revealTimer = null, closed = false, windowHandle = null;
    let breakState = 'ready', breakRemainingMs = 5 * 60 * 1000, breakEndsAt = 0;
    const breakButton = dialog.querySelector('[data-action="break"]');
    const countdown = dialog.querySelector('.completion-countdown');
    const breakClock = dialog.querySelector('.completion-break-clock');
    const message = dialog.querySelector('.completion-message');
    function stopBreakClock() { clearInterval(interval); interval = null; }
    function close(restore=true) {
      if (closed) return;
      closed = true; stopBreakClock(); clearTimeout(revealTimer); windowHandle?.destroy(); windowHandle=null; dialog.close(); dialog.remove(); active = null;
      if (restore&&canPresent()&&previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    }
    function choose(callback) { if (closed) return; if(!canPresent()){close(false);return;} close(); if(canPresent())callback?.(); }
    function setBreakState(state) {
      breakState = state;
      dialog.setAttribute('data-break-state',state);
    }
    function paintBreakClock() {
      const left = Math.ceil(Math.max(0,breakRemainingMs)/1000);
      const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2,'0')}`;
      if(countdown.textContent !== time)countdown.textContent = time;
    }
    function tickBreak() {
      if (closed || breakState !== 'running') return;
      if (!canPresent()) { close(false); return; }
      breakRemainingMs = Math.max(0,breakEndsAt - Date.now());
      paintBreakClock();
      if (!breakRemainingMs) {
        stopBreakClock(); setBreakState('complete');
        breakButton.textContent = 'Break complete';
        if (document.activeElement === breakButton) dialog.querySelector('[data-action="continue"]').focus();
        breakButton.disabled = true;
        message.textContent = 'Break complete. Ready when you are.';
      }
    }
    function startBreak() {
      setBreakState('running');
      breakEndsAt = Date.now() + breakRemainingMs;
      breakButton.textContent = 'Pause break';
      message.textContent = 'Stretch, rest your eyes, or enjoy a sip. Continue whenever you are ready.';
      paintBreakClock();
      interval = setInterval(tickBreak,1000);
    }
    breakButton.addEventListener('click', () => {
      if (closed || !canPresent() || breakState === 'complete') return;
      if (breakState === 'running') {
        tickBreak(); // settle against the wall clock before deciding to pause
        if (closed || breakState !== 'running') return;
        stopBreakClock(); setBreakState('paused');
        breakButton.textContent = 'Resume break';
        message.textContent = 'Take as much time as you need. Resume when you like.';
        return;
      }
      if (breakState === 'ready') {
        breakClock.hidden = false;
        if(typeof BreakWindowModule!=='undefined'){
          const host=dialog.querySelector('.completion-break-window'),controlsHost=dialog.querySelector('.completion-break-window-controls');
          if(host&&controlsHost){
            windowHandle=BreakWindowModule.mount(host,{controlsHost});
            host.hidden=false;controlsHost.hidden=false;
            dialog.classList.add('completion-scenic');
          }
        }
        dialog.removeAttribute?.('data-showcase-reveal');
        dialog.querySelector('.completion-eyebrow').textContent = 'You have earned a breather';
        dialog.querySelector('h2').textContent = 'Your café break';
      }
      startBreak();
    });
    dialog.querySelector('[data-action="continue"]').addEventListener('click', () => choose(options.onContinue));
    dialog.querySelector('[data-action="finish"]').addEventListener('click', () => choose(options.onFinish));
    dialog.addEventListener('cancel', event => { event.preventDefault(); choose(options.onFinish); });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    document.body.append(dialog); active = {close,settleReveal:()=>dialog.removeAttribute?.('data-showcase-reveal'),refreshBreak:tickBreak};
    function reveal() {
      if (closed) return;
      if (!canPresent()) { close(false); return; }
      if (document.getElementById('timerPage')?.classList.contains('hidden')) { close(); return; }
      if (typeof XPModule !== 'undefined' && XPModule.isCelebrating?.()) {
        revealTimer = setTimeout(reveal,200); return;
      }
      if(!document.hidden&&dialog.getAttribute?.('data-brew-finished')==='true')dialog.setAttribute('data-showcase-reveal','true');
      dialog.showModal();
      dialog.querySelector('[data-action="break"]').focus();
    }
    reveal();
  }
  return {show, formatDuration, rewardBreakdown};
})();
