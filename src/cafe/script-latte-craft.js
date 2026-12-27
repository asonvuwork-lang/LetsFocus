// A hand-drawn, progress-only café scene. No timers, network, storage or reward logic.
// Shared by the live Latte and the isolated motion studio.
const LatteCraft = (() => {
  'use strict';
  const STAGES = Object.freeze([
    Object.freeze({id:'warm',start:0,end:14,title:'Warm the cup',description:'A warm glass preserves the temperature of freshly brewed espresso.'}),
    Object.freeze({id:'extract',start:14,end:42,title:'Pull the espresso',description:'A double shot drips through the portafilter; caramel crema gathers above the dark coffee.'}),
    Object.freeze({id:'steam',start:42,end:62,title:'Steam the milk',description:'A separate steel pitcher swirls as the steam wand develops silky microfoam.'}),
    Object.freeze({id:'pour',start:62,end:80,title:'Combine coffee & milk',description:'Tilt the pitcher and pour steamed milk into the espresso; watch the caramel blend rise.'}),
    Object.freeze({id:'art',start:80,end:94,title:'Draw the latte art',description:'Bring the pitcher close to the surface and use the last microfoam to shape the design.'}),
    Object.freeze({id:'serve',start:94,end:100,title:'Finish and serve',description:'The pitcher moves away, the crema settles, and your finished latte takes centre stage.'})
  ]);
  const TIERS=Object.freeze({
    house:Object.freeze({machine:false,wand:false,finish:'Heart'}),
    signature:Object.freeze({machine:true,wand:false,finish:'Tulip'}),
    mastercraft:Object.freeze({machine:true,wand:true,finish:'Rosetta'})
  });
  function makeStages(gear){
    return STAGES.map((s,i)=>{
      if(i===1&&!gear.machine)return {...s,title:'Hand-brew the coffee',description:'Brew concentrated coffee in a simple pot, then tip it gently to pour a rich coffee base into the glass.'};
      if(i===2&&!gear.wand)return {...s,title:'Froth milk by hand',description:'Whisk warm milk in the pitcher by hand until it forms a soft foam.'};
      if(i===3&&!gear.wand)return {...s,title:'Combine coffee & milk',description:'Tilt the pitcher and pour warm frothed milk into the coffee.'};
      if(i===4)return {...s,title:'Draw the '+gear.finish.toLowerCase(),description:'Bring the pitcher close to the surface and shape a '+gear.finish.toLowerCase()+' with the milk foam.'};
      return s;
    });
  }
  const tierStages=Object.fromEntries(Object.entries(TIERS).map(([tier,gear])=>[tier,Object.freeze(makeStages(gear).map(Object.freeze))]));
  function stagesFor(tier){return Object.hasOwn(tierStages,tier)?tierStages[tier]:tierStages.house;}
  const clamp = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
  const number = value => { const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(100,n)):0; };
  const phase = (p,a,b) => clamp((p-a)/(b-a));
  const eased = t => t*t*(3-2*t);
  const mix = (a,b,t) => a+(b-a)*t;
  const fmt = v => Number(v.toFixed(2));
  const cycle = v => v-Math.floor(v);
  const cleanSeconds = value => Number.isFinite(Number(value)) ? Math.max(0,Number(value)) : 0;
  // A visual clock never advances itself. Only a displayed, active frame may tick it.
  function createMotionClock(initialSeconds=0){
    let seconds=cleanSeconds(initialSeconds),last=null;
    function tick(now){
      if(!Number.isFinite(now)||(last!==null&&now<last))return seconds;
      if(last!==null)seconds+=Math.min(250,now-last)/1000;
      last=now;return seconds;
    }
    function freeze(){last=null;return seconds;}
    function reset(value=0){seconds=cleanSeconds(value);last=null;return seconds;}
    return {tick,freeze,reset,seconds:()=>seconds};
  }
  const colour = (a,b,t) => '#' + [0,2,4].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
  const xml = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const safeNs = value => 'lc_'+String(value??'live').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,40);
  function resolve(progress,tier='house',reduce=false) {
    const p=number(progress);
    const found=STAGES.findIndex(s=>p>=s.start&&p<s.end);
    const current=found<0?STAGES.length-1:found;
    const level=Object.hasOwn(TIERS,tier)?tier:'house';
    const gear=TIERS[level],stage=stagesFor(level)[current],fraction=phase(p,stage.start,stage.end), done=p===100;
    // The shot finishes before milk reaches the cup. The coffee level stays still during steaming.
    const espresso=eased(phase(p,18,41));
    const steamed=eased(phase(p,44,61));
    const milk=eased(phase(p,64,81))*.9+eased(phase(p,81,91))*.1;
    const art=eased(phase(p,80,93));
    const serve=eased(phase(p,94,100));
    return {p,tier:level,gear,stage:stage.id,index:current,title:done?'Your latte is ready':stage.title,
      description:done?(gear.machine?'Golden crema':'Rich hand-brewed coffee')+', '+(gear.wand?'silky steamed milk':'soft hand-frothed milk')+' and a hand-poured '+gear.finish.toLowerCase()+'.':stage.description,
      fraction,done,espresso,steamed,milk,art,serve,reduced:!!reduce};
  }
  // Reusable definitions are scoped per instance because completion views, previews
  // and the live timer can appear next to one another.
  function defs(n) {
    return `<defs>
      <radialGradient id="${n}_room" cx="45%" cy="10%" r="90%"><stop stop-color="#fff8eb"/><stop offset=".66" stop-color="#efe0c9"/><stop offset="1" stop-color="#d7bc99"/></radialGradient>
      <linearGradient id="${n}_counter" x2="0" y2="1"><stop stop-color="#bb9470"/><stop offset=".12" stop-color="#e0c4a0"/><stop offset="1" stop-color="#c49b71"/></linearGradient>
      <linearGradient id="${n}_machine" x1="0" y1="0" x2="1" y2=".85"><stop stop-color="#fff5e5"/><stop offset=".38" stop-color="#e2ceb1"/><stop offset=".68" stop-color="#bda185"/><stop offset="1" stop-color="#94735a"/></linearGradient>
      <linearGradient id="${n}_metal" x2="1" y2="0"><stop stop-color="#8b8177"/><stop offset=".18" stop-color="#f2e7d8"/><stop offset=".38" stop-color="#bcafa2"/><stop offset=".59" stop-color="#faf3e6"/><stop offset=".82" stop-color="#9c8876"/><stop offset="1" stop-color="#6e5d4f"/></linearGradient>
      <linearGradient id="${n}_recess" x2="0" y2="1"><stop stop-color="#3f3028"/><stop offset="1" stop-color="#897057"/></linearGradient>
      <linearGradient id="${n}_glass" x2="1" y2="0"><stop stop-color="#6f6659" stop-opacity=".30"/><stop offset=".025" stop-color="#fffdf6" stop-opacity=".62"/><stop offset=".09" stop-color="#fff8e9" stop-opacity=".30"/><stop offset=".16" stop-color="#fff" stop-opacity=".035"/><stop offset=".66" stop-color="#fff" stop-opacity=".015"/><stop offset=".89" stop-color="#e6d1ab" stop-opacity=".12"/><stop offset=".97" stop-color="#fbf7ee" stop-opacity=".48"/><stop offset="1" stop-color="#655749" stop-opacity=".34"/></linearGradient>
      <linearGradient id="${n}_refract" x2="1" y2="0"><stop stop-color="#1c1512" stop-opacity=".32"/><stop offset=".09" stop-color="#1e1613" stop-opacity=".055"/><stop offset=".25" stop-color="#fff8e0" stop-opacity=".13"/><stop offset=".56" stop-color="#fff8ed" stop-opacity=".015"/><stop offset=".88" stop-color="#201813" stop-opacity=".08"/><stop offset="1" stop-color="#241811" stop-opacity=".35"/></linearGradient>
      <linearGradient id="${n}_glassbase" x2="0" y2="1"><stop stop-color="#35291d" stop-opacity=".12"/><stop offset=".46" stop-color="#fffaf3" stop-opacity=".57"/><stop offset=".78" stop-color="#fffaf3" stop-opacity=".18"/><stop offset="1" stop-color="#33231b" stop-opacity=".53"/></linearGradient>
      <linearGradient id="${n}_rim" x2="0" y2="1"><stop stop-color="#fffef8" stop-opacity=".92"/><stop offset=".4" stop-color="#c6baa6" stop-opacity=".55"/><stop offset=".75" stop-color="#6b5b4b" stop-opacity=".68"/><stop offset="1" stop-color="#faf2de" stop-opacity=".92"/></linearGradient>
      <linearGradient id="${n}_glint" x2="0" y2="1"><stop stop-color="#fffaf0" stop-opacity=".84"/><stop offset=".52" stop-color="#fffaf0" stop-opacity=".43"/><stop offset="1" stop-color="#fffaf0" stop-opacity=".055"/></linearGradient>
      <radialGradient id="${n}_contact"><stop stop-color="#21140e" stop-opacity=".72"/><stop offset=".36" stop-color="#2a1911" stop-opacity=".49"/><stop offset=".73" stop-color="#38271c" stop-opacity=".2"/><stop offset="1" stop-color="#38271c" stop-opacity="0"/></radialGradient>
      <radialGradient id="${n}_saucer" cx=".39" cy=".20" r=".8"><stop stop-color="#fffdf7"/><stop offset=".59" stop-color="#eadcc9"/><stop offset=".82" stop-color="#c7b7a2"/><stop offset=".94" stop-color="#ecdfcd"/><stop offset="1" stop-color="#92806b"/></radialGradient>
      <linearGradient id="${n}_saucerlip" x2="0" y2="1"><stop stop-color="#f0e5d4"/><stop offset=".53" stop-color="#d6c3ac"/><stop offset="1" stop-color="#8d7a63"/></linearGradient>
      <radialGradient id="${n}_crema" cx="49%" cy="40%" r="66%"><stop stop-color="#d49b55"/><stop offset=".58" stop-color="#b8753b"/><stop offset=".87" stop-color="#955329"/><stop offset="1" stop-color="#593019"/></radialGradient>
      <radialGradient id="${n}_foam" cx="40%" cy="26%" r="70%"><stop stop-color="#fffcf2"/><stop offset=".72" stop-color="#f6e6ca"/><stop offset="1" stop-color="#d9c09d"/></radialGradient>
      <clipPath id="${n}_cup"><path d="M-47 0 Q-44 42 -28 56 Q0 65 28 56 Q44 42 47 0 Z"/><ellipse rx="46" ry="17"/></clipPath>
      <clipPath id="${n}_surface"><ellipse rx="42" ry="17"/></clipPath>
      <clipPath id="${n}_milkSurface"><ellipse cx="-2" cy="-25" rx="34" ry="10"/></clipPath>
    </defs>`;
  }
  function steam(s,x,y,scale=1,amount=1) {
    if(amount<=0)return '';
    const progress=s.reduced?.35:s.phaseSeconds/2.5;
    return `<g data-action="steam" transform="translate(${fmt(x)} ${fmt(y)}) scale(${scale})" fill="none" stroke="#fff9eb" stroke-linecap="round">${[0,1,2].map((_,i)=>{
      const f=s.reduced?.35:cycle(progress+i*.29), a=amount*(s.reduced?.65:Math.sin(Math.PI*f))*.67;
      const dx=(i-1)*12+Math.sin(f*Math.PI*2+i)*4,dy=-f*9;
      return `<path data-motion="vapour" data-i="${i}" data-amount="${fmt(amount)}" d="M${fmt(dx)} ${fmt(dy)} c-9 -10 11 -15 3 -25 c-4 -5 -6 -9 1 -17" stroke-width="${2.4-i*.26}" opacity="${fmt(a)}"/>`;
    }).join('')}</g>`;
  }
  function artPattern(s,n) {
    // Normalized round cup surface, compressed vertically to match the perspective.
    // Each tier's design builds from milk deposits into a visible pull-through.
    const a=s.art;
    const scale=t=>fmt(Math.max(.001,t));
    const opacity=fmt(clamp(a*5));
    let shape='';
    if(s.tier==='mastercraft'){
      // Six feathered paired leaves, progressively placed bottom-to-top, then drawn through.
      for(let i=0;i<6;i++){
        const q=eased(phase(a,i*.105,i*.105+.25));
        const y=17-i*7.6,w=24-i*2.6;
        shape+=`<g opacity="${fmt(clamp(q*4))}" transform="translate(0 ${fmt(y)}) scale(${scale(q)} ${scale(q)})"><path d="M0 7 C-8 -7 -${fmt(w)} -11 -${fmt(w)} -3 Q-${fmt(w*.86)} 7 0 10 Q${fmt(w*.86)} 7 ${fmt(w)} -3 C${fmt(w)} -11 8 -7 0 7Z" fill="#fbecd2"/><path d="M-${fmt(w*.76)} -3 Q-4 1 0 9 Q4 1 ${fmt(w*.76)} -3" stroke="#a76632" stroke-width="1.5" fill="none" opacity=".8"/></g>`;
      }
      const q=phase(a,.74,1);
      shape+=`<path d="M0 -28 Q-5 -36 -9 -30 Q-7 -24 0 -18 Q7 -24 9 -30 Q5 -36 0 -28Z" fill="#fff4dc" opacity="${fmt(q)}"/><path d="M0 -27 C-1 -16 3 2 0 30" fill="none" stroke="#fff6df" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="60" stroke-dashoffset="${fmt(60*(1-q))}"/>`;
    }else if(s.tier==='signature'){
      // Two nested tulip hearts.
      const lower=eased(phase(a,0,.57)),upper=eased(phase(a,.28,.88));
      shape+=`<g transform="translate(0 7) scale(${scale(lower)})"><path d="M0 23 C-11 10 -30 -1 -25 -13 C-21 -25 -9 -24 0 -13 C9 -24 21 -25 25 -13 C30 -1 11 10 0 23Z" fill="#f8e5c9"/><path d="M0 18 C-11 4 -24 -4 -19 -13" stroke="#b87945" stroke-width="1.4" fill="none"/></g><g transform="translate(0 -14) scale(${scale(upper*.8)})"><path d="M0 19 C-9 8 -25 -3 -20 -13 C-16 -22 -5 -21 0 -11 C5 -21 16 -22 20 -13 C25 -3 9 8 0 19Z" fill="#fff5df"/><path d="M0 -14 Q-8 -2 0 12" stroke="#b87945" stroke-width="1.4" fill="none"/></g><path d="M0 -25 Q-4 2 0 28" fill="none" stroke="#fff3da" stroke-width="2" stroke-dasharray="56" stroke-dashoffset="${fmt(56*(1-phase(a,.78,1)))}"/>`;
    }else{
      const spread=eased(phase(a,0,.66)),pull=phase(a,.38,1);
      shape+=`<g transform="scale(${scale(spread)})"><path d="M0 ${fmt(mix(8,26,pull))} C-10 10 -27 -2 -23 -14 C-20 -25 -8 -24 0 -12 C8 -24 20 -25 23 -14 C27 -2 10 10 0 ${fmt(mix(8,26,pull))}Z" fill="#fff1d6"/><path d="M0 20 C-7 13 -23 -3 -18 -13 C-16 -18 -9 -20 -5 -15" stroke="#bd824e" stroke-width="1.6" fill="none" opacity="${fmt(pull*.85)}"/></g>`;
    }
    return `<g data-finish="${s.tier==='mastercraft'?'rosetta':s.tier==='signature'?'tulip':'heart'}" clip-path="url(#${n}_surface)" opacity="${opacity}"><g transform="scale(1 .45)">${shape}</g></g>`;
  }
  function cup(s,n,x,y,zoom) {
    const total=.29*s.espresso+.69*s.milk;
    const level=fmt(54-54*total), rx=fmt(mix(28,42,clamp(total)));
    const drinkColor=colour('321a10','ac7344',s.milk);
    const surfaceColor=colour('6e3619','b7783d',s.milk);

    // The glass silhouette stays identical from preheat through final serve.
    return `<g data-object="latte-cup" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(zoom)})">
      <defs>
        <linearGradient id="${n}_bodyTone" x2=".18" y2="1"><stop stop-color="${colour('6e4328','c08d57',s.milk)}"/><stop offset=".35" stop-color="${drinkColor}"/><stop offset="1" stop-color="${colour('1c0e06','7b4829',s.milk)}"/></linearGradient>
        <radialGradient id="${n}_levelTone" cx=".36" cy=".22" r=".78"><stop stop-color="${colour('bb7736','e5b475',s.milk)}"/><stop offset=".60" stop-color="${surfaceColor}"/><stop offset="1" stop-color="${colour('512811','8f582e',s.milk)}"/></radialGradient>
      </defs>
      <ellipse data-contact-shadow="true" cx="7" cy="66" rx="78" ry="13" fill="url(#${n}_contact)"/>
      <g data-material="porcelain">
        <ellipse cx="0" cy="63" rx="65" ry="13.5" fill="url(#${n}_saucerlip)"/>
        <ellipse cx="0" cy="59.5" rx="65" ry="14" fill="url(#${n}_saucer)" stroke="#f3e4d2" stroke-width=".7"/>
        <ellipse cx="0" cy="58" rx="43" ry="8" fill="#9c8268" opacity=".27"/>
        <path d="M-58 62Q0 81 58 62" fill="none" stroke="#fff7e4" stroke-width="1" opacity=".56"/>
      </g>
      <g data-vessel-body="true" transform="rotate(${fmt(s.warmTilt||0)} 0 60)">
      <g data-material="glass-handle">
        <path d="M41 4 C70 -3 77 13 67 27 Q62 35 43 40" fill="none" stroke="#4c4134" stroke-opacity=".43" stroke-width="12" stroke-linecap="round"/>
        <path d="M42 4 C70 -3 77 13 67 27 Q62 35 43 40" fill="none" stroke="url(#${n}_glass)" stroke-width="9" stroke-linecap="round"/>
        <path d="M43 1 C64 -4 77 11 69 23" fill="none" stroke="#fffdf2" stroke-opacity=".66" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      <path d="M-47 0 Q-44 42 -28 56 Q0 65 28 56 Q44 42 47 0Z" fill="url(#${n}_glass)" stroke="#8f7d6a" stroke-opacity=".66" stroke-width="1.05"/>
      <ellipse cx="0" cy="0" rx="46" ry="18" fill="#5a4433" fill-opacity=".13" stroke="url(#${n}_rim)" stroke-width="1.4"/>
      ${s.warmFill>0?`<g data-rinse-water="true" clip-path="url(#${n}_cup)"><rect x="-50" y="${fmt(54*(1-s.warmFill))}" width="100" height="62" fill="#b5cfcc" opacity=".49"/><ellipse cy="${fmt(54*(1-s.warmFill))}" rx="${fmt(mix(28,42,s.warmFill))}" ry="10" fill="#c8d9d3" opacity=".62" stroke="#edf5e7" stroke-width=".65"/></g>`:''}
      <g data-layer="espresso-milk" clip-path="url(#${n}_cup)" opacity="${fmt(clamp(total*10))}">
        <rect x="-48" y="${level}" width="96" height="${fmt(65-level)}" fill="url(#${n}_bodyTone)"/>
        <path d="M-52 ${fmt(level+15)} Q-15 ${fmt(level+2)} 5 ${fmt(level+14)} T52 ${fmt(level+11)} V66H-52Z" fill="${colour('20110a','80502e',s.milk)}" opacity=".16"/>
        <ellipse data-liquid-surface="true" cx="0" cy="${level}" rx="${rx}" ry="${fmt(mix(8,16,total))}" fill="url(#${n}_levelTone)"/>
        <path d="M-${rx} ${level} A${rx} ${fmt(mix(8,16,total))} 0 0 0 ${rx} ${level}" fill="none" stroke="#f3c583" stroke-width="1" opacity=".51"/>
        <path d="M-26 ${fmt(level+8)} C-12 ${fmt(level+19)} 13 ${fmt(level+15)} 32 ${fmt(level+25)} S-12 ${fmt(level+37)} -14 ${fmt(level+48)}" fill="none" stroke="#f1cb96" stroke-width="3.4" opacity="${fmt(.23*s.milk*(1-s.art*.7))}"/>
        <path d="M-47 0 Q-44 42 -28 56 Q0 65 28 56 Q44 42 47 0Z" fill="url(#${n}_refract)"/>
      </g>
      <path data-material="glass" d="M-47 0 Q-44 42 -28 56 Q0 65 28 56 Q44 42 47 0Z" fill="url(#${n}_glass)" fill-opacity=".75" stroke="#a89680" stroke-opacity=".74" stroke-width=".8"/>
      <g clip-path="url(#${n}_cup)" data-glass-reflection="true">
        <path d="M-47 0 Q-44 42 -28 56 Q0 65 28 56 Q44 42 47 0Z" fill="none" stroke="url(#${n}_rim)" stroke-width="2.5" stroke-opacity=".36"/>
        <path d="M-38 6 Q-35 33 -26 49" fill="none" stroke="url(#${n}_glint)" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M37 7 Q36 27 28 45" fill="none" stroke="#fff4e1" stroke-width="1.2" stroke-linecap="round" opacity=".38"/>
        <path d="M-36 49 Q0 66 36 49 L32 62 H-32Z" fill="url(#${n}_glassbase)" opacity=".65"/>
      </g>
      <ellipse cx="0" cy="0" rx="47" ry="18" fill="none" stroke="url(#${n}_rim)" stroke-width="1.7"/>
      <path d="M-45 1 A45 17 0 0 0 45 1" fill="none" stroke="#fff7e6" stroke-width=".95" opacity=".68"/>
      <g data-layer="finished-surface" opacity="${fmt(eased(phase(s.p,74,80)))}">
        <ellipse rx="42.4" ry="16.6" fill="url(#${n}_crema)" stroke="#bb9465" stroke-width=".65"/>
        <path d="M-38 3 A39 13 0 0 0 38 3" fill="none" stroke="#f4d5a5" stroke-width=".85" opacity=".68"/>
        <g data-microfoam="true">${Array.from({length:13},(_,i)=>{const angle=i*2.399,xx=Math.cos(angle)*(35+i%2*3),yy=Math.sin(angle)*(11+i%3);return `<circle cx="${fmt(xx)}" cy="${fmt(yy)}" r="${fmt(.38+(i%4)*.18)}" fill="#67381d" opacity=".32" stroke="#fff4dc" stroke-width=".28" stroke-opacity=".85"/>`;}).join('')}</g>
        ${artPattern(s,n)}
      </g>
      </g>
    </g>`;
  }
  function warmRinse(s,n,cx,cy){
    if(s.stage!=='warm')return '';
    const q=s.fraction,lift=eased(phase(q,0,.18))*(1-eased(phase(q,.57,.77))),
      tilt=-36*eased(phase(q,.12,.26))*(1-eased(phase(q,.54,.66))),
      x=mix(260,cx+74,lift),y=mix(165,cy-42,lift),r=tilt*Math.PI/180,
      sx=x-47*Math.cos(r)+22*Math.sin(r),sy=y-47*Math.sin(r)-22*Math.cos(r),
      ty=cy+54*(1-s.warmFill),alpha=eased(phase(q,.19,.28))*(1-eased(phase(q,.51,.62)));
    const receive=eased(phase(q,.64,.73))*(1-eased(phase(q,.88,.98))),dr=s.warmTilt*Math.PI/180,
      drainX=cx-47*Math.cos(dr)+60*Math.sin(dr),drainY=cy+60-47*Math.sin(dr)-60*Math.cos(dr);
    return `<g data-action="warm-rinse">
      <ellipse cx="${fmt(x+4)}" cy="213" rx="${fmt(42+lift*9)}" ry="7" fill="url(#${n}_contact)" opacity="${fmt(1-lift*.67)}"/>
      <g data-object="rinse-kettle" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(tilt)})"><path d="M-33 -15Q-40 7 -30 39Q0 49 30 39Q40 7 32 -15Z" fill="url(#${n}_metal)" stroke="#877360"/><ellipse cy="-15" rx="32" ry="9" fill="#a18e79" stroke="#f7eee0"/><ellipse cy="-15" rx="25" ry="6" fill="#c7dbd8"/><path d="M-33 -12L-47 -22L-42 -8L-33 7Z" fill="url(#${n}_metal)" stroke="#897866"/><path d="M32 -7Q61 -19 56 10Q53 22 32 22" stroke="#655040" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-25 1Q-26 18 -20 32" fill="none" stroke="#f6ede0" stroke-width="2.5" stroke-linecap="round"/></g>
      ${steam(s,x,y-22,.66,.65)}
      <g opacity="${fmt(alpha)}"><path d="M${fmt(sx)} ${fmt(sy)} Q${fmt(mix(sx,cx,.42))} ${fmt(mix(sy,ty,.34))} ${cx} ${fmt(ty)}" stroke="#c4d8d2" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M${fmt(sx)} ${fmt(sy)} Q${fmt(mix(sx,cx,.42))} ${fmt(mix(sy,ty,.34))} ${cx} ${fmt(ty)}" stroke="#fcfff2" stroke-width=".85" stroke-dasharray="3 8" fill="none"/></g>
      <g data-action="rinse-drain" opacity="${fmt(receive)}"><ellipse cx="52" cy="215" rx="28" ry="7" fill="url(#${n}_metal)" stroke="#8e7e70"/><ellipse cx="52" cy="214" rx="21" ry="4" fill="#b1a292"/><path d="M${fmt(drainX)} ${fmt(drainY)} Q62 ${fmt(mix(drainY,214,.35))} 52 214" stroke="#c9dbd4" stroke-width="2.8" opacity="${fmt(Math.min(1,s.warmFill*7))}" fill="none" stroke-linecap="round"/></g>
    </g>`;
  }
  function machine(s,n,opacity) {
    const active=s.stage==='extract',hot=s.stage==='steam'&&s.gear.wand;
    return `<g data-object="espresso-machine" opacity="${fmt(opacity)}">
      <ellipse cx="126" cy="208" rx="107" ry="9" fill="#785238" opacity=".23"/>
      <rect x="31" y="27" width="188" height="173" rx="15" fill="url(#${n}_machine)" stroke="#9f7f61" stroke-width="1.4"/>
      <path d="M35 72 H214 V188 Q214 198 203 198 H46Q36 198 35 188Z" fill="url(#${n}_recess)" stroke="#76604d"/>
      <rect x="47" y="78" width="153" height="111" rx="7" fill="#927b63" opacity=".43"/>
      <path d="M48 86 H199 M49 105 H199 M49 124 H199 M49 143 H199 M49 162 H199" stroke="#c8ab86" stroke-width=".55" opacity=".22"/>
      <rect x="31" y="27" width="188" height="54" rx="12" fill="url(#${n}_machine)" stroke="#9b7d60"/>
      <path d="M42 32 H207" stroke="#fff8e8" stroke-width="2" stroke-linecap="round" opacity=".91"/>
      <rect x="43" y="39" width="44" height="30" rx="7" fill="#655347" stroke="#b09679"/>
      <circle cx="64" cy="54" r="12" fill="#e8d7be" stroke="#6c5140" stroke-width="1.6"/>
      <path d="M55 59 A10 10 0 0 1 73 59" stroke="#9d7955" stroke-width="1" fill="none"/>
      <path d="M64 55 L${active?70:58} ${active?47:51}" stroke="#67402a" stroke-width="1.65" stroke-linecap="round"/>
      <circle cx="64" cy="55" r="1.7" fill="#69432e"/>
      <rect x="102" y="42" width="43" height="24" rx="5" fill="#564438" stroke="#9e8267"/>
      <rect x="107" y="47" width="32" height="14" rx="2" fill="#e5bc81" opacity="${active?.95:.38}"/>
      <path d="M111 55 H133" stroke="#68462c" stroke-width="1.3" stroke-dasharray="${active?'11 3 6':'4 4'}" opacity=".82"/>
      <circle cx="172" cy="54" r="9" fill="#745949" stroke="#b89b77" stroke-width="2"/>
      <circle cx="172" cy="54" r="5" fill="${active?'#df9c51':'#c3ad8b'}"/>
      <circle cx="198" cy="54" r="9" fill="#745949" stroke="#b89b77" stroke-width="2"/>
      <circle cx="198" cy="54" r="5" fill="${hot?'#f5d5a0':'#c3ad8b'}"/>
      <rect x="95" y="78" width="62" height="14" rx="4" fill="url(#${n}_metal)" stroke="#776655"/>
      <ellipse cx="126" cy="92" rx="30" ry="7.5" fill="#54453b" stroke="#bca890" stroke-width="1.5"/>
      <path d="M103 92 L82 105" stroke="#b7a084" stroke-width="8" stroke-linecap="round"/>
      <path d="M84 104 L58 114" stroke="#52392b" stroke-width="11" stroke-linecap="round"/>
      <path d="M81 103 L60 111" stroke="#947053" stroke-width="2" stroke-linecap="round" opacity=".8"/>
      <path d="M117 98 Q119 104 119 108 M137 98 Q135 104 135 108" stroke="url(#${n}_metal)" stroke-width="5" stroke-linecap="round" fill="none"/>
      <rect x="26" y="194" width="199" height="14" rx="5" fill="url(#${n}_metal)" stroke="#8e7058"/>
      <path d="M37 195 H214" stroke="#e8d7bf" stroke-width="1.4"/>
      ${Array.from({length:13},(_,i)=>`<path d="M${38+i*13} 198 v6" stroke="#806850" stroke-width="1" opacity=".64"/>`).join('')}
      ${s.gear.wand?'<path d="M204 83 Q211 95 215 111" stroke="#776557" stroke-width="6" fill="none" stroke-linecap="round"/>':''}
    </g>`;
  }
  function manualPot(s,n,opacity){
    const pour=eased(phase(s.p,14,19))*(1-eased(phase(s.p,37,42)));
    // An ordinary kitchen coffee pot, not the shop's unlockable pour-over kit.
    // During pouring the spout rotates to (126,108) directly over the glass.
    const x=mix(65,91.43,pour), y=mix(158,77.17,pour), tilt=mix(0,28,pour);
    return `<g data-object="manual-coffee-pot" opacity="${fmt(opacity)}">
      <ellipse cx="65" cy="201" rx="49" ry="7" fill="#785238" opacity=".18"/>
      <g transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(tilt)})">
        <path d="M-30 -25 Q-38 4 -28 35 Q0 47 28 35 L30 -25Z" fill="url(#${n}_machine)" stroke="#927253" stroke-width="1.4"/>
        <ellipse cy="-25" rx="30" ry="8" fill="#aa8764" stroke="#f1dcc0" stroke-width="1.3"/>
        <ellipse cy="-25" rx="25" ry="5.5" fill="#5e3820"/>
        <path d="M30 -21 Q38 -15 40 8 Q42 11 45 11 L30 22Z" fill="#d9bea0" stroke="#967558" stroke-width="1.3"/>
        <path d="M-30 -13 C-57 -25 -62 7 -29 12" fill="none" stroke="#63432d" stroke-width="8" stroke-linecap="round"/>
        <path d="M-23 -13Q-27 8 -21 27" fill="none" stroke="#fff1dc" stroke-width="2.5" stroke-linecap="round" opacity=".76"/>
        <path d="M-25 35Q0 45 25 35" fill="none" stroke="#977352"/>
      </g>
    </g>`;
  }
  function espressoStreams(s,targetX,targetY) {
    const p=s.p,opacity=eased(phase(p,s.gear.machine?14:19,s.gear.machine?18:20))*(1-eased(phase(p,s.gear.machine?39:35,s.gear.machine?42:37)));
    if(opacity<=0)return '';
    const continuous=eased(phase(p,21,27))*(1-eased(phase(p,35,41)));
    return `<g data-action="espresso-extraction" opacity="${fmt(opacity)}" fill="#693619" stroke-linecap="round">${(s.gear.machine?[119,135]:[126]).map((x,i)=>{
      const endX=targetX+(s.gear.machine?(i?7:-7):0);
      const stream=`<path d="M${x} 109 Q${fmt(mix(x,endX,.3))} ${fmt(mix(109,targetY,.5))} ${fmt(endX)} ${fmt(targetY)}" stroke="#633116" stroke-width="${fmt(1+continuous*2)}" fill="none" opacity="${fmt(continuous*.9)}"/><path d="M${x+.65} 111 Q${fmt(mix(x,endX,.4)+.65)} ${fmt(mix(111,targetY,.55))} ${fmt(endX+.65)} ${fmt(targetY-1)}" stroke="#c38346" stroke-width=".8" fill="none" opacity="${fmt(continuous*.86)}"/>`;
      const drops=Array.from({length:4},(_,j)=>{
        const t=s.reduced?(.15+j*.22):cycle(s.phaseSeconds/.68+j/4+i*.12);
        const a=Math.sin(Math.PI*t),dx=mix(x,endX,t),dy=mix(110,targetY,t);
        return `<ellipse data-motion="drop" data-offset="${j/4+i*.12}" data-x="${x}" data-end-x="${fmt(endX)}" data-y="${fmt(targetY)}" data-stream="${fmt(continuous)}" cx="${fmt(dx)}" cy="${fmt(dy)}" rx="${fmt(1.4+a*.66)}" ry="${fmt(1.7+a*2.2)}" opacity="${fmt(a*(1-continuous*.64))}"/><ellipse data-motion="drop-shine" data-offset="${j/4+i*.12}" data-x="${x}" data-end-x="${fmt(endX)}" data-y="${fmt(targetY)}" cx="${fmt(dx-.35)}" cy="${fmt(dy-.6)}" rx=".45" ry=".8" fill="#e4ab70" opacity="${fmt(a*.66)}"/>`;
      }).join('');
      return stream+drops;
    }).join('')}</g>`;
  }
  function livePitcher(base,t,reduced,strength=1){
    const a=reduced?0:Math.sin(t*2.6)*strength;
    return {x:base.x+a*1.15,y:base.y+Math.sin(t*2.6+.8)*strength*.7*(reduced?0:1),angle:base.angle+a*1.3};
  }
  function milkPath(base,t,reduced,strength,landingX,landingY,offset=0){
    const pose=livePitcher(base,t,reduced,strength),r=pose.angle*Math.PI/180,
      x=pose.x-48*Math.cos(r)+34*Math.sin(r),y=pose.y-48*Math.sin(r)-34*Math.cos(r),
      tx=landingX+(reduced?0:Math.sin(t*2.6+.4)*strength*1.15);
    return `M${fmt(x+offset)} ${fmt(y)} Q${fmt(mix(x,tx,.42)+offset)} ${fmt(mix(y,landingY,.24)+8)} ${fmt(tx+offset)} ${fmt(landingY)}`;
  }
  function poseMeta(base,strength){
    return `data-x="${fmt(base.x)}" data-y="${fmt(base.y)}" data-angle="${fmt(base.angle)}" data-strength="${fmt(strength)}"`;
  }
  function pitcher(s,n,base,opacity,strength=0) {
    const pose=livePitcher(base,s.phaseSeconds,s.reduced,strength);
    const swirl=s.reduced||s.stage!=='steam'?0:cycle(s.phaseSeconds/2.8)*360;
    const milkLeft=1-s.milk*.98;
    const surfaceY=fmt(-25+(1-milkLeft)*7);
    const spinOpacity=fmt(s.steamed*(.45+milkLeft*.4));
    return `<ellipse cx="${fmt(pose.x)}" cy="218" rx="45" ry="7" fill="url(#${n}_contact)" opacity="${fmt(opacity*.46*(1-clamp((151-pose.y)/60))+.09*opacity)}"/><g data-object="milk-pitcher" data-motion="pitcher-live" ${poseMeta(base,strength)} transform="translate(${fmt(pose.x)} ${fmt(pose.y)}) rotate(${fmt(pose.angle)})" opacity="${fmt(opacity)}">
      <path d="M30 -12 C62 -17 66 18 37 29" fill="none" stroke="#8a7561" stroke-width="11" stroke-linecap="round"/>
      <path d="M31 -12 C61 -16 65 18 37 29" fill="none" stroke="url(#${n}_metal)" stroke-width="7" stroke-linecap="round"/>
      <path d="M-40 -24 L-48 -34 Q-39 -29 -30 -30 Q2 -39 35 -27 L32 -17 Q37 18 28 45 Q-3 57 -31 45 Q-40 28 -40 -24Z" fill="url(#${n}_metal)" stroke="#7c6a59" stroke-width="1.1"/>
      <ellipse cx="-2" cy="-26" rx="34" ry="10" fill="#716257" stroke="#fff3de" stroke-width="1.5"/>
      <g clip-path="url(#${n}_milkSurface)">
        <ellipse cx="-2" cy="${surfaceY}" rx="31" ry="8" fill="url(#${n}_foam)" opacity="${fmt(clamp(milkLeft*6))}"/>
        <g data-motion="swirl" data-y="${surfaceY}" transform="translate(-2 ${surfaceY}) scale(1 .29) rotate(${fmt(swirl)})" fill="none" stroke="#cbb08e" opacity="${spinOpacity}">
          <path d="M-26 0 C-16 -15 20 -17 22 0 C22 12 -10 13 -13 0 C-14 -7 8 -9 9 0" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M23 8 C14 20 -17 20 -25 9" stroke-width="1.4" stroke-linecap="round"/>
        </g>
        ${Array.from({length:8},(_,i)=>{const a=i*.9,rr=9+i*2.4;return `<ellipse cx="${fmt(-2+Math.cos(a)*rr)}" cy="${fmt(surfaceY+Math.sin(a)*rr*.22)}" rx="${fmt(1.1+(i%3)*.22)}" ry=".65" fill="#fff9ed" opacity="${fmt(s.steamed*.7*milkLeft)}"/>`;}).join('')}
      </g>
      <path d="M-47 -34 Q-37 -24 -26 -26" fill="none" stroke="#e9ddca" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M-31 -15 Q-34 19 -25 41" fill="none" stroke="#fff7eb" stroke-width="2.3" stroke-linecap="round" opacity=".75"/>
      <path d="M25 -12 Q29 15 21 40" fill="none" stroke="#716255" stroke-width="1.5" stroke-linecap="round" opacity=".46"/>
    </g>`;
  }
  function render(progress,tier='house',namespace='live',options={}) {
    const n=safeNs(namespace),actual=resolve(progress,tier,options.reducedMotion===true);
    // Reduced motion presents six stable, meaningful stills (plus exact start/end).
    const bounds=STAGES[actual.index];
    const snapshot=actual.reduced&&actual.p>0&&!actual.done?mix(bounds.start,bounds.end,.64):actual.p;
    const s=resolve(snapshot,actual.tier,actual.reduced),p=s.p;
    // Progress determines geometry/volume/art. A separate caller-supplied active
    // visual phase controls only droplets, vapour, and pitcher swirl. No wall clock.
    s.phaseSeconds=actual.reduced?0:cleanSeconds(options.phaseSeconds??(actual.p*.45));
    const shift=eased(phase(p,55,67)),present=s.serve;
    const cupX=mix(126,178,shift)+mix(0,3,present),cupY=mix(148,146,shift)-present*10,cupScale=1+present*.36;
    const warmQ=s.stage==='warm'?s.fraction:0;
    s.warmFill=s.stage==='warm'?.50*eased(phase(warmQ,.22,.57))*(1-eased(phase(warmQ,.65,.94))):0;
    s.warmTilt=s.stage==='warm'?-15*eased(phase(warmQ,.62,.73))*(1-eased(phase(warmQ,.88,.99))):0;
    const surfaceY=cupY+(54-54*(.29*s.espresso+.69*s.milk))*cupScale;
    const pitcherArrival=eased(phase(p,38,45)),pitcherLeave=eased(phase(p,92,100));
    const pitcherOpacity=pitcherArrival*(1-eased(phase(p,98,100)));
    const approach=eased(phase(p,60,69)),near=eased(phase(p,78,83));
    const pose={x:mix(304,260,pitcherArrival)-approach*22+pitcherLeave*58,
      y:mix(156,151,pitcherArrival)-approach*41+near*26-pitcherLeave*16,
      angle:-30*approach-14*near+pitcherLeave*44};
    // Small coordinated wrist adjustments add visible living motion at
    // fixed session percent. No extra animation loop or geometry rebuild.
    const pitcherStrength=['pour','art'].includes(s.stage)?1:0;
    const pourAlpha=eased(phase(p,63,66))*(1-eased(phase(p,91,94)));
    const artPull=phase(p,80,93);
    const wiggle=s.reduced?0:Math.sin(artPull*Math.PI*8)*(1-artPull)*5;
    const landingX=cupX+(p>=80?mix(5,-13,artPull)+wiggle:0);
    const landingY=surfaceY-1;
    const streamWidth=fmt(mix(3.2,1.35,phase(p,85,94)));
    const warmAlpha=eased(phase(p,0,4))*(1-eased(phase(p,12,16)));
    const wandAlpha=eased(phase(p,41,45))*(1-eased(phase(p,60,63)));
    const machineOpacity=(s.stage==='warm'&&p<11?0:1)*(1-eased(phase(p,98,100)));
    const machineArrival=s.stage==='warm'?-245*(1-eased(phase(p,11,14))):0;
    const spoonAlpha=present;
    // Statically composed SVG; geometry reflects focus progress, not wall-clock time.
    return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="250" viewBox="0 0 360 250" role="img" aria-labelledby="${n}_title ${n}_desc" data-latte-craft="true" data-stage="${s.stage}" data-progress="${actual.p}" data-tier="${s.tier}" data-reduced-motion="${s.reduced}">
      <title id="${n}_title">Latte · ${xml(s.title)}</title><desc id="${n}_desc">${xml(s.description)}</desc>
      ${defs(n)}
      <rect data-brew-room="true" x="1" y="1" width="358" height="248" rx="14" fill="url(#${n}_room)" stroke="#ad8d6a"/>
      <path data-brew-counter="true" d="M15 174 H345 Q359 174 359 187 V233Q359 249 344 249H16Q1 249 1 233V187Q1 174 15 174Z" fill="url(#${n}_counter)"/>
      <path data-brew-counter="true" d="M2 177 H358" stroke="#9f7653" stroke-width="1.2" opacity=".55"/>
      <path data-brew-counter="true" d="M17 225 Q176 214 343 225 M38 239 Q180 229 319 236" fill="none" stroke="#9b744d" stroke-width=".7" opacity=".2"/>
      <g data-brew-room="true" opacity="${fmt(.74*(1-present*.6))}"><rect x="241" y="33" rx="4" width="91" height="55" fill="#c2a989" stroke="#8f7356"/><rect x="246" y="38" width="81" height="45" rx="1" fill="#5c5144"/><path d="M257 49 H316 M257 59 H306 M257 69 H314" stroke="#bea27d" stroke-width="1.3" stroke-linecap="round" opacity=".78"/><path d="M281 27 v6" stroke="#80664f" stroke-width="1.4"/></g>
      <g transform="translate(${fmt(machineArrival-present*245)} 0)">${s.gear.machine?machine(s,n,machineOpacity):manualPot(s,n,machineOpacity)}</g>
      ${warmRinse(s,n,cupX,cupY)}
      ${s.gear.wand?`<g data-action="steam-wand" opacity="${fmt(wandAlpha)}">
        <path d="M204 84 C224 94 224 111 246 117 L258 131" stroke="#9b8975" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M204 83 C224 93 224 110 246 116 L258 130" stroke="#f1e5d4" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </g>`:''}
      ${cup(s,n,cupX,cupY,cupScale)}
      ${steam(s,cupX,cupY-10,.78,warmAlpha)}
      ${espressoStreams(s,cupX,surfaceY-2)}
      <g opacity="${fmt(wandAlpha)}">${steam(s,pose.x,pose.y-31,.85,wandAlpha>0?(s.gear.wand?.88:.4):0)}</g>
      ${pitcher(s,n,pose,pitcherOpacity,pitcherStrength)}
      ${!s.gear.wand?`<g data-action="hand-whisk" transform="translate(${fmt(pose.x)} ${fmt(pose.y-24)})" opacity="${fmt(wandAlpha)}">
        <g data-motion="whisk" transform="translate(0 ${fmt(s.reduced?0:Math.sin(s.phaseSeconds*Math.PI*3)*3)}) rotate(${fmt(s.reduced?0:Math.sin(s.phaseSeconds*Math.PI*3)*7)})">
          <path d="M0 -47V-12" stroke="#805b3b" stroke-width="7" stroke-linecap="round"/>
          <path d="M0 -17V-4" stroke="#bbb0a0" stroke-width="3"/>
          <path d="M0 -4 C-21 3 -16 12 0 8 C16 12 21 3 0 -4 M0 -4 C-9 4 -7 12 0 8 C7 12 9 4 0 -4" fill="none" stroke="#806f5f" stroke-width="1.5"/>
        </g></g>`:' '}

      <g data-action="milk-pour" opacity="${fmt(pourAlpha)}">
        <path data-motion="milk-flow" ${poseMeta(pose,pitcherStrength)} data-end-x="${fmt(landingX)}" data-end-y="${fmt(landingY)}" data-offset="0" d="${milkPath(pose,s.phaseSeconds,s.reduced,pitcherStrength,landingX,landingY)}" stroke="#ead7b9" stroke-width="${fmt(streamWidth+1.2)}" stroke-linecap="round" fill="none"/>
        <path data-motion="milk-flow" ${poseMeta(pose,pitcherStrength)} data-end-x="${fmt(landingX)}" data-end-y="${fmt(landingY)}" data-offset="-.4" d="${milkPath(pose,s.phaseSeconds,s.reduced,pitcherStrength,landingX,landingY,-.4)}" stroke="#fff9e9" stroke-width="${streamWidth}" stroke-linecap="round" fill="none"/>
        <ellipse data-motion="milk-ripple" data-x="${fmt(landingX)}" data-y="${fmt(landingY+1)}" cx="${fmt(landingX)}" cy="${fmt(landingY+1)}" rx="${fmt(mix(4.5,2.3,artPull))}" ry="1.5" fill="#ffefd0" opacity=".82"/>
      </g>
      <g data-action="serve" opacity="${fmt(spoonAlpha)}" transform="translate(270 220) rotate(-22)">
        <ellipse cx="-8" cy="0" rx="14" ry="5" fill="url(#${n}_metal)" stroke="#a38c73"/>
        <path d="M6 0 H39" stroke="url(#${n}_metal)" stroke-width="4.2" stroke-linecap="round"/>
      </g>
      ${steam(s,cupX,cupY-17,.66,present*.52)}
    </svg>`;
  }
  // Stage and tier changes always trigger a geometry update. Within a stage,
  // quantize to 0.1% (1.5 s in a 25 minute session), not every decorative tick.
  function geometryKey(progress,tier,reduced){
    const s=resolve(progress,tier,reduced);
    return [s.tier,s.index,s.done,reduced,s.p===0?'zero':reduced?'still':Math.floor(s.p*10+1e-8)].join(':');
  }
  function bindMotion(root){
    const stage=root.getAttribute('data-stage');
    const eligible=el=>{const k=el.getAttribute('data-motion');return k==='vapour'||['pitcher-live','milk-flow','milk-ripple'].includes(k)&&['pour','art'].includes(stage)||k.startsWith('drop')&&stage==='extract'||(k==='whisk'||k==='swirl')&&stage==='steam';};
    const nodes=[...root.querySelectorAll('[data-motion]')].filter(eligible).map(el=>{
      const values=Object.fromEntries(['i','amount','offset','x','end-x','y','end-y','angle','strength','stream'].map(k=>[k,Number(el.getAttribute('data-'+k))]));
      return {el,kind:el.getAttribute('data-motion'),num:k=>values[k]};
    });
    return function motion(seconds){
      for(const {el,kind,num} of nodes){
        const set=(k,v)=>{const value=String(typeof v==='number'?fmt(v):v);if(el.getAttribute(k)!==value)el.setAttribute(k,value);};
        if(kind==='pitcher-live'||kind==='milk-flow'){
          const base={x:num('x'),y:num('y'),angle:num('angle')},strength=num('strength');
          if(kind==='pitcher-live'){
            const p=livePitcher(base,seconds,false,strength);
            set('transform',`translate(${fmt(p.x)} ${fmt(p.y)}) rotate(${fmt(p.angle)})`);
          }else set('d',milkPath(base,seconds,false,strength,num('end-x'),num('end-y'),num('offset')));
        }else if(kind==='milk-ripple'){
          const f=cycle(seconds/1.7);set('cx',num('x')+Math.sin(seconds*2.6+.4)*1.15);set('rx',2.2+f*3.1);set('opacity',.44+.43*Math.sin(Math.PI*f));
        }else if(kind==='vapour'){
          const i=num('i'),f=cycle(seconds/2.5+i*.29);
          set('d',`M${fmt((i-1)*12+Math.sin(f*Math.PI*2+i)*4)} ${fmt(-f*9)} c-9 -10 11 -15 3 -25 c-4 -5 -6 -9 1 -17`);
          set('opacity',num('amount')*Math.sin(Math.PI*f)*.67);
        }else if(kind==='swirl'){
          set('transform',`translate(-2 ${num('y')}) scale(1 .29) rotate(${fmt(cycle(seconds/2.8)*360)})`);
        }else if(kind==='whisk'){
          const osc=Math.sin(seconds*Math.PI*3);
          set('transform',`translate(0 ${fmt(osc*3)}) rotate(${fmt(osc*7)})`);
        }else{
          const t=cycle(seconds/.68+num('offset')),a=Math.sin(Math.PI*t);
          const shine=kind==='drop-shine',x=mix(num('x'),num('end-x'),t),y=mix(110,num('y'),t);
          set('cx',x-(shine?.35:0));set('cy',y-(shine?.6:0));
          if(!shine){set('rx',1.4+a*.66);set('ry',1.7+a*2.2);}
          set('opacity',a*(shine?.66:1-num('stream')*.64));
        }
      }
    };
  }
  function createPainter(scene,paint,namespace){
    let key=null,root=null,motion=null;
    const stats={geometry:0,motion:0};
    function draw(p,tier,options={}){
      const next=geometryKey(p,tier,options.reducedMotion);
      const actualRoot=scene.firstElementChild;
      if(next!==key||root!==actualRoot||!motion){
        const state=resolve(p,tier,options.reducedMotion);
        const geometricP=state.done||state.p===0||state.reduced?state.p:Math.max(STAGES[state.index].start,Math.floor(state.p*10+1e-8)/10);
        paint(scene,render(geometricP,tier,namespace,options));stats.geometry++;key=next;
        root=scene.firstElementChild;
        motion=root&&typeof root.querySelectorAll==='function'?bindMotion(root):null;
      }else if(!options.reducedMotion){
        motion(cleanSeconds(options.phaseSeconds));stats.motion++;
      }
    }
    return {draw,stats};
  }
  return Object.freeze({STAGES,stagesFor,resolve,render,createMotionClock,createPainter,geometryKey,bindMotion});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LatteCraft;
