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
        ${matcha?`<path d="M-57 0Q0 31 57 0Q49 38 18 48Q0 52 -18 48Q-49 38 -57 0Z" fill="url(#${n}_ceramic)" stroke="#636c57" stroke-width=".9"/><path d="M-50 7Q0 29 50 7" stroke="#d3d5ba" stroke-opacity=".7" stroke-width="1" fill="none"/>${Array.from({length:12},(_,i)=>`<circle cx="${(i-5.5)*8}" cy="${F(27+(i%3)*3-Math.abs(i-5.5)*2)}" r=".55" fill="#334130" opacity=".30"/>`).join('')}`:`<path d="${body}" fill="url(#${n}_glass)" stroke="#a89480" stroke-opacity=".63" fill-opacity=".58"/><path d="M-38 5Q-35 31 -27 50" stroke="#fff7e9" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M40 7Q38 31 28 48" stroke="#fff8e9" stroke-opacity=".37" stroke-width="1" fill="none"/><path d="M-37 51Q0 69 37 51L30 63H-30Z" fill="#e3d3bd" opacity=".26"/>`}
        <g data-pilot-part="top" opacity="0" transform="translate(0 9)"><ellipse data-pilot-part="topColor" rx="${w*.63}" ry="9" fill="#6c8f4a"/><ellipse data-pilot-part="foamTop" rx="${w*.86}" ry="13" opacity="0" fill="url(#${n}_foam)"/><g data-pilot-part="bubbles" opacity="0">${Array.from({length:13},(_,i)=>{const angle=i*2.4,xx=Math.cos(angle)*(12+i%4*7),yy=Math.sin(angle)*(3+i%3*3);return `<circle cx="${F(xx)}" cy="${F(yy)}" r="${.5+i%3*.35}" fill="#fff2d8" fill-opacity=".48" stroke="#5b522f" stroke-opacity=".35" stroke-width=".35"/>`;}).join('')}</g><g clip-path="url(#${n}_art)" data-pilot-part="art">${art}<path data-pilot-part="artStem" d="M0 -13Q-2 0 0 14" fill="none" stroke="${matcha?'#d8e6a9':'#fff3da'}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="30" stroke-dashoffset="30" opacity="0"/></g></g>
        <ellipse rx="${w}" ry="${matcha?18:16}" fill="none" stroke="url(#${n}_rim)" stroke-width="1.5"/>
        <path d="M-${w} 0A${w} ${matcha?18:16} 0 0 0 ${w} 0" fill="none" stroke="#fff4de" stroke-width=".9" opacity=".62"/>
        <g data-pilot-part="powderPile" opacity="0"><ellipse cy="10" rx="16" ry="5" fill="#718e37"/>${Array.from({length:10},(_,i)=>`<circle cx="${F(Math.cos(i*2.4)*(4+i))}" cy="${F(9+Math.sin(i*2.4)*3)}" r=".8" fill="#b2bc6b"/>`).join('')}</g>
      </g></g>`;
  };
  function machineMarkup(n,matcha,tier){
    if(matcha&&tier!=='mastercraft'||!matcha&&tier==='house')return '';
    const espresso=!matcha,wand=tier==='mastercraft';
    return `<g data-pilot-part="machine" data-object="${espresso?'espresso-machine':'steam-unit'}" transform="translate(-220 0)">
      <ellipse cx="109" cy="226" rx="89" ry="9" fill="url(#${n}_contact)"/>
      <rect x="28" y="61" rx="11" width="162" height="149" fill="url(#${n}_metal)" stroke="#907c67" stroke-width="1.2"/>
      <rect x="39" y="102" width="139" height="96" rx="5" fill="#685747" stroke="#b5a08a"/>
      <path d="M45 110H171M45 127H171M45 145H171M45 162H171M45 179H171" stroke="#e3c7aa" stroke-opacity=".16"/>
      <rect x="28" y="61" width="162" height="43" rx="11" fill="url(#${n}_metal)" stroke="#a89177"/>
      <circle cx="56" cy="82" r="12" fill="#e8dbc8" stroke="#75634e"/><path d="M56 83l4-7" stroke="#80604b" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="83" y="72" width="48" height="19" rx="3" fill="#4c4036"/><path d="M90 82h34" stroke="#d9b581" stroke-width="1.6" opacity=".8"/>
      <circle cx="162" cy="82" r="7" fill="#5e5145" stroke="#c9b39b"/><circle data-pilot-part="machineLamp" cx="162" cy="82" r="3.4" fill="#af9d81"/>
      ${espresso?`<ellipse cx="111" cy="113" rx="27" ry="6" fill="#513f32" stroke="#a89479"/><path d="M87 113L57 128" stroke="#5d4938" stroke-width="9" stroke-linecap="round"/><path d="M106 118v10m12-10v10" stroke="#aca097" stroke-width="4" stroke-linecap="round"/>`:''}
      ${wand?`<path d="M165 99Q181 111 153 134L130 157" stroke="#8e7f6e" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M165 99Q181 111 153 134L130 157" stroke="#f6edde" stroke-width="1.5" fill="none"/>`:''}
      <rect x="23" y="208" width="172" height="13" rx="4" fill="url(#${n}_metal)" stroke="#917b67"/><path d="M33 212h151" stroke="#b7aa98"/>${Array.from({length:11},(_,i)=>`<path d="M${39+i*13} 211v7" stroke="#6c6258" stroke-width=".9"/>`).join('')}
      </g>`;
  }
  const pot=(n,type)=>type==='kettle'?`<path d="M-30 -19Q-43 11 -31 39Q0 49 31 39Q43 11 30 -19Z" fill="url(#${n}_metal)" stroke="#817361" stroke-width="1.1"/><ellipse cy="-19" rx="31" ry="8" fill="url(#${n}_darkMetal)" stroke="#fff7e7"/><ellipse cy="-19" rx="25" ry="5.5" fill="#b9d0ca"/><path d="M29 -10Q39 -17 47 -23L44 -8 34 7Z" fill="url(#${n}_metal)" stroke="#897561"/><path d="M-30 -7Q-60 -18 -56 12Q-52 25 -31 25" stroke="#594233" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-26 -1Q-28 20 -21 33" stroke="#fff7e8" stroke-opacity=".77" stroke-width="2.2" fill="none" stroke-linecap="round"/>`:
    `<path d="M-34 -16L31 -16L43 -26L40 -4L32 9L29 39Q0 49 -29 39Z" fill="url(#${n}_metal)" stroke="#8a7966" stroke-width="1.1"/><ellipse cy="-15" rx="31" ry="9" fill="#817569" stroke="#fff5e8"/>
      <ellipse data-pilot-part="milkSurface" cy="-15" rx="26" ry="6.5" fill="url(#${n}_foam)"/><g data-pilot-part="milkSwirl" opacity="0"><path d="M-20 -15Q0 -24 19 -15Q5 -6 -10 -16Q0 -20 7 -15" fill="none" stroke="#ae967e" stroke-width="1.4"/></g>
      <path d="M-32 -7Q-62 -17 -54 17Q-48 28 -30 24" stroke="#635347" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-24 -1Q-25 18 -19 33" stroke="#fffaf0" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/>`;
  function markup(id,tier,namespace){
    const n=hash(namespace),m=id===MATCHA;
    const whisk=`<path d="M0 -70L0 -38" stroke="#98672f" stroke-width="12" stroke-linecap="round"/><path d="M-6 -49h12" stroke="#dfbd86" stroke-width="2.4"/><path d="M-5 -38Q-25 -22 -15 2M-3 -38Q-17 -21 -7 4M0 -38V5M3 -38Q17 -21 7 4M5 -38Q25 -22 15 2" stroke="#b88a49" stroke-width="2.1" fill="none" stroke-linecap="round"/><path d="M-8 -35Q0 -28 8 -35" stroke="#6e502d" stroke-width="1.4" fill="none"/>`;
    const metalWhisk=`<path d="M0 -64v36" stroke="#775638" stroke-width="8" stroke-linecap="round"/><path d="M0 -28v10" stroke="#9d9083" stroke-width="3"/><path d="M0 -19C-24 -4 -13 9 0 9C13 9 24 -4 0 -19M0 -19C-11 -4 -8 9 0 9C8 9 11 -4 0 -19" stroke="#8e8375" stroke-width="1.8" fill="none"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" width="420" height="280" role="img" aria-labelledby="${n}_title ${n}_desc" data-live-engine="gsap-${VERSION}" data-drink-id="${id}" ${m?'data-drink-craft="true" data-rarity="base"':'data-latte-craft="true"'} data-tier="${tier}" data-progress="0" data-reduced-motion="false"><title id="${n}_title">${m?'Matcha':'Latte'}</title><desc id="${n}_desc">A barista prepares your drink.</desc>${defs(n,m)}
      <rect data-brew-room="true" x="1" y="1" width="418" height="278" rx="15" fill="url(#${n}_wall)"/>
      <path data-brew-counter="true" d="M1 190H419V264Q419 279 405 279H15Q1 279 1 264Z" fill="url(#${n}_wood)"/>
      <path data-brew-counter="true" d="M8 249Q213 240 411 252M30 270Q212 252 380 270" stroke="#9e7652" stroke-width=".8" fill="none" opacity=".25"/>
      ${machineMarkup(n,m,tier)}
      <g data-pilot-part="filter" transform="translate(-140 0)"><ellipse cx="111" cy="228" rx="47" ry="8" fill="url(#${n}_contact)"/><path d="M69 220h85M76 218V98H147" stroke="#79634e" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M80 114h61l-22 37H102Z" fill="url(#${n}_ceramic)" stroke="#887659"/><ellipse cx="111" cy="114" rx="30" ry="8" fill="#67452b" stroke="#ead5b8"/><ellipse cx="111" cy="113" rx="18" ry="4.4" fill="#473022"/></g>
      <g data-pilot-part="catch" transform="translate(-180 0)"><ellipse cx="192" cy="233" rx="43" ry="9" fill="url(#${n}_contact)"/><ellipse cx="192" cy="230" rx="36" ry="8" fill="url(#${n}_metal)" stroke="#8c7c6a"/><ellipse cx="192" cy="229" rx="29" ry="5.5" fill="#afa08e"/></g>
      ${shadow(n,'kettleShadow',49,8)}<g data-pilot-part="kettle" data-object="rinse-kettle" transform="translate(-70 177)">${pot(n,'kettle')}</g>
      ${shadow(n,'shotShadow',31,5)}<g data-pilot-part="shot" data-object="shot-glass" transform="translate(-60 178)"><path d="M-22 -3L-18 42Q0 49 18 42L22 -3Z" fill="url(#${n}_glass)" stroke="#a38e77"/><path data-pilot-part="shotLiquid" d="M-17 42H17V42Q0 47 -17 42Z" fill="#57351e" opacity="0"/><ellipse cy="-3" rx="22" ry="7" fill="#a69683" fill-opacity=".12" stroke="url(#${n}_rim)" stroke-width="1.3"/><path d="M-16 4L-13 36" stroke="#fff1d6" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></g>
      ${shadow(n,'milkShadow',47,8)}<g data-pilot-part="milk" data-object="milk-pitcher" transform="translate(-65 177)">${pot(n,'milk')}</g>
      <g data-pilot-part="powderTray" transform="translate(-160 0)"><ellipse cx="102" cy="223" rx="38" ry="8" fill="url(#${n}_contact)"/><ellipse cx="102" cy="217" rx="35" ry="8" fill="url(#${n}_saucer)" stroke="#b3a489"/><path d="M76 215Q88 196 102 201Q116 193 128 215Q102 225 76 215Z" fill="#668439"/>${Array.from({length:12},(_,i)=>`<circle cx="${F(102+Math.cos(i*2.4)*(4+i*1.4))}" cy="${F(209+Math.sin(i*2.4)*3)}" r=".75" fill="#b4bf70"/>`).join('')}</g>
      ${vesselMarkup(n,m,tier)}
      <g data-pilot-part="scoop" transform="translate(-70 196)"><path d="M-10 0H-59" stroke="#967244" stroke-width="5" stroke-linecap="round"/><ellipse rx="15" ry="6" fill="#b08a5a" stroke="#7e613e"/><ellipse data-pilot-part="scoopPowder" cy="-2" rx="10" ry="3.5" fill="#698b39"/></g>
      <g data-pilot-part="powderDrop" opacity="0" fill="#78943e">${Array.from({length:6},(_,i)=>`<circle cx="${(i%3-1)*3}" cy="${i*4}" r="${.8+i%2*.3}"/>`).join('')}</g>
      <g data-pilot-part="whisk" data-object="hand-whisk" transform="translate(278 -70)">${m?whisk:metalWhisk}</g>
      ${m&&tier!=='house'?`<g data-pilot-part="frother" data-object="powered-frother" transform="translate(278 -120)"><rect x="-9" y="-82" width="18" height="47" rx="8" fill="url(#${n}_metal)" stroke="#847568"/><circle cy="-69" r="3.2" fill="#655749"/><path d="M0 -36V-3" stroke="#998d80" stroke-width="2.6"/><ellipse cy="1" rx="9" ry="3.3" fill="none" stroke="#8e8274" stroke-width="1.5"/></g>`:''}
      <g data-pilot-part="stream" opacity="0" fill="none" stroke-linecap="round"><path data-pilot-part="streamShade" d="M0 0" stroke="#433020" stroke-opacity=".35" stroke-width="5"/><path data-pilot-part="streamCore" d="M0 0" stroke="#eae1cf" stroke-width="3.8"/><path data-pilot-part="streamShine" d="M0 0" stroke="#fffbef" stroke-width="1.05" stroke-opacity=".76"/><ellipse data-pilot-part="impact" rx="8" ry="2.6" stroke="#fff2de" stroke-opacity=".7" stroke-width=".8"/></g>
      <g data-pilot-part="auxStream" opacity="0" fill="none"><path data-pilot-part="auxCore" d="M0 0" stroke="#75411f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.7 5.8"/><path data-pilot-part="auxShine" d="M0 0" stroke="#d6a875" stroke-width=".7" stroke-linecap="round"/></g>
      <g data-pilot-part="drain" opacity="0"><path data-pilot-part="drainCore" d="M0 0" stroke="#c2d9d4" stroke-width="3" stroke-linecap="round" fill="none"/><path data-pilot-part="drainShine" d="M0 0" stroke="#f0f6ed" stroke-width=".75" fill="none"/></g>
      <g data-pilot-part="steam" opacity="0" stroke="#fff9ed" fill="none" stroke-linecap="round" stroke-width="2"><path data-steam="0" d="M-12 0C-20 -10 -3 -18 -11 -28Q-16 -35 -9 -41"/><path data-steam="1" d="M0 0C-9 -10 9 -18 0 -28Q-6 -35 1 -41"/><path data-steam="2" d="M12 0C4 -10 20 -18 12 -28Q7 -35 13 -41"/></g>
      <ellipse data-pilot-part="surfaceRipple" opacity="0" rx="13" ry="3" fill="none" stroke="#e5e8ba" stroke-width="1.3"/>
    </svg>`;
  }
  // Pose tracks in seconds, not minutes of study time. Stage endpoints
  // preserve all prepared ingredients; each tool exits before the next cut.
  const HIDDEN={kx:-70,ky:179,ka:0,mx:-70,my:179,ma:0,sx:-60,sy:178,sa:0,wx:185,wy:248,wa:-88,wvis:0,fx:185,fy:248,fa:-82,fvis:0,tx:-70,ty:207,ta:0,tray:-170,machine:-220,filter:-160,catchX:-180,flow:0,source:0,drain:0,rinse:0,tilt:0,shot:0,stir:0,powder:0,powderDrop:0,filterDrip:0,foam:0,swirl:0,steam:0,steamX:278,steamY:162,cupX:278,cupScale:1,landX:278,landY:0,ink:0,art:0,fill:0,tone:0};
  function createPlan(id,tier){
    const matcha=id===MATCHA,top=matcha?184:169,stages=[];
    let persisted={fill:0,tone:0,foam:0,art:0,powder:0};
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
        at(1.26,{powderDrop:0});at(1.43,{powderDrop:1});at(1.73,{powder:1,powderDrop:0,tx:263,ty:top-23,ta:24,tray:0});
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
      make(name,5.15,{source},at=>{
        at(.40,{[x]:105,[y]:179,[ang]:0});at(1.12,{[x]:210,[y]:top-48,[ang]:13});
        at(1.55,{[x]:219,[y]:top-50,[ang]:milk?52:42});at(1.55,{flow:0});at(1.80,{flow:1});
        at(1.80,{fill:oldFill,tone:oldTone,foam:oldFoam});at(3.2,{fill:target,tone,foam:milk?(matcha?.56:.27):oldFoam},'none');
        at(3.1,{flow:1});at(3.36,{flow:0,[x]:219,[y]:top-50,[ang]:milk?52:42});
        at(4.03,{[x]:116,[y]:179,[ang]:0});at(4.8,{[x]:-70,steam:.23});
      },{fill:target,tone,foam:milk?(matcha?.56:.27):oldFoam});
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
      make(name,steamWand?6.8:8.2,{source},at=>{
        if(steamWand){
          at(.58,{machine:0,mx:110,my:177,ma:0});at(.75,{swirl:.8,steam:.62,steamX:125,steamY:153});
          at(2.7,{swirl:1,machine:0});at(3.02,{machine:-220,steam:0,swirl:0,mx:110,my:177,ma:0});
        }else {
          at(.52,{mx:108,my:179,ma:0,wx:108,wy:213,wa:-78,wvis:0});at(.69,{wvis:1});at(1.05,{wx:108,wy:164,wa:0,stir:1});
          strokes(at,'wx','wy','wa',108,164,1.05,2.55,10);
          at(2.55,{stir:1});at(3.03,{wx:108,wy:213,wa:-78,stir:0,mx:108,my:179,ma:0});at(3.23,{wvis:0});
        }
        at(3.73,{mx:214,my:top-47,ma:42});at(3.73,{flow:0});at(3.93,{flow:.95,fill:oldFill,tone:oldTone,foam:oldFoam});
        at(5.15,{fill:.93,tone:.83,foam:.58},'none');at(5.05,{flow:.95});at(5.32,{flow:0,mx:214,my:top-47,ma:42});
        at(5.94,{mx:115,my:179,ma:0});at(6.6,{mx:-70});
        if(!steamWand){
          at(5.42,{wx:224,wy:228,wa:-74,wvis:0});at(5.7,{wvis:1});at(6.1,{wx:278,wy:top+3,wa:0,stir:.65});
          strokes(at,'wx','wy','wa',278,top+3,6.1,7.22,7);at(7.22,{stir:.65});
          at(7.83,{wx:224,wy:228,wa:-74,stir:0,foam:.68});at(8.14,{wvis:0});
        }
        at(steamWand?6.8:8.2,{steam:.22,steamX:278,steamY:top-8});
      },{fill:.93,tone:.83,foam:steamWand?.58:.68});
    }
    function extract(){
      const machine=tier!=='house';
      make('extract',7.0,{source:machine?5:1},at=>{
        if(machine){
          at(.62,{machine:0,sx:112,sy:175,sa:0});at(.89,{flow:0});at(1.08,{flow:1,landX:112,ink:1,shot:0});
          at(2.77,{shot:1},'none');at(2.7,{flow:1});at(2.97,{flow:0,machine:0});at(3.35,{machine:-220});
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
      },{fill:.31,tone:.13});
    }
    function steamMilk(){
      const wand=tier==='mastercraft';
      make('steam',5.8,{},at=>{
        at(.58,{mx:110,my:177,ma:0,machine:wand?0:-220});
        if(wand){
          at(.8,{steam:.65,steamX:127,steamY:154,swirl:.84});at(3.8,{swirl:1,machine:0});
          at(4.3,{steam:.3,swirl:.35,machine:0});
        }else{
          at(.52,{wx:110,wy:213,wa:-78,wvis:0});at(.68,{wvis:1});at(1.10,{wx:110,wy:162,wa:0,stir:1,swirl:.8});
          strokes(at,'wx','wy','wa',110,162,1.10,3.9,17);at(3.9,{stir:1});
          at(4.55,{wx:110,wy:213,wa:-78,stir:0,swirl:.25});at(4.82,{wvis:0});
        }
        at(4.45,{machine:-220,steam:0,mx:110,my:177,ma:0});at(5.38,{mx:-70,swirl:0});
      });
    }
    function art(){
      const leaves=matcha?4:tier==='mastercraft'?6:tier==='signature'?2:1;
      make('art',matcha?7.0:6.1,{source:2},at=>{
        at(.55,{mx:112,my:179});at(1.16,{mx:222,my:top-45,ma:26});at(1.63,{mx:241,my:top-29,ma:49,landX:278});
        at(1.63,{flow:0});at(1.84,{flow:.7});at(1.84,{art:0,fill:persisted.fill});
        for(let i=0;i<=leaves*2;i++){
          const q=i/(leaves*2),t=lerp(1.85,4.15,q),wave=i%2?1:-1;
          at(t,{mx:241+wave*(matcha?3:5)*(1-q),my:top-29-6*q,ma:49-q*7,landX:278+wave*(matcha?4:8)*(1-q),landY:-q*2,art:q*.84,fill:lerp(persisted.fill,.99,q)},'sine.inOut');
        }
        at(4.15,{flow:.65,art:.84});at(4.52,{art:1,landX:278,landY:4,mx:242,my:top-23,ma:44});at(4.62,{flow:0,mx:242,my:top-23,ma:44});
        at(5.36,{mx:119,my:179,ma:0});at(6.0,{mx:-70,steam:.22});
        if(matcha)at(7.0,{cupX:222,cupScale:1.17,fill:1,steam:.28,steamX:222});
      },{fill:matcha?1:.99,art:1});
    }
    function serve(){
      make('serve',2.6,{steam:.23},at=>{
        at(.22,{cupX:278,cupScale:1});at(1.82,{cupX:222,cupScale:1.17,fill:1});at(2.6,{steam:.36,steamX:222,steamY:top-14});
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
    tx('machine',0,0);put('machine','opacity',phase(s.machine,-220,0));tx('filter',0,0);put('filter','opacity',phase(s.filter,-160,0));
    tx('catch',0,0);put('catch','opacity',phase(s.catchX,-180,0));tx('powderTray',0,0);put('powderTray','opacity',phase(s.tray,-170,0));
    put('machineLamp','fill',(s.source===5&&s.flow>.05)||s.swirl>.5?'#efbf79':'#af9d81');
    for(const [name,x,y,rest,alpha] of [['kettleShadow',kx,s.ky,179,kp.alpha],['milkShadow',mx,s.my,179,mp.alpha],['shotShadow',sx,s.sy,178,sp.alpha]]){
      put(name,'cx',x+3);put(name,'opacity',alpha*clamp(1-(rest-y)/90,.17,.66));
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
    tx('powderDrop',tp.x+5,s.ty+9+phase(s.powderDrop,0,1)*9);
    const sl=s.shot,shotY=42*(1-sl*.94);
    put('shotLiquid','d',`M-18 ${F(shotY)}H18L17 42Q0 47 -17 42Z`);put('shotLiquid','opacity',sl>0?.96:0);
    put('milkSwirl','opacity',s.swirl);if(s.swirl>0)put('milkSwirl','transform',`rotate(${F(reduced?0:Math.sin(phaseSeconds*3.4)*8)} 0 -15)`);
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
    const steamX=s.cupX!==278?s.cupX:s.steamX,steamY=s.steamY;tx('steam',steamX,steamY);put('steam','opacity',s.steam);
    if(s.steam>0)for(let i=0;i<parts.steamPaths.length;i++){
      const f=reduced?.35:(phaseSeconds/2.6+i*.29)%1;
      set(parts.steamPaths[i],'opacity',Math.sin(Math.PI*f)*.74);
      set(parts.steamPaths[i],'transform',`translate(${F(Math.sin(f*Math.PI*2+i)*2.8)} ${F(-f*9)})`);
    }
    const cupFlow=src!==5&&!(src===1&&s.landY<0),ripple=clamp((cupStir||milkStir?s.stir*.72:0)+(cupFlow?active*.22:0)+s.rinse*.46);
    const rippleAt=milkStir?point(mx,s.my,ma,0,-15):[cx,surfaceY];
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
