// Matcha + Latte motion pilot. A single persistent SVG and GSAP pose timeline
// per stage. No timer, storage, rewards, independent RAF or network.
const GsapCraft=(()=>{
  'use strict';
  const VERSION='3.13.0',MATCHA='🍵 Matcha',LATTE='latte';
  const F=x=>Number((Number.isFinite(x)?x:0).toFixed(2));
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:0));
  const lerp=(a,b,q)=>a+(b-a)*q,phase=(v,a,b)=>clamp((v-a)/(b-a));
  const hash=x=>'gc_'+String(x||'live').replace(/[^\w-]/g,'_').slice(0,32);
  const supports=id=>id===MATCHA||id===LATTE;
  const library=()=>typeof gsap!=='undefined'&&gsap.version===VERSION?gsap:null;
  const available=id=>supports(id)&&!!library();
  // GSAP normally schedules its own global tick. These timelines are only
  // sampled by the app's existing visual clock; shut down the global ticker.
  // All timelines are paused and .render is pinned to the vendored 3.13.0
  // implementation (public seeking APIs wake the global ticker every call).
  if(library())library().ticker.sleep();
  const color=(a,b,t)=>{
    const f=(x,i)=>parseInt(x.slice(i,i+2),16);
    return '#'+[1,3,5].map(i=>Math.round(lerp(f(a,i),f(b,i),clamp(t))).toString(16).padStart(2,'0')).join('');
  };
  const pose=(x,y,a=0)=>`translate(${F(x)} ${F(y)}) rotate(${F(a)})`;
  const point=(x,y,a,dx,dy)=>{const r=a*Math.PI/180;return [x+dx*Math.cos(r)-dy*Math.sin(r),y+dx*Math.sin(r)+dy*Math.cos(r)];};
  const shadow=(n,i,rx,ry)=>`<ellipse data-pilot-part="${i}" cx="-90" cy="226" rx="${rx}" ry="${ry}" fill="url(#${n}_contact)" opacity=".65"/>`;
  function defs(n,matcha){
    return `<defs>
      <linearGradient id="${n}_wall" x2="0" y2="1"><stop stop-color="#f2e1c7"/><stop offset="1" stop-color="#c6a582"/></linearGradient>
      <linearGradient id="${n}_wood" x2="0" y2="1"><stop stop-color="#c8986b"/><stop offset=".17" stop-color="#e3b98a"/><stop offset="1" stop-color="#9f6c45"/></linearGradient>
      <radialGradient id="${n}_contact"><stop stop-color="#291a13" stop-opacity=".72"/><stop offset=".45" stop-color="#352419" stop-opacity=".36"/><stop offset="1" stop-color="#3b2d20" stop-opacity="0"/></radialGradient>
      <linearGradient id="${n}_metal" x2="1" y2="0"><stop stop-color="#645c55"/><stop offset=".12" stop-color="#d7cbbb"/><stop offset=".24" stop-color="#f9f2e6"/><stop offset=".47" stop-color="#a0978b"/><stop offset=".66" stop-color="#f3eadc"/><stop offset=".89" stop-color="#a39483"/><stop offset="1" stop-color="#65584d"/></linearGradient>
      <linearGradient id="${n}_darkMetal" x2=".8" y2="1"><stop stop-color="#b1a08d"/><stop offset=".44" stop-color="#74675a"/><stop offset="1" stop-color="#40372f"/></linearGradient>
      <!-- Warm directional lighting: a brushed chassis, polished curved edges,
           deep recessed bay, silicone handles and natural bamboo fibers. -->
      <linearGradient id="${n}_steelCase" x1="0" y1=".05" x2=".92" y2=".78"><stop stop-color="#f2e8d9"/><stop offset=".14" stop-color="#c3b8a9"/><stop offset=".32" stop-color="#e5dbcb"/><stop offset=".55" stop-color="#b2a697"/><stop offset=".8" stop-color="#8b7e70"/><stop offset="1" stop-color="#60584f"/></linearGradient>
      <linearGradient id="${n}_steelEdge" x1="0" y1="0" x2="1" y2=".14"><stop stop-color="#726d66"/><stop offset=".11" stop-color="#e5ded2"/><stop offset=".19" stop-color="#fff9ee"/><stop offset=".48" stop-color="#b5afa3"/><stop offset=".77" stop-color="#f2e9d7"/><stop offset="1" stop-color="#746960"/></linearGradient>
      <linearGradient id="${n}_steelCurve" x1=".02" y1=".07" x2=".97" y2=".58"><stop stop-color="#786e60"/><stop offset=".09" stop-color="#c9bdae"/><stop offset=".24" stop-color="#fff8ea"/><stop offset=".4" stop-color="#e4dacd"/><stop offset=".59" stop-color="#a3998d"/><stop offset=".73" stop-color="#dbd1c4"/><stop offset=".9" stop-color="#8e8376"/><stop offset="1" stop-color="#655b51"/></linearGradient>
      <linearGradient id="${n}_rubber" x1="0" y1="0" x2=".75" y2="1"><stop stop-color="#68574a"/><stop offset=".32" stop-color="#44362d"/><stop offset=".82" stop-color="#2b241e"/><stop offset="1" stop-color="#49392e"/></linearGradient>
      <linearGradient id="${n}_brewBay" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#302a25"/><stop offset=".24" stop-color="#50473e"/><stop offset=".76" stop-color="#766657"/><stop offset="1" stop-color="#42372d"/></linearGradient>
      <radialGradient id="${n}_dial" cx=".37" cy=".28" r=".8"><stop stop-color="#fff5e5"/><stop offset=".78" stop-color="#e2d6c2"/><stop offset="1" stop-color="#b6a18b"/></radialGradient>
      <linearGradient id="${n}_bamboo" x1="0" y1="0" x2="1" y2=".12"><stop stop-color="#7e522d"/><stop offset=".18" stop-color="#bc9158"/><stop offset=".42" stop-color="#e1bc80"/><stop offset=".69" stop-color="#c79b60"/><stop offset="1" stop-color="#875a31"/></linearGradient>
      <linearGradient id="${n}_stoneGlaze" x1=".07" y1="0" x2=".85" y2=".54"><stop stop-color="#586859"/><stop offset=".12" stop-color="#89957e"/><stop offset=".27" stop-color="#c1c6a9"/><stop offset=".47" stop-color="#a5b09a"/><stop offset=".71" stop-color="#78876d"/><stop offset="1" stop-color="#47574b"/></linearGradient>
      <radialGradient id="${n}_crema" cx=".35" cy=".24" r=".83"><stop stop-color="#cf9a61"/><stop offset=".55" stop-color="#a66a38"/><stop offset="1" stop-color="#71411f"/></radialGradient>
      <clipPath id="${n}_milkMouth"><ellipse cx="-1" cy="-16" rx="28" ry="8"/></clipPath>
      <clipPath id="${n}_whiskClip"><rect data-pilot-part="whiskClip" x="-35" y="-82" width="70" height="94"/></clipPath>

      <linearGradient id="${n}_ceramic" x2=".9" y2=".47"><stop stop-color="#9d977c"/><stop offset=".18" stop-color="#c5c2a4"/><stop offset=".48" stop-color="#8b967b"/><stop offset=".8" stop-color="#66745f"/><stop offset="1" stop-color="#4d5a4a"/></linearGradient>
      <radialGradient id="${n}_saucer" cx=".30" cy=".19" r=".8"><stop stop-color="#fff9ef"/><stop offset=".62" stop-color="#e0cdbc"/><stop offset=".91" stop-color="#af9a82"/><stop offset="1" stop-color="#e9d8c7"/></radialGradient>
      <linearGradient id="${n}_saucerlip" x2="0" y2="1"><stop stop-color="#f2e8d9"/><stop offset=".55" stop-color="#d8c7b2"/><stop offset="1" stop-color="#8e7b6a"/></linearGradient>
      <linearGradient id="${n}_glass" x2="1" y2="0"><stop stop-color="#746b5f" stop-opacity=".32"/><stop offset=".035" stop-color="#fffaf1" stop-opacity=".64"/><stop offset=".12" stop-color="#fffdf2" stop-opacity=".27"/><stop offset=".20" stop-color="#fff" stop-opacity=".02"/><stop offset=".72" stop-color="#fff" stop-opacity=".02"/><stop offset=".91" stop-color="#e7d7bd" stop-opacity=".18"/><stop offset=".98" stop-color="#fff" stop-opacity=".58"/><stop offset="1" stop-color="#6c6256" stop-opacity=".35"/></linearGradient>
      <linearGradient id="${n}_shade" x2=".95" y2=".22"><stop stop-color="#20140d" stop-opacity=".35"/><stop offset=".18" stop-color="#fff3de" stop-opacity=".09"/><stop offset=".55" stop-color="#fff" stop-opacity=".025"/><stop offset=".92" stop-color="#302119" stop-opacity=".20"/><stop offset="1" stop-color="#1d160f" stop-opacity=".42"/></linearGradient>
      <linearGradient id="${n}_rim" x2="0" y2="1"><stop stop-color="#fffef9"/><stop offset=".44" stop-color="#c9baa6" stop-opacity=".75"/><stop offset=".76" stop-color="#766758" stop-opacity=".75"/><stop offset="1" stop-color="#fff6e5"/></linearGradient>
      <radialGradient id="${n}_foam" cx=".38" cy=".31" r=".8"><stop stop-color="#fff9ee"/><stop offset=".72" stop-color="#f6e8ce"/><stop offset="1" stop-color="#d2b493"/></radialGradient>
      <clipPath id="${n}_body"><path d="${matcha?'M-57 0Q-49 38 -18 48Q0 52 18 48Q49 38 57 0Z':'M-49 0Q-46 43 -30 59Q0 71 30 59Q46 43 49 0Z'}"/><ellipse rx="${matcha?57:49}" ry="${matcha?18:16}"/></clipPath>
      <clipPath id="${n}_art"><ellipse rx="${matcha?46:43}" ry="${matcha?14:15}"/></clipPath>
      <linearGradient id="${n}_flow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0"><stop stop-color="#fff5de" stop-opacity=".6"/><stop offset="1" stop-color="#f4d7b2" stop-opacity=".35"/></linearGradient>
    </defs>`;
  }
  const vesselMarkup=(n,matcha,tier)=>{
    const h=matcha?48:63,w=matcha?57:49;
    const body=matcha?'M-57 0Q-49 38 -18 48Q0 52 18 48Q49 38 57 0Z':'M-49 0Q-46 43 -30 59Q0 71 30 59Q46 43 49 0Z';
    let art='';
    if(matcha&&tier==='mastercraft'){
      for(let i=0;i<4;i++)art+=`<path data-art-leaf="${i}" opacity="0" d="M0 ${3-i*4}Q-16 ${-7-i*4} -20 ${2-i*4}Q-13 ${9-i*4} 0 ${3-i*4}Q13 ${9-i*4} 20 ${2-i*4}Q16 ${-7-i*4} 0 ${3-i*4}Z" fill="#d8e6a9"/>`;
    }else if(!matcha&&tier==='mastercraft'){
      for(let i=0;i<6;i++){const y=17-i*7.8,r=24-i*2.4;art+=`<g data-art-leaf="${i}" opacity="0" transform="scale(1 .45) translate(0 ${F(y)})"><path d="M0 7C-8 -7 -${F(r)} -11 -${F(r)} -3Q-${F(r*.86)} 7 0 10Q${F(r*.86)} 7 ${F(r)} -3C${F(r)} -11 8 -7 0 7Z" fill="#fbecd2"/><path d="M-${F(r*.76)} -3Q-4 1 0 9Q4 1 ${F(r*.76)} -3" stroke="#a76632" stroke-width="1.5" fill="none" opacity=".8"/></g>`;}
    }else if(!matcha&&tier==='signature'){
      for(let i=0;i<2;i++)art+=`<path data-art-leaf="${i}" opacity="0" transform="translate(0 ${7-i*14}) scale(${i?.75:1})" d="M0 12C-9 5 -23 -1 -20 -9C-17 -15 -7 -15 0 -8C7 -15 17 -15 20 -9C23 -1 9 5 0 12Z" fill="#fff1d8"/>`;
    }else if(!matcha){
      art='<path data-art-leaf="0" opacity="0" d="M0 12C-10 5 -28 -1 -24 -10C-21 -18 -8 -17 0 -8C8 -17 21 -18 24 -10C28 -1 10 5 0 12Z" fill="#fff1d8"/>';
    }
    return `<g data-pilot-part="cup" data-object="${matcha?'serving-vessel':'latte-cup'}" data-vessel="${matcha?'bowl':'cup'}" transform="translate(278 ${232-h})">
      <ellipse cy="${h+8}" rx="${w+30}" ry="12" fill="url(#${n}_contact)" data-contact-shadow="true"/>
      <ellipse cy="${h+3}" rx="${w+16}" ry="10.5" fill="url(#${n}_saucerlip)"/>
      <ellipse cy="${h}" rx="${w+16}" ry="11" fill="url(#${n}_saucer)" stroke="#f8e9d5" stroke-width=".7"/>
      <ellipse cy="${h-1}" rx="${w*.8}" ry="6" fill="#7d6450" opacity=".24"/>
      <g data-pilot-part="cupBody" data-vessel-body="true">
        ${matcha?`<path d="M-17 ${h-2}h34l-4 6h-26Z" fill="url(#${n}_ceramic)" stroke="#6d6750"/>`:`<path d="M45 7C74 -3 77 35 42 39" stroke="#665748" stroke-opacity=".7" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M45 7C74 -3 77 35 42 39" stroke="url(#${n}_glass)" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M48 4Q70 -1 69 21" fill="none" stroke="#fffef7" stroke-opacity=".72" stroke-width="1.5"/>`}
        <path d="${body}" fill="url(#${n}_glass)" stroke="#968571" stroke-opacity=".7"/>
        <ellipse rx="${w}" ry="${matcha?18:16}" fill="#3e3024" opacity=".14" stroke="url(#${n}_rim)" stroke-width="1.4"/>
        <g clip-path="url(#${n}_body)" data-layer="drink-liquid">
          <rect data-pilot-part="liquid" x="-62" y="${h}" width="124" height="0" opacity="0" fill="#4d3825"/>
          <path data-pilot-part="shade" d="${body}" fill="url(#${n}_shade)" opacity="0"/>
          <ellipse data-pilot-part="surface" cy="${h}" rx="${w*.57}" ry="8" fill="#5a3926" opacity="0" stroke="#f3dfbd" stroke-opacity=".25" stroke-width=".9"/>
          <rect data-pilot-part="foamCap" x="-60" y="0" width="120" height="0" fill="url(#${n}_foam)" opacity="0"/>
        </g>
        ${matcha?`<path d="M-57 0Q0 31 57 0Q49 38 18 48Q0 52 -18 48Q-49 38 -57 0Z" fill="url(#${n}_stoneGlaze)" stroke="#586859" stroke-width="1"/><path d="M-52 11Q-23 39 11 40" stroke="#f2e8cc" stroke-opacity=".24" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M-50 7Q0 29 50 7" stroke="#d3d5ba" stroke-opacity=".7" stroke-width="1" fill="none"/>${Array.from({length:12},(_,i)=>`<circle cx="${(i-5.5)*8}" cy="${F(27+(i%3)*3-Math.abs(i-5.5)*2)}" r=".55" fill="#334130" opacity=".30"/>`).join('')}`:`<path d="${body}" fill="url(#${n}_glass)" stroke="#a89480" stroke-opacity=".63" fill-opacity=".58"/><path d="M-38 5Q-35 31 -27 50" stroke="#fff7e9" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M40 7Q38 31 28 48" stroke="#fff8e9" stroke-opacity=".37" stroke-width="1" fill="none"/><path d="M-37 51Q0 69 37 51L30 63H-30Z" fill="#e3d3bd" opacity=".28"/><path d="M-33 58Q0 70 33 58" stroke="#fff7de" stroke-opacity=".49" stroke-width="1.4" fill="none"/><path d="M-33 16Q-29 38 -21 49" stroke="#fcf3e0" stroke-opacity=".20" stroke-width="1.1" fill="none" stroke-linecap="round"/>`}
        <g data-pilot-part="top" opacity="0" transform="translate(0 9)"><ellipse data-pilot-part="topColor" rx="${w*.63}" ry="9" fill="#6c8f4a"/><ellipse data-pilot-part="foamTop" rx="${w*.86}" ry="13" opacity="0" fill="url(#${n}_foam)"/><g data-pilot-part="bubbles" opacity="0">${Array.from({length:13},(_,i)=>{const angle=i*2.4,xx=Math.cos(angle)*(12+i%4*7),yy=Math.sin(angle)*(3+i%3*3);return `<circle cx="${F(xx)}" cy="${F(yy)}" r="${.5+i%3*.35}" fill="#fff2d8" fill-opacity=".48" stroke="#5b522f" stroke-opacity=".35" stroke-width=".35"/>`;}).join('')}</g><g clip-path="url(#${n}_art)" data-pilot-part="art">${art}<path data-pilot-part="artStem" d="M0 -13Q-2 0 0 14" fill="none" stroke="${matcha?'#d8e6a9':'#fff3da'}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="30" stroke-dashoffset="30" opacity="0"/></g></g>
        <ellipse rx="${w}" ry="${matcha?18:16}" fill="none" stroke="url(#${n}_rim)" stroke-width="1.5"/>
        <path d="M-${w} 0A${w} ${matcha?18:16} 0 0 0 ${w} 0" fill="none" stroke="#fff4de" stroke-width=".9" opacity=".62"/>
        <g data-pilot-part="powderPile" opacity="0"><ellipse cy="10" rx="16" ry="5" fill="#718e37"/>${Array.from({length:10},(_,i)=>`<circle cx="${F(Math.cos(i*2.4)*(4+i))}" cy="${F(9+Math.sin(i*2.4)*3)}" r=".8" fill="#b2bc6b"/>`).join('')}</g>
      </g></g>`;
  };
  function machineMarkup(n,matcha,tier){
    if(matcha&&tier!=='mastercraft'||!matcha&&tier==='house')return '';
    const espresso=!matcha,wand=tier==='mastercraft';
    const left=espresso?28:43,right=espresso?190:181;
    const gauge=(cx,cy)=>`<g><circle cx="${cx}" cy="${cy}" r="13.6" fill="#5b5047" stroke="#d6caaf" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="11.1" fill="url(#${n}_dial)" stroke="#fff4dc" stroke-width=".8"/>${Array.from({length:9},(_,i)=>{const a=(-140+i*35)*Math.PI/180;return `<path d="M${F(cx+Math.cos(a)*7.5)} ${F(cy+Math.sin(a)*7.5)}L${F(cx+Math.cos(a)*9.4)} ${F(cy+Math.sin(a)*9.4)}" stroke="#736654" stroke-width=".65" stroke-linecap="round"/>`;}).join('')}<path data-pilot-part="gaugeNeedle" d="M${cx} ${cy}l0 -7.6" stroke="#ad6550" stroke-width="1.35" stroke-linecap="round" transform="rotate(-60 ${cx} ${cy})"/><circle cx="${cx}" cy="${cy}" r="1.5" fill="#6b5440"/><path d="M${cx-8} ${cy-5}Q${cx-3} ${cy-12} ${cx+4} ${cy-8}" stroke="#fff9e8" stroke-width=".8" stroke-opacity=".75" fill="none"/></g>`;
    return `<g data-pilot-part="machine" data-object="${espresso?'espresso-machine':'steam-unit'}" transform="translate(0 0)" opacity="0">
      <ellipse cx="109" cy="227" rx="89" ry="10.5" fill="url(#${n}_contact)"/>
      <!-- Chassis: top plane, right curved side, beveled front and feet all
           share the same countertop plane. No dangling component blocks. -->
      <path d="M${left+11} 56 Q${left+18} 54 ${right-15} 54 L${right+7} 61 Q${right+12} 69 ${right+11} 79 V204 Q${right+10} 215 ${right-1} 219 H${left+7} Q${left-1} 218 ${left-2} 207 V72 Q${left-1} 63 ${left+11} 56Z" fill="url(#${n}_steelCase)" stroke="#82776a" stroke-width="1.2"/>
      <path d="M${left+13} 57 H${right-12} L${right+5} 64 Q${right+8} 67 ${right+6} 70 H${left+1}Z" fill="#e9ddca" stroke="#a89b87" stroke-width=".7"/>
      <path d="M${left+7} 66 H${right-3}" stroke="#fff9e9" stroke-width="1.7" stroke-linecap="round" opacity=".88"/>
      <path d="M${right-4} 71L${right+7} 66V204Q${right+7} 215 ${right-4} 216Z" fill="url(#${n}_steelCurve)" stroke="#9f9281" stroke-width=".65"/>
      <path d="M${left+3} 73Q${left+3} 65 ${left+13} 67H${right-14}Q${right-4} 67 ${right-4} 77V202Q${right-4} 213 ${right-14} 213H${left+13}Q${left+3} 213 ${left+3} 202Z" fill="url(#${n}_steelCase)" stroke="#a09380" stroke-width=".9"/>
      ${Array.from({length:5},(_,i)=>`<path d="M${left+17+i*23} 60l15 0" stroke="#a79a87" stroke-width=".9" stroke-linecap="round"/>`).join('')}
      <!-- Recess and drip-bay are inset into the actual metal housing. -->
      <path d="M${left+12} 106Q${left+12} 99 ${left+23} 99H${right-24}Q${right-14} 99 ${right-14} 109V198Q${right-14} 204 ${right-25} 204H${left+24}Q${left+12} 203 ${left+12} 195Z" fill="url(#${n}_brewBay)" stroke="#6c6053" stroke-width="1.1"/>
      <path d="M${left+16} 108H${right-18}" stroke="#b4a58a" stroke-width="1.25" opacity=".55"/>
      <path d="M${left+17} 111V191M${right-18} 111V191" stroke="#baab94" stroke-width="1" opacity=".38"/>
      <path d="M${left+20} 195Q109 185 ${right-23} 195V201H${left+20}Z" fill="#24201b" opacity=".55"/>
      <path d="M${left+8} 95 H${right-9} L${right-14} 105H${left+13}Z" fill="url(#${n}_steelEdge)" stroke="#877968" stroke-width=".9"/>
      <!-- Gauge, inset control glass and chromed controls on one fascia. -->
      ${gauge(espresso?57:68,82)}
      <rect x="${espresso?84:91}" y="71" width="${espresso?46:38}" height="20" rx="6" fill="#3f3731" stroke="#8a7b6b" stroke-width="1.1"/>
      <rect x="${espresso?88:95}" y="75" width="${espresso?38:30}" height="12" rx="3.2" fill="#292f2b"/>
      <path data-pilot-part="pumpDisplay" d="M${espresso?92:99} 81h${espresso?29:21}" stroke="#c4b28b" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="4 3" opacity=".45"/>
      <path d="M${espresso?90:97} 76h${espresso?32:24}" stroke="#e4dbcb" stroke-width=".6" opacity=".24"/>
      <circle cx="162" cy="82" r="10" fill="#877665" stroke="#d8c9b4" stroke-width="1.3"/>
      <g data-pilot-part="${wand?'steamKnob':'pumpKnob'}" transform="rotate(0 162 82)"><circle cx="162" cy="82" r="7.7" fill="url(#${n}_rubber)" stroke="#44372e"/><path d="M162 76.5V80" stroke="#e1d5c0" stroke-width="1.35" stroke-linecap="round"/><path d="M156 80Q158 75 162 75" fill="none" stroke="#aa937a" stroke-width=".7"/></g>
      <circle data-pilot-part="machineLamp" cx="${espresso?142:139}" cy="82" r="2.8" fill="#8c806e" stroke="#66574a" stroke-width=".7"/>
      ${espresso?`<!-- Integrated grouphead and portafilter: spouts terminate
          at (106,129) and (118,129), matching the actual fluid paths. -->
        <path d="M89 105H134L130 110H94Z" fill="url(#${n}_darkMetal)" stroke="#6a5c4d" stroke-width=".9"/>
        <ellipse cx="111" cy="111" rx="26" ry="7" fill="url(#${n}_steelEdge)" stroke="#776a5a" stroke-width="1"/>
        <path d="M89 111Q111 118 133 111L130 119Q111 126 92 119Z" fill="url(#${n}_darkMetal)" stroke="#6e6153" stroke-width=".8"/>
        <ellipse cx="111" cy="111" rx="19" ry="4.5" fill="#40372f" stroke="#b7a68d" stroke-width=".7"/>
        <g data-pilot-part="portafilterHandle" transform="rotate(-23 95 115)"><path d="M97 114L85 117" stroke="#b9ab97" stroke-width="7" stroke-linecap="round"/><path d="M86 117L54 131" stroke="url(#${n}_rubber)" stroke-width="10" stroke-linecap="round"/><path d="M83 115L55 127" stroke="#9a8068" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="52" cy="132" rx="4" ry="4.7" fill="#302720"/></g>
        <g fill="none" stroke-linecap="round"><path d="M103 119Q106 122 106 129M121 119Q118 122 118 129" stroke="#71665b" stroke-width="5.6"/><path d="M103 119Q106 122 106 129M121 119Q118 122 118 129" stroke="#d8cbb8" stroke-width="3.1"/><path d="M104 120Q107 123 107 128M120 120Q117 123 117 128" stroke="#fff2d9" stroke-width=".75"/></g>
        <ellipse cx="106" cy="129" rx="2.35" ry="1" fill="#594a3d"/><ellipse cx="118" cy="129" rx="2.35" ry="1" fill="#594a3d"/>`:''}
      ${wand?`<!-- Wand pivots about the actual side-joint. Working tip
          (130,163) enters the pitcher mouth at (110,161). -->
        <circle cx="165" cy="99" r="7" fill="url(#${n}_steelEdge)" stroke="#76695b" stroke-width=".9"/>
        <g data-pilot-part="wandPivot" transform="rotate(-32 165 99)" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M165 99Q178 107 167 122L145 145Q133 154 130 163" stroke="#776b5e" stroke-width="7.3"/>
          <path d="M165 99Q178 107 167 122L145 145Q133 154 130 163" stroke="#c9beae" stroke-width="4.8"/>
          <path d="M165 98Q176 107 165 121L143 144Q132 154 129 162" stroke="#fff5df" stroke-width="1.15"/>
          <path d="M139 153L134 159" stroke="url(#${n}_rubber)" stroke-width="7.2"/>
          <path d="M132 160L130 163" stroke="#b6aa95" stroke-width="4.3"/>
        </g><circle cx="165" cy="99" r="3.8" fill="#9e907e" stroke="#ece0c9" stroke-width=".7"/>`:''}
      <!-- Tray front and rails, two feet touching the bar. -->
      <path d="M${left+1} 201H${right-1}Q${right+6} 201 ${right+8} 205L${right-2} 216H${left+4}L${left-5} 211Q${left-6} 205 ${left+1} 201Z" fill="url(#${n}_steelEdge)" stroke="#807466" stroke-width=".9"/>
      <path d="M${left+8} 205H${right-9}L${right-15} 211H${left+14}Z" fill="#61564a" stroke="#bbad96" stroke-width=".7"/>
      ${Array.from({length:11},(_,i)=>`<path d="M${F(left+15+i*(right-left-32)/10)} 205.8v4.2" stroke="#c7bcaa" stroke-width="1.2" stroke-linecap="round"/>`).join('')}
      <path d="M${left-2} 214H${right+5}V221Q${right+3} 225 ${right-5} 225H${left+7}Q${left-3} 225 ${left-2} 220Z" fill="url(#${n}_steelCase)" stroke="#766b5d" stroke-width=".9"/>
      <path d="M${left+6} 215H${right-1}" stroke="#fff4db" stroke-width="1.05" opacity=".82"/>
      <rect x="${left+11}" y="222" width="22" height="4" rx="1.8" fill="#39312b"/><rect x="${right-29}" y="222" width="22" height="4" rx="1.8" fill="#39312b"/>
    </g>`;
  }
  const pot=(n,type)=>type==='kettle'?`
    <!-- Continuous kettle silhouette: hollow handle, polished rounded body,
         domed lid, and a curved tube with exact outlet local (47,-23). -->
    <path d="M-31 -9C-67 -24 -71 24 -32 29" stroke="#49362b" stroke-width="8.5" fill="none" stroke-linecap="round"/>
    <path d="M-34 -10C-64 -22 -66 23 -34 27" stroke="url(#${n}_rubber)" stroke-width="5.9" fill="none" stroke-linecap="round"/>
    <path d="M-39 -11Q-56 -15 -59 0" stroke="#b09a82" stroke-opacity=".65" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M-28 -19Q-37 -11 -39 6Q-42 30 -27 40Q0 48 28 40Q42 30 39 7Q37 -11 28 -19Z" fill="url(#${n}_steelCurve)" stroke="#7c6d5e" stroke-width="1.1"/>
    <path d="M-31 4Q-36 22 -24 35" stroke="#fff8e8" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".84"/>
    <path d="M-24 9Q-27 27 -15 38" stroke="#fef7e2" stroke-opacity=".32" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M29 -10Q38 3 33 24" stroke="#796d5e" stroke-opacity=".52" stroke-width="1.25" fill="none"/>
    <path d="M-30 37Q0 49 30 37L26 42Q0 50 -26 42Z" fill="url(#${n}_steelEdge)" stroke="#9a8a75" stroke-width=".7"/>
    <ellipse cy="-18" rx="30" ry="8.3" fill="url(#${n}_steelEdge)" stroke="#8f8270" stroke-width=".9"/>
    <ellipse cy="-20" rx="27" ry="6.5" fill="url(#${n}_steelCurve)" stroke="#e6dccb" stroke-width=".8"/>
    <path d="M-22 -21Q0 -30 22 -21" stroke="#fff5e2" stroke-opacity=".7" stroke-width="1.25" fill="none"/>
    <path d="M-7 -23Q-8 -33 0 -34Q8 -33 7 -23Z" fill="url(#${n}_rubber)" stroke="#5e4a3b" stroke-width=".7"/>
    <path d="M-3 -31h5" stroke="#ad9579" stroke-width=".9" stroke-linecap="round"/>
    <ellipse cx="-33" cy="-5" rx="4.4" ry="5.7" fill="url(#${n}_steelEdge)" stroke="#8f7c68" stroke-width=".7"/>
    <ellipse cx="-31" cy="27" rx="4.2" ry="5.2" fill="url(#${n}_steelEdge)" stroke="#8f7c68" stroke-width=".7"/>
    <path d="M31 25C53 18 35 -6 47 -23" stroke="#786b5e" stroke-width="9.5" fill="none" stroke-linecap="round"/>
    <path d="M31 25C53 18 35 -6 47 -23" stroke="#bbb0a0" stroke-width="6.7" fill="none" stroke-linecap="round"/>
    <path d="M32 23C50 18 35 -6 47 -23" stroke="#fff3de" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="47" cy="-23" rx="3.2" ry="1.7" transform="rotate(-54 47 -23)" fill="#746756" stroke="#e6d8c0" stroke-width=".7"/>`:
    `<!-- Stainless milk pitcher: rolled rim, formed spout, hollow handle,
          curved sidewall and thick polished base. -->
      <path d="M-30 -7C-61 -18 -67 13 -37 25L-30 25" stroke="#716252" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M-30 -8C-61 -18 -64 13 -36 24L-30 25" stroke="#c1b5a3" stroke-width="5.7" fill="none" stroke-linecap="round"/>
      <path d="M-37 -9Q-58 -15 -58 0" stroke="#fff2dc" stroke-width="1.35" fill="none" stroke-linecap="round"/>
      <path d="M-34 -16Q-31 8 -28 35Q-25 43 0 45Q25 43 29 36L34 -7L43 -26L29 -18Z" fill="url(#${n}_steelCurve)" stroke="#817363" stroke-width="1.1"/>
      <path d="M-29 -6Q-27 14 -23 33" stroke="#fff5e5" stroke-width="2.7" fill="none" stroke-linecap="round" opacity=".83"/>
      <path d="M-19 2Q-17 23 -14 35" stroke="#fff6df" stroke-width=".9" fill="none" opacity=".34"/>
      <path d="M26 -6Q29 16 22 35" stroke="#706456" stroke-width="1.45" fill="none" opacity=".58"/>
      <path d="M-27 35Q0 46 28 35L24 40Q0 48 -24 40Z" fill="url(#${n}_steelEdge)" stroke="#897b6a" stroke-width=".7"/>
      <ellipse cy="-16" rx="32" ry="9.2" fill="#706459" stroke="#f4e9d3" stroke-width="1.25"/>
      <g clip-path="url(#${n}_milkMouth)"><ellipse data-pilot-part="milkSurface" cy="-16" rx="27" ry="7.2" fill="url(#${n}_foam)"/><g data-pilot-part="milkSwirl" opacity="0"><path d="M-23 -16Q0 -25 21 -16Q7 -6 -12 -15Q0 -21 9 -16M-12 -12Q-20 -17 -10 -21" fill="none" stroke="#ad977e" stroke-width="1.2" stroke-linecap="round"/></g></g>
      <path d="M-31 -18Q0 -7 29 -17L43 -26Q37 -13 30 -11" fill="none" stroke="#f0e4ce" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M29 -18L43 -26L39 -15Z" fill="url(#${n}_steelEdge)" stroke="#8a7c6b" stroke-width=".7"/>
      <ellipse cx="-31" cy="-6" rx="3.9" ry="4.5" fill="url(#${n}_steelEdge)" stroke="#8b7d6e" stroke-width=".65"/>
      <ellipse cx="-29" cy="25" rx="3.9" ry="4.4" fill="url(#${n}_steelEdge)" stroke="#8b7d6e" stroke-width=".65"/>`;
  function markup(id,tier,namespace){
    const n=hash(namespace),m=id===MATCHA;
    const whisk=`<path d="M-6 -70Q-6 -76 0 -77Q6 -76 6 -70L6 -42Q8 -38 0 -36Q-8 -38 -6 -42Z" fill="url(#${n}_bamboo)" stroke="#8c6337" stroke-width=".85"/><path d="M-3.8 -70L-3.6 -45M1.8 -73L2.2 -48" stroke="#edc78e" stroke-opacity=".65" stroke-width=".8" stroke-linecap="round"/><ellipse cy="-52" rx="6.3" ry="1.5" fill="#76522e" opacity=".48"/><path d="M-6 -51Q0 -48 6 -51" fill="none" stroke="#dbb781" stroke-width=".75"/><path d="M-8 -40Q0 -35 8 -40L8 -35Q0 -31 -8 -35Z" fill="#715131" stroke="#b48b51" stroke-width=".6"/>
      <g clip-path="url(#${n}_whiskClip)"><g data-pilot-part="whiskTines">
      ${Array.from({length:15},(_,i)=>{const a=(i-7)/7,base=a*6,end=a*15,bend=a*24;return `<path d="M${F(base)} -35C${F(bend)} -27 ${F(bend*1.04)} -11 ${F(end)} 3Q${F(end*.84)} 8 ${F(end*.54)} 5" fill="none" stroke="${i%2?'#ad7c43':'#d6ac68'}" stroke-width="${i%3===0?1.45:1.04}" stroke-linecap="round"/>`;}).join('')}
      ${Array.from({length:7},(_,i)=>{const a=i-3;return `<path d="M${a*1.2} -34Q${a*4.3} -12 ${a*2.9} 3Q${a*1.8} 7 ${a*.8} 5" stroke="#e5c58d" stroke-opacity=".83" stroke-width=".75" fill="none" stroke-linecap="round"/>`;}).join('')}
      </g></g><path d="M-9 -34Q0 -30 9 -34" stroke="#664624" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const metalWhisk=`<path d="M-4.8 -70Q0 -75 4.8 -70V-34Q0 -30 -4.8 -34Z" fill="url(#${n}_rubber)" stroke="#554237" stroke-width=".75"/><path d="M-2 -69V-38" stroke="#b19a80" stroke-width=".85" stroke-linecap="round"/><rect x="-4.8" y="-35" width="9.6" height="12" rx="2.8" fill="url(#${n}_steelEdge)" stroke="#887968" stroke-width=".65"/><path d="M-3.5 -29H3.5" stroke="#fff2d8" stroke-opacity=".7" stroke-width=".65"/>
      <g clip-path="url(#${n}_whiskClip)"><g data-pilot-part="whiskTines" fill="none" stroke-linecap="round">
      ${[16,12,8,4].map((r,i)=>`<path d="M0 -23C-${r} -17 -${r*1.26} 1 -${r*.64} 7Q0 14 ${r*.64} 7C${r*1.26} 1 ${r} -17 0 -23Z" stroke="${i%2?'#c9bba7':'#8c8070'}" stroke-width="${i%2?1.2:1.55}"/><path d="M-${r*.48} -12Q-${r*.83} -2 -${r*.55} 4" stroke="#fff4df" stroke-opacity=".72" stroke-width=".62"/>`).join('')}
      </g></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" width="420" height="280" role="img" aria-labelledby="${n}_title ${n}_desc" data-live-engine="gsap-${VERSION}" data-drink-id="${id}" ${m?'data-drink-craft="true" data-rarity="base"':'data-latte-craft="true"'} data-tier="${tier}" data-progress="0" data-reduced-motion="false"><title id="${n}_title">${m?'Matcha':'Latte'}</title><desc id="${n}_desc">A barista prepares your drink.</desc>${defs(n,m)}
      <rect data-brew-room="true" x="1" y="1" width="418" height="278" rx="15" fill="url(#${n}_wall)"/>
      <path data-brew-counter="true" d="M1 190H419V264Q419 279 405 279H15Q1 279 1 264Z" fill="url(#${n}_wood)"/>
      <path data-brew-counter="true" d="M8 249Q213 240 411 252M30 270Q212 252 380 270" stroke="#9e7652" stroke-width=".8" fill="none" opacity=".25"/>
      ${machineMarkup(n,m,tier)}
      ${!m&&tier==='house'?`<g data-pilot-part="filter" data-object="manual-dripper" transform="translate(0 0)" opacity="0">
        <ellipse cx="111" cy="229" rx="47" ry="8" fill="url(#${n}_contact)"/>
        <path d="M65 218Q111 209 157 218V223Q111 231 65 223Z" fill="url(#${n}_steelEdge)" stroke="#8e806e" stroke-width=".75"/>
        <ellipse cx="111" cy="218" rx="46" ry="7" fill="#b8ab98" stroke="#817461" stroke-width=".85"/>
        <path d="M76 215V102Q76 95 83 95H92" stroke="#786d60" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M76 214V102Q76 96 83 96H92" stroke="#cabba4" stroke-width="5.2" fill="none" stroke-linecap="round"/>
        <path d="M74 214V102Q74 94 83 94" stroke="#fff1d8" stroke-width="1.1" fill="none" stroke-linecap="round"/>
        <rect x="72" y="108" width="13" height="12" rx="3.5" fill="url(#${n}_steelEdge)" stroke="#897b68"/>
        <path d="M84 113H91" stroke="#9f907b" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="111" cy="114" rx="32" ry="9.5" fill="none" stroke="#988876" stroke-width="3.2"/>
        <!-- Ceramic cone rests inside the support collar. Paper lining,
             ground bed and outlet align vertically with the collector. -->
        <path d="M81 114H141L120 147Q111 155 102 147Z" fill="url(#${n}_ceramic)" stroke="#7a6b56" stroke-width="1"/>
        ${[-19,-10,0,10,19].map(x=>`<path d="M${111+x} 119Q${F(111+x*.8)} 133 ${F(111+x*.31)} 147" stroke="#e2d0ad" stroke-opacity=".5" stroke-width=".9" fill="none"/>`).join('')}
        <ellipse cx="111" cy="114" rx="29.5" ry="8" fill="#d4bb96" stroke="#faf0d7" stroke-width="1"/>
        <path d="M82 114Q111 100 140 114Q111 125 82 114Z" fill="#c8b08c" stroke="#e7d8b9" stroke-width=".6"/>
        <ellipse cx="111" cy="114" rx="21.3" ry="5.4" fill="#553724"/>
        <ellipse data-pilot-part="filterBloom" cx="111" cy="114" rx="9" ry="2.5" fill="#ad7647" opacity="0"/>
        ${Array.from({length:13},(_,i)=>`<circle cx="${F(111+Math.cos(i*2.4)*(3+i*1.3))}" cy="${F(114+Math.sin(i*2.4)*3.6)}" r=".6" fill="#c39b68" opacity=".78"/>`).join('')}
        <path d="M104 148Q111 154 118 148L116 151H106Z" fill="#9c8161" stroke="#795c40" stroke-width=".7"/>
        <ellipse cx="111" cy="151" rx="3.1" ry=".9" fill="#5c4431"/>
      </g>`:''}
      <g data-pilot-part="catch" data-object="rinse-basin" transform="translate(0 0)" opacity="0">
        <ellipse cx="192" cy="234" rx="43" ry="8.5" fill="url(#${n}_contact)"/>
        <path d="M156 228Q160 236 192 238Q224 236 228 228Z" fill="url(#${n}_steelCurve)" stroke="#8e7f6e" stroke-width=".8"/>
        <ellipse cx="192" cy="228" rx="36" ry="8.3" fill="url(#${n}_steelEdge)" stroke="#9e8d79" stroke-width=".9"/>
        <ellipse cx="192" cy="228.6" rx="29.5" ry="5.9" fill="#8c8275" stroke="#eadfce" stroke-width=".7"/>
        <ellipse data-pilot-part="catchWater" cx="192" cy="229" rx="28.5" ry="4.2" fill="#c1d0c9" opacity="0" stroke="#e4e9dd" stroke-width=".65"/>
        <path d="M159 228Q192 241 225 228" stroke="#fff7e7" stroke-width="1.05" fill="none" opacity=".74"/>
      </g>
      ${shadow(n,'kettleShadow',49,8)}<g data-pilot-part="kettle" data-object="rinse-kettle" transform="translate(-70 177)">${pot(n,'kettle')}</g>
      ${!m?`${shadow(n,'shotShadow',31,5)}<g data-pilot-part="shot" data-object="shot-glass" transform="translate(-60 178)" opacity="0">
        <path d="M-22 -3Q-21 21 -18 41Q0 49 18 41Q21 21 22 -3Z" fill="url(#${n}_glass)" stroke="#9b8b77" stroke-width="1.05"/>
        <ellipse cy="-3" rx="22" ry="7" fill="#3d3025" fill-opacity=".12" stroke="url(#${n}_rim)" stroke-width="1.25"/>
        <path data-pilot-part="shotLiquid" d="M-17 42H17V42Q0 47 -17 42Z" fill="#57351e" opacity="0"/>
        <ellipse data-pilot-part="shotCrema" cy="40" rx="15" ry="4.5" fill="url(#${n}_crema)" opacity="0" stroke="#b98249" stroke-width=".7"/>
        <path d="M-18 38Q0 47 18 38L16 43Q0 50 -16 43Z" fill="#eee1cd" opacity=".33" stroke="#9b8872" stroke-width=".6"/>
        <path d="M-22 -3Q-21 21 -18 41Q0 49 18 41Q21 21 22 -3Z" fill="url(#${n}_glass)" opacity=".64"/>
        <ellipse cy="-3" rx="22" ry="7" fill="none" stroke="url(#${n}_rim)" stroke-width="1.15"/><path d="M-21 -2A22 7 0 0 0 21 -2" stroke="#fff3de" stroke-width=".8" fill="none"/>
        <path d="M-16 4Q-16 22 -13 36" stroke="#fff4df" stroke-width="1.65" stroke-linecap="round" fill="none" opacity=".76"/><path d="M16 4L13 32" stroke="#fff4df" stroke-width=".8" stroke-linecap="round" opacity=".38"/>
      </g>`:''}
      ${shadow(n,'milkShadow',47,8)}<g data-pilot-part="milk" data-object="milk-pitcher" transform="translate(-65 177)">${pot(n,'milk')}</g>
      ${m?`<g data-pilot-part="powderTray" data-object="matcha-powder-dish" transform="translate(0 0)" opacity="0">
        <ellipse cx="102" cy="223" rx="37" ry="8" fill="url(#${n}_contact)"/>
        <path d="M67 215Q74 226 102 227Q130 225 137 215Z" fill="url(#${n}_saucerlip)" stroke="#a7957d" stroke-width=".75"/>
        <ellipse cx="102" cy="215" rx="35" ry="8" fill="url(#${n}_saucer)" stroke="#b3a489" stroke-width=".8"/>
        <path d="M76 214Q86 199 101 201Q116 194 128 214Q102 222 76 214Z" fill="#658337" stroke="#789347" stroke-width=".6"/>
        ${Array.from({length:17},(_,i)=>`<circle cx="${F(102+Math.cos(i*2.4)*(4+i*1.25))}" cy="${F(209+Math.sin(i*2.4)*3.1)}" r="${.46+i%3*.23}" fill="${i%3===0?'#c2cb7e':'#8fae53'}" opacity=".83"/>`).join('')}
      </g>`:''}
      ${vesselMarkup(n,m,tier)}
      ${m?`<g data-pilot-part="scoop" data-object="bamboo-scoop" transform="translate(-70 207)" opacity="0">
        <path d="M-58 0Q-61 -3 -57 -5L-13 -4Q-3 -13 10 -8Q17 -3 15 2Q10 9 -3 8L-13 4L-57 4Q-61 3 -58 0Z" fill="url(#${n}_bamboo)" stroke="#936c3f" stroke-width=".75"/>
        <path d="M-53 -2L-14 -1Q-1 -7 12 -4" fill="none" stroke="#f3d5a1" stroke-width="1.15" stroke-linecap="round" opacity=".75"/>
        <path d="M-12 1Q0 8 13 2" stroke="#946734" stroke-width=".7" opacity=".67" fill="none"/>
        <g data-pilot-part="scoopPowder"><ellipse cx="4" cy="-3" rx="9.5" ry="3.6" fill="#6e8e3d"/><circle cx="1" cy="-5" r="1.2" fill="#a5b768"/><circle cx="7" cy="-5" r=".9" fill="#c0c77e"/></g>
      </g><g data-pilot-part="powderDrop" opacity="0" fill="#78943e">${Array.from({length:6},(_,i)=>`<circle cx="${(i%3-1)*3}" cy="${i*4}" r="${.8+i%2*.3}"/>`).join('')}</g>`:''}
      <g data-pilot-part="whisk" data-object="hand-whisk" transform="translate(278 -70)">${m?whisk:metalWhisk}</g>
      ${m&&tier!=='house'?`<g data-pilot-part="frother" data-object="powered-frother" transform="translate(278 -120)" opacity="0">
        <path d="M-9 -81Q-9 -88 0 -89Q9 -88 9 -81V-42Q9 -35 0 -35Q-9 -35 -9 -42Z" fill="url(#${n}_steelCurve)" stroke="#817568" stroke-width=".9"/>
        <path d="M-9 -79Q0 -75 9 -79V-60Q0 -56 -9 -60Z" fill="url(#${n}_rubber)" stroke="#615145" stroke-width=".65"/>
        <ellipse cy="-84" rx="8.5" ry="3.3" fill="url(#${n}_steelEdge)" stroke="#8e8171" stroke-width=".65"/>
        <circle cx="0" cy="-69" r="4.2" fill="#453b31" stroke="#c8baa6" stroke-width=".6"/>
        <circle data-pilot-part="frotherLamp" cy="-69" r="1.8" fill="#8c8c79"/>
        <path d="M-5 -54V-44" stroke="#fff3e1" stroke-width="1" stroke-linecap="round" opacity=".7"/>
        <rect x="-3.2" y="-38" width="6.4" height="6.5" rx="2" fill="url(#${n}_steelEdge)" stroke="#877969" stroke-width=".6"/>
        <path d="M0 -32V-1" stroke="#786d60" stroke-width="3.1" stroke-linecap="round"/><path d="M.65 -31V-2" stroke="#f6e8d0" stroke-width=".75" stroke-linecap="round"/>
        <g data-pilot-part="frotherCoil" transform="translate(0 0)"><ellipse cy="1" rx="9" ry="3.8" fill="none" stroke="#786c60" stroke-width="1.6"/>${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return `<ellipse cx="${F(Math.cos(a)*8)}" cy="${F(1+Math.sin(a)*3)}" rx="1.7" ry=".9" transform="rotate(${i*36} ${F(Math.cos(a)*8)} ${F(1+Math.sin(a)*3)})" fill="none" stroke="#ded0b8" stroke-width=".83"/>`;}).join('')}<path d="M-7 0Q0 -2 7 0" fill="none" stroke="#f4ead8" stroke-width=".65"/></g>
      </g>`:''}
      <g data-pilot-part="stream" opacity="0" fill="none" stroke-linecap="round"><path data-pilot-part="streamShade" d="M0 0" stroke="#433020" stroke-opacity=".35" stroke-width="5"/><path data-pilot-part="streamCore" d="M0 0" stroke="#eae1cf" stroke-width="3.8"/><path data-pilot-part="streamShine" d="M0 0" stroke="#fffbef" stroke-width="1.05" stroke-opacity=".76"/><ellipse data-pilot-part="impact" rx="8" ry="2.6" stroke="#fff2de" stroke-opacity=".7" stroke-width=".8"/></g>
      <g data-pilot-part="auxStream" opacity="0" fill="none"><path data-pilot-part="auxCore" d="M0 0" stroke="#75411f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.7 5.8"/><path data-pilot-part="auxShine" d="M0 0" stroke="#d6a875" stroke-width=".7" stroke-linecap="round"/></g>
      <g data-pilot-part="drain" opacity="0"><path data-pilot-part="drainCore" d="M0 0" stroke="#c2d9d4" stroke-width="3" stroke-linecap="round" fill="none"/><path data-pilot-part="drainShine" d="M0 0" stroke="#f0f6ed" stroke-width=".75" fill="none"/></g>
      <g data-pilot-part="steam" opacity="0" stroke="#fff9ed" fill="none" stroke-linecap="round" stroke-width="2"><path data-steam="0" d="M-12 0C-20 -10 -3 -18 -11 -28Q-16 -35 -9 -41"/><path data-steam="1" d="M0 0C-9 -10 9 -18 0 -28Q-6 -35 1 -41"/><path data-steam="2" d="M12 0C4 -10 20 -18 12 -28Q7 -35 13 -41"/></g>
      <ellipse data-pilot-part="surfaceRipple" opacity="0" rx="13" ry="3" fill="none" stroke="#e5e8ba" stroke-width="1.3"/>
    </svg>`;
  }
  // Pose tracks in seconds, not minutes of study time. Stage endpoints
  // preserve all prepared ingredients; each tool exits before the next cut.
  const HIDDEN={kx:-70,ky:179,ka:0,mx:-70,my:179,ma:0,sx:-60,sy:178,sa:0,wx:185,wy:248,wa:-88,wvis:0,fx:185,fy:248,fa:-82,fvis:0,tx:-70,ty:207,ta:0,tray:-170,machine:-220,lock:0,filter:-160,catchX:-180,flow:0,source:0,drain:0,rinse:0,tilt:0,shot:0,stir:0,powder:0,powderDrop:0,powderDropTravel:0,filterDrip:0,milkAmount:1,foam:0,swirl:0,steam:0,steamX:278,steamY:162,cupX:278,cupScale:1,landX:278,landY:0,ink:0,art:0,fill:0,tone:0};
  function createPlan(id,tier){
    const matcha=id===MATCHA,top=matcha?184:169,stages=[];
    let persisted={fill:0,tone:0,foam:0,art:0,powder:0,machine:-220,lock:0,milkAmount:1};
    function make(name,duration,start,fn,finish={}){
      const first={...HIDDEN,...persisted,landX:278,steamY:top-9,...start},tracks={};
      for(const [key,value] of Object.entries(first))tracks[key]=[[0,value]];
      function at(t,patch,ease='power2.inOut'){for(const [key,value] of Object.entries(patch)){if(!tracks[key])throw Error('Unknown pilot pose '+key);tracks[key].push([t,value,ease]);}}
      fn(at,first);
      for(const [key,value] of Object.entries(finish))persisted[key]=value;
      const holds={warm:[3.6,3.6],paste:[3.93,5.45],froth:[.88,3.53],dilute:[1.8,3.1],'oat-pour':[1.8,3.1],'steam-oat':[3.93,5.05],'whisk-oat':[3.93,5.05],extract:[1.38,2.53],steam:[1.10,3.9],pour:[1.8,3.1],art:[1.85,4.15],serve:[2.6,2.6]};
      stages.push({name,duration,first,tracks,hold:holds[name]||[duration,duration]});
    }
    function warm(){
      make('warm',6.35,{source:1,kx:102},at=>{
        at(.05,{kx:102,ky:179});at(1.08,{kx:205,ky:top-52,ka:12});
        at(1.58,{kx:211,ky:top-52,ka:43});
        at(1.58,{flow:0,rinse:0,steam:0});at(1.8,{flow:1,steam:.36,steamX:278});
        at(1.8,{rinse:0});at(2.73,{rinse:.51},'none');at(2.65,{flow:1});at(2.9,{flow:0});
        at(2.9,{kx:211,ky:top-52,ka:43});at(3.58,{kx:114,ky:179,ka:0});at(3.6,{kx:114});
        at(3.68,{catchX:-180,tilt:0});at(3.98,{catchX:0});at(4.02,{tilt:0,rinse:.51});at(4.35,{tilt:-17});
        at(4.35,{drain:0});at(4.55,{drain:1});at(5.18,{rinse:0},'none');
        at(5.08,{drain:1,tilt:-17});at(5.32,{drain:0});at(5.62,{tilt:0,kx:114,catchX:0});
        at(6.14,{kx:-70,catchX:-180,steam:.26});at(6.35,{steam:.26});
      });
    }
    function strokes(at,keyX,keyY,keyA,x,y,start,end,n=9){
      at(start,{[keyX]:x,[keyY]:y,[keyA]:0});
      for(let i=1;i<=n;i++){

        const t=lerp(start,end,i/n),sign=i%2?1:-1,amp=matcha?5.2:3.6;
        at(t,{[keyX]:x+sign*amp,[keyY]:y+(i%3-1)*1.7,[keyA]:sign*7.5},'sine.inOut');
      }
      at(end+.18,{[keyX]:x,[keyY]:y,[keyA]:0});
    }
    function matchaPaste(){
      make('paste',6.45,{source:1},at=>{
        at(.38,{tray:0,tx:111,ty:207});at(1.08,{tx:263,ty:top-23,ta:8});at(1.26,{tx:263,ty:top-23,ta:24,powder:0});
        at(1.26,{powderDrop:0,powderDropTravel:0});at(1.43,{powderDrop:1,powderDropTravel:.32});at(1.73,{powder:1,powderDrop:0,powderDropTravel:1,tx:263,ty:top-23,ta:24,tray:0});
        at(2.19,{tx:111,ty:207,ta:0});at(2.48,{tx:-70,tray:-170});
        at(1.76,{kx:-70});at(2.12,{kx:102,ky:179,ka:0});at(2.65,{kx:211,ky:top-52,ka:42});
        at(2.65,{flow:0});at(2.82,{flow:.72,fill:0,tone:0});at(3.19,{fill:.17,tone:.12,powder:.15},'none');at(3.28,{flow:0,kx:211,ky:top-52,ka:42});
        at(3.82,{kx:102,ky:179,ka:0});at(4.17,{kx:-70});
        at(3.17,{wx:224,wy:228,wa:-74,wvis:0,stir:0});at(3.53,{wvis:1});at(3.93,{wx:278,wy:top+5,stir:1,wa:0});strokes(at,'wx','wy','wa',278,top+5,3.93,5.45,10);
        at(4.85,{powder:0,tone:.26});at(5.45,{stir:1});at(5.72,{stir:.3});at(6.11,{wx:224,wy:228,wa:-74,stir:0});at(6.42,{wvis:0});
      },{fill:.17,tone:.26,powder:0});
    }
    function waterOrMilk(name,target,tone,milk=false){
      const source=milk?2:1,x=milk?'mx':'kx',y=milk?'my':'ky',ang=milk?'ma':'ka',oldFill=persisted.fill,oldTone=persisted.tone,oldFoam=persisted.foam;
      make(name,5.15,{source,milkAmount:1},at=>{
        at(.40,{[x]:105,[y]:179,[ang]:0});at(1.12,{[x]:210,[y]:top-48,[ang]:13});
        at(1.55,{[x]:219,[y]:top-50,[ang]:milk?52:42});at(1.55,{flow:0});at(1.80,{flow:1});
        at(1.80,{fill:oldFill,tone:oldTone,foam:oldFoam,milkAmount:1});at(3.2,{fill:target,tone,foam:milk?(matcha?.56:.27):oldFoam,milkAmount:milk?(matcha?.08:.24):1},'none');
        at(3.1,{flow:1});at(3.36,{flow:0,[x]:219,[y]:top-50,[ang]:milk?52:42});
        at(4.03,{[x]:116,[y]:179,[ang]:0});at(4.8,{[x]:-70,steam:.23});
      },{fill:target,tone,foam:milk?(matcha?.56:.27):oldFoam,milkAmount:milk?(matcha?.08:.24):persisted.milkAmount});
    }
    function aerate(){
      make('froth',4.9,{},at=>{
        at(.14,{fx:225,fy:228,fa:-74,fvis:0});at(.30,{fvis:1});at(.82,{fx:278,fy:top+4,fa:0});at(.9,{stir:1});
        strokes(at,'fx','fy','fa',278,top+4,.9,3.53,15);
        at(1.1,{fill:persisted.fill,foam:persisted.foam,tone:persisted.tone});
        at(3.36,{fill:.38,tone:.45,foam:.52});at(3.53,{stir:1});at(3.73,{stir:.35});
        at(4.25,{fx:225,fy:228,fa:-74,stir:0});at(4.75,{fvis:0});
      },{fill:.38,tone:.45,foam:.52});
    }
    function matchaMilk(steamWand){
      const name=steamWand?'steam-oat':'whisk-oat',source=2,oldFill=persisted.fill,oldTone=persisted.tone,oldFoam=persisted.foam;
      make(name,steamWand?6.8:8.2,{source,milkAmount:1},at=>{
        if(steamWand){
          at(.58,{machine:0,mx:110,my:177,ma:0,swirl:0,steam:0});at(.91,{swirl:.85,steam:0});at(1.12,{steam:.62,steamX:130,steamY:163});
          at(2.62,{swirl:1,machine:0,steam:.62});at(2.84,{steam:0});at(3.02,{machine:0,steam:0,swirl:0,mx:110,my:177,ma:0});
        }else {
          at(.52,{mx:108,my:179,ma:0,wx:108,wy:213,wa:-78,wvis:0});at(.69,{wvis:1});at(1.05,{wx:108,wy:164,wa:0,stir:1});
          strokes(at,'wx','wy','wa',108,164,1.05,2.55,10);
          at(2.55,{stir:1});at(3.03,{wx:108,wy:213,wa:-78,stir:0,mx:108,my:179,ma:0});at(3.23,{wvis:0});
        }
        at(3.73,{mx:214,my:top-47,ma:42});at(3.73,{flow:0});at(3.93,{flow:.95,fill:oldFill,tone:oldTone,foam:oldFoam,milkAmount:1});
        at(5.15,{fill:.93,tone:.83,foam:.58,milkAmount:steamWand?.24:.08},'none');at(5.05,{flow:.95});at(5.32,{flow:0,mx:214,my:top-47,ma:42});
        at(5.94,{mx:115,my:179,ma:0});at(6.6,{mx:-70});
        if(!steamWand){
          at(5.42,{wx:224,wy:228,wa:-74,wvis:0});at(5.7,{wvis:1});at(6.1,{wx:278,wy:top+3,wa:0,stir:.65});
          strokes(at,'wx','wy','wa',278,top+3,6.1,7.22,7);at(7.22,{stir:.65});
          at(7.83,{wx:224,wy:228,wa:-74,stir:0,foam:.68});at(8.14,{wvis:0});
        }
        at(steamWand?6.8:8.2,{steam:.22,steamX:278,steamY:top-8});
      },{fill:.93,tone:.83,foam:steamWand?.58:.68,machine:steamWand?0:-220,milkAmount:steamWand?.24:.08});
    }
    function extract(){
      const machine=tier!=='house';
      make('extract',7.0,{source:machine?5:1},at=>{
        if(machine){
          at(.62,{machine:0,sx:112,sy:175,sa:0,lock:0});at(.89,{flow:0,lock:1});at(1.08,{flow:1,landX:112,ink:1,shot:0});
          at(2.77,{shot:1},'none');at(2.7,{flow:1});at(2.97,{flow:0,machine:0,lock:1});at(3.35,{machine:0});
          at(3.18,{sx:112,sy:175,sa:0});at(3.93,{sx:230,sy:top-42,sa:18});
        }else{
          at(.62,{filter:0,sx:111,sy:178,sa:0,kx:76,ky:179,ka:0});at(1.19,{kx:62,ky:87,ka:34,landX:111,landY:-55});
          at(1.19,{flow:0,filterDrip:0});at(1.38,{flow:.8,filterDrip:.85,shot:0});at(2.61,{shot:1},'none');
          at(2.53,{flow:.8,filterDrip:.85});at(2.84,{flow:0,filterDrip:0,kx:62,ky:87,ka:34,filter:0});
          at(3.44,{kx:76,ky:179,ka:0,filter:-160});at(3.84,{kx:-70});
          at(3.16,{sx:111,sy:178,sa:0});at(3.93,{sx:230,sy:top-42,sa:18});
        }
        at(3.96,{source:3,ink:1,landX:278,landY:0},'none');at(4.26,{sx:240,sa:49,flow:0});
        at(4.38,{flow:1,fill:0,shot:1});at(5.72,{fill:.31,tone:.13,shot:0},'none');
        at(5.63,{flow:1});at(5.88,{flow:0,sx:240,sy:top-42,sa:49});at(6.48,{sx:112,sy:178,sa:0});
        at(6.98,{sx:-60,steam:.22});
      },{fill:.31,tone:.13,machine:machine?0:-220,lock:machine?1:0});
    }
    function steamMilk(){
      const wand=tier==='mastercraft';
      make('steam',5.8,{milkAmount:1},at=>{
        at(.58,{mx:110,my:177,ma:0,machine:tier!=='house'?0:-220});
        if(wand){
          at(.58,{swirl:0,steam:0});at(.92,{swirl:.84,steam:0});at(1.10,{steam:.65,steamX:130,steamY:163});at(3.8,{swirl:1,machine:0,steam:.65});
          at(4.06,{steam:0});at(4.30,{steam:0,swirl:.12,machine:0});
        }else{
          at(.52,{wx:110,wy:213,wa:-78,wvis:0});at(.68,{wvis:1});at(1.10,{wx:110,wy:162,wa:0,stir:1,swirl:.8});
          strokes(at,'wx','wy','wa',110,162,1.10,3.9,17);at(3.9,{stir:1});
          at(4.55,{wx:110,wy:213,wa:-78,stir:0,swirl:.25});at(4.82,{wvis:0});
        }
        at(4.45,{machine:tier!=='house'?0:-220,steam:0,mx:110,my:177,ma:0});at(5.38,{mx:-70,swirl:0});
      },{milkAmount:1});
    }
    function art(){
      const leaves=matcha?4:tier==='mastercraft'?6:tier==='signature'?2:1;
      make('art',matcha?7.0:6.1,{source:2,milkAmount:persisted.milkAmount},at=>{
        at(.55,{mx:112,my:179});at(1.16,{mx:222,my:top-45,ma:26});at(1.63,{mx:241,my:top-29,ma:49,landX:278});
        at(1.63,{flow:0});at(1.84,{flow:.7});at(1.84,{art:0,fill:persisted.fill,milkAmount:persisted.milkAmount});
        for(let i=0;i<=leaves*2;i++){
          const q=i/(leaves*2),t=lerp(1.85,4.15,q),wave=i%2?1:-1;
          at(t,{mx:241+wave*(matcha?3:5)*(1-q),my:top-29-6*q,ma:49-q*7,landX:278+wave*(matcha?4:8)*(1-q),landY:-q*2,art:q*.84,fill:lerp(persisted.fill,.99,q),milkAmount:lerp(persisted.milkAmount,.07,q)},'sine.inOut');
        }
        at(4.15,{flow:.65,art:.84});at(4.52,{art:1,landX:278,landY:4,mx:242,my:top-23,ma:44,milkAmount:.03});at(4.62,{flow:0,mx:242,my:top-23,ma:44});
        at(5.36,{mx:119,my:179,ma:0});at(6.0,{mx:-70,steam:.22});
        if(matcha){at(6.0,{machine:persisted.machine});at(7.0,{cupX:222,cupScale:1.17,fill:1,steam:.28,steamX:222,machine:-220});}
      },{fill:matcha?1:.99,art:1,milkAmount:.03,machine:matcha?-220:persisted.machine});
    }
    function serve(){
      make('serve',2.6,{steam:.23},at=>{
        at(.22,{cupX:278,cupScale:1,machine:persisted.machine});at(1.82,{cupX:222,cupScale:1.17,fill:1,machine:-220});at(2.6,{steam:.36,steamX:222,steamY:top-14});
      },{fill:1});
    }
    if(matcha){
      warm();matchaPaste();
      if(tier==='house'){waterOrMilk('dilute',.62,.56);matchaMilk(false);serve();}
      else if(tier==='signature'){aerate();waterOrMilk('oat-pour',.94,.8,true);serve();}
      else {aerate();matchaMilk(true);art();}
    }else {warm();extract();steamMilk();waterOrMilk('pour',.88,.91,true);art();serve();}
    return stages;
  }
  function compile(plan,lib){
    const state={...plan.first},timeline=lib.timeline({paused:true,defaults:{lazy:false}});
    // Explicit from/to tracks make both seeking and pause deterministic.
    for(const [key,frames] of Object.entries(plan.tracks)){
      frames.sort((a,b)=>a[0]-b[0]);
      for(let i=1;i<frames.length;i++){
        const [a,start]=frames[i-1],[b,end,ease]=frames[i];
        if(key==='source'||key==='ink'){timeline.set(state,{[key]:end,immediateRender:false},b);continue;}
        if(b-a<1e-6){timeline.set(state,{[key]:end,immediateRender:false},b);continue;}
        const gesture=/^(?:[kmswft][xya]|tilt|cupX|cupScale)$/.test(key);
        const curve=gesture&&(!ease||ease==='power2.inOut')?'sine.inOut':ease||'power2.inOut';
        timeline.fromTo(state,{[key]:start},{[key]:end,duration:b-a,ease:curve,immediateRender:false,lazy:false},a);
      }
    }
    // Guarantee intentional holds have the planned duration.
    const hold={x:0};timeline.to(hold,{x:1,duration:plan.duration,ease:'none',lazy:false},0);
    return {state,timeline,plan};
  }
  const step=(id,p,tier,owned,reduced)=>id===LATTE?LatteCraft.resolve(p,tier,reduced):DrinkCraft.resolve(id,p,tier,reduced,owned);
  function apply(root,parts,state,id,tier,phaseSeconds,reduced){
    const m=id===MATCHA,h=m?48:63,top=232-h,w=m?57:49,s=state;
    const set=(el,key,value)=>{if(!el)return;const v=String(typeof value==='number'?F(value):value);if(el.getAttribute(key)!==v)el.setAttribute(key,v);};
    const put=(name,key,v)=>set(parts[name],key,v);
    const tx=(name,x,y,a=0)=>put(name,'transform',pose(x,y,a));
    const sw=reduced?0:Math.sin(phaseSeconds*3.1)*clamp(s.flow)*.7,
      wristX=reduced?0:Math.sin(phaseSeconds*2.7+.4)*clamp(s.flow)*1.2,
      wiggle=reduced?0:Math.sin(phaseSeconds*18)*s.stir*2.2,
      wiggleY=reduced?0:Math.sin(phaseSeconds*18+.8)*s.stir*1.25;
    const activeSource=Math.round(s.source);
    const parked=(x,y,a,floor,restY)=>x<floor&&y>=restY-9&&Math.abs(a)<10?{x:floor,alpha:phase(x,-70,floor)}:{x,alpha:1};
    const kp=parked(s.kx,s.ky,s.ka,75,179),mp=parked(s.mx,s.my,s.ma,108,179),sp=parked(s.sx,s.sy,s.sa,111,178),tp=s.tx<111?{x:111,alpha:phase(s.tx,-70,111)}:{x:s.tx,alpha:1};
    const kx=kp.x+(activeSource===1?wristX:0),ka=s.ka+(activeSource===1?sw:0),
      mx=mp.x+(activeSource===2?wristX:0),ma=s.ma+(activeSource===2?sw:0),
      sx=sp.x+(activeSource===3?wristX:0),sa=s.sa+(activeSource===3?sw:0);
    tx('kettle',kx,s.ky,ka);put('kettle','opacity',kp.alpha);tx('milk',mx,s.my,ma);put('milk','opacity',mp.alpha);tx('shot',sx,s.sy,sa);put('shot','opacity',sp.alpha);
    tx('whisk',s.wx+(s.wvis>0?wiggle:0),s.wy+(s.wvis>0?wiggleY:0),s.wa+(s.wvis>0?wiggle*.7:0));put('whisk','opacity',s.wvis);
    tx('frother',s.fx+(s.fvis>0?wiggle*.54:0),s.fy+(s.fvis>0?wiggleY*.36:0),s.fa+(s.fvis>0?wiggle*.32:0));put('frother','opacity',s.fvis);tx('scoop',tp.x,s.ty,s.ta);put('scoop','opacity',tp.alpha);
    // Heavy equipment never physically slides around on the counter.
    const machineVis=phase(s.machine,-220,0),filterVis=phase(s.filter,-160,0),catchVis=phase(s.catchX,-180,0);
    tx('machine',0,0);put('machine','opacity',machineVis);tx('filter',0,0);put('filter','opacity',filterVis);
    tx('catch',0,0);put('catch','opacity',catchVis);tx('powderTray',0,0);put('powderTray','opacity',phase(s.tray,-170,0));
    // Equipment is a coherent stationary chassis; only its working parts
    // actuate, and only for the relevant earned recipe stage.
    const pump=parts.machine&&s.source===5?clamp(s.flow):0,wandLevel=parts.wandPivot?phase(s.swirl,0,.8):0,
      rawPressure=clamp(Math.max(pump,wandLevel*.73)),pressure=rawPressure<.005?0:rawPressure,wandAngle=-32*(1-wandLevel),wandTip=point(165,99,wandAngle,-35,64);
    if(parts.machine){
      const gcx=m?68:57,needle=-60+146*pressure+(reduced?0:Math.sin(phaseSeconds*8)*1.1*pressure);
      put('gaugeNeedle','transform',`rotate(${F(needle)} ${gcx} 82)`);put('gaugeNeedle','data-pressure',pressure);
      put('machineLamp','fill',color('#8c806e','#f0c585',pressure));
      put('pumpDisplay','opacity',.45+pressure*.44);put('pumpDisplay','stroke-dashoffset',pressure>0&&!reduced?-phaseSeconds*8%7:0);
      put('portafilterHandle','transform',`rotate(${F(-23*(1-s.lock))} 95 115)`);
      put('steamKnob','transform',`rotate(${F(46*wandLevel)} 162 82)`);
      put('pumpKnob','transform',`rotate(${F(35*pump)} 162 82)`);
      put('wandPivot','transform',`rotate(${F(wandAngle)} 165 99)`);put('wandPivot','data-tip-x',wandTip[0]);put('wandPivot','data-tip-y',wandTip[1]);
    }
    if(filterVis>0){const bloom=clamp(Math.max(s.filterDrip,s.shot*.9));put('filterBloom','opacity',bloom*.86);put('filterBloom','rx',9+12*bloom);put('filterBloom','ry',2.5+1.8*bloom);}
    if(catchVis>0)put('catchWater','opacity',phase(.51-s.rinse,0,.51)*.78);
    for(const [name,x,y,rest,alpha] of [['kettleShadow',kx,s.ky,179,kp.alpha],['milkShadow',mx,s.my,179,mp.alpha],['shotShadow',sx,s.sy,178,sp.alpha]]){
      put(name,'cx',x+3);put(name,'cy',name==='shotShadow'&&machineVis>.9&&Math.abs(x-112)<22?219:226);put(name,'opacity',alpha*clamp(1-(rest-y)/90,.17,.66));
    }
    put('cup','transform',`translate(${F(s.cupX)} ${F(232-h*s.cupScale)}) scale(${F(s.cupScale)})`);
    put('cupBody','transform',`rotate(${F(s.tilt)} 0 ${h})`);
    const liquid=clamp(Math.max(s.fill,s.rinse)),liqY=h*(1-liquid*.94),solid=s.rinse>0;
    const ink=solid?'#b7cdc8':m?color('#41622f','#9dbb68',s.tone):color('#42220f','#b37b42',s.tone);
    put('liquid','y',liqY);put('liquid','height',h+10-liqY);put('liquid','fill',ink);put('liquid','opacity',liquid>0?solid?.45:.96:0);
    put('shade','opacity',solid?.22:liquid>0?.86:0);
    const rx=lerp(w*.57,w*.92,liquid),ry=lerp(7,m?15:14,liquid);
    put('surface','cy',liqY);put('surface','rx',rx);put('surface','ry',ry);put('surface','fill',color(ink,'#efdfb6',.16));put('surface','opacity',liquid>.001?solid?.42:.95:0);
    put('foamCap','y',Math.max(0,liqY-2));put('foamCap','height',h*.11*s.foam);put('foamCap','opacity',m?0:s.foam*.74);
    const surfTop=m?lerp(12,1,liquid):Math.min(13,liqY);
    tx('top',0,surfTop);put('top','opacity',liquid>0?(m?1:clamp(phase(liquid,.64,.94))):0);
    put('topColor','rx',rx);put('topColor','ry',ry);put('topColor','fill',color(ink,'#f4e5c8',.18));
    put('foamTop','fill',m?'#ccdfa0':`url(#${hash(root.getAttribute('data-pilot-ns')||'live')}_foam)`);
    put('foamTop','opacity',m?s.foam*.42:s.foam*.63);
    const cupStir=(s.wvis>.15&&Math.abs(s.wx-s.cupX)<30)||(s.fvis>.15&&Math.abs(s.fx-s.cupX)<30);
    const milkStir=s.wvis>.15&&Math.abs(s.wx-s.mx)<30&&Math.abs(s.wy-(s.my-15))<22;
    put('bubbles','opacity',clamp(s.foam*.8+(cupStir?s.stir*.25:0)));put('powderPile','opacity',s.powder);
    put('scoopPowder','opacity',1-s.powder);put('powderDrop','opacity',s.powderDrop);
    if(s.powderDrop>0){const tip=point(tp.x,s.ty,s.ta,8,-2),f=clamp(s.powderDropTravel);tx('powderDrop',lerp(tip[0],s.cupX,f*f),lerp(tip[1],top+5,f*f));}
    const sl=s.shot,shotY=42*(1-sl*.94);
    put('shotLiquid','d',`M-18 ${F(shotY)}H18L17 42Q0 47 -17 42Z`);put('shotLiquid','opacity',sl>0?.96:0);
    put('shotCrema','cy',shotY);put('shotCrema','rx',lerp(14.5,19,sl));put('shotCrema','ry',lerp(3.5,5.1,sl));put('shotCrema','opacity',clamp(sl*5)*.94);
    const milkAmount=clamp(s.milkAmount),milkY=lerp(-8,-16,milkAmount);
    if(mp.alpha>0){put('milkSurface','cy',milkY);put('milkSurface','rx',lerp(17,27,milkAmount));put('milkSurface','ry',lerp(4,7.2,milkAmount));put('milkSurface','opacity',clamp(milkAmount*4));}
    put('milkSwirl','opacity',s.swirl);if(s.swirl>0)put('milkSwirl','transform',`translate(0 ${F(milkY+16)}) rotate(${F(reduced?0:Math.sin(phaseSeconds*3.4)*8)} 0 -16)`);
    const whisking=(cupStir||milkStir)&&s.wvis>.15?clamp(s.stir):0,ferrule=m?-35:-23;
    const flex=reduced?0:Math.sin(phaseSeconds*18+.5)*whisking;
    put('whiskTines','transform',`translate(0 ${ferrule}) scale(${F(1+flex*(m?.075:.035))} ${F(1-flex*.026)}) translate(0 ${-ferrule})`);
    put('whiskClip','height',94-9*whisking);
    const frothing=s.fvis>.15&&cupStir?clamp(s.stir):0;
    if(parts.frotherCoil){put('frotherCoil','transform',`translate(0 1) scale(${F(reduced?1:1-.19*frothing*(.5+.5*Math.sin(phaseSeconds*23)))},${F(1-.18*frothing)}) rotate(${F(reduced?0:Math.sin(phaseSeconds*23)*5*frothing)}) translate(0 -1)`);put('frotherLamp','fill',color('#8c8c79','#9bce89',frothing));}
    const [cx,cy]=[s.cupX,232-h*s.cupScale],surfaceY=cy+(m?surfTop:liqY)*s.cupScale;
    const src=Math.round(s.source),source=src===1?point(kx,s.ky,ka,47,-23):src===2?point(mx,s.my,ma,43,-26):src===3?point(sx,s.sy,sa,22,-3):[106,129];
    let target=[s.landX,surfaceY+s.landY];
    if(src===5)target=[108,s.sy+42*(1-s.shot*.94)];
    else if(src===1&&s.landY<0)target=[111,114];
    const width=src===2?3.5:src===3?3.15:src===5?2.4:3.4;
    const active=clamp(s.flow);put('stream','opacity',active);put('stream','data-source',['none','kettle','milk','shot','unused','espresso'][src]||'none');
    // Hidden highlights used to update their decorative dash offsets even
    // while no liquid was flowing. Apply their geometry only when visible;
    // every visible frame still uses the identical connected source math.
    if(active>0){
      const d=`M${F(source[0])} ${F(source[1])}Q${F(lerp(source[0],target[0],.38))} ${F(lerp(source[1],target[1],.27))} ${F(target[0])} ${F(target[1])}`;
      put('streamShade','d',d);put('streamShade','stroke-width',width+1.6);put('streamCore','d',d);
      put('streamCore','stroke',src===3||src===5||s.ink>.55?'#6b3a1f':src===1?'#c1d4d0':'#f6e9d0');put('streamCore','stroke-width',width);
      put('streamShine','d',d);put('streamShine','stroke-dasharray',src===5?'3 7':'7 18');put('streamShine','stroke-dashoffset',reduced?0:-phaseSeconds*45%25);
      put('impact','cx',target[0]);put('impact','cy',target[1]);put('impact','rx',reduced?6:5.5+Math.sin(phaseSeconds*7)*1.6);put('impact','opacity',active*.82);
    }
    const aux=src===5?active:s.filterDrip;
    put('auxStream','opacity',aux);
    if(aux>0){
      const auxX=src===5?118:111,auxY=src===5?129:151,auxTargetX=src===5?116:111,auxTargetY=s.sy+42*(1-s.shot*.94);
      const auxD=`M${F(auxX)} ${F(auxY)} Q${F(lerp(auxX,auxTargetX,.5))} ${F(lerp(auxY,auxTargetY,.40))} ${F(auxTargetX)} ${F(auxTargetY)}`;
      put('auxCore','d',auxD);put('auxCore','stroke-dashoffset',reduced?0:-phaseSeconds*35%8.5);put('auxShine','d',auxD);
    }
    put('drain','opacity',s.drain);
    if(s.drain>0){
      const drainPoint=point(cx,cy+h*s.cupScale,s.tilt,-w*s.cupScale,-h*s.cupScale);
      const drain=`M${F(drainPoint[0])} ${F(drainPoint[1])}Q${F(lerp(drainPoint[0],192,.45))} ${F(lerp(drainPoint[1],229,.36))} 192 229`;
      put('drainCore','d',drain);put('drainShine','d',drain);
    }
    const wandSteam=wandLevel>.80&&machineVis>.95&&Math.abs(mx-110)<15&&Math.abs(s.my-177)<10,steamX=wandSteam?wandTip[0]:s.cupX!==278?s.cupX:s.steamX,steamY=wandSteam?wandTip[1]:s.steamY;tx('steam',steamX,steamY);put('steam','opacity',s.steam);
    if(s.steam>0)for(let i=0;i<parts.steamPaths.length;i++){
      const f=reduced?.35:(phaseSeconds/2.6+i*.29)%1;
      set(parts.steamPaths[i],'opacity',Math.sin(Math.PI*f)*.74);
      set(parts.steamPaths[i],'transform',`translate(${F(Math.sin(f*Math.PI*2+i)*2.8)} ${F(-f*9)})`);
    }
    const cupFlow=src!==5&&!(src===1&&s.landY<0),ripple=clamp((cupStir||milkStir?s.stir*.72:0)+(cupFlow?active*.22:0)+s.rinse*.46);
    const rippleAt=milkStir?point(mx,s.my,ma,0,milkY):[cx,surfaceY];
    put('surfaceRipple','opacity',ripple);
    if(ripple>0){put('surfaceRipple','cx',rippleAt[0]);put('surfaceRipple','cy',rippleAt[1]);put('surfaceRipple','rx',reduced?13:12+Math.sin(phaseSeconds*7)*5);}
    for(let i=0;i<parts.artLeaves.length;i++){
      const a=phase(s.art,i*.84/parts.artLeaves.length,(i+1)*.84/parts.artLeaves.length);
      set(parts.artLeaves[i],'opacity',a);
    }
    put('artStem','opacity',phase(s.art,.84,1));put('artStem','stroke-dashoffset',30*(1-phase(s.art,.84,1)));
  }
  function createPainter(scene,paint,namespace='live'){
    const lib=library();let root=null,key='',stageIndex=-1,startTime=0,startOffset=0,lastPhase=-1,lastPct=-1,lastDuration=0,timelines=[],parts=null;
    const stats={mounts:0,frames:0,stageTransitions:0,geometry:0,motion:0};
    function destroy(){for(const x of timelines)x.timeline.kill();timelines=[];root=null;parts=null;key='';stageIndex=-1;lastPhase=-1;lastPct=-1;lib?.ticker.sleep();}
    function draw(id,pct,tier,opts={}){
      if(!lib||!supports(id))return false;
      const owned=opts.ownedEquipment||[],reduced=!!opts.reducedMotion;
      const resolved=step(id,pct,tier,owned,reduced),p=resolved.p,effective=resolved.tier;
      const nextKey=[id,effective,namespace].join(':');
      if(nextKey!==key||root!==scene.firstElementChild||!parts){
        destroy();
        paint(scene,markup(id,effective,namespace));root=scene.firstElementChild;if(!root||typeof root.querySelectorAll!=='function')return false;
        root.setAttribute('data-pilot-ns',namespace);
        parts=Object.fromEntries([...root.querySelectorAll('[data-pilot-part]')].map(el=>[el.getAttribute('data-pilot-part'),el]));
        parts.artLeaves=[...root.querySelectorAll('[data-art-leaf]')];parts.steamPaths=[...root.querySelectorAll('[data-steam]')];
        timelines=createPlan(id,effective).map(plan=>compile(plan,lib));
        // Prime every timeline at its initial position before sleeping GSAP's
        // ticker. The app's RAF is the sole ongoing clock.
        for(const t of timelines){t.timeline.render(t.plan.duration,true,true);t.timeline.render(0,true,true);}
        lib.ticker.sleep();key=nextKey;stats.mounts++;stats.geometry++;
      }
      const phaseSeconds=Math.max(0,Number(opts.phaseSeconds)||0),entry=timelines[Math.min(resolved.index,timelines.length-1)];
      const supplied=Number(opts.durationSeconds),bounds=id===LATTE?LatteCraft.STAGES[resolved.index]:resolved;
      const fractionOfSession=(bounds.end-bounds.start)/100;
      // Timer supplies active brew interval length in production. Preview and
      // fallback can provide a duration or infer it from the active clock.
      const duration=Number.isFinite(supplied)&&supplied>0?supplied:lastDuration||((p>0&&phaseSeconds>.1)?Math.max(15,phaseSeconds*100/p):45);
      const stageLength=Math.max(.15,duration*fractionOfSession);
      if(stageIndex!==resolved.index||phaseSeconds<lastPhase||p<lastPct||Math.abs(duration-lastDuration)>.001){
        stageIndex=resolved.index;startTime=phaseSeconds;startOffset=resolved.fraction*stageLength;stats.stageTransitions++;
      }
      lastDuration=duration;
      // The natural approach and release keep their duration even during a
      // long focus interval. Between them is a deliberate, connected working
      // hold: an actual water-filled warm bowl, dripping brew, steady pour,
      // whisking or art. No complete action/deposit loops. Short intervals
      // compress the same timeline as needed.
      let elapsed=clamp(startOffset+phaseSeconds-startTime,0,stageLength);
      // If a session was restored/hidden or externally seeks, re-anchor once.
      const authoritative=resolved.fraction*stageLength;
      if(!(p===0&&opts.activeAtZero)&&Math.abs(authoritative-elapsed)>1.25){startTime=phaseSeconds;startOffset=authoritative;elapsed=authoritative;}
      const full=entry.plan.duration,[holdStart,holdEnd]=entry.plan.hold;
      const release=full-holdEnd;
      let t;
      if(p===0&&(!opts.activeAtZero||reduced))t=0;else if(resolved.done||reduced)t=full;
      else if(stageLength<=full+.01)t=full*elapsed/stageLength;
      else if(elapsed<=holdStart)t=elapsed;
      else if(elapsed>=stageLength-release)t=holdEnd+elapsed-(stageLength-release);
      else t=lerp(holdStart,holdEnd,phase(elapsed,holdStart,stageLength-release));
      t=clamp(t,0,full);
      entry.timeline.render(t,true,false);
      // Pinned GSAP may initialize a startAt tween late on some seek paths.
      // Cancel its global ticker immediately; never leave a pending frame.
      lib.ticker.sleep();
      apply(root,parts,entry.state,id,effective,resolved.done||reduced?0:phaseSeconds,reduced||resolved.done);
      const rootPut=(key,value)=>{const text=String(value);if(root.getAttribute(key)!==text)root.setAttribute(key,text);};
      rootPut('data-progress',F(p));rootPut('data-stage',resolved.stage);rootPut('data-action',resolved.action||resolved.stage);
      rootPut('data-reduced-motion',reduced);rootPut('data-pilot-stage-time',F(t));
      rootPut('data-pilot-stage-duration',entry.plan.duration);
      rootPut('data-pilot-fill',F(entry.state.fill));rootPut('data-pilot-rinse',F(entry.state.rinse));
      lastPhase=phaseSeconds;lastPct=p;stats.frames++;stats.motion++;
      return true;
    }
    return {draw,destroy,stats};
  }
  return Object.freeze({supports,available,createPainter,version:VERSION});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GsapCraft;
