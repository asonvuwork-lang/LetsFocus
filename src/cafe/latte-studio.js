'use strict';
// This preview clock is deliberately separate from the study timer. It only
// drives a disposable demonstration and never accesses localStorage.
function createLattePreviewClock(durationMs=45000){
  let progress=0,playing=false,last=null;
  const length=Number.isFinite(durationMs)&&durationMs>0?durationMs:45000;
  const safe=n=>Math.max(0,Math.min(100,Number.isFinite(Number(n))?Number(n):0));
  const state=()=>({progress,playing,phaseSeconds:progress*length/100000});
  function play(){if(!playing){if(progress>=100)progress=0;playing=true;last=null;}return state();}
  function pause(){playing=false;last=null;return state();}
  function seek(value){pause();progress=safe(value);return state();}
  function tick(now){
    if(!playing||!Number.isFinite(now))return state();
    if(last!==null&&now<last)return state();
    if(last!==null)progress=safe(progress+(now-last)*100/length);
    last=now;if(progress>=100)pause();
    return state();
  }
  return {state,play,pause,seek,tick,restart:()=>seek(0)};
}
if(typeof module!=='undefined'&&module.exports)module.exports={createLattePreviewClock};
if(typeof document!=='undefined'&&typeof LatteCraft!=='undefined'){
  const byId=id=>document.getElementById(id);
  const clock=createLattePreviewClock();
  const scene=byId('latteScene'),range=byId('progress'),play=byId('play'),tier=byId('tier'),reduced=byId('reduced');
  const stages=LatteCraft.STAGES;
  let frame=null,lastPaint=-Infinity,lastStage=null,lastValue=null;
  const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
  reduced.checked=systemMotion.matches;
  systemMotion.addEventListener?.('change',e=>{reduced.checked=e.matches;draw(true);});
  // One SVG root stays mounted while its progress-driven attributes change.
  function paint(scene,markup){
    const fresh=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
    if(fresh.localName!=='svg')return;
    if(!scene.firstElementChild){scene.append(document.importNode(fresh,true));return;}
    function sync(old,next){
      if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(document.importNode(next,true));return;}
      if(old.nodeType===3){if(old.nodeValue!==next.nodeValue)old.nodeValue=next.nodeValue;return;}
      if(old.nodeType!==1)return;
      for(const a of [...old.attributes])if(!next.hasAttribute(a.name))old.removeAttribute(a.name);
      for(const a of [...next.attributes])if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
      const children=[...next.childNodes];children.forEach((child,i)=>old.childNodes[i]?sync(old.childNodes[i],child):old.append(document.importNode(child,true)));
      while(old.childNodes.length>children.length)old.lastChild.remove();
    }
    sync(scene.firstElementChild,fresh);
  }
  const pilot=typeof GsapCraft!=='undefined'&&GsapCraft.available('latte');
  const painter=pilot?GsapCraft.createPainter(scene,paint,'studio'):LatteCraft.createPainter(scene,paint,'studio');
  const stageButtons=stages.map((s,i)=>{
    const li=document.createElement('li'),button=document.createElement('button');
    button.type='button';button.innerHTML='<span class="step-number"></span><span class="step-name"></span><span class="step-percent"></span>';
    button.querySelector('.step-number').textContent=String(i+1).padStart(2,'0');
    button.querySelector('.step-name').textContent=s.title;
    button.querySelector('.step-percent').textContent=s.start+'–'+s.end+'%';
    button.addEventListener('click',()=>jump(i));
    li.append(button);byId('stageList').append(li);return button;
  });
  const labels={house:'House · Heart',signature:'Signature · Tulip',mastercraft:'Mastercraft · Rosetta'};
  function draw(force=false){
    const {progress:p,playing,phaseSeconds}=clock.state(),stage=LatteCraft.resolve(p,tier.value,reduced.checked);
    const key=[Math.round(p*1000),tier.value,reduced.checked].join(':');
    if(key!==lastValue||force){if(pilot)painter.draw('latte',p,tier.value,{reducedMotion:reduced.checked,phaseSeconds,durationSeconds:45});else painter.draw(p,tier.value,{reducedMotion:reduced.checked,phaseSeconds});lastValue=key;}
    range.value=p;byId('progressValue').textContent=Math.round(p)+'%';
    range.setAttribute('aria-valuetext',Math.round(p)+' percent, '+stage.title);
    byId('tierBadge').textContent=labels[tier.value];byId('statusText').textContent=stage.done?'Ready':playing?'Brewing':'Paused';
    document.querySelector('.status-dot').classList.toggle('playing',playing);
    play.textContent=playing?'Ⅱ Pause':stage.done?'▶ Brew again':p===0?'▶ Play brew':'▶ Resume';
    play.setAttribute('aria-label',playing?'Pause brew':'Play brew');
    byId('prev').disabled=stage.index===0&&p===0;byId('next').disabled=stage.index===stages.length-1&&p===100;
    const stageKey=stage.stage+':'+stage.done+':'+tier.value;
    if(lastStage!==stageKey){
      byId('chapter').textContent=stage.done?'FINISHED':('STEP '+String(stage.index+1).padStart(2,'0')+' / 06');
      byId('stageTitle').textContent=stage.title;byId('stageDescription').textContent=stage.description;
      stageButtons.forEach((button,i)=>{button.querySelector('.step-name').textContent=LatteCraft.stagesFor(tier.value)[i].title;button.classList.toggle('active',i===stage.index);if(i===stage.index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      lastStage=stageKey;
    }
  }
  function stopFrame(){if(frame!==null)cancelAnimationFrame(frame);frame=null;}
  function pause(){stopFrame();clock.pause();draw(true);}
  function run(t){
    frame=null;
    if(pilot||t-lastPaint>=1000/24){clock.tick(t);draw();lastPaint=t;}
    if(clock.state().playing)frame=requestAnimationFrame(run);
  }
  function start(){stopFrame();clock.play();lastPaint=-Infinity;draw(true);frame=requestAnimationFrame(run);}
  function jump(index){stopFrame();const step=stages[Math.max(0,Math.min(stages.length-1,index))];clock.seek(index>=stages.length-1?100:step.start+(step.end-step.start)*.55);draw(true);}
  play.onclick=()=>clock.state().playing?pause():start();
  byId('restart').onclick=()=>{stopFrame();clock.restart();draw(true);};
  byId('prev').onclick=()=>{const stage=LatteCraft.resolve(clock.state().progress);if(stage.index===0){stopFrame();clock.seek(0);draw(true);}else jump(stage.index-1);};
  byId('next').onclick=()=>jump(Math.min(stages.length-1,LatteCraft.resolve(clock.state().progress).index+1));
  range.oninput=()=>{stopFrame();clock.seek(range.value);draw(true);};
  tier.onchange=()=>draw(true);reduced.onchange=()=>draw(true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&clock.state().playing)pause();});
  window.addEventListener('pagehide',()=>{if(clock.state().playing)pause();});
  draw(true);
}
