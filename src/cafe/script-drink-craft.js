// Progress-driven native SVG café station for built-in recipes other than Latte.
// No timers of its own, storage, media, network or reward effects.
const DrinkCraft=(()=>{
  'use strict';
  const profiles=typeof DrinkCraftProfiles!=='undefined'?DrinkCraftProfiles:
    typeof module!=='undefined'&&module.exports?(()=>{try{return require('./script-drink-craft-profiles.js');}catch{return {};}})():{};
  const rarityEffects=typeof DrinkRarityEffects!=='undefined'?DrinkRarityEffects:
    typeof module!=='undefined'&&module.exports?(()=>{try{return require('./script-drink-rarity-effects.js');}catch{return null;}})():null;
  const clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
  const percent=value=>clamp(Number(value)/100)*100;
  const mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
  const fmt=n=>Number((Number.isFinite(n)?n:0).toFixed(2));
  const phase=(p,a,b)=>clamp((p-a)/(b-a));
  const cycle=n=>n-Math.floor(n);
  const seconds=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const color=(c,otherwise='#a76a42')=>/^#[0-9a-f]{6}$/i.test(c||'')?c:otherwise;
  const ns=value=>'dc_'+String(value??'live').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,40);
  const allowedGear=new Set(['espresso_machine','steam_wand','frother','syrup_shelf','boba_cooker','ice_bucket','crushed_ice','petal_press','pour_over','cold_brew_tower','siphon','oat_dispenser','gold_flake']);
  const liquidActions=new Set(['brew','steep','press','blend','mix','pour','layer','foam','pearls','ice']);
  const has=id=>id!=='latte'&&Object.hasOwn(profiles,id)&&Array.isArray(profiles[id].stages)&&profiles[id].stages.length>0;
  function createMotionClock(initial=0){
    let value=seconds(initial),last=null;
    return {tick(now){if(!Number.isFinite(now)||(last!==null&&now<last))return value;if(last!==null)value+=Math.min(250,now-last)/1000;last=now;return value;},
      freeze(){last=null;return value;},reset(n=0){value=seconds(n);last=null;return value;},seconds:()=>value};
  }
  function effectiveTier(profile,requested,ownedEquipment){
    const owned=new Set(Array.isArray(ownedEquipment)?ownedEquipment:[]);
    const eligible=t=>Array.isArray(profile.gear?.[t])&&profile.gear[t].length>0&&profile.gear[t].every(id=>allowedGear.has(id)&&owned.has(id))&&Array.isArray(profile.variants?.[t]?.stages);
    const tier=requested==='mastercraft'&&eligible('mastercraft')?'mastercraft':
      requested!=='house'&&['signature','mastercraft'].includes(requested)&&eligible('signature')?'signature':'house';
    return {tier,gear:new Set(tier==='house'?[]:profile.gear[tier])};
  }
  function resolve(id,pct,tier='house',reducedMotion=false,ownedEquipment=[]){
    if(!has(id))return null;
    const profile=profiles[id], p=percent(pct), eligible=effectiveTier(profile,tier,ownedEquipment);
    const stages=eligible.tier==='house'?profile.stages:profile.variants[eligible.tier].stages;
    const count=stages.length,index=Math.min(count-1,Math.floor(p*count/100+1e-9)),start=index/count*100,end=(index+1)/count*100;
    const step=stages[index],fraction=phase(p,start,end),done=p===100;
    const fills=stages.map((step,i)=>clamp(Number.isFinite(step.fill)?step.fill:(i===count-1?1:liquidActions.has(step.action)?Math.min(.92,(i+1)/count):0)));
    for(let i=1;i<fills.length;i++)fills[i]=Math.max(fills[i-1],fills[i]);
    const tool=typeof step.tool==='string'&&eligible.gear.has(step.tool)?step.tool:null;
    const kind=step.action,solid=['ice','pearls'].includes(kind),blend=['mix','foam'].includes(kind);
    const preparesCollector=tool&&['espresso_machine','pour_over','cold_brew_tower','oat_dispenser','syrup_shelf','steam_wand'].includes(tool)&&['brew','pour','layer','mix','foam'].includes(kind)&&fills[index]>(index?fills[index-1]:0);
    const [a,b]=solid?[.17,.86]:kind==='serve'?[0,1]:preparesCollector?[.56,.93]:blend&&tool?[.44,.91]:blend?[.13,.61]:tool?[.36,.88]:[.19,.84];
    const fill=mix(index?fills[index-1]:0,fills[index],ease(phase(fraction,a,b)));
    return {id,p,tier:eligible.tier,gear:[...eligible.gear],profile,stages,stageCount:count,index,start,end,fraction,done,
      stage:step.id||'step-'+(index+1),action:step.action,title:done?profile.name+' is ready':step.title,description:done?'Your finished '+profile.name.toLowerCase()+' is ready to enjoy.':step.description,
      ingredient:step.ingredient, accent:step.accent,tool,fill,fills,reduced:!!reducedMotion};
  }
  function defs(n,p){
    const base=color(p.colors?.base),accent=color(p.colors?.accent,'#d3ad78'),foam=color(p.colors?.foam,'#fbebcd');
    return `<defs>
      <radialGradient id="${n}_wall" cx=".43" cy=".13" r=".95"><stop stop-color="#fff5e6"/><stop offset=".7" stop-color="#e9d6bd"/><stop offset="1" stop-color="#cdb292"/></radialGradient>
      <linearGradient id="${n}_wood" x2="0" y2="1"><stop stop-color="#d6b28e"/><stop offset=".18" stop-color="#ead0aa"/><stop offset="1" stop-color="#ab7d59"/></linearGradient>
      <linearGradient id="${n}_metal" x2="1" y2="0"><stop stop-color="#8a796b"/><stop offset=".2" stop-color="#efe6d8"/><stop offset=".44" stop-color="#a2968a"/><stop offset=".67" stop-color="#fff6e5"/><stop offset="1" stop-color="#7a6858"/></linearGradient>
      <linearGradient id="${n}_ceramic" x1="0" y1="0" x2=".9" y2=".34"><stop stop-color="#a9957f"/><stop offset=".09" stop-color="#e7d9c3"/><stop offset=".29" stop-color="#fffaf0"/><stop offset=".66" stop-color="#e6d7c1"/><stop offset=".92" stop-color="#a08a72"/><stop offset="1" stop-color="#82705d"/></linearGradient>
      <!-- Bare glass and its illuminated front wall are different optical
           layers. Low-opacity gradients let the real scene show through. -->
      <linearGradient id="${n}_glass" x2="1" y2="0"><stop stop-color="#6f6659" stop-opacity=".30"/><stop offset=".025" stop-color="#fffdf6" stop-opacity=".62"/><stop offset=".09" stop-color="#fff8e9" stop-opacity=".30"/><stop offset=".16" stop-color="#fff" stop-opacity=".035"/><stop offset=".66" stop-color="#fff" stop-opacity=".015"/><stop offset=".89" stop-color="#e6d1ab" stop-opacity=".12"/><stop offset=".97" stop-color="#fbf7ee" stop-opacity=".48"/><stop offset="1" stop-color="#655749" stop-opacity=".34"/></linearGradient>
      <linearGradient id="${n}_refract" x2="1" y2="0"><stop stop-color="#191612" stop-opacity=".34"/><stop offset=".07" stop-color="#1e1613" stop-opacity=".08"/><stop offset=".25" stop-color="#fff8e0" stop-opacity=".11"/><stop offset=".56" stop-color="#fff8ed" stop-opacity=".015"/><stop offset=".88" stop-color="#201813" stop-opacity=".09"/><stop offset="1" stop-color="#241811" stop-opacity=".37"/></linearGradient>
      <linearGradient id="${n}_bandOptics" x1="0" y1="0" x2=".22" y2="1"><stop stop-color="#fff4d8" stop-opacity=".075"/><stop offset=".49" stop-color="#fff4d8" stop-opacity=".02"/><stop offset="1" stop-color="#21160f" stop-opacity=".10"/></linearGradient>
      <linearGradient id="${n}_glassbase" x2="0" y2="1"><stop stop-color="#35291d" stop-opacity=".12"/><stop offset=".46" stop-color="#fffaf3" stop-opacity=".57"/><stop offset=".78" stop-color="#fffaf3" stop-opacity=".18"/><stop offset="1" stop-color="#33231b" stop-opacity=".53"/></linearGradient>
      <linearGradient id="${n}_rim" x2="0" y2="1"><stop stop-color="#fffef8" stop-opacity=".92"/><stop offset=".4" stop-color="#c6baa6" stop-opacity=".55"/><stop offset=".75" stop-color="#6b5b4b" stop-opacity=".68"/><stop offset="1" stop-color="#faf2de" stop-opacity=".92"/></linearGradient>
      <linearGradient id="${n}_glint" x2="0" y2="1"><stop stop-color="#fffaf0" stop-opacity=".84"/><stop offset=".52" stop-color="#fffaf0" stop-opacity=".43"/><stop offset="1" stop-color="#fffaf0" stop-opacity=".055"/></linearGradient>
      <radialGradient id="${n}_contact"><stop stop-color="#21140e" stop-opacity=".72"/><stop offset=".36" stop-color="#2a1911" stop-opacity=".49"/><stop offset=".73" stop-color="#38271c" stop-opacity=".2"/><stop offset="1" stop-color="#38271c" stop-opacity="0"/></radialGradient>
      <!-- Shared equipment finishes: warm brushed metal, silicone,
           walnut and glaze. Used only on station props, never drink liquids. -->
      <linearGradient id="${n}_steelCase" x1="0" y1=".05" x2=".92" y2=".78"><stop stop-color="#f2e8d9"/><stop offset=".14" stop-color="#c3b8a9"/><stop offset=".32" stop-color="#e5dbcb"/><stop offset=".55" stop-color="#b2a697"/><stop offset=".8" stop-color="#8b7e70"/><stop offset="1" stop-color="#60584f"/></linearGradient>
      <linearGradient id="${n}_steelEdge" x2="1" y2=".14"><stop stop-color="#726d66"/><stop offset=".11" stop-color="#e5ded2"/><stop offset=".19" stop-color="#fff9ee"/><stop offset=".48" stop-color="#b5afa3"/><stop offset=".77" stop-color="#f2e9d7"/><stop offset="1" stop-color="#746960"/></linearGradient>
      <linearGradient id="${n}_steelCurve" x1=".02" y1=".07" x2=".97" y2=".58"><stop stop-color="#786e60"/><stop offset=".09" stop-color="#c9bdae"/><stop offset=".24" stop-color="#fff8ea"/><stop offset=".40" stop-color="#e4dacd"/><stop offset=".59" stop-color="#a3998d"/><stop offset=".73" stop-color="#dbd1c4"/><stop offset=".9" stop-color="#8e8376"/><stop offset="1" stop-color="#655b51"/></linearGradient>
      <linearGradient id="${n}_rubber" x2=".75" y2="1"><stop stop-color="#68574a"/><stop offset=".32" stop-color="#44362d"/><stop offset=".82" stop-color="#2b241e"/><stop offset="1" stop-color="#49392e"/></linearGradient>
      <linearGradient id="${n}_brewBay" x2=".3" y2="1"><stop stop-color="#302a25"/><stop offset=".24" stop-color="#50473e"/><stop offset=".76" stop-color="#766657"/><stop offset="1" stop-color="#42372d"/></linearGradient>
      <radialGradient id="${n}_dial" cx=".37" cy=".28" r=".8"><stop stop-color="#fff5e5"/><stop offset=".78" stop-color="#e2d6c2"/><stop offset="1" stop-color="#b6a18b"/></radialGradient>
      <linearGradient id="${n}_bamboo" x2="1" y2=".12"><stop stop-color="#7e522d"/><stop offset=".18" stop-color="#bc9158"/><stop offset=".42" stop-color="#e1bc80"/><stop offset=".69" stop-color="#c79b60"/><stop offset="1" stop-color="#875a31"/></linearGradient>
      <linearGradient id="${n}_walnut" x2=".95" y2=".28"><stop stop-color="#463223"/><stop offset=".22" stop-color="#97704d"/><stop offset=".48" stop-color="#b58b60"/><stop offset=".76" stop-color="#856042"/><stop offset="1" stop-color="#513928"/></linearGradient>
      <radialGradient id="${n}_saucer" cx=".39" cy=".20" r=".8"><stop stop-color="#fffdf7"/><stop offset=".59" stop-color="#eadcc9"/><stop offset=".82" stop-color="#c7b7a2"/><stop offset=".94" stop-color="#ecdfcd"/><stop offset="1" stop-color="#92806b"/></radialGradient>
      <linearGradient id="${n}_saucerlip" x2="0" y2="1"><stop stop-color="#f0e5d4"/><stop offset=".53" stop-color="#d6c3ac"/><stop offset="1" stop-color="#8d7a63"/></linearGradient>
      <linearGradient id="${n}_coaster" x2=".1" y2="1"><stop stop-color="#ad8262"/><stop offset=".69" stop-color="#8e6546"/><stop offset="1" stop-color="#4f3529"/></linearGradient>
      <linearGradient id="${n}_ice" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#f8ffff" stop-opacity=".86"/><stop offset=".2" stop-color="#d8e6df" stop-opacity=".37"/><stop offset=".53" stop-color="#dae8e3" stop-opacity=".11"/><stop offset=".77" stop-color="#a8c0bd" stop-opacity=".47"/><stop offset="1" stop-color="#f0ffff" stop-opacity=".76"/></linearGradient>
      <radialGradient id="${n}_pearl" cx=".30" cy=".21" r=".74"><stop stop-color="#986c45"/><stop offset=".18" stop-color="#725039"/><stop offset=".48" stop-color="#432d24"/><stop offset=".83" stop-color="#281a15"/><stop offset="1" stop-color="#584033"/></radialGradient>
      <linearGradient id="${n}_liquid" x2="0" y2="1"><stop stop-color="${accent}"/><stop offset=".35" stop-color="${base}"/><stop offset="1" stop-color="${base}"/></linearGradient>
      <radialGradient id="${n}_foam" cx=".39" cy=".27" r=".79"><stop stop-color="#fffdf7"/><stop offset=".51" stop-color="${foam}"/><stop offset=".87" stop-color="${blendColor(foam,'#8a7055',.20)}"/><stop offset="1" stop-color="${blendColor(foam,'#8a7055',.48)}"/></radialGradient>
      <radialGradient id="${n}_condensate" cx=".32" cy=".19" r=".88"><stop stop-color="#fffffb" stop-opacity=".75"/><stop offset=".25" stop-color="#fff" stop-opacity=".1"/><stop offset=".72" stop-color="#343c38" stop-opacity=".08"/><stop offset=".93" stop-color="#dfe1d6" stop-opacity=".45"/><stop offset="1" stop-color="#332d26" stop-opacity=".22"/></radialGradient>
      <linearGradient id="${n}_stoneware" x1="0" y1="0" x2=".94" y2=".5"><stop stop-color="#474c39"/><stop offset=".14" stop-color="#899177"/><stop offset=".33" stop-color="#b1b49b"/><stop offset=".59" stop-color="#858d72"/><stop offset=".9" stop-color="#676c55"/><stop offset="1" stop-color="#4c503e"/></linearGradient>
      <linearGradient id="${n}_sponge"><stop stop-color="#9b613d"/><stop offset=".17" stop-color="#d9a574"/><stop offset=".40" stop-color="#e4b484"/><stop offset=".77" stop-color="#c08659"/><stop offset="1" stop-color="#885338"/></linearGradient>
      <linearGradient id="${n}_frost"><stop stop-color="#ccb197"/><stop offset=".25" stop-color="#fff3de"/><stop offset=".52" stop-color="#f4dfc9"/><stop offset=".83" stop-color="#e0c9b5"/><stop offset="1" stop-color="#b59a85"/></linearGradient>
      <linearGradient id="${n}_ganache" x2=".8" y2=".4"><stop stop-color="#543021"/><stop offset=".23" stop-color="#ad7555"/><stop offset=".42" stop-color="#925335"/><stop offset=".82" stop-color="#73422a"/><stop offset="1" stop-color="#4b281d"/></linearGradient>
    </defs>`;
  }
  const palette=s=>({base:color(s.profile.colors?.base),accent:color(s.profile.colors?.accent,'#d3ad78'),foam:color(s.profile.colors?.foam,'#fbe7c8')});
  const shapes={
    cup:{path:'M-49 0 Q-46 54 -27 66 Q0 74 27 66 Q46 54 49 0 Z',height:68,width:49,handle:true,foot:false},
    glass:{path:'M-42 0 L-32 80 Q0 88 32 80 L42 0 Z',height:84,width:42,handle:false,foot:false},
    tall:{path:'M-41 0 L-31 119 Q0 126 31 119 L41 0Z',height:123,width:41,handle:false,foot:false},
    bowl:{path:'M-58 0 Q-49 38 -18 45 Q0 50 18 45 Q49 38 58 0Z',height:48,width:58,handle:false,foot:true},
    cake:{path:'M-52 0 L-46 82 Q0 91 46 82 L52 0Z',height:86,width:52,handle:false,foot:false},
    mug:{path:'M-48 0 L-43 78 Q0 85 43 78 L48 0Z',height:83,width:48,handle:true,foot:false},
    flute:{path:'M-29 0 Q-33 53 -8 74 L-3 95 H3 L8 74 Q33 53 29 0Z',height:95,width:29,handle:false,foot:true},
    demitasse:{path:'M-37 0 Q-35 41 -19 48 Q0 56 19 48 Q35 41 37 0Z',height:52,width:37,handle:true,foot:false}
  };
  function vesselShape(profile){
    if(['espresso','midnight_esp','macchiato'].includes(profile.id))return shapes.demitasse;
    if(profile.id==='irish_coffee')return shapes.flute;
    const key=String(profile.vessel||'').toLowerCase();
    if(shapes[key])return shapes[key];
    if(/shot|small|espresso/.test(key))return shapes.demitasse;
    if(/tall|highball|iced/.test(key))return shapes.tall;
    if(/bowl|sundae|dessert/.test(key))return shapes.bowl;
    if(/stem|cocktail|flute/.test(key))return shapes.flute;
    if(/cake/.test(key))return shapes.cake;
    if(/glass/.test(key))return shapes.glass;
    return shapes.cup;
  }
  const keywords=s=>[s.id,s.profile.family,s.profile.name,...(s.profile.accents||[]),s.ingredient,s.accent].join(' ').toLowerCase();
  function isFoam(s){return /latte|chocolate|macchiato|cappuccino|flat.white|dalgona|egg.coffee|vienna|irish|mocha|matcha|milk.tea|smoothie|cake/.test(keywords(s));}
  function layerTone(s){
    const colors=palette(s);
    let last=colors.base;
    for(let i=0;i<=s.index;i++){
      const previous=i?s.fills[i-1]:0;
      // Ice, pearls and garnishes are solid accents, not a new bulk liquid.
      if(s.fills[i]>previous&&s.fill>previous&&liquidActions.has(s.stages[i].action)&&!['ice','pearls','foam','art','garnish','serve'].includes(s.stages[i].action))last=color(s.stages[i].color,last);
    }
    if(s.id==='americano'&&s.fill>.52){
      return blendColor('#b5cbc9',last,ease(phase(s.fill,.52,.90)));
    }
    if(s.id==='hot_choc'){
      const cocoa='#573220';
      return blendColor(cocoa,last,.42);
    }
    return last;
  }
  // High-rarity art has one quiet focal point in the vessel. The scene-scale
  // atmospheric effect provides the spectacle; recipe phases still determine
  // actual fill, never these presentation-only ingredient bands.
  const cleanHigh=id=>!!rarityEffects?.has(id)&&id!=='birthday_cake';
  function blendColor(a,b,t){
    const left=a.match(/[a-f0-9]{2}/gi),right=b.match(/[a-f0-9]{2}/gi);
    return '#'+left.map((v,i)=>Math.round(mix(parseInt(v,16),parseInt(right[i],16),clamp(t))).toString(16).padStart(2,'0')).join('');
  }
  function cleanLiquidBands(s){
    const make=(...bands)=>bands.map(([end,fill])=>({end,fill}));
    switch(s.id){
      // These three broad bands appear as the corresponding infusions enter
      // the glass: cold brew, blue spirulina, teal/violet aurora.
      case 'aurora_brew':return make([.39,'#403664'],[.58,'#4b83ba'],[1,'#64b59f']);
      case 'galaxy_brew':return make([.43,'#7898c9'],[.70,'#50479d'],[1,'#25214f']);
      case 'ca_phe_sua_da':return make([.17,'#efdbac'],[1,blendColor('#30170c','#56321c',phase(s.fill,.87,.98))]);
      case 'lavender_latte':return make([.13,'#d9a85f'],[.58,'#79566b'],[1,'#bfa7d5']);
      case 'dalgona':return make([.65,'#f8f1e4'],[1,'#bf8346']);
      case 'iced_matcha':return make([.59,'#f1ebda'],[1,'#589352']);
      case 'mocha':return make([1,blendColor('#58311f','#895a40',phase(s.fill,.54,.82))]);
      case 'irish_coffee':return make([.78,blendColor('#b27c48','#593725',phase(s.fill,.17,.72))],[1,'#fff1d9']);
      case 'vienna_coffee':return make([.75,'#4c2e20'],[1,'#f9e8ce']);
      case 'affogato':return make([1,blendColor('#f3dfb8','#896146',phase(s.fill,.2,.7))]);
      case 'rose_gold':return make([.2,'#d67b98'],[.58,'#ffe1cf'],[1,'#b66a83']);
      case 'cherry_blossom':return make([.19,'#de8cad'],[.6,'#fce8e5'],[1,'#c783a3']);
      case 'midnight_esp':return make([.75,'#15121e'],[1,'#332843']);
      case 'barista_secret':return make([.38,'#234e48'],[1,'#51a99d']);
      case 'golden_hour':return make([.12,'#c79243'],[.48,'#f4dca2'],[1,'#c68b50']);
      case 'the_void':return make([.89,'#1b1428'],[1,'#4a365e']);
      default:return make([1,layerTone(s)]);
    }
  }
  function cleanFinish(s,n,rx,y,amount){
    const a=fmt(clamp(amount)),gold=s.tier==='mastercraft'&&s.gear.includes('gold_flake');
    if(a<=0)return '';
    let shape='';
    switch(s.id){
      case 'aurora_brew':case 'galaxy_brew':case 'ca_phe_sua_da':case 'iced_matcha':case 'irish_coffee':break;
      case 'the_void':
        shape=`<ellipse cy="${y}" rx="${fmt(rx*.68*a)}" ry="${fmt(rx*.21*a)}" fill="#15101e" stroke="${gold?'#d7ae58':'#b49ad3'}" stroke-width="1.4"/>`;break;
      case 'midnight_esp':
        shape=`<g transform="translate(0 ${y}) scale(1 .48)"><path d="M8 -19Q-23 -13 -14 8Q-6 25 13 12Q-8 10 -7 -4Q-6 -15 8 -19Z" fill="#e0c38d"/></g>`;break;
      case 'barista_secret':
        shape=`<g transform="translate(0 ${y}) scale(1 .46)" fill="none" stroke="#dbf1df" stroke-width="1.5"><circle r="${fmt(rx*.56*a)}"/><path d="M0 -16L14 8H-14Z M0 16L14 -8H-14Z"/></g>`;break;
      case 'golden_hour':
        shape=`<g transform="translate(0 ${y}) scale(1 .45)"><path d="M-23 4A23 23 0 0 1 23 4Z" fill="#f8d578" stroke="#f2ba59" stroke-width="1"/></g>`;break;
      case 'rose_gold':
        shape=`<path d="M-13 ${fmt(y+2)}Q-19 ${fmt(y-8)} 2 ${fmt(y-10)}Q16 ${fmt(y-8)} 12 ${fmt(y+1)}L7 ${fmt(y+5)}Q-1 ${fmt(y+9)} -13 ${fmt(y+2)}Z" fill="#da8ba0" stroke="#f6bdad" stroke-width=".9"/><path d="M-9 ${fmt(y+2)}Q0 ${fmt(y-2)} 9 ${fmt(y-5)}" fill="none" stroke="#f4b0bd" stroke-width=".9" stroke-linecap="round"/>`;break;
      case 'cherry_blossom':
        shape=`<g transform="translate(0 ${y}) scale(.75 .42)">${Array.from({length:5},(_,i)=>`<ellipse cy="-8" rx="5" ry="10" fill="#ffe3e7" stroke="#d9a1b8" stroke-width=".6" transform="rotate(${i*72})"/>`).join('')}<circle r="3" fill="#e7bf83"/></g>`;break;
      case 'lavender_latte':
        shape=`<g transform="translate(${fmt(rx*.15)} ${fmt(y+3)}) rotate(38)"><path d="M0 3v-20" stroke="#71825e" stroke-width="1.4"/>${Array.from({length:4},(_,i)=>`<ellipse cx="${i%2?2:-2}" cy="${-3-i*4.2}" rx="2.8" ry="2" fill="#ad8ac5"/>`).join('')}</g>`;break;
      case 'dalgona':
        shape=`<g transform="translate(0 ${fmt(y-1)}) scale(${a})"><path d="M-${fmt(rx*.76)} 1Q-${fmt(rx*.71)} -12 -11 -15Q-11 -23 3 -23Q15 -20 15 -12Q${fmt(rx*.75)} -10 ${fmt(rx*.76)} 1Z" fill="#ce9456" stroke="#b17b46" stroke-width=".9"/><path d="M-18 -6Q3 -17 18 -6" fill="none" stroke="#f3c48b" stroke-width="1.8" stroke-linecap="round"/></g>`;break;
      case 'mocha':
        shape=`<path d="M-${fmt(rx*.65)} ${fmt(y+1)}Q-${fmt(rx*.24)} ${fmt(y-9)} 0 ${y}T${fmt(rx*.65)} ${fmt(y+1)}" stroke="#79452d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;break;
      case 'vienna_coffee':
        shape=`<g transform="translate(0 ${fmt(y-2)}) scale(${a})"><path d="M-${fmt(rx*.75)} 0Q-${fmt(rx*.82)} -14 -16 -15Q-23 -27 -5 -25Q-8 -40 6 -39Q20 -32 12 -25Q31 -25 23 -13Q${fmt(rx*.95)} -10 ${fmt(rx*.75)} 0Z" fill="url(#${n}_foam)" stroke="#c4a075" stroke-width="1"/><path d="M-20 -7Q0 -18 18 -8M-10 -22Q3 -31 13 -20" stroke="#fff3df" fill="none" stroke-width="1.8" stroke-linecap="round"/>${Array.from({length:4},(_,i)=>`<circle cx="${i*7-11}" cy="${-6-i%2*5}" r="1.1" fill="#986947"/>`).join('')}</g>`;break;
      case 'affogato':
        shape=`<g transform="translate(0 ${fmt(y-10)}) scale(${a})"><circle cx="-8" cy="-2" r="19" fill="url(#${n}_foam)" stroke="#bc986a"/><circle cx="12" cy="-2" r="15" fill="#fff0d6" stroke="#c9ad82"/><path d="M-17 -15Q-9 -8 -7 3Q-2 11 4 9" stroke="#805130" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;break;
    }
    // Preserve earned gold garnish but not the old repeated 6-particle shower.
    if(gold)for(let i=0;i<3;i++){
      const xx=(i-1)*rx*.34,yy=y+(i===1?-4:2);
      shape+=`<path d="M${fmt(xx)} ${fmt(yy)}l2 -2 1.7 1.4 -1.4 2Z" fill="#e4ba5d" stroke="#ffe7a3" stroke-width=".5"/>`;
    }
    return shape?`<g data-accent="${esc(s.accent||s.profile.accents?.[0]||'finish')}" opacity="${a}">${shape}</g>`:'';
  }
  // A cut lemon has golden peel, pale pith and distinct juicy segments.
  // Keep orange and other citrus recipes on their existing fruit treatment.
  function lemonWheel(){
    return `<g data-material="lemon-wheel"><circle r="14" fill="#e6b43c" stroke="#bd8c29" stroke-width=".8"/><circle r="11.65" fill="#fff4c5"/>${Array.from({length:8},(_,i)=>`<path d="M0 -1.4Q-1.3 -3 -3.8 -9.6A10.35 10.35 0 0 1 3.8 -9.6Q1.4 -3 0 -1.4Z" transform="rotate(${i*45})" fill="${['#f2cc64','#f6d77d','#efd064'][i%3]}"/>`).join('')}<circle r="1.4" fill="#fff5d5"/><path d="M-11.7 -4.1A12.4 12.4 0 0 1 4.1 -11.7" fill="none" stroke="#ffeb93" stroke-width=".85" stroke-linecap="round"/><path d="M-4 -7l.3 2M7 3l-1.6 -.6M-3 7l.8 -1.6" stroke="#fff2ad" stroke-width=".55" stroke-linecap="round"/></g>`;
  }
  function embellishment(s,n,rx,y,amount){
    if(cleanHigh(s.id))return cleanFinish(s,n,rx,y,amount);
    const k=keywords(s),gold=s.tier==='mastercraft'&&s.gear.includes('gold_flake'),acc=s.id==='the_void'&&gold?'#d3a54a':palette(s).accent,foam=palette(s).foam,a=fmt(clamp(amount));
    if(a<=0)return '';
    // Render profile-specific finishes as geometrical motifs, never as premium equipment.
    let art='';
    if(/birthday|cake|confetti/.test(k)){
      art+=`<g transform="translate(0 ${fmt(y-38*a)})"><rect x="-2" y="0" width="4" height="24" rx="1" fill="#f4d8bd"/><path d="M0 -5 Q-7 -12 0 -18 Q7 -12 0 -5Z" fill="#e8a24e"/><circle cy="-11" r="2" fill="#fff2b0"/></g>`;
      for(let i=0;i<8;i++){const x=(i-3.5)*rx*.18,yy=y+Math.sin(i*2)*6;art+=`<path d="M${fmt(x)} ${fmt(yy)}l3 -3" stroke="${['#a85c6d','#c39250','#8b9471','#c67758'][i%4]}" stroke-width="2.3" stroke-linecap="round"/>`;}
    }else if(s.id==='the_void'){
      art+=`<ellipse cy="${y}" rx="${fmt(rx*.88*a)}" ry="${fmt(12*a)}" fill="#100f18" stroke="${acc}" stroke-width="1.7"/><ellipse cy="${y}" rx="${fmt(rx*.46*a)}" ry="${fmt(5*a)}" fill="#030306" stroke="#8873a6" stroke-width="1.1"/><path d="M-${fmt(rx*.85)} ${fmt(y-1)} Q0 ${fmt(y-12)} ${fmt(rx*.85)} ${fmt(y+1)}" stroke="${foam}" stroke-width="1.3" fill="none" opacity=".6"/>`;
    }else if(s.id==='aurora_brew'){
      art+=`<g opacity="${a}">${['#85d8ad','#7cadce','#c3a0d6'].map((ink,i)=>`<path d="M-${fmt(rx*.88)} ${fmt(y+4+i*2)} Q-${fmt(rx*.34)} ${fmt(y-15+i*3)} 0 ${fmt(y-3+i*2)} T${fmt(rx*.83)} ${fmt(y-7+i*2)}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`).join('')}</g>`;
    }else if(s.id==='golden_hour'){
      art+=`<g transform="translate(0 ${y}) scale(1 .46)"><path d="M-${fmt(rx*.87)} 8A${fmt(rx*.87)} ${fmt(rx*.87)} 0 0 1 ${fmt(rx*.87)} 8Z" fill="#dd9b43" opacity=".85"/><circle cy="-4" r="${fmt(rx*.33)}" fill="#ffe0a0"/><path d="M-${fmt(rx*.82)} 7H${fmt(rx*.82)}M-${fmt(rx*.73)} 14H${fmt(rx*.73)} M-${fmt(rx*.58)} 21H${fmt(rx*.58)}" stroke="#f6e6b4" stroke-width="2.2"/></g>`;
    }else if(s.id==='midnight_esp'){
      art+=`<g transform="translate(0 ${y}) scale(1 .46)"><path d="M10 -23Q-26 -18 -17 8Q-8 30 15 14Q-9 13 -8 -5Q-7 -16 10 -23Z" fill="${acc}" opacity=".85"/><circle cx="16" cy="-10" r="2" fill="${foam}"/><circle cx="25" cy="3" r="1.5" fill="${foam}" stroke="#b38358" stroke-width="1.3"/></g>`;
    }else if(s.id==='barista_secret'){
      art+=`<g transform="translate(0 ${y}) scale(1 .46)"><circle r="${fmt(rx*.68)}" stroke="${acc}" fill="none" stroke-width="1.7"/><path d="M0 -23L20 13H-20Z M0 23L20 -13H-20Z" fill="none" stroke="${foam}" stroke-width="1.8"/><circle r="6" fill="${acc}" opacity=".8"/></g>`;
    }else if(s.id==='galaxy_brew'){
      art+=`<g transform="translate(0 ${y}) scale(1 .45)"><path d="M-30 0Q-15 -27 18 -18Q39 0 17 19Q-10 29 -20 4Q-24 -12 -3 -12Q14 -13 12 3Q10 10 -3 7" fill="none" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>${Array.from({length:6},(_,i)=>{const x=Math.cos(i*2.4)*rx*.75,yy=Math.sin(i*2.4)*rx*.6;return `<path d="M${fmt(x-2)} ${fmt(yy)}h4m-2 -2v4" stroke="${foam}" stroke-width="1.1"/>`;}).join('')}</g>`;
    }else if(s.id!=='vienna_coffee'&&/lavender|cherry|rose|petal|floral|blossom/.test(k)){
      art+=`<g transform="translate(0 ${y}) scale(1 .52)">${Array.from({length:5},(_,i)=>`<ellipse cx="0" cy="-9" rx="5" ry="12" fill="${acc}" stroke="${foam}" stroke-width=".7" transform="rotate(${i*72}) scale(${a})"/>`).join('')}<circle r="4" fill="#f2d4a1"/></g>`;
      if(/lavender/.test(k))art+=`<path d="M${fmt(rx*.35)} ${y}l16 -20" stroke="#63825c" stroke-width="1.5"/>${Array.from({length:5},(_,i)=>`<ellipse cx="${fmt(rx*.35+4+i*2.6)}" cy="${fmt(y-5-i*3)}" rx="2.8" ry="2" fill="#a58ab8"/>`).join('')}`;
    }else if(s.id==='🍋 Lemonade'){
      art+=`<g transform="translate(${fmt(rx*.77)} ${fmt(y-9)}) rotate(-23) scale(${a})">${lemonWheel()}</g>`;
    }else if(/orange|lemon|citrus/.test(k)){
      art+=`<g transform="translate(${fmt(rx*.77)} ${fmt(y-9)}) rotate(-23) scale(${a})"><circle r="14" fill="${acc}" stroke="#e1a83b" stroke-width="2"/><circle r="10" fill="none" stroke="#fff3c9" stroke-width="1.6"/>${[0,60,120,180,240,300].map(d=>`<path d="M0 0v-10" transform="rotate(${d})" stroke="#fff3c9" stroke-width="1"/>`).join('')}</g>`;
    }else if(/boba|pearl|milk.tea/.test(k)){
      art+=`<path d="M${fmt(rx*.45)} ${fmt(y+18)}l18 -52" stroke="#9b7055" stroke-width="7" stroke-linecap="round"/><path d="M${fmt(rx*.45-1)} ${fmt(y+17)}l18 -52" stroke="#e3c0a2" stroke-width="2"/>`;
    }else if(s.id==='affogato'){
      art+=`<g transform="translate(0 ${fmt(y-10)}) scale(${a})"><circle cx="-8" cy="-2" r="19" fill="url(#${n}_foam)" stroke="#bc986a"/><circle cx="12" cy="-2" r="15" fill="${foam}" stroke="#c9ad82"/><path d="M-17 -15Q-9 -8 -7 3Q-3 12 4 9M10 -12Q17 -5 17 8" stroke="#805130" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    }else if(/smoothie/.test(k)){
      art+=`<path d="M-${fmt(rx*.75)} ${fmt(y+3)} Q0 ${fmt(y-14)} ${fmt(rx*.7)} ${fmt(y+1)}" stroke="${foam}" fill="none" stroke-width="3" stroke-linecap="round"/>${ingredientProp(s,rx*.69,y-13,.8)}`;
    }else if(s.id==='vienna_coffee'){
      art+=`<g transform="translate(0 ${fmt(y-2)}) scale(${a})"><path d="M-${fmt(rx*.75)} 0Q-${fmt(rx*.82)} -14 -16 -15Q-23 -27 -5 -25Q-8 -40 6 -39Q20 -32 12 -25Q31 -25 23 -13Q${fmt(rx*.95)} -10 ${fmt(rx*.75)} 0Z" fill="url(#${n}_foam)" stroke="#c4a075" stroke-width="1.1"/><path d="M-23 -6Q0 -19 22 -7M-17 -16Q0 -30 15 -19M-6 -29Q6 -33 11 -27" stroke="#fff3df" fill="none" stroke-width="2.3" stroke-linecap="round"/>${Array.from({length:6},(_,i)=>`<circle cx="${i*6-15}" cy="${-6-i%3*5}" r="1.1" fill="#986947"/>`).join('')}</g>`;
    }else if(s.id==='irish_coffee'){
      art+=`<g opacity="${a}"><ellipse cy="${fmt(y-2)}" rx="${fmt(rx*.92)}" ry="${fmt(rx*.27)}" fill="#fff0cd" stroke="#d4ad78" stroke-width="1"/><path d="M-${fmt(rx*.83)} ${fmt(y+3)}Q0 ${fmt(y+11)} ${fmt(rx*.83)} ${fmt(y+3)}" fill="none" stroke="#bb7d43" stroke-width="1.4"/><path d="M-${fmt(rx*.6)} ${fmt(y-4)}Q0 ${fmt(y-10)} ${fmt(rx*.6)} ${fmt(y-4)}" fill="none" stroke="#fff9e7" stroke-width="1.3"/></g>`;
    }else if(/vienna|irish|dalgona|egg.coffee/.test(k)){
      art+=`<g transform="translate(0 ${fmt(y-2)}) scale(${a})"><path d="M-${fmt(rx*.75)} 0 Q-${fmt(rx*.77)} -12 -11 -14 Q-13 -28 4 -28 Q20 -24 17 -13 Q${fmt(rx*.79)} -9 ${fmt(rx*.76)} 0Z" fill="url(#${n}_foam)" stroke="${acc}" stroke-width="1.1"/><path d="M-22 -4 Q5 -19 20 -5 M-11 -16 Q0 -23 9 -20" stroke="${foam}" fill="none" stroke-width="2" stroke-linecap="round"/></g>`;
    }else if(s.id==='hot_choc'){
      art+=`<g transform="translate(0 ${fmt(y-1)}) scale(${a})">
        <path d="M-${fmt(rx*.76)} 2Q-${fmt(rx*.76)} -10 -17 -12Q-13 -23 0 -16Q8 -28 19 -14Q${fmt(rx*.78)} -12 ${fmt(rx*.76)} 2Z" fill="url(#${n}_foam)" stroke="#c09a6c" stroke-width="1.1"/>
        <path d="M-20 -6Q-10 -10 -4 -6 M0 -13Q9 -17 15 -11 M11 -4Q20 -8 26 -4" stroke="#fff2d8" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${Array.from({length:11},(_,i)=>{const xx=(i%6-2.5)*8.5,yy=-2-Math.floor(i/6)*7-Math.sin(i*1.7)*3;return `<circle cx="${fmt(xx)}" cy="${fmt(yy)}" r="${i%3===0?1.6:1.05}" fill="#784b31" opacity=".85"/>`;}).join('')}
      </g>`;
    }else if(s.id==='cappuccino'){
      art+=`<g transform="translate(0 ${fmt(y-1)}) scale(${a})">
        <path d="M-${fmt(rx*.85)} 1Q-${fmt(rx*.68)} -17 0 -21Q${fmt(rx*.68)} -17 ${fmt(rx*.85)} 1A${fmt(rx*.85)} 8 0 0 1 -${fmt(rx*.85)} 1Z" fill="url(#${n}_foam)" stroke="#c09a6c" stroke-width=".9"/>
        <path d="M-${fmt(rx*.53)} -7Q0 -17 ${fmt(rx*.53)} -7" stroke="#fff8e9" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        ${Array.from({length:7},(_,i)=>`<circle cx="${fmt(Math.cos(i*.92)*rx*.51)}" cy="${fmt(-7+Math.sin(i*.92)*4)}" r="${i%2?.8:1.2}" fill="#a27a52" opacity=".6"/>`).join('')}
      </g>`;
    }else if(/caramel|mocha|choc|cocoa/.test(k)){
      art+=`<g opacity="${a}"><path d="M-${fmt(rx*.72)} ${fmt(y-3)} Q-${fmt(rx*.28)} ${fmt(y-14)} 0 ${y} T${fmt(rx*.67)} ${fmt(y+3)} M-${fmt(rx*.62)} ${fmt(y+6)} Q-${fmt(rx*.2)} ${fmt(y-5)} ${fmt(rx*.45)} ${fmt(y+6)}" fill="none" stroke="${/choc|mocha/.test(k)?'#704025':acc}" stroke-width="2.2" stroke-linecap="round"/></g>`;
    }else if(/matcha|chamomile|tea|mint|herb/.test(k)){
      art+=`<g transform="translate(0 ${y}) scale(${a})"><path d="M0 4 Q-25 -7 -18 -12 Q-5 -14 0 4 Q12 -15 21 -10 Q22 -2 0 4Z" fill="${acc}" stroke="#68825b" stroke-width=".8"/><path d="M-14 -10L0 4 16 -9" fill="none" stroke="#cfdfaa" stroke-width="1"/></g>`;
    }else if(s.id==='macchiato'){
      art+=`<ellipse cy="${fmt(y-.5)}" rx="${fmt(rx*.27*a)}" ry="${fmt(rx*.13*a)}" fill="${foam}" stroke="#d4ae7e" stroke-width=".65"/>`;
    }else if(isFoam(s)){
      art+=`<g transform="translate(0 ${fmt(y-1)}) scale(${a} ${fmt(a*.42)})"><path d="M0 24 C-12 9 -29 -2 -23 -13 C-19 -25 -9 -23 0 -12 C9 -23 19 -25 23 -13 C29 -2 12 9 0 24Z" fill="${foam}" stroke="#b38358" stroke-width="1.3"/></g>`;
    }else{
      art+=`<path d="M-${fmt(rx*.65)} ${fmt(y-2)} Q0 ${fmt(y-12*a)} ${fmt(rx*.65)} ${fmt(y-2)}" stroke="${acc}" stroke-width="2" fill="none" opacity=".85"/>`;
    }
    if(gold){
      // Gold decoration exists only if actual selected Mastercraft gear allows
      // it; house Golden Hour is honey/sunset colored, never gold flakes.
      if(s.id==='the_void')art+=`<ellipse cy="${y}" rx="${fmt(rx*.98)}" ry="7" fill="none" stroke="#f1cb6c" stroke-width="1.2" transform="rotate(-7 0 ${y})"/>`;
      for(let i=0;i<6;i++){
        const x=Math.cos(i*1.83)*rx*.8,yy=y+Math.sin(i*1.83)*9;
        art+=`<path d="M${fmt(x)} ${fmt(yy)}l3 -3 2 2 -2 3Z" fill="#e4ba5d" stroke="#ffe7a3" stroke-width=".6"/>`;
      }
    }
    if(s.tier==='mastercraft'&&!gold&&['aurora_brew','barista_secret','galaxy_brew'].includes(s.id)){
      art+=`<ellipse cy="${y}" rx="${fmt(rx*.93)}" ry="12" fill="none" stroke="${foam}" stroke-width=".8" stroke-dasharray="2 5" opacity=".85"/>`;
      for(let i=0;i<4;i++){const x=Math.cos(i*1.7)*rx*.74,yy=y+Math.sin(i*1.7)*8;art+=`<path d="M${fmt(x-1.5)} ${fmt(yy)}h3m-1.5 -1.5v3" stroke="${foam}" stroke-width=".9"/>`;}
    }
    return `<g data-accent="${esc(s.accent||s.profile.accents?.[0]||'finish')}" opacity="${a}">${art}</g>`;
  }
  function cakeLayerCount(s){
    if(s.done)return 3;
    const layers=s.stages.map((st,i)=>st.action==='layer'&&/sponge/i.test(st.ingredient)?i:-1).filter(i=>i>=0);
    if(!layers.length)return null;
    if(s.index<layers[0])return 0;
    if(s.index===layers[0])return s.fraction>=.8?1:0;
    if(s.index<layers[1])return 1;
    if(s.index===layers[1])return 1+Number(s.fraction>=.40)+Number(s.fraction>=.90);
    return 3;
  }
  function gelatoCount(s){
    const i=s.stages.findIndex(st=>st.action==='layer'&&/gelato/i.test(st.ingredient));
    return s.index<i?0:s.index>i||s.done?2:Math.floor(ease(phase(s.fraction,.17,.86))*2+1e-8);
  }
  function birthdayCake(s,n,x,baseY,zoom=1){
    // Real tiers, not a glass filled with cake-colored liquid. Each sponge
    // tier is revealed by study progress; later steps frost and finish it.
    const layers=s.stages.map((step,i)=>step.action==='layer'&&/sponge/i.test(step.ingredient)?i:-1).filter(i=>i>=0);
    const layerCount=cakeLayerCount(s),q=layerCount===null?clamp(s.fill):layerCount/3,frostingStart=s.stages.findIndex(step=>/buttercream|frosting|icing/i.test(step.ingredient)),
      ganacheStart=s.stages.findIndex(step=>/ganache|chocolate drizzle/i.test(step.ingredient)),
      confettiStart=s.stages.findIndex(step=>/sprinkle|confetti/i.test(step.ingredient)),
      candleStart=s.stages.findIndex(step=>/candle/i.test(step.ingredient));
    const amount=index=>index<0?0:clamp(s.index-index+s.fraction);
    const frosting=s.done?1:layers.length?amount(layers[layers.length-1]):amount(frostingStart),ganache=s.done?1:amount(ganacheStart),
      confetti=s.done?1:amount(confettiStart),candle=s.done?1:amount(candleStart);
    const widths=[57,43,29],heights=[35,30,26];let bottom=0,tierMarkup='';
    for(let i=0;i<3;i++){
      const growth=layerCount===null?ease(clamp((q-i/3)/(1/3))):Number(i<layerCount),w=widths[i],h=heights[i]*growth,top=bottom-h;
      if(growth>.001){
        const sponge='url(#'+n+'_sponge)',side=i===1?'#c5795d':'#ac754c';
        tierMarkup+=`<g data-cake-tier="${i+1}" opacity="${fmt(Math.min(1,growth*5))}">
          <path d="M-${w} ${fmt(top)}V${fmt(bottom)} Q0 ${fmt(bottom+12)} ${w} ${fmt(bottom)} V${fmt(top)}Z" fill="${sponge}" stroke="${side}" stroke-width="1.1"/>
          <ellipse cy="${fmt(top)}" rx="${w}" ry="${fmt(w*.19)}" fill="#edd0a5" stroke="${side}" stroke-width="1"/>
          ${Array.from({length:8},(_,j)=>`<ellipse cx="${fmt((j/7-.5)*w*1.67)}" cy="${fmt(top+h*(.16+(j%3)*.2))}" rx="${fmt(.6+(.35*(j%3)))}" ry=".65" fill="#54301d" opacity=".2"/>`).join('')}
          <path d="M-${w-1} ${fmt(top+h*.44)} Q0 ${fmt(top+h*.44+9)} ${w-1} ${fmt(top+h*.44)}" stroke="#f8e3b9" stroke-width="${fmt(4*growth)}" fill="none"/>
          <path d="M-${w-5} ${fmt(top+h*.13)} Q-${fmt(w*.52)} ${fmt(top+h*.35)} -${fmt(w*.4)} ${fmt(top+h*.7)}" stroke="#f1c695" stroke-width="1.8" opacity=".65" fill="none"/>
          <g opacity="${fmt(frosting)}"><path d="M-${w} ${fmt(top)}V${fmt(bottom)} Q0 ${fmt(bottom+12)} ${w} ${fmt(bottom)} V${fmt(top)}Z" fill="url(#${n}_frost)" stroke="#c8a780"/><ellipse cy="${fmt(top)}" rx="${w}" ry="${fmt(w*.19)}" fill="#fff2da" stroke="#e5c6a4"/><path d="M-${w-3} ${fmt(bottom-5)}Q0 ${fmt(bottom+6)} ${w-3} ${fmt(bottom-5)}" fill="none" stroke="#eac0b0" stroke-width="4.1" stroke-linecap="round"/></g>
          <g opacity="${fmt(ganache)}"><path d="M-${w} ${fmt(top)}Q0 ${fmt(top-13)} ${w} ${fmt(top)}V${fmt(top+11)}Q${fmt(w*.7)} ${fmt(top+4)} ${fmt(w*.55)} ${fmt(top+15)}Q${fmt(w*.42)} ${fmt(top+20)} ${fmt(w*.35)} ${fmt(top+8)}Q0 ${fmt(top+12)} -${fmt(w*.38)} ${fmt(top+8)}Q-${fmt(w*.52)} ${fmt(top+19)} -${fmt(w*.66)} ${fmt(top+10)}L-${w} ${fmt(top+6)}Z" fill="url(#${n}_ganache)"/><ellipse cy="${fmt(top)}" rx="${w}" ry="${fmt(w*.19)}" fill="#a36849" stroke="#855137" stroke-width=".7"/></g>
          <g opacity="${fmt(confetti)}">${Array.from({length:7},(_,j)=>{const xx=(j-3)*w*.22,yy=top+Math.sin(j*1.9)*w*.11;return `<path d="M${fmt(xx)} ${fmt(yy)}l3 -2.8" stroke="${['#e39191','#f0d785','#9ebc90','#df9a65'][j%4]}" stroke-width="2.2" stroke-linecap="round"/>`;}).join('')}</g></g>`;
        bottom=top-2;
      }
    }
    const flame=`<g opacity="${fmt(candle)}" transform="translate(0 ${fmt(bottom-3)})"><rect x="-3" y="-25" width="6" height="25" rx="2" fill="#dca0a0" stroke="#b97676"/><path d="M-2 -20l4 -4m-4 12l4 -4m-4 12l4 -4" stroke="#fff4e0" stroke-width="1.4"/><g opacity="${fmt(s.done?1:ease(phase(candle,.36,.7)))}"><path d="M0 -30Q-7 -38 0 -46Q7 -38 0 -30Z" fill="#efaa54"/><path d="M0 -33Q-3 -38 0 -41Q4 -38 0 -33Z" fill="#fff0a2"/></g></g>`;
    return `<g data-object="serving-vessel" data-vessel="cake" transform="translate(${fmt(x)} ${fmt(baseY-20)}) scale(${fmt(zoom)})">
      <ellipse data-contact-shadow="true" cy="20" rx="85" ry="12" fill="url(#${n}_contact)"/><path d="M-11 0V13Q0 17 11 13V0Z" fill="url(#${n}_ceramic)" stroke="#a48261"/><ellipse cy="15" rx="29" ry="7" fill="url(#${n}_ceramic)" stroke="#a48261"/>
      <ellipse rx="71" ry="12" fill="url(#${n}_saucer)" stroke="#b38c68" stroke-width="1.2"/>
      <g data-layer="drink-liquid">${tierMarkup}</g>${candle>0?flame:''}
    </g>`;
  }
  function cakeAction(s,n,cupX,cupTop){
    const c=palette(s),a=s.action,q=s.fraction,ingredient=String(s.ingredient||'').toLowerCase();
    if(a==='serve'){
      if(s.done)return '';
      const lit=engage(q,.12,.33,.65,.86),x=mix(118,cupX-38,lit),y=mix(212,cupTop-28,lit);
      return `<g data-method="light-candle" opacity="${fmt(1-ease(phase(q,.7,1)))}"><g transform="translate(${fmt(x)} ${fmt(y)}) rotate(-8)"><path d="M-34 12L24 0" stroke="#b78a62" stroke-width="4" stroke-linecap="round"/><path d="M24 0Q20 -10 27 -16Q35 -10 28 0Z" fill="#f3bd72" opacity="${fmt(lit)}"/></g></g>`;
    }
    if(a==='layer'){
      const later=s.stages.slice(0,s.index).some(st=>st.action==='layer'),landed=cakeLayerCount(s);
      const nTier=later?(q<.5?1:2):0,local=later?(q<.5?q*2:(q-.5)*2):q,threshold=.8;
      if(local>=threshold)return '<g data-method="stack-sponge"></g>';
      const carry=ease(phase(local,.04,threshold)),w=[57,43,29][nTier],h=[35,30,26][nTier];
      const x=mix(111,cupX,carry),endY=cupTop-2,y=mix(207,endY,carry)-Math.sin(Math.PI*carry)*23;
      return `<g data-method="stack-sponge">${contact(n,x,219,w+12,8,1-carry*.7)}<g transform="translate(${fmt(x)} ${fmt(y)})"><path d="M-${w+16} 3H${w+8}" stroke="#897764" stroke-width="5" stroke-linecap="round"/><path d="M-${w} -${h}H${w}V0Q0 12 -${w} 0Z" fill="url(#${n}_sponge)" stroke="#87543b"/><ellipse cy="-${h}" rx="${w}" ry="${fmt(w*.19)}" fill="#edd0a5" stroke="#ac7b51"/><path d="M-${w-5} -${fmt(h*.55)}Q0 ${fmt(-h*.55+9)} ${w-5} -${fmt(h*.55)}" fill="none" stroke="#eed6b3" stroke-width="3"/></g></g>`;
    }
    if(/sprinkle|confetti/.test(ingredient)||a==='garnish')return garnishTool(s,n,cupX,cupTop);
    if(a==='pour'||/ganache/.test(ingredient))return `<g data-method="glaze-cake">${pouringTool(s,n,cupX,cupTop,'#875338','ganache-pitcher',q,cupTop+6)}</g>`;
    return `<g data-method="${a==='foam'?'whip-buttercream':'mix-cake-batter'}">${bowl(n,106,174,a==='foam'?'#efd2a4':'#5b3526',s,true)}${stir(s,n,106,171,'whisk')}${ingredientProp(s,52,212,.7)}${ingredientProp(s,159,212,.7)}</g>`;
  }
  function iceFacet(n,size=1){
    // An irregular melted cube, not the former opaque rounded rectangle.
    // The pale top facet refracts light; the face stays partially transparent.
    return `<g data-ice-facet="true" transform="scale(${size})"><path d="M-8 -5L-4 -9 5 -8 9 -3 8 5 3 9 -6 7 -9 2Z" fill="url(#${n}_ice)" stroke="#f6fff8" stroke-opacity=".55" stroke-width=".65" stroke-linejoin="round"/><path d="M-8 -5L-4 -9 5 -8 9 -3 2 -1Z" fill="#fffdf7" opacity=".32"/><path d="M2 -1L3 9 8 5 9 -3Z" fill="#548988" opacity=".16"/><path d="M-4 -6L2 -3 6 -4" fill="none" stroke="#fff" stroke-opacity=".91" stroke-width="1.05" stroke-linecap="round"/></g>`;
  }
  // Solids have a seeded physical layout, not index-based rows. Generate
  // the full pack once per recipe/kind; previously landed pieces never
  // reshuffle when the next piece appears, and earned tiers share the same
  // recipe positions. Candidate centers fall as far as adjacent pieces and
  // the curved interior floor allow, like a tiny bounded gravity packing.
  function solidRandom(key){
    let n=2166136261;
    for(const char of String(key))n=Math.imul(n^char.charCodeAt(0),16777619);
    n=(n>>>0)||1;
    return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};
  }
  const solidPacks=new Map();
  function solidCount(s,kind){
    return kind==='pearls'?8:cleanHigh(s.id)?(s.id==='aurora_brew'?1:2):4;
  }
  function baseSolidPack(s,kind){
    const key=s.id+'|'+kind,prior=solidPacks.get(key);
    if(prior)return prior;
    const g=vesselShape(s.profile),r=g.width,h=g===shapes.flute?75:g.height,
      ice=kind==='ice',quiet=ice&&cleanHigh(s.id),random=solidRandom(key),pack=[];
    // Brown-sugar boba can contain both solids. Its ice must rest above
    // already-deposited dense pearls rather than intersect their pile.
    const support=ice&&s.profile.stages.some(step=>step.action==='pearls')?baseSolidPack(s,'pearls'):[];
    const innerHalf=r*(g===shapes.tall||g===shapes.glass?.75:.66)-1.5;
    const clusterX=ice?0:mix(-r*.18,r*.18,random());
    for(let i=0;i<solidCount(s,kind);i++){
      // Pearls occupy different depths of the curved glass base. Rear
      // pearls project higher and slightly smaller than those at the front.
      const z=ice?0:i===0?mix(.03,.2,random()):random();
      const size=ice?(quiet?(s.id==='aurora_brew'?.86:.98):1)*mix(.85,1.03,random()):mix(4.7,5.7,random())*mix(1,.83,z);
      const radius=ice?size*10.4:size;
      const limit=Math.max(2,innerHalf-radius),angle=ice?mix(-55,55,random()):mix(-15,15,random()),
        depthOffset=ice?0:mix(.5,9.5,z);
      let best=null;
      // The best of bounded, reproducible trial x positions settles against
      // the floor or the nearest lower solids. A small seeded score jitter
      // avoids unnaturally even spacing on a nearly flat bottom.
      for(let k=0;k<48;k++){
        const x=mix(-limit,limit,random());
        const floor=h-(ice?6:4)-(Math.abs(x)/limit)**2*2.6-radius-depthOffset;
        let y=floor;
        for(const other of [...support,...pack]){
          // Front/rear pearls can overlap slightly in projection, even
          // though they remain separate physical spheres in the cup.
          const overlap=ice?.55:Math.min(radius,other.radius)*.34;
          const gap=radius+other.radius-overlap,dx=Math.abs(x-other.x);
          if(dx<gap)y=Math.min(y,other.y-Math.sqrt(Math.max(0,gap*gap-dx*dx)));
        }
        const score=y-random()*(ice?4.2:3.6)-(ice?0:Math.abs(x-clusterX)*.20);
        if(!best||score>best.score)best={x,y,score};
      }
      pack.push(Object.freeze({x:best.x,y:best.y,size,radius,angle,z}));
    }
    const frozen=Object.freeze(pack);
    solidPacks.set(key,frozen);
    return frozen;
  }
  function visibleLiquid(s){
    const hasLiquid=s.stages.slice(0,s.index+1).some((step,i)=>liquidActions.has(step.action)&&!['ice','pearls'].includes(step.action)&&s.fill>(i?s.fills[i-1]:0)&&s.fills[i]>(i?s.fills[i-1]:0));
    return hasLiquid||s.done?clamp(s.fill):0;
  }
  function solidLayout(s,kind,liquid=visibleLiquid(s)){
    const pack=baseSolidPack(s,kind);
    if(kind==='pearls')return pack; // dense tapioca never floats with the milk
    const g=vesselShape(s.profile),h=g===shapes.flute?75:g.height;
    // The seeded ice pile lifts together as the liquid surface reaches it.
    // Its top facet stays beneath the rim (where the vessel clip begins).
    const highest=Math.min(...pack.map(v=>v.y-v.radius)),surface=h*(1-clamp(liquid)*.94),
      lift=Math.max(0,highest-Math.max(2,surface-4));
    return pack.map(v=>({...v,y:v.y-lift}));
  }
  function solidArt(n,kind,v,settled=false){
    if(kind==='ice')return iceFacet(n,v.size);
    const r=v.size;
    return `<circle${settled?' data-material="tapioca"':''} r="${fmt(r)}" fill="url(#${n}_pearl)" stroke="#412b22" stroke-width=".35"/><ellipse cx="${fmt(-r*.29)}" cy="${fmt(-r*.37)}" rx="${fmt(r*.24)}" ry="${fmt(r*.125)}" fill="#f2d4ad" opacity="${fmt(.45*(1-.3*(v.z||0)))}"/>`;
  }
  function solidOpacity(s,kind,liquid){
    if(kind==='pearls')return 1;
    if(!cleanHigh(s.id))return .83;
    return mix(.83,s.id==='aurora_brew'?.50:.64,ease(phase(liquid,.04,.2)));
  }
  function scatterTray(seed,count,rx,ry){
    // A shallower source bowl/scoop uses seeded loose scatter, not a grid.
    const random=solidRandom(seed),out=[];
    for(let i=0;i<count;i++){
      const theta=random()*Math.PI*2,dist=Math.sqrt(random());
      out.push({x:Math.cos(theta)*dist*rx,y:Math.sin(theta)*dist*ry,angle:mix(-52,52,random())});
    }
    return out.sort((a,b)=>a.y-b.y);
  }
  // Two milk drinks need an optical blend rather than stacked, opaque
  // ingredient bands. Retain the real, tier-specific volume and foam cap.
  function recipeBlend(s){
    if(s.id==='matcha_latte'){
      const seed=s.stages[1].color||'#4e803d',
        milk=ease(phase(s.fill,s.fills[2],s.fills[3])),
        mingle=s.stages[4].action==='mix'?ease(phase(s.fill,s.fills[3],s.fills[4])):milk*.55;
      return [blendColor(seed,blendColor('#eff1dd','#d7e6c3',mingle),milk),
        blendColor(seed,blendColor('#b5cd99','#aec792',mingle),milk),
        blendColor(seed,blendColor('#6e9b50','#7da75b',mingle),milk)];
    }
    if(s.id==='boba'){
      const syrup=s.stages[0].color||'#693916',
        tea=ease(phase(s.fill,s.fills[2],s.fills[3])),
        milk=s.tier==='mastercraft'?tea:ease(phase(s.fill,s.fills[3],s.fills[4]));
      return [
        blendColor(blendColor(syrup,'#bc8a58',tea),'#e6c59c',milk),
        blendColor(blendColor(syrup,'#a36a37',tea),'#d4a571',milk),
        blendColor(syrup,'#975b2c',tea)];
    }
    return null;
  }
  function brownSugarCoating(s,n){
    if(s.id!=='boba')return '';
    const coated=ease(phase(s.fill,0,s.fills[0]));
    // The coating is caramel on the inner wall, not floating central
    // stripes. Three tapered, asymmetrical trails vanish into the syrup
    // at the foot and remain behind the naturally settled pearls.
    return `<g data-boba-sugar-coating="true" data-craft-key="brown-sugar-coating" opacity="${fmt(coated)}" fill="url(#${n}_caramelWall)">
      <path d="M-39 24Q-31 9 -32 29C-33 46 -25 56 -27 75Q-30 94 -19 114L-13 121H-33Q-38 88 -34 72Q-31 51 -39 24Z"/>
      <path d="M39 15Q32 26 34 42C38 57 26 66 29 85Q33 101 18 117L14 121H34Q39 90 35 76Q41 48 39 15Z"/>
      <path d="M-25 72Q-20 65 -20 79C-22 94 -13 112 -6 121H-17Q-23 103 -25 72Z" opacity=".66"/>
      <path d="M-32 40Q-26 56 -29 72M33 47Q33 59 29 69" fill="none" stroke="#e6b16d" stroke-width="1.2" stroke-opacity=".38" stroke-linecap="round"/>
    </g>`;
  }
  function liquidSurface(n,radius,y,ry,tone){
    // A single apparent liquid surface. The front arc is the meniscus, not
    // another stripe through the cup; both are clipped to the same vessel.
    return `<g data-liquid-surface="true"><ellipse cx="0" cy="${y}" rx="${radius}" ry="${ry}" fill="url(#${n}_surfaceTone)" stroke="${blendColor(tone,'#291b12',.25)}" stroke-width=".65"/><path d="M-${radius} ${y} A${radius} ${ry} 0 0 0 ${radius} ${y}" stroke="#fff2d6" stroke-opacity=".29" stroke-width=".8" fill="none"/><path d="M-${fmt(radius*.67)} ${fmt(y-ry*.62)} Q-${fmt(radius*.30)} ${fmt(y-ry*1.06)} ${fmt(radius*.03)} ${fmt(y-ry*.92)}" stroke="#fffaf0" stroke-opacity=".26" stroke-width=".8" fill="none" stroke-linecap="round"/></g>`;
  }
  function servingPlate(s,n,r,h,g){
    if(g.foot&&g===shapes.flute)return `<ellipse cy="${fmt(h+3)}" rx="${r+12}" ry="7" fill="url(#${n}_glassbase)" stroke="#d1c2aa" stroke-opacity=".62" stroke-width="1"/><path d="M-${fmt(r*.7)} ${fmt(h+2)} Q0 ${fmt(h+6)} ${fmt(r*.7)} ${fmt(h+2)}" stroke="#fff3de" stroke-opacity=".7" stroke-width="1" fill="none"/>`;
    const saucer=g.handle||g===shapes.bowl;
    return saucer?`<g data-material="porcelain"><ellipse cy="${fmt(h+5)}" rx="${r+19}" ry="10.5" fill="url(#${n}_saucerlip)"/><ellipse cy="${fmt(h+2)}" rx="${r+19}" ry="11" fill="url(#${n}_saucer)" stroke="#f7ecda" stroke-width=".65"/><ellipse cy="${h}" rx="${r+5}" ry="6.1" fill="#9d866d" opacity=".3"/><path d="M-${r+14} ${fmt(h+4)} Q0 ${fmt(h+17)} ${r+14} ${fmt(h+4)}" stroke="#fff9ea" stroke-opacity=".55" stroke-width="1" fill="none"/></g>`:`<g data-material="cork"><ellipse cy="${fmt(h+4)}" rx="${r+10}" ry="7.1" fill="#694a36"/><ellipse cy="${fmt(h+1.5)}" rx="${r+10}" ry="7" fill="url(#${n}_coaster)" stroke="#c29b70" stroke-opacity=".54" stroke-width=".6"/><path d="M-${fmt(r*.91)} ${fmt(h+3)} Q0 ${fmt(h+13)} ${fmt(r*.91)} ${fmt(h+3)}" stroke="#d6a77e" stroke-opacity=".28" stroke-width=".7" fill="none"/></g>`;
  }
  function vessel(s,n,x,baseY,scale=1){
    if(s.id==='birthday_cake')return birthdayCake(s,n,x,baseY,scale);
    const g=vesselShape(s.profile),r=g.width,h=g.height,depth=g===shapes.flute?75:h,colors=palette(s);
    const liquid=visibleLiquid(s),surface=fmt(depth*(1-liquid*.94)),
      topRx=fmt(mix(r*(g===shapes.flute?.20:.64),r*.925,liquid)),topRy=fmt(mix(r*.19,r*.28,liquid)), finishStage=s.stages.findIndex(v=>['art','garnish','serve'].includes(v.action)),
      finish=finishStage<0?ease(phase(s.p,83,100)):clamp((s.index-finishStage+s.fraction)/Math.max(1,s.stageCount-finishStage));
    const blended=recipeBlend(s);
    const clean=cleanHigh(s.id),bands=clean?cleanLiquidBands(s):null,fillColor=blended?blended[0]:clean?(bands.find(b=>liquid<=b.end+1e-9)||bands[bands.length-1]).fill:layerTone(s),k=keywords(s),ice=!['affogato','🥤 Smoothie'].includes(s.id)&&s.stages.some(step=>step.action==='ice'),pearls=s.stages.some(step=>step.action==='pearls'),cake=/birthday.cake/.test(k);
    const actionAmount=kind=>s.stages.slice(0,s.index).some(i=>i.action===kind)?1:s.action===kind?ease(phase(s.fraction,.17,.86)):0;
    const iceAmount=actionAmount('ice'),pearlsAmount=actionAmount('pearls');
    const artAt=s.done?1:finish;
    const added=s.stages.slice(0,s.index+1).filter((st,i)=>liquidActions.has(st.action)&&!['ice','pearls','foam'].includes(st.action)&&s.fills[i]>(i?s.fills[i-1]:0)&&s.fill>(i?s.fills[i-1]:0));
    const pureWater=added.length>0&&added.every(st=>/^(?:warm|hot|cold|filtered|cool|sparkling)?\s*water$|^clear tonic$/i.test(String(st.ingredient).trim()));
    let content='';
    if(s.action==='warm'&&s.warmFill>0){
      const waterY=fmt(depth*(1-s.warmFill*.94)),waterRx=fmt(mix(r*.50,r*.87,s.warmFill));
      content+=`<rect data-rinse-water="true" x="-65" y="${waterY}" width="130" height="${fmt(depth+12-waterY)}" fill="#bad1cd" opacity=".48"/><ellipse cy="${waterY}" rx="${waterRx}" ry="${fmt(r*.18)}" fill="#c2d9d3" fill-opacity=".66" stroke="#e9eee0" stroke-width=".7"/>`;
    }
    if(liquid>0&&clean){
      // Painted bands are contiguous rectangles clipped by the same physical
      // vessel, and grow with exact current fill. No stroke stack or extra
      // art/garnish-derived liquid strata.
      let lower=0;
      for(const [i,band] of bands.entries()){
        const end=Math.min(liquid,band.end),top=fmt(depth*(1-end*.94)),bottom=fmt(depth*(1-lower*.94));
        if(end>lower+1e-8){const height=fmt(bottom-top+(i===0?12:0));content+=`<rect data-liquid-band="${i+1}" x="-65" y="${top}" width="130" height="${height}" fill="${band.fill}"/><rect x="-65" y="${top}" width="130" height="${height}" fill="url(#${n}_bandOptics)"/>`;}
        lower=Math.max(lower,end);
      }
      // Keep the actual transparent glass contour and quiet surface ellipse.
      if(rarityEffects?.has(s.id))content+=rarityEffects.liquid(s,n,{h,r,surface});
      content+=pureWater?`<ellipse data-liquid-surface="true" cy="${surface}" rx="${topRx}" ry="${topRy}" fill="#b7cfcd" fill-opacity=".43" stroke="#e5e9e0" stroke-opacity=".8" stroke-width=".8"/>`:`${liquidSurface(n,topRx,surface,topRy,fillColor)}`;
    }else if(liquid>0){
      content+=pureWater?`<rect data-water-body="true" x="-65" y="${surface}" width="130" height="${fmt(depth+12-surface)}" fill="#b5cbc9" opacity=".34"/>`:`<rect x="-65" y="${surface}" width="130" height="${fmt(depth+12-surface)}" fill="url(#${n}_${blended?'recipeBlend':'beverage'})" opacity="${s.id==='americano'?fmt(mix(.34,1,ease(phase(s.fill,.52,.90)))):1}"/>`;
      if(!blended&&!pureWater&&s.id!=='americano'&&(s.stages.some(step=>step.action==='layer')||/macchiato|dalgona|egg.coffee|condensed|golden|aurora|affogato/.test(k))){
        let previous=0;
        for(let i=0;i<=s.index;i++){
          const stop=Math.min(s.fill,s.fills[i]);
          if(stop<=previous||['ice','pearls','foam','art','garnish','serve'].includes(s.stages[i].action)){previous=stop;continue;}
          const top=fmt(depth*(1-stop*.94)),bottom=fmt(depth*(1-previous*.94)),band=color(s.stages[i].color,colors.base);
          content+=`<path d="M-65 ${top} Q-20 ${fmt(top-3)} 0 ${fmt(top+2)} T65 ${top} V${bottom+2}H-65Z" fill="${band}" opacity=".85"/>`;
          previous=stop;
        }
      }
      if(rarityEffects?.has(s.id))content+=rarityEffects.liquid(s,n,{h,r,surface});
      content+=pureWater?`<ellipse data-liquid-surface="true" cy="${surface}" rx="${topRx}" ry="${topRy}" fill="#b7cfcd" fill-opacity=".43" stroke="#e5e9e0" stroke-opacity=".8" stroke-width=".8"/>`:`${liquidSurface(n,topRx,surface,topRy,fillColor)}`;
      // A foaming stage changes the upper cap rather than recolouring the
      // existing coffee body. This is also true for tea/whipped cocoa.
      let foamVolume=0,foamTone=colors.foam;
      for(let i=0;i<=s.index;i++){
        const step=s.stages[i],prev=i?s.fills[i-1]:0;
        if(step.action==='foam'&&prev>.1&&s.fills[i]>prev){
          const portion=Math.max(0,Math.min(s.fill,s.fills[i])-prev);
          foamVolume=portion;foamTone=color(step.color,colors.foam);
        }else if(i<s.index&&['pour','layer','mix','brew'].includes(step.action)&&s.fills[i]>prev)foamVolume=0;
      }
      if(foamVolume>.002){
        const capBottom=fmt(surface+depth*.94*foamVolume);
        content+=`<g data-foam-cap="true"><path d="M-65 ${surface}H65V${capBottom}Q0 ${fmt(capBottom+3)} -65 ${capBottom}Z" fill="${foamTone}"/><ellipse cy="${surface}" rx="${topRx}" ry="${topRy}" fill="url(#${n}_foam)" opacity=".9"/></g>`;
      }
      if(isFoam(s)&&liquid>.24){
        const foamAmount=s.stages.slice(0,s.index).some(step=>step.action==='foam')?1:s.action==='foam'?ease(s.fraction):0;
        const crema=['espresso','flat_white','macchiato','cappuccino','☕ Coffee','🍵 Matcha','matcha_latte'].includes(s.id);
        const strength=fmt(clamp(Math.max(foamAmount,crema?.48:0)*(liquid-.21)*1.5));
        if(strength>0){
          const foamInk=crema?colors.accent:'url(#'+n+'_foam)';
          content+=`<g data-liquid-foam="true" opacity="${strength}"><ellipse cy="${fmt(surface-.32)}" rx="${topRx}" ry="${topRy}" fill="${foamInk}"/>${Array.from({length:9},(_,i)=>{const angle=.25+i*Math.PI/5,xx=Math.cos(angle)*topRx*(.62+(i%3)*.08),yy=surface+Math.sin(angle)*topRy*.76;return `<circle cx="${fmt(xx)}" cy="${fmt(yy)}" r="${fmt(.48+(i%3)*.18)}" fill="#503521" opacity=".27" stroke="#fff3ce" stroke-width=".35" stroke-opacity=".7"/>`;}).join('')}</g>`;
        }
      }
      if(/soda|lemonade|sparkling|aurora/.test(k)){
        for(let i=0;i<5;i++)content+=motion('bubble',i,{x:-r*.5+i*r*.25,y:h-5,span:Math.max(1,h-surface-7),scale:1.4+(i%2)},s,colors.foam);
      }
    }
    if(s.id==='boba')content+=brownSugarCoating(s,n);
    for(const [kind,amount] of [['ice',ice?iceAmount:0],['pearls',pearls?pearlsAmount:0]]){
      if(amount<=0)continue;
      const layout=solidLayout(s,kind,liquid),count=Math.floor(amount*layout.length+1e-8),opacity=solidOpacity(s,kind,liquid);
      const items=layout.slice(0,count).map((v,i)=>({v,i}));
      // Painter's order follows depth, not arrival; retained keys preserve
      // each piece's identity even when a later front pearl covers it.
      if(kind==='pearls')items.sort((a,b)=>b.v.z-a.v.z);
      for(const {v,i} of items){
        const quiet=kind==='ice'&&clean?' data-quiet-ice="true"':'';
        content+=`<g data-deposited-solid="${kind}" data-solid-index="${i}" data-craft-key="settled-${kind}-${i}"${quiet} data-solid-depth="${fmt(v.z||0)}" transform="translate(${fmt(v.x)} ${fmt(v.y)}) rotate(${fmt(v.angle)})" opacity="${fmt(opacity)}">${solidArt(n,kind,v,true)}</g>`;
      }
    }
    if(cake&&liquid>.5)content+=`<path d="M-60 ${fmt(h*.42)} Q0 ${fmt(h*.49)} 60 ${fmt(h*.42)} M-60 ${fmt(h*.69)} Q0 ${fmt(h*.76)} 60 ${fmt(h*.69)}" stroke="${colors.foam}" stroke-width="5" fill="none"/>`;
    return `<g data-object="serving-vessel" data-vessel="${esc(s.profile.vessel)}" transform="translate(${fmt(x)} ${fmt(baseY-h*scale)}) scale(${fmt(scale)})">
      <defs>
        <clipPath id="${n}_vessel"><path d="${g===shapes.flute?'M-29 0Q-33 53 -8 74Q0 78 8 74Q33 53 29 0Z':g.path}"/><ellipse rx="${r}" ry="${fmt(r*.29)}"/></clipPath>
        ${blended?`<linearGradient id="${n}_recipeBlend" x1=".1" y1="0" x2=".24" y2="1"><stop stop-color="${blended[0]}"/><stop offset=".47" stop-color="${blended[1]}"/><stop offset=".87" stop-color="${blended[2]}"/><stop offset="1" stop-color="${blendColor(blended[2],'#51351f',.12)}"/></linearGradient>`:''}${s.id==='boba'?`<linearGradient id="${n}_caramelWall" x1=".05" x2=".24" y1="0" y2="1"><stop stop-color="#b77a3c" stop-opacity=".69"/><stop offset=".43" stop-color="#86451d" stop-opacity=".85"/><stop offset="1" stop-color="#5d3018" stop-opacity=".94"/></linearGradient>`:''}<linearGradient id="${n}_beverage" x2=".15" y2="1"><stop stop-color="${blendColor(fillColor,'#faf1ce',.15)}"/><stop offset=".4" stop-color="${fillColor}"/><stop offset="1" stop-color="${blendColor(fillColor,'#22160c',.16)}"/></linearGradient>
        <radialGradient id="${n}_surfaceTone" cx=".36" cy=".22" r=".78"><stop stop-color="${blendColor(fillColor,'#fff4dc',.18)}"/><stop offset=".60" stop-color="${fillColor}"/><stop offset=".89" stop-color="${blendColor(fillColor,'#25180f',.12)}"/><stop offset="1" stop-color="${blendColor(fillColor,'#25180f',.28)}"/></radialGradient>
      </defs>
      <ellipse data-contact-shadow="true" cx="6" cy="${fmt(h+7)}" rx="${r+31}" ry="12.5" fill="url(#${n}_contact)"/>
      ${servingPlate(s,n,r,h,g)}
      <g data-vessel-body="true" transform="rotate(${fmt(s.warmTilt||0)} 0 ${h})">
      ${g===shapes.bowl?`<path d="M-18 ${h-4}h36l-3 7h-30Z" fill="url(#${n}_ceramic)" stroke="#a98763"/>`:''}
      ${g.handle?`<g data-material="glass-handle"><path d="M${fmt(r-2)} 8 C${r+30} 3 ${r+30} 40 ${fmt(r-7)} 44" fill="none" stroke="#4c4134" stroke-opacity=".43" stroke-width="10.5" stroke-linecap="round"/><path d="M${fmt(r-2)} 7 C${r+30} 2 ${r+30} 40 ${fmt(r-7)} 44" fill="none" stroke="url(#${n}_glass)" stroke-width="8.6" stroke-linecap="round"/><path d="M${fmt(r-1)} 5 C${r+22} -1 ${r+32} 24 ${fmt(r+16)} 34" fill="none" stroke="#fffdf2" stroke-opacity=".65" stroke-width="1.6" stroke-linecap="round"/></g>`:''}
      <path d="${g.path}" fill="url(#${n}_glass)" stroke="#8f7d6a" stroke-opacity=".68" stroke-width="1.05"/>
      <ellipse rx="${r}" ry="${fmt(r*.3)}" fill="#5a4433" fill-opacity=".13" stroke="url(#${n}_rim)" stroke-width="1.4"/>
      <g data-layer="drink-liquid" clip-path="url(#${n}_vessel)">${content}${liquid>0?`<path d="${g.path}" fill="url(#${n}_refract)"/>`:''}</g>
      <path data-material="glass" d="${g.path}" fill="url(#${n}_glass)" fill-opacity=".75" stroke="#a89680" stroke-opacity=".75" stroke-width=".8"/>
      <g clip-path="url(#${n}_vessel)" data-glass-reflection="true">
        ${g!==shapes.flute?`<path d="${g.path}" fill="none" stroke="url(#${n}_rim)" stroke-width="2.5" stroke-opacity=".36"/><path d="M-${fmt(r*.94)} ${fmt(h-8)} Q0 ${fmt(h+5)} ${fmt(r*.94)} ${fmt(h-8)} V${fmt(h+4)}H-${fmt(r*.94)}Z" fill="url(#${n}_glassbase)" opacity=".65"/>`:''}
        <path d="M-${fmt(r*.77)} 5 Q-${fmt(r*.83)} ${fmt(depth*.40)} -${fmt(r*(g===shapes.flute?.40:.62))} ${fmt(depth*.84)}" stroke="url(#${n}_glint)" stroke-width="${g===shapes.tall?'3':'2.5'}" fill="none" stroke-linecap="round"/>
        <path d="M${fmt(r*.87)} 6 Q${fmt(r*.85)} ${fmt(depth*.39)} ${fmt(r*(g===shapes.flute?.42:.71))} ${fmt(depth*.71)}" stroke="#fff8eb" stroke-width=".85" fill="none" stroke-linecap="round" opacity=".37"/>
      </g>
      ${ice&&iceAmount>0&&liquid>.30&&!['aurora_brew','galaxy_brew'].includes(s.id)?`<g data-condensation="true" clip-path="url(#${n}_vessel)" opacity="${fmt(Math.min(.72,liquid))}">${[[-.72,.37,1.2],[-.67,.48,.8],[-.81,.57,1.5],[.71,.39,1.1],[.57,.72,1.35],[.68,.79,.9]].map(([xx,yy,rr])=>`<ellipse cx="${fmt(r*xx)}" cy="${fmt(depth*yy)}" rx="${rr}" ry="${fmt(rr*1.28)}" fill="url(#${n}_condensate)"/>`).join('')}</g>`:''}
      ${s.id==='🍵 Matcha'?`<g data-material="glazed-stoneware"><path d="M-58 0Q0 32 58 0Q49 38 18 45Q0 50 -18 45Q-49 38 -58 0Z" fill="url(#${n}_stoneware)" stroke="#666951" stroke-width="1"/><path d="M-52 8Q0 32 52 8" stroke="#d2d2ae" stroke-opacity=".64" stroke-width="1.15" fill="none"/>${Array.from({length:9},(_,i)=>`<circle cx="${(i-4)*9.1}" cy="${fmt(26+(i%3)*3-Math.abs(i-4)*2)}" r=".55" fill="#484e34" opacity=".22"/>`).join('')}</g>`:''}
      <ellipse rx="${r}" ry="${fmt(r*.30)}" fill="none" stroke="url(#${n}_rim)" stroke-width="1.65"/>
      <path d="M-${r} 0 A${r} ${fmt(r*.30)} 0 0 0 ${r} 0" fill="none" stroke="#fff7e6" stroke-opacity=".68" stroke-width=".95" stroke-linecap="round"/>
      ${s.id==='🍵 Matcha'&&liquid>.001?`<g data-matcha-surface="true"><ellipse cy="${fmt(mix(12,1,liquid))}" rx="${fmt(mix(16,r*.94,liquid))}" ry="${fmt(mix(4,r*.22,liquid))}" fill="${blendColor('#3d702e',colors.accent,liquid*.7)}" stroke="#47653c" stroke-width=".6"/>${Array.from({length:6},(_,i)=>`<circle cx="${fmt(Math.cos(i*2.4)*mix(9,39,liquid))}" cy="${fmt(mix(12,1,liquid)+Math.sin(i*2.4)*mix(2,9,liquid))}" r="${fmt(.45+liquid*.65)}" fill="#c5dca3" opacity="${fmt(.3+liquid*.55)}"/>`).join('')}</g>`:''}
      ${s.action==='warm'&&s.warmFill>.05&&g===shapes.bowl?`<ellipse data-rinse-surface="true" cy="3" rx="${fmt(r*.76*s.warmFill)}" ry="${fmt(r*.17*s.warmFill)}" fill="#b4c8c2" opacity=".54" stroke="#e7eee0" stroke-width=".5"/>`:''}
      ${s.id==='affogato'&&gelatoCount(s)?`<g data-gelato-scoops="true" transform="translate(0 9)">${Array.from({length:gelatoCount(s)},(_,i)=>`<circle data-deposited-scoop="${i+1}" cx="${i?13:-13}" cy="${i?0:-2}" r="${fmt(mix(17,12,phase(s.fill,.3,1)))}" fill="url(#${n}_foam)" stroke="#ba9874"/>`).join('')}</g>`:''}
      ${liquid>.62&&s.id!=='affogato'?embellishment(s,n,topRx,surface,artAt):''}
      </g>
    </g>`;
  }
  // Each decoration uses only tiny attribute changes during a live frame.
  function motionAttrs(kind,i,v,t,reduced){
    if(kind.startsWith('fx-'))return rarityEffects?.motionAttrs(kind,i,v,t,reduced)||{};
    const f=reduced?.38:cycle(t/(kind==='drop'?.68:kind==='steam'?2.5:kind==='bubble'?2.7:kind==='fall'?1.1:2.8)+i*.23);
    if(kind==='drop'||kind==='fall'){
      const y=mix(v.y,v.y+v.span,f),x=v.x+(v.dx||0)*f;
      return {transform:`translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(kind==='fall'?f*90:0)})`,opacity:fmt(Math.sin(Math.PI*f))};
    }
    if(kind==='steam')return {transform:`translate(${fmt(v.x+Math.sin(f*6.283+i)*3)} ${fmt(v.y-f*14)})`,opacity:fmt(Math.sin(Math.PI*f)*.68)};
    if(kind==='bubble')return {transform:`translate(${fmt(v.x+Math.sin(f*6.283+i)*2)} ${fmt(v.y-v.span*f)})`,opacity:fmt(Math.sin(Math.PI*f)*.52)};
    if(kind==='ripple')return {transform:`translate(${fmt(v.x)} ${fmt(v.y)}) scale(${fmt(.22+f*.78)} ${fmt(.12+f*.24)})`,opacity:fmt(Math.sin(Math.PI*f)*.42)};
    if(kind==='scoop')return {transform:`translate(${fmt(v.x)} ${fmt(v.y+Math.sin(f*6.283)*1.15)}) rotate(${fmt(v.span+Math.sin(f*6.283)*1.2)})`};
    if(kind==='press')return {transform:`translate(${fmt(v.x)} ${fmt(v.y+Math.sin(f*Math.PI)*v.span)}) rotate(${fmt(Math.sin(f*6.283)*16)})`};
    if(kind==='whisk')return {transform:`translate(${fmt(v.x+Math.sin(f*6.283)*3)} ${fmt(v.y+Math.cos(f*6.283)*4)}) rotate(${fmt(Math.sin(f*6.283)*9)})`};
    if(kind==='spin')return {transform:`translate(${fmt(v.x)} ${fmt(v.y)}) scale(1 .42) rotate(${fmt(f*360)})`};
    return {};
  }
  function motion(kind,i,v,s,fill='#e7d3ad',shape=''){
    const attrs=motionAttrs(kind,i,v,s.phaseSeconds,s.reduced);
    const metadata=`data-motion="${kind}" data-i="${i}" data-x="${fmt(v.x)}" data-y="${fmt(v.y)}" data-span="${fmt(v.span||0)}" data-dx="${fmt(v.dx||0)}"`;
    let content=shape;
    if(kind==='drop')content=`<path d="M0 -4Q4 0 2 3Q0 5 -2 3Q-4 0 0 -4Z" fill="${fill}"/>`;
    if(kind==='steam')content=`<path d="M0 0 C-9 -9 8 -15 0 -25 Q-4 -32 2 -39" fill="none" stroke="${fill}" stroke-width="2.5" stroke-linecap="round"/>`;
    if(kind==='ripple')content=`<ellipse rx="${fmt(v.span||10)}" ry="${fmt(v.span||10)}" fill="none" stroke="${fill}" stroke-width="1.3"/>`;
    if(kind==='bubble')content=`<circle r="${fmt(v.scale||1.6)}" fill="none" stroke="${fill}" stroke-width="1"/>`;
    return `<g ${metadata} ${Object.entries(attrs).map(([k,val])=>`${k}="${val}"`).join(' ')}>${content}</g>`;
  }
  function vapour(s,x,y){return Array.from({length:3},(_,i)=>motion('steam',i,{x:x+(i-1)*11,y,span:16},s,'#fff8e8')).join('');}
  function droplets(s,x,y,endX,endY,fill){return Array.from({length:4},(_,i)=>motion('drop',i,{x,y,dx:endX-x,span:endY-y},s,fill)).join('');}
  function whisk(s,x,y,metal=false){
    // The powered whisk shares the fixed chassis and immersed coil; the
    // hand whisk keeps a loop of individually curved wires around its tip.
    const shape=metal?'<g data-craft-key="frother-coil" fill="none" stroke-linecap="round"><path d="M0 -40V3" stroke="#5c5044" stroke-width="4"/><path d="M-1 -40V3" stroke="#f6eee1" stroke-width="1.3"/><ellipse cy="6" rx="11" ry="3.4" stroke="#65584a" stroke-width="3.4"/><ellipse cy="6" rx="10" ry="3" stroke="#d7cbb9" stroke-width="1.8"/><path d="M-7 4q2 4 4 0t4 0t4 0t4 0" stroke="#f8efdc" stroke-width="1"/></g>':
      '<g fill="none" stroke-linecap="round"><path d="M0 -49V-19" stroke="#60472f" stroke-width="10"/><path d="M-1.8 -48V-20" stroke="#c8a475" stroke-width="5.4"/><path d="M-3.4 -46V-23" stroke="#e7c89b" stroke-width="1.1"/><path d="M0 -20V-8" stroke="#87796b" stroke-width="6"/><path d="M-1.6 -19V-10" stroke="#fff2da" stroke-width="1.4"/><path d="M0 -9C-18 -5 -25 12 0 15C25 12 18 -5 0 -9 M0 -9C-12 2 -15 13 0 15C15 13 12 2 0 -9 M0 -9Q-5 3 0 15Q5 3 0 -9" stroke="#736558" stroke-width="1.6"/><path d="M0 -8C-16 -3 -21 11 0 14M0 -8C10 1 13 12 0 14" stroke="#f6ebd6" stroke-width=".78"/></g>';
    return motion('whisk',0,{x,y},s,'',shape);
  }
  function bowl(n,x,y,fill,s,swirl=false){
    return `<g data-object="mixing-bowl" transform="translate(${fmt(x)} ${fmt(y)})"><ellipse cy="43" rx="49" ry="7" fill="url(#${n}_contact)"/><path d="M-17 38L-16 43Q0 47 16 43L17 38Z" fill="url(#${n}_saucerlip)" stroke="#90755b" stroke-width=".7"/><path d="M-43 0Q-40 22 -23 34Q0 47 23 34Q40 22 43 0Z" fill="url(#${n}_ceramic)" stroke="#8d7760" stroke-width="1.1"/><path d="M-35 8Q-33 23 -16 34" stroke="#fff4df" stroke-width="2.1" fill="none" stroke-linecap="round" opacity=".8"/><path d="M35 9Q29 27 15 34" stroke="#9c8166" stroke-width="1.3" fill="none" opacity=".65"/><ellipse rx="43" ry="13" fill="#9c8771" stroke="#e8d9c0" stroke-width="1.15"/><ellipse rx="39" ry="11" fill="#746252"/><ellipse rx="36" ry="10" fill="${fill}" stroke="#ad9477" stroke-width=".6"/>${swirl?motion('spin',0,{x:0,y:0},s,'',`<path d="M-27 0Q-14 -22 17 -15Q36 0 16 15Q-15 24 -16 0Q0 -12 12 1" stroke="#fff1d2" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`):''}<path d="M-42 -1Q0 26 42 -1" stroke="#fff7e8" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".8"/></g>`;
  }
  function contact(n,x,y,rx=43,ry=8,opacity=1){
    return `<ellipse data-tool-shadow="true" cx="${fmt(x+4)}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="url(#${n}_contact)" opacity="${fmt(opacity)}"/>`;
  }
  const engage=(q,a=.06,b=.20,c=.79,d=.96)=>ease(phase(q,a,b))*(1-ease(phase(q,c,d)));
  const stageAdds=s=>s.fills[s.index]>(s.index?s.fills[s.index-1]:0)+1e-7;
  const collectorLocations={espresso_machine:[111,163],pour_over:[114,165],cold_brew_tower:[112,171],oat_dispenser:[130,167],syrup_shelf:[112,173]};
  function handoff(s){
    return !!s.tool&&stageAdds(s)&&['brew','pour','layer','mix','foam'].includes(s.action)&&
      (Object.hasOwn(collectorLocations,s.tool)||s.tool==='steam_wand'||s.tool==='frother');
  }
  function collectorInfo(s,liquid){
    const current=handoff(s)&&collectorLocations[s.tool],old=s.stages.slice(0,s.index).map((step,i)=>({step,i})).reverse().find(({step,i})=>step.action==='brew'&&s.fills[i]<=(i?s.fills[i-1]:0));
    if(current){
      const c=palette(s),ink=s.tool==='oat_dispenser'?c.foam:s.tool==='syrup_shelf'?c.accent:c.base;
      return {rest:current,ink};
    }
    if(handoff(s)||!old||!/coffee|espresso|ristretto|concentrat|roast|cold brew|filter/i.test(String(s.ingredient)))return null;
    const {step}=old,origin=collectorLocations[step.tool]||(/cold|cool/i.test(step.ingredient)?[110,180]:[143,174]);
    // A separate station cut moves the collector from its equipment tray
    // onto the worktop. The glass rim is 43px above its contact base.
    const rest=[origin[0],178];
    return {rest,ink:color(step.color,liquid)};
  }
  function flowPose(s,cupX,cupTop,q,kind,collector=null){
    const kettle=kind==='kettle',movingCollector=kind==='brew-collector';
    const warm=s.action==='warm'&&kettle;
    const rest=movingCollector?{x:collector.rest[0],y:collector.rest[1]}:handoff(s)&&s.tool==='steam_wand'?{x:119,y:169}:handoff(s)&&s.tool==='frother'?{x:111,y:180}:{x:101,y:kettle?171:183};
    const lift=warm?engage(q,0,.16,.44,.61):engage(q,0,.16,.84,1),tilt=warm?engage(q,.09,.24,.41,.54):engage(q,.09,.27,.76,.91);
    const x=mix(rest.x,cupX-(movingCollector?42:66),lift),y=mix(rest.y,cupTop-(movingCollector?38:48),lift),angle=(movingCollector?58:46)*tilt;
    const rad=angle*Math.PI/180,tipX=movingCollector?21:46,tipY=movingCollector?0:-19;
    return {x,y,angle,spoutX:x+tipX*Math.cos(rad)-tipY*Math.sin(rad),spoutY:y+tipX*Math.sin(rad)+tipY*Math.cos(rad),lift,tilt};
  }
  // The same pose determines source tip, stream, and impact. Long stages hold
  // an active transfer with gentle fluid variation instead of replaying a
  // complete pick-up, refill and deposit every few seconds.
  function stream(s,x,y,tx,ty,ink,alpha=1,width=3.5,highlight='#fff4df'){
    const d=`M${fmt(x)} ${fmt(y)} Q${fmt(mix(x,tx,.33))} ${fmt(mix(y,ty,.35))} ${fmt(tx)} ${fmt(ty)}`;
    return `<g data-fluid-transfer="true" opacity="${fmt(alpha)}">
      <path d="${d}" stroke="#51331f" stroke-opacity=".28" stroke-width="${fmt(width+1.3)}" stroke-linecap="round" fill="none"/>
      <path d="${d}" stroke="${ink}" stroke-width="${fmt(width)}" stroke-linecap="round" fill="none"/>
      <path d="${d}" stroke="${highlight}" stroke-width=".7" stroke-linecap="round" fill="none" stroke-dasharray="3 9" stroke-opacity=".55"/>
      ${droplets(s,x,y,tx,ty,ink)}
      ${motion('ripple',0,{x:tx,y:ty,span:11},s,highlight)}
    </g>`;
  }
  function pouringTool(s,n,cupX,cupTop,liquid,kind='pouring-pitcher',q=s.fraction,targetY=null){
    const collector=kind!=='ganache-pitcher'?collectorInfo(s,liquid):null,delayed=handoff(s);
    if(collector){kind='brew-collector';liquid=collector.ink;}
    if(delayed)q=phase(s.fraction,.48,1);
    const pose=flowPose(s,cupX,cupTop,q,kind,collector),v=vesselShape(s.profile);
    if(/^(warm|hot|cold|cool|filtered|sparkling) water$/i.test(String(s.ingredient)))liquid='#c2d5d3';
    const ty=targetY??cupTop+(v===shapes.flute?75:v.height)*(1-s.fill*.94),alpha=pose.tilt*ease(phase(q,.16,.25)),visible=delayed?Number(s.fraction>=.48):1;
    const remaining=1-ease(phase(q,.22,.88));
    const flowAlpha=alpha*ease(phase(remaining,0,.13));
    // A brewed/dispensed collector is the very same vessel picked up from
    // the outlet. The old stationary collector hides only when its identical
    // full substitute begins moving from that exact contact position.
    const source=collector?collectorGlass(n,pose.x,pose.y,pose.angle,liquid,remaining,'brew-collector'):pot(n,pose.x,pose.y,pose.angle,liquid,kind,remaining);
    return `<g data-method="hand-pour" data-source-tilt="${fmt(pose.angle)}" data-craft-key="serving-transfer" opacity="${visible}">
      ${contact(n,pose.x,221,(collector?27:43)+pose.lift*12,7+pose.lift*3,1-pose.lift*.72)}
      ${source}
      ${flowAlpha>.005?stream(s,pose.spoutX,pose.spoutY,cupX,ty,liquid,flowAlpha,s.action==='layer'?2.8:4.2,palette(s).foam):''}
    </g>`;
  }
  function stir(s,n,x,y,kind='whisk'){
    const a=engage(s.fraction,0,.14,.85,1);
    const z=mix(-54,0,a),local={...s};
    if(kind==='matcha')return `<g opacity="${fmt(a)}">${motion('whisk',0,{x,y:y+z},local,'',`<path d="M-6 -54Q0 -62 6 -54V-33Q0 -29 -6 -33Z" fill="url(#${n}_bamboo)" stroke="#87592f"/><path d="M-4 -53V-35M3 -54V-36" stroke="#f7d39b" stroke-width=".9" opacity=".7"/><path d="M-6 -44Q0 -41 6 -44" stroke="#9c7344" stroke-width="1.5"/><path d="M-6 -33Q0 -30 6 -33" fill="none" stroke="#6a5134" stroke-width="2.2"/><path d="M0 -32Q-23 -20 -16 1M0 -32Q-17 -18 -12 2M0 -32Q-12 -13 -8 2M0 -32Q-6 -12 -4 3M0 -32V3M0 -32Q6 -12 4 3M0 -32Q12 -13 8 2M0 -32Q17 -18 12 2M0 -32Q23 -20 16 1" fill="none" stroke="#b88745" stroke-width="1.65" stroke-linecap="round"/><path d="M0 -31Q-20 -16 -14 0M0 -31Q20 -16 14 0" stroke="#eed0a0" stroke-width=".8" fill="none"/>`)}</g>`;
    return `<g opacity="${fmt(a)}">${kind==='spoon'?motion('whisk',0,{x,y:y+z},local,'',`<path d="M0 -58V-9" stroke="#6e6256" stroke-width="5.8" stroke-linecap="round"/><path d="M-1 -58V-9" stroke="#d3c4ac" stroke-width="2.2" stroke-linecap="round"/><ellipse cy="-3" rx="7" ry="11" fill="url(#${n}_steelCurve)" stroke="#9f8971"/><ellipse cy="-3" rx="4.7" ry="8.1" fill="#aa9982" stroke="#f0ddbf" stroke-width=".7"/><path d="M-4 -7Q-6 -2 -3 2" stroke="#fff4df" stroke-width="1" stroke-linecap="round" fill="none"/>`):whisk(local,x,y+z,false)}</g>`;
  }
  // Solve the height of a gravity-level free surface for a given volume
  // in the vessel's rotated cross-section. The downhill lip is the highest
  // possible level when tilted; any excess has already reached the outlet.
  function sourceLevel(widthTop,widthBottom,top,bottom,angle,amount){
    const radians=angle*Math.PI/180,sin=Math.sin(radians),cos=Math.cos(radians),
      poly=[[-widthTop,top],[widthTop,top],[widthBottom,bottom],[-widthBottom,bottom]]
        .map(([x,y])=>[x*cos-y*sin,x*sin+y*cos]);
    const area=points=>Math.abs(points.reduce((sum,a,i)=>{const b=points[(i+1)%points.length];return sum+a[0]*b[1]-a[1]*b[0];},0))/2;
    const submerged=level=>{
      const clipped=[];
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],inside=a[1]>=level,next=b[1]>=level;
        if(inside)clipped.push(a);
        if(inside!==next)clipped.push([mix(a[0],b[0],(level-a[1])/(b[1]-a[1])),level]);
      }
      return clipped.length>2?area(clipped):0;
    };
    const target=area(poly)*clamp(amount)*.88;
    let low=Math.min(...poly.map(p=>p[1])),high=Math.max(...poly.map(p=>p[1]));
    for(let i=0;i<14;i++){const mid=(low+high)/2;if(submerged(mid)>target)low=mid;else high=mid;}
    return Math.max((low+high)/2,poly[0][1],poly[1][1]);
  }
  // The fluid plane is counter-rotated so that it remains level in world
  // coordinates, then clipped by the true local vessel silhouette/mouth.
  function sourceFluid(n,kind,angle,fill,amount,pitcher=false){
    const key=n+'_'+kind+'_sourceFluid',a=clamp(amount);
    const opacity=fmt(ease(phase(a,0,.06)));
    // Steel is opaque: only the mouth reveals its contents. A full
    // pitcher has a broad coloured surface; as it empties, the visible
    // crescent recedes into the deep well, leaving the dark interior.
    // This projected aperture avoids pretending the opaque walls are glass.
    if(pitcher){
      const recess=1-a,rx=27*Math.sqrt(a),ry=6.8*Math.sqrt(a),cx=angle/46*6*recess,cy=-12+4*recess;
      return `<defs><clipPath id="${key}"><ellipse cy="-12" rx="27" ry="6.8"/></clipPath></defs><g clip-path="url(#${key})" data-craft-key="${kind}-source-liquid"><g transform="rotate(0)" opacity="${opacity}">
        <ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="${fill}" stroke="#dbc0a0" stroke-opacity=".54" stroke-width=".6"/>
        <path d="M${fmt(cx-rx*.65)} ${fmt(cy-ry*.18)}Q${fmt(cx)} ${fmt(cy-ry*.76)} ${fmt(cx+rx*.65)} ${fmt(cy-ry*.18)}" stroke="#fff4df" stroke-opacity=".42" fill="none" stroke-width=".7"/>
      </g></g>`;
    }
    const level=sourceLevel(19,16,0,41,angle,a);
    const clip='<path d="M-19 0L-16 40Q0 44 16 40L19 0Z"/>';
    const surfaceRx=25;
    return `<defs><clipPath id="${key}">${clip}</clipPath></defs><g clip-path="url(#${key})" data-craft-key="${kind}-source-liquid"><g transform="rotate(${fmt(-angle)})" opacity="${opacity}">
      <rect x="-90" y="${fmt(level)}" width="180" height="120" fill="${fill}" opacity=".9"/>
      <ellipse cy="${fmt(level)}" rx="${surfaceRx}" ry="4" fill="${fill}" stroke="#dbc0a0" stroke-opacity=".68" stroke-width=".6"/>
      <path d="M-12 ${fmt(level+.4)}Q0 ${fmt(level+2)} 12 ${fmt(level+.4)}" stroke="#fff4df" stroke-opacity=".42" fill="none" stroke-width=".7"/>
    </g></g>`;
  }
  function pot(n,x,y,angle,liquid,kind='pot',amount=1){
    const kettle=kind==='kettle';
    const art=kettle?`
      <path d="M-30 -7C-63 -24 -68 24 -30 28" stroke="#514034" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-34 -10C-61 -20 -64 20 -33 25" stroke="url(#${n}_rubber)" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-40 -10Q-56 -15 -58 0" stroke="#ab9277" stroke-width="1.1" fill="none"/>
      <path d="M-28 -18Q-36 -11 -39 6Q-42 30 -27 40Q0 49 28 40Q42 30 39 7Q37 -11 28 -18Z" fill="url(#${n}_steelCurve)" stroke="#776b5e" stroke-width="1.2"/>
      <path d="M-31 3Q-36 22 -24 35" stroke="#fff8e7" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".88"/><path d="M28 -9Q38 3 33 24" stroke="#796d5e" stroke-opacity=".55" stroke-width="1.2" fill="none"/>
      <path d="M-29 37Q0 48 30 37L26 43Q0 50 -26 43Z" fill="url(#${n}_steelEdge)" stroke="#97866f" stroke-width=".7"/>
      <ellipse cy="-17" rx="30" ry="8.3" fill="url(#${n}_steelEdge)" stroke="#8f8270" stroke-width=".9"/><ellipse cy="-19" rx="27" ry="6.5" fill="url(#${n}_steelCurve)" stroke="#e6dccb" stroke-width=".8"/><path d="M-22 -20Q0 -29 22 -20" stroke="#fff5e2" stroke-opacity=".7" stroke-width="1.2" fill="none"/><path d="M-7 -23Q-8 -32 0 -34Q8 -32 7 -23Z" fill="url(#${n}_rubber)" stroke="#5e4a3b" stroke-width=".7"/><path d="M-3 -31h5" stroke="#ad9579" stroke-width=".9" stroke-linecap="round"/>
      <ellipse cx="-32" cy="-4" rx="4.5" ry="5.6" fill="url(#${n}_steelEdge)" stroke="#8f7c68" stroke-width=".7"/><ellipse cx="-31" cy="27" rx="4.2" ry="5.2" fill="url(#${n}_steelEdge)" stroke="#8f7c68" stroke-width=".7"/>
      <g fill="none" stroke-linecap="round"><path d="M31 25C53 18 35 -2 46 -19" stroke="#776b5e" stroke-width="9.5"/><path d="M31 25C53 18 35 -2 46 -19" stroke="#bdb1a0" stroke-width="6.7"/><path d="M32 23C50 18 35 -2 46 -19" stroke="#fff3de" stroke-width="1.7"/></g><ellipse data-equipment-outlet="46 -19" cx="46" cy="-19" rx="3.2" ry="1.7" transform="rotate(-54 46 -19)" fill="#746756" stroke="#e6d8c0" stroke-width=".7"/>`:`
      <path d="M-30 -6C-61 -18 -67 13 -36 25L-30 25" stroke="#716252" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-30 -7C-61 -18 -64 13 -36 24L-30 25" stroke="#c1b5a3" stroke-width="5.7" fill="none" stroke-linecap="round"/><path d="M-37 -8Q-58 -14 -58 0" stroke="#fff2dc" stroke-width="1.35" fill="none" stroke-linecap="round"/>
      <path d="M-34 -12Q-31 8 -28 31Q-25 39 0 41Q25 39 29 32L34 -5L46 -19L29 -12Z" fill="url(#${n}_steelCurve)" stroke="#817363" stroke-width="1.1"/><path d="M-29 -3Q-27 14 -23 30" stroke="#fff5e5" stroke-width="2.7" fill="none" stroke-linecap="round" opacity=".83"/><path d="M26 -3Q29 14 22 32" stroke="#706456" stroke-width="1.45" fill="none" opacity=".58"/><path d="M-28 31Q0 42 29 31L24 37Q0 45 -24 37Z" fill="url(#${n}_steelEdge)" stroke="#897b6a" stroke-width=".7"/>
      <ellipse cy="-12" rx="32" ry="9.3" fill="#706459" stroke="#f4e9d3" stroke-width="1.25"/><ellipse cy="-12" rx="27" ry="6.8" fill="#433a31"/><ellipse cy="-10" rx="21" ry="3.8" fill="#807565" opacity=".5"/>${sourceFluid(n,kind,angle,liquid,amount,true)}<path d="M-24 -13Q0 -19 24 -13" fill="none" stroke="#fff5da" stroke-opacity=".35" stroke-width="1"/>
      <path d="M-31 -14Q0 -3 29 -13L46 -19Q41 -8 32 -5" fill="none" stroke="#f0e4ce" stroke-width="1.15" stroke-linecap="round"/><path data-equipment-outlet="46 -19" d="M29 -12L46 -19L41 -8Z" fill="url(#${n}_steelEdge)" stroke="#8a7c6b" stroke-width=".7"/>
      <ellipse cx="-31" cy="-5" rx="3.9" ry="4.5" fill="url(#${n}_steelEdge)" stroke="#8b7d6e" stroke-width=".65"/><ellipse cx="-29" cy="25" rx="3.9" ry="4.4" fill="url(#${n}_steelEdge)" stroke="#8b7d6e" stroke-width=".65"/>`;
    return `<g data-object="${kind}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})">${art}</g>`;
  }
  function collectorGlass(n,x,y,angle,fill,q=.7,kind='collector-glass'){
    return `<g data-object="${kind}" data-spout-x="21" data-spout-y="0" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})"><path d="M-21 0L-17 41Q0 46 17 41L21 0Z" fill="url(#${n}_glass)" stroke="#9b8975" stroke-width=".85"/>${sourceFluid(n,kind,angle,fill,q)}<path d="M-21 0L-17 41Q0 46 17 41L21 0Z" fill="url(#${n}_refract)"/><path d="M-17 38Q0 45 17 38L16 42Q0 47 -16 42Z" fill="url(#${n}_glassbase)"/><ellipse rx="21" ry="7" fill="none" stroke="url(#${n}_rim)" stroke-width="1.4"/><path d="M-15 5l3 31" stroke="#fffaf0" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><path d="M15 9l-2 22" stroke="#ffe6c4" stroke-width=".7" opacity=".44"/><ellipse data-equipment-outlet="21 0" cx="21" cy="0" rx="1.3" ry=".7" fill="#f7edd9" opacity=".72"/></g>`;
  }
  function smallGlass(n,x,y,fill,q=.7){
    return `${contact(n,x,y+43,28,5,.8)}${collectorGlass(n,x,y,0,fill,q)}`;
  }
  function ingredientProp(s,x,y,size=1){
    const k=keywords(s),c=palette(s),name=String(s.ingredient||'').toLowerCase();
    let v='';
    if(/matcha|spirulina|cocoa|powder|grounds/.test(name)&&!/leaf/.test(name)){
      const green=/matcha|spirulina/.test(name),ink=green?(name.includes('spirulina')?'#3b7daf':'#6a903a'):'#68412a';
      v=`<ellipse cy="4" rx="17" ry="5.8" fill="#c3a47f" stroke="#8f7559"/><path d="M-15 3Q-7 -13 0 -11Q7 -17 15 3Q0 10 -15 3Z" fill="${ink}" stroke="#7a6a44" stroke-width=".45"/>${Array.from({length:8},(_,i)=>`<circle cx="${(i-3.5)*3.4}" cy="${fmt(Math.sin(i*1.7)*3)}" r=".65" fill="#d1c79b" opacity=".55"/>`).join('')}`;
    }else if(s.id==='🍋 Lemonade'&&/lemon/.test(name)&&!/juice|syrup/.test(name)){
      v=lemonWheel();
    }else if(/orange|lemon|fruit|citrus/.test(name)){
      v=`<circle r="14" fill="${c.accent}" stroke="#b67f39" stroke-width="1.4"/><circle r="10" fill="none" stroke="#fff3c8" stroke-width="1.3"/>${[0,60,120,180,240,300].map(a=>`<path d="M0 0V-10" transform="rotate(${a})" stroke="#fff1c6"/>`).join('')}`;
    }else if(/flower|petal|rose|lavender|cherry|chamomile|tea leaf|matcha|mint|herb/.test(name)){
      const petal=/flower|petal|rose|lavender|cherry|chamomile/.test(name);
      v=petal?`<g>${Array.from({length:5},(_,i)=>`<ellipse cy="-8" rx="5" ry="10" fill="${c.accent}" stroke="${c.foam}" stroke-width=".7" transform="rotate(${i*72})"/>`).join('')}<circle r="4" fill="#f0c477"/></g>`:
        '<path d="M0 10Q-33 -9 -13 -18Q4 -21 0 10Q25 -22 30 -7Q25 5 0 10Z" fill="#708d55" stroke="#456c3c"/><path d="M-13 -14L0 10 24 -11" fill="none" stroke="#d0e4a9"/>';
    }else if(/bean|coffee|espresso|cacao|cocoa|chocolate/.test(name)){
      v=`<ellipse cx="-8" cy="1" rx="7" ry="12" transform="rotate(-28)" fill="${c.base}" stroke="#683b27"/><ellipse cx="10" cy="-4" rx="7" ry="11" transform="rotate(35)" fill="#7b4c31" stroke="#543320"/><path d="M-8 -8Q-1 0 -8 9M10 -13Q5 -4 11 3" fill="none" stroke="#c48e60" stroke-width="1.2"/>`;
    }else if(/ice/.test(name)){
      v='<rect x="-13" y="-13" width="26" height="26" rx="6" fill="#dce5e1" fill-opacity=".82" stroke="#fffaf0" stroke-width="2"/><path d="M-7 6V-7H7" fill="none" stroke="#fffdf4" stroke-width="2"/>';
    }else if(/pearl|boba/.test(name)){
      v=[[-7,-5],[8,-4],[0,8]].map(([xx,yy])=>`<circle cx="${xx}" cy="${yy}" r="7" fill="#4f3021" stroke="#97704c"/><circle cx="${xx-2}" cy="${yy-2}" r="1.5" fill="#c19464"/>`).join('');
    }else if(/egg/.test(name)){
      v='<ellipse rx="11" ry="16" fill="#f3d8ae" stroke="#c8976b" transform="rotate(-13)"/><path d="M-7 -5Q-6 -12 0 -12" stroke="#fff3de" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }else if(/berry|smoothie/.test(k)){
      v='<circle cx="-8" cy="3" r="9" fill="#9b445d"/><circle cx="8" cy="0" r="10" fill="#6b5689"/><path d="M0 -7Q-6 -20 -13 -12Q-12 -4 0 -7 M0 -7Q9 -21 15 -12Q12 -5 0 -7Z" fill="#658653"/>';
    }else{
      v=`<ellipse rx="12" ry="9" fill="${c.accent}" stroke="#b78c62"/><path d="M-8 -1Q0 -7 8 -1" stroke="${c.foam}" fill="none" stroke-width="1.3"/>`;
    }
    return `<g data-object="ingredient" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(size)})">${v}</g>`;
  }
  // Premium tools are only rendered through resolve().tool, which checks
  // both effective recipe tier and the actual owned inventory snapshot.
  // All of the appliances use one connected set of metal finishes, a
  // substantial footing, and an inlet/outlet that ends where the existing
  // transfer animation begins. Mark small unique parts for the retained
  // stage adapter; their coordinates are the original action anchors.
  function platform(n,x,y,w,depth=12){
    return `<path d="M${x+7} ${y-depth}H${x+w-7}Q${x+w} ${y-depth} ${x+w} ${y-6}V${y-3}Q${x+w-2} ${y} ${x+w-7} ${y}H${x+7}Q${x} ${y} ${x} ${y-5}V${y-6}Q${x} ${y-depth} ${x+7} ${y-depth}Z" fill="url(#${n}_steelCase)" stroke="#827363" stroke-width=".85"/><path d="M${x+6} ${y-depth+3}H${x+w-6}" stroke="#fff1d9" stroke-width="1" opacity=".72"/><path d="M${x+9} ${y}h${w*.18}v4H${x+9}ZM${x+w-9-w*.18} ${y}h${w*.18}v4h-${w*.18}Z" fill="#40352b"/>`;
  }
  function pipe(d,width=6){
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#6e6256" stroke-width="${width}"/><path d="${d}" stroke="#c1b3a0" stroke-width="${fmt(width*.66)}"/><path d="${d}" stroke="#fff1db" stroke-width="${fmt(Math.min(1.4,width*.22))}" stroke-opacity=".78"/></g>`;
  }
  function gauge(n,x,y,reading){
    return `<g data-equipment-part="pressure-gauge"><circle cx="${x}" cy="${y}" r="14" fill="#675b4f" stroke="#d4c8b5" stroke-width="1.3"/><circle cx="${x}" cy="${y}" r="11.2" fill="url(#${n}_dial)" stroke="#fff4dc" stroke-width=".75"/>${Array.from({length:9},(_,i)=>{const a=(-140+i*35)*Math.PI/180;return `<path d="M${fmt(x+Math.cos(a)*7.3)} ${fmt(y+Math.sin(a)*7.3)}L${fmt(x+Math.cos(a)*9.1)} ${fmt(y+Math.sin(a)*9.1)}" stroke="#736654" stroke-width=".65" stroke-linecap="round"/>`;}).join('')}<path data-craft-key="gauge-needle" d="M${x} ${y}v-7.8" stroke="#a75e44" stroke-width="1.5" stroke-linecap="round" transform="rotate(${fmt(mix(-52,66,reading))} ${x} ${y})"/><circle cx="${x}" cy="${y}" r="1.6" fill="#735943"/><path d="M${x-8} ${y-5}q5 -7 12 -3" stroke="#fff9e8" stroke-width=".8" stroke-opacity=".7" fill="none"/></g>`;
  }
  function knob(n,x,y,r=8){
    return `<g><circle cx="${x}" cy="${y}" r="${r+2.2}" fill="url(#${n}_steelEdge)" stroke="#776758" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${n}_rubber)" stroke="#46382d"/><path d="M${x} ${y-r+2}v3.3" stroke="#f0e2c7" stroke-width="1.2" stroke-linecap="round"/><path d="M${x-r+1} ${y-1}q2 -5 5 -5" fill="none" stroke="#aa9279" stroke-width=".7"/></g>`;
  }
  function stand(n,x,y,w,h,cap=8){
    return `${contact(n,x+w/2,y+3,w*.58,7,.8)}<path d="M${x+cap} ${y-6}V${y-h+11}Q${x+cap} ${y-h} ${x+cap+11} ${y-h}H${x+w-cap-11}Q${x+w-cap} ${y-h} ${x+w-cap} ${y-h+11}V${y-6}" fill="none" stroke="#5b4130" stroke-width="8.5" stroke-linejoin="round"/><path d="M${x+cap} ${y-6}V${y-h+11}Q${x+cap} ${y-h} ${x+cap+11} ${y-h}H${x+w-cap-11}Q${x+w-cap} ${y-h} ${x+w-cap} ${y-h+11}V${y-6}" stroke="url(#${n}_walnut)" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M${x+cap-1} ${y-11}V${y-h+14}Q${x+cap-1} ${y-h+2} ${x+cap+10} ${y-h+2}H${x+w-cap-13}" stroke="#f0c492" stroke-width="1" stroke-opacity=".58" fill="none"/>${platform(n,x,y,w,8)}`;
  }
  function gearTool(s,n,serving){
    if(!s.tool)return '';
    const c=palette(s),t=s.tool,transfer=stageAdds(s),q=handoff(s)?ease(phase(s.fraction,0,.39)):ease(s.fraction),metal='url(#'+n+'_metal)',ceramic='url(#'+n+'_ceramic)';
    const steel='url(#'+n+'_steelCase)',edge='url(#'+n+'_steelEdge)',curve='url(#'+n+'_steelCurve)',rubber='url(#'+n+'_rubber)',bay='url(#'+n+'_brewBay)',shadow='url(#'+n+'_contact)';
    const prepVisible=handoff(s)?Number(s.fraction<.48):1;
    const release=handoff(s)?1-ease(phase(s.fraction,.39,.48)):1;
    const prepFlow=t==='espresso_machine'?ease(phase(s.fraction,.12,.20))*release:release;
    const wandLevel=engage(s.fraction,0,.13,handoff(s)?.36:.79,handoff(s)?.48:.97);
    const collecting=(x,y,ink,amount)=>`<g data-craft-key="stationary-collector" opacity="${prepVisible}">${smallGlass(n,x,y,ink,amount)}</g>`;
    const dripping=(sx,sy,tx,ty,ink)=>`<g opacity="${fmt(prepFlow)}">${droplets(s,sx,sy,tx,ty,ink)}</g>`;
    let v='';
    if(t==='espresso_machine'||t==='steam_wand'){
      const espresso=t==='espresso_machine',left=espresso?30:40,right=espresso?192:153,gx=espresso?57:66;
      // Curved front and side, deep brew bay, thick drip tray, and feet
      // sit on the same worktop. The control assembly is part of the fascia.
      v=`${contact(n,111,224,88,10)}<g data-equipment-part="chassis">
        <path d="M${left+12} 56Q${left+17} 53 ${right-15} 54L${right+6} 62Q${right+10} 69 ${right+10} 78V204Q${right+10} 215 ${right-1} 219H${left+7}Q${left-2} 219 ${left-2} 208V72Q${left} 62 ${left+12} 56Z" fill="${steel}" stroke="#82776b" stroke-width="1.2"/>
        <path d="M${left+13} 57H${right-14}L${right+5} 65L${right+5} 70H${left+2}Z" fill="#e6dbc9" stroke="#a79883" stroke-width=".7"/><path d="M${left+7} 66H${right-3}" stroke="#fff7e7" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M${right-4} 72L${right+6} 66V204Q${right+6} 215 ${right-4} 216Z" fill="${curve}" stroke="#9c8d7a" stroke-width=".7"/><path d="M${left+3} 77Q${left+3} 67 ${left+13} 67H${right-14}Q${right-4} 67 ${right-4} 77V202Q${right-4} 213 ${right-14} 213H${left+13}Q${left+3} 213 ${left+3} 202Z" fill="${steel}" stroke="#a0917e" stroke-width=".85"/>
        ${Array.from({length:4},(_,i)=>`<path d="M${fmt(left+18+i*(right-left-34)/4)} 61h14" stroke="#a0937f" stroke-width=".85" stroke-linecap="round"/>`).join('')}
        <path d="M${left+12} 110Q${left+12} 101 ${left+23} 101H${right-23}Q${right-13} 101 ${right-13} 111V196Q${right-13} 205 ${right-24} 205H${left+23}Q${left+12} 204 ${left+12} 195Z" fill="${bay}" stroke="#675c4e"/><path d="M${left+16} 112H${right-17}M${left+17} 114V194M${right-17} 114V194" stroke="#b7a88e" stroke-width="1.1" opacity=".45"/>
        <path d="M${left+9} 97H${right-9}L${right-13} 107H${left+13}Z" fill="${edge}" stroke="#877968" stroke-width=".9"/>${gauge(n,gx,84,espresso?prepFlow*ease(phase(s.fraction,.12,.30)):wandLevel)}
        <rect x="${espresso?90:91}" y="73" width="${espresso?38:27}" height="21" rx="6" fill="#453a31" stroke="#998773"/><rect x="${espresso?94:94}" y="77" width="${espresso?30:21}" height="12" rx="3" fill="#303830"/><path d="M${espresso?98:97} 83h${espresso?21:14}" stroke="#d1b78b" stroke-width="1.45" stroke-dasharray="4 3" opacity="${fmt(.45+.5*q)}"/><path d="M${espresso?96:96} 78h${espresso?25:16}" stroke="#f5e9d6" opacity=".22"/>
        ${knob(n,espresso?163:135,83,espresso?8:6)}<circle cx="${espresso?140:121}" cy="83" r="2.7" fill="${q>.18?'#d9b579':'#8b7d6c'}" stroke="#78614e" stroke-width=".6"/>
        <path d="M${left+2} 200H${right-3}L${right+4} 205L${right-5} 212H${left+7}L${left-4} 207Z" fill="${edge}" stroke="#857667" stroke-width=".8"/><path d="M${left+9} 204H${right-10}L${right-15} 209H${left+14}Z" fill="#60554a" stroke="#bbad96" stroke-width=".8"/>${Array.from({length:9},(_,i)=>`<path d="M${fmt(left+16+i*(right-left-33)/8)} 205v3.5" stroke="#d6c9b4" stroke-width="1" stroke-linecap="round"/>`).join('')}
        ${platform(n,left-5,219,right-left+10,9)}</g>`;
      if(espresso){
        v+=`<g data-equipment-part="group-head"><path d="M87 106H134L130 113H92Z" fill="${edge}" stroke="#736555" stroke-width=".8"/><ellipse cx="111" cy="114" rx="26" ry="7" fill="${curve}" stroke="#786754"/><path d="M88 114Q111 121 134 114L129 122Q111 129 93 122Z" fill="${edge}" stroke="#796b5d" stroke-width=".8"/><ellipse cx="111" cy="114" rx="19" ry="4.5" fill="#40372f" stroke="#bcab91" stroke-width=".7"/>
        <g data-craft-key="portafilter" transform="rotate(${fmt(-20*(1-ease(phase(s.fraction,0,.12))))} 95 115)"><path d="M95 115L84 119" stroke="#c1b29b" stroke-width="7" stroke-linecap="round"/><path d="M85 119L57 132" stroke="${rubber}" stroke-width="10" stroke-linecap="round"/><path d="M82 117L57 129" stroke="#a2856d" stroke-opacity=".68" stroke-width="1.6" stroke-linecap="round"/></g>
        ${pipe('M102 121Q105 124 105 130',5.5)}${pipe('M120 121Q117 124 117 130',5.5)}<ellipse data-equipment-outlet="105 130" cx="105" cy="130" rx="2.35" ry="1" fill="#4e4033"/><ellipse data-equipment-outlet="117 130" cx="117" cy="130" rx="2.35" ry="1" fill="#4e4033"/></g>${serving?.direct?'':collecting(111,163,c.base,q)}<g opacity="${fmt(prepFlow)}">${droplets(s,105,130,108,serving?.direct?serving.surface:164+42*(1-q),c.base)}${droplets(s,117,130,116,serving?.direct?serving.surface:164+42*(1-q),c.base)}</g>`;
      }else{
        v+=`<g data-equipment-part="steam-joint"><circle cx="140" cy="86" r="7" fill="${edge}" stroke="#786a59" stroke-width=".9"/><g data-craft-key="steam-wand" transform="rotate(${fmt(-29*(1-wandLevel))} 140 86)">${pipe('M140 86Q170 88 158 119L142 146Q136 155 134 160',7.5)}<path d="M145 141L140 150" stroke="${rubber}" stroke-width="7.2" stroke-linecap="round"/><circle data-equipment-outlet="134 160" cx="134" cy="160" r="2" fill="#6d6051"/></g><circle cx="140" cy="86" r="3.7" fill="#9e907e" stroke="#ece0c9" stroke-width=".7"/></g>`+`<g data-craft-key="stationary-pitcher" opacity="${prepVisible}">${contact(n,119,211,37,6)}${pot(n,119,169,0,c.foam,'pitcher')}</g><g opacity="${fmt(prepFlow*Number(wandLevel>.98))}">${vapour(s,132,159)}</g>`;
      }
    }else if(t==='frother'){
      v=`${contact(n,92,221,55,9)}${platform(n,47,218,89,8)}<path d="M62 210V110Q62 91 83 91H102" stroke="#7a6d5e" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M62 210V110Q62 91 83 91H102" stroke="url(#${n}_steelCurve)" stroke-width="5.7" stroke-linecap="round" fill="none"/><path d="M61 205V109Q61 90 84 90H101" stroke="#ffefd4" stroke-width="1.1" stroke-linecap="round" fill="none"/>${handoff(s)?`<g data-craft-key="stationary-pitcher" opacity="${prepVisible}">${contact(n,111,221,37,6)}${pot(n,111,180,0,c.foam,'pitcher')}</g>`:bowl(n,111,166,c.foam,s,true)}<g data-equipment-part="motor"><path d="M103 79Q111 73 118 80L122 94L119 128Q111 136 102 128L99 94Z" fill="${curve}" stroke="#786b5b" stroke-width="1.05"/><path d="M103 85V122" stroke="#fff4dd" stroke-width="1.8" stroke-linecap="round"/><path d="M119 94V119" stroke="#796a5b" opacity=".63"/><rect x="103" y="92" width="15" height="21" rx="6" fill="${rubber}" stroke="#756454" stroke-width=".7"/><circle cx="110.5" cy="99" r="3.1" fill="#c7a878" stroke="#897057"/><ellipse cy="129" cx="110" rx="8" ry="4" fill="${edge}" stroke="#87745f"/></g>${handoff(s)?`<g opacity="${fmt(prepFlow)}">${whisk(s,111,170-24*ease(phase(s.fraction,.34,.48)),true)}</g>`:whisk(s,111,162,true)}`;
    }else if(t==='syrup_shelf'){
      v=`${contact(n,110,222,80,8,.75)}<path d="M41 151Q39 149 43 146H179Q184 150 179 155H43Z" fill="url(#${n}_walnut)" stroke="#77573f"/><path d="M46 154v65m130 -65v65" stroke="url(#${n}_walnut)" stroke-width="6" stroke-linecap="round"/><path d="M48 156H176" stroke="#d4a777" stroke-width="1.2"/>${[0,1,2].map(i=>`<g transform="translate(${62+i*47} 88)"><ellipse cy="59" rx="17" ry="4" fill="${shadow}"/><path d="M-7 3V-1H7V3Q7 8 13 12Q17 15 17 22V53Q17 61 0 61Q-17 61 -17 53V22Q-17 15 -13 12Q-7 8 -7 3Z" fill="url(#${n}_glass)" stroke="#9e8568"/><path d="M-14 18Q0 14 14 18V53Q0 60 -14 53Z" fill="${[c.base,c.accent,'#b57b4e'][i]}" opacity=".88"/><path d="M-13 20V51" stroke="#fff1cf" stroke-width="1.1" opacity=".76"/><path d="M-13 25Q0 28 13 25V40Q0 43 -13 40Z" fill="#ebdcc1" stroke="#bca485" stroke-width=".7"/><path d="M-7 31h14M-5 35h10" stroke="#8c6544" stroke-width=".8" stroke-linecap="round"/><rect x="-9" y="-3" width="18" height="11" rx="3" fill="${edge}" stroke="#8b7964"/>${pipe('M0 -3V-13H13',4.8)}</g>`).join('')}<g data-craft-key="syrup-outlet">${pipe('M109 134Q109 139 121 139V145',4.5)}<ellipse data-equipment-outlet="121 145" cx="121" cy="145" rx="1.8" ry=".7" fill="#746252"/></g>${collecting(112,173,c.accent,q)}${dripping(121,145,112,173+42*(1-q),c.accent)}`;
    }else if(t==='boba_cooker'){
      v=`${contact(n,112,221,73,9)}<path d="M52 119Q29 116 28 134Q27 148 51 149M170 119Q193 116 193 134Q194 148 171 149" fill="none" stroke="${rubber}" stroke-width="9" stroke-linecap="round"/><path d="M52 120Q32 119 32 131M170 120Q190 119 190 130" fill="none" stroke="#a88c71" stroke-width="1.3" stroke-linecap="round"/><path d="M49 108Q48 130 52 183L58 203Q112 221 166 203L172 183Q176 130 175 108Z" fill="${steel}" stroke="#927e66" stroke-width="1.2"/><path d="M59 129Q60 160 64 187" stroke="#fff1dc" stroke-width="2.4" stroke-linecap="round" opacity=".8" fill="none"/><path d="M165 128Q166 166 159 189" stroke="#6f6253" stroke-width="1.4" opacity=".65" fill="none"/><ellipse cx="112" cy="109" rx="63" ry="19" fill="${edge}" stroke="#e4d5b9" stroke-width="1.3"/><ellipse cx="112" cy="110" rx="56" ry="15" fill="#715137" stroke="#967655" stroke-width=".9"/>${Array.from({length:12},(_,i)=>`<circle cx="${fmt(111+Math.cos(i*2.2)*(10+i*3.1))}" cy="${fmt(110+Math.sin(i*2.2)*8)}" r="5" fill="url(#${n}_pearl)" stroke="#b08355" stroke-width=".7"/>`).join('')}<path d="M50 110Q112 145 174 110" fill="none" stroke="#fff3da" stroke-width="1.2" opacity=".7"/><path d="M77 176Q112 171 147 176V196Q112 201 77 196Z" fill="${bay}" stroke="#ae977a"/><path d="M88 185H108" stroke="#e6d5bb" stroke-width="1.1" opacity=".67"/><circle data-craft-key="cooker-lamp" cx="112" cy="186" r="4" fill="#dca363" stroke="#bc945e"/>${knob(n,136,186,5.8)}${platform(n,60,212,104,8)}${vapour(s,112,98)}`;
    }else if(t==='ice_bucket'||t==='crushed_ice'){
      if(t==='ice_bucket'){
        v=`${contact(n,113,222,65,8)}<path d="M59 147Q20 95 114 88Q205 99 167 147" fill="none" stroke="#796b59" stroke-width="5.5"/><path d="M59 146Q23 97 114 90Q201 99 167 146" fill="none" stroke="#d7c8ae" stroke-width="2.2"/><path d="M58 131Q61 171 68 207Q112 222 158 207Q165 171 168 131Z" fill="${curve}" stroke="#8b7966" stroke-width="1.4"/><path d="M67 152Q70 183 77 201" fill="none" stroke="#fff4dc" stroke-width="2.3" opacity=".8" stroke-linecap="round"/><path d="M155 152Q154 183 148 202" fill="none" stroke="#746758" opacity=".6"/><ellipse cx="113" cy="131" rx="55" ry="15" fill="${edge}" stroke="#fff4e2" stroke-width="1.2"/><ellipse cx="113" cy="131" rx="50" ry="11" fill="#afc4bf" stroke="#91aaa9"/><circle cx="62" cy="145" r="3.5" fill="${edge}" stroke="#7c6c59"/><circle cx="164" cy="145" r="3.5" fill="${edge}" stroke="#7c6c59"/>`;
      }else{
        v=`${contact(n,112,224,67,8)}<path d="M72 65Q116 56 151 65Q163 68 163 85V177H60V85Q60 68 72 65Z" fill="${steel}" stroke="#81715e"/><path d="M153 71Q161 74 161 86V171H151Z" fill="${curve}" stroke="#847563" stroke-width=".65"/><path d="M71 75Q111 67 151 75" stroke="#fff1de" stroke-width="1.2" fill="none"/><path d="M75 83Q112 77 148 83L146 134Q112 143 77 134Z" fill="url(#${n}_glass)" stroke="#a6ada5" stroke-width="1.1"/><path d="M79 98Q112 92 144 98L143 130Q112 136 79 130Z" fill="#b6cfc9" opacity=".65"/><path d="M82 88V129M141 89V128" stroke="#fff4dd" stroke-width="1.1" stroke-opacity=".75"/><path d="M75 137H147V172H75Z" fill="${bay}" stroke="#9f8d76"/><path d="M94 137V148Q94 153 100 153H122Q128 153 128 148V137Z" fill="${edge}" stroke="#827666"/><path d="M94 154H128" stroke="#55473a" stroke-width="2"/><path d="M65 174Q111 166 159 174L153 216Q111 223 71 216Z" fill="url(#${n}_glass)" stroke="#8e9f98"/><path d="M68 185Q111 177 156 185L151 214Q111 221 73 214Z" fill="#acc7c6" opacity=".52"/><path d="M72 180L78 211" stroke="#fff4df" stroke-width="1.6"/>${platform(n,61,220,102,8)}`;
      }
      v+=scatterTray(s.id+'|'+t,6,t==='ice_bucket'?36:30,t==='ice_bucket'?7:12).map((v,i)=>`<g transform="translate(${fmt(113+v.x)} ${fmt((t==='ice_bucket'?128:195)+v.y)}) rotate(${fmt(v.angle)})">${iceFacet(n,.82+i%3*.07)}</g>`).join('');
      if(t==='ice_bucket')v+='<path d="M59 132Q113 159 167 132" fill="none" stroke="#fff4df" stroke-width="1.25" stroke-opacity=".8"/>';
    }else if(t==='petal_press'){
      v=`${stand(n,49,215,125,139,18)}<path d="M67 194H157V201H67Z" fill="url(#${n}_walnut)" stroke="#76553a"/><path d="M69 195H155" stroke="#d1a675" stroke-width="1.2"/><g data-equipment-part="press-frame"><rect x="88" y="66" width="48" height="24" rx="9" fill="${edge}" stroke="#806951"/><path d="M92 71H132" stroke="#fff1d8" stroke-width="1.1"/><path d="M112 49V122" stroke="${curve}" stroke-width="9" stroke-linecap="round"/>${Array.from({length:13},(_,i)=>`<path d="M108 ${57+i*4}l8 -3" stroke="#6d5c49" stroke-width=".7"/>`).join('')}<path d="M82 55H142" stroke="${rubber}" stroke-width="7" stroke-linecap="round"/><circle cx="82" cy="55" r="4.2" fill="url(#${n}_walnut)" stroke="#6e4f36"/><circle cx="142" cy="55" r="4.2" fill="url(#${n}_walnut)" stroke="#6e4f36"/></g><g data-craft-key="press-plate"><path d="M112 118V${fmt(103+q*35)}" stroke="${curve}" stroke-width="7"/><ellipse cx="112" cy="${fmt(103+q*35)}" rx="37" ry="8" fill="${edge}" stroke="#806e5b"/><path d="M75 ${fmt(103+q*35)}q37 15 74 0" fill="none" stroke="#f6ebd3" stroke-width="1.15"/></g>${bowl(n,112,151,c.accent,s,false)}${ingredientProp(s,79,145,.55)}${ingredientProp(s,137,145,.55)}`;
    }else if(t==='pour_over'){
      // The existing pour-over stage has two vessels when it also deposits
      // into the serving cup. Put the prep kettle on the LEFT of the filter,
      // pour into its real mouth, and lower it to the worktop before the
      // separate right-hand handoff begins. The earned tier and fill are
      // untouched; the nozzle is still at local (46,-19).
      const lift=engage(s.fraction,0,.10,transfer?.22:.76,transfer?.33:.94),
        angle=38*lift,kx=mix(69,62,lift),ky=mix(171,70,lift),rad=angle*Math.PI/180,
        sx=kx+46*Math.cos(rad)+19*Math.sin(rad),sy=ky+46*Math.sin(rad)-19*Math.cos(rad),
        water=engage(s.fraction,.08,.15,transfer?.20:.73,transfer?.29:.90);
      v=`${stand(n,52,218,126,137,18)}<g data-equipment-part="filter"><path d="M72 94H156" stroke="${edge}" stroke-width="7" stroke-linecap="round"/><path d="M79 96Q84 116 105 135H123Q144 116 149 96Z" fill="${ceramic}" stroke="#927354"/>${Array.from({length:6},(_,i)=>`<path d="M${86+i*11} 101L${107+i*2.8} 132" fill="none" stroke="#a78f71" stroke-width=".8" opacity=".66"/>`).join('')}<path d="M149 104Q164 102 162 112Q158 122 140 122" fill="none" stroke="#b9a384" stroke-width="5"/><ellipse cx="114" cy="96" rx="35" ry="10" fill="#9c825e" stroke="#f3dcbb" stroke-width="1.15"/><ellipse cx="114" cy="96" rx="28" ry="7" fill="#5f3924"/><path d="M93 96Q113 91 136 96" fill="none" stroke="#af8256" stroke-width="1.2"/><path d="M107 135H121L119 138H109Z" fill="${edge}" stroke="#8c7259" stroke-width=".6"/><ellipse data-equipment-outlet="114 136" cx="114" cy="136" rx="2" ry=".8" fill="#4e3624"/></g>${collecting(114,165,c.base,q)}${dripping(114,136,114,165+42*(1-q),c.base)}<g data-craft-key="pour-over-kettle">${contact(n,kx,217,43,6,1-lift*.72)}${pot(n,kx,ky,angle,'#d0deda','kettle')}</g>${water>.01?`<g data-craft-key="pour-over-water">${stream(s,sx,sy,114,96,'#c4d7d5',water,2.4,'#fff8e4')}</g>`:''}`;
    }else if(t==='cold_brew_tower'){
      v=`${stand(n,59,219,107,171,11)}<path d="M76 54H149M74 120H151M74 153H151" stroke="url(#${n}_walnut)" stroke-width="5.4" stroke-linecap="round"/><g data-equipment-part="upper-reservoir"><path d="M100 47H124V54Q151 62 149 79Q147 97 112 102Q77 97 75 79Q73 62 100 54Z" fill="url(#${n}_glass)" stroke="#a88e73" stroke-width="1.1"/><path d="M79 75Q112 66 145 75Q147 96 112 100Q78 96 79 75Z" fill="#b4d0cc" opacity=".62"/><ellipse cx="112" cy="75" rx="33" ry="7.2" fill="#c4dcd5" opacity=".8"/><path d="M85 66Q79 81 94 92" stroke="#fff8e6" stroke-width="1.8" stroke-linecap="round" fill="none"/><ellipse cx="112" cy="48" rx="14" ry="3.7" fill="${edge}" stroke="#9b8669"/><path d="M108 101V120H116V101" fill="${curve}" stroke="#82705c" stroke-width=".7"/><path d="M112 109h16" stroke="${rubber}" stroke-width="4" stroke-linecap="round"/><circle cx="111" cy="109" r="2.8" fill="${edge}" stroke="#9f8b70"/></g><g data-equipment-part="coffee-bed"><path d="M89 124Q112 116 135 124L128 150Q112 156 96 150Z" fill="url(#${n}_glass)" stroke="#a2886b"/><path d="M93 132Q112 125 131 132L126 148Q112 154 98 148Z" fill="${c.base}" stroke="#9e7452"/><ellipse cx="112" cy="132" rx="19" ry="5.5" fill="#785139"/><path d="M100 135L103 148" stroke="#f2dbb5" stroke-width="1.1" opacity=".54"/><ellipse cx="112" cy="124" rx="23" ry="6.4" fill="none" stroke="#ffefd9" stroke-width="1.1"/></g><ellipse data-equipment-outlet="112 150" cx="112" cy="150" rx="2.9" ry="1.1" fill="#72553f"/>${collecting(112,171,c.base,q)}${dripping(112,150,112,171+42*(1-q),c.base)}`;
    }else if(t==='siphon'){
      v=`${contact(n,112,225,70,8)}${platform(n,48,224,134,9)}<path d="M65 217V76Q65 54 88 54H133" fill="none" stroke="#5d4330" stroke-width="8.5" stroke-linecap="round"/><path d="M65 217V76Q65 54 88 54H133" fill="none" stroke="url(#${n}_walnut)" stroke-width="5.5" stroke-linecap="round"/><path d="M65 137H91" stroke="${edge}" stroke-width="6" stroke-linecap="round"/><path d="M92 135Q116 124 142 135L139 140H95Z" fill="${edge}" stroke="#8d7357"/>
        <circle cx="117" cy="172" r="36" fill="url(#${n}_glass)" stroke="#aa987d" stroke-width="1.35"/><path d="M83 177Q117 166 151 177Q147 201 117 207Q88 202 83 177Z" fill="${c.base}" opacity=".87"/><ellipse cx="117" cy="177" rx="34" ry="9" fill="${c.base}"/><path d="M89 157Q83 176 98 190" stroke="#fff3d8" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M114 136V100H120V138" fill="${curve}" stroke="#847362" stroke-width=".65"/><path d="M84 61H150L143 111Q117 128 91 111Z" fill="url(#${n}_glass)" stroke="#aa9072"/><path d="M91 99Q117 91 143 99L141 111Q117 125 93 111Z" fill="${c.accent}" opacity=".75"/><ellipse cx="117" cy="99" rx="26" ry="7" fill="${c.accent}" opacity=".85"/><ellipse cx="117" cy="61" rx="34" ry="8" fill="none" stroke="#f7e9d0" stroke-width="1.15"/><path d="M91 67l4 39" stroke="#fff5de" opacity=".75" stroke-width="1.7"/><path d="M104 216Q117 212 130 216V221H104Z" fill="${edge}" stroke="#9b866e"/><path d="M117 215q-12 -11 0 -22q11 11 0 22Z" fill="#ed9b4d"/><path d="M117 213q-5 -7 0 -13q5 7 0 13Z" fill="#ffd39b"/>${motion('bubble',0,{x:111,y:180,span:18,scale:3},s,'#fff0d5')}${motion('bubble',1,{x:123,y:184,span:22,scale:2},s,'#fff0d5')}`;
    }else if(t==='oat_dispenser'){
      v=`${contact(n,112,221,64,8)}<path d="M78 161H88V207H78ZM144 161H153V207H144Z" fill="url(#${n}_steelCase)" stroke="#81715d" stroke-width=".9"/><path d="M81 164V207M147 165V207" stroke="#f9ead1" stroke-width="1.15" opacity=".7"/><path d="M77 63Q112 54 146 63Q157 67 157 80V161Q157 170 146 170H78Q67 170 67 161V80Q67 67 77 63Z" fill="${steel}" stroke="#937e64"/><path d="M149 69V161L143 168H149Q157 164 157 161V80Z" fill="${curve}" stroke="#8e7b65" stroke-width=".7"/><path d="M74 74Q112 61 149 74" fill="none" stroke="#fff0d6" stroke-width="1.4"/><path d="M82 78Q111 72 142 78V124Q111 134 82 124Z" fill="url(#${n}_glass)" stroke="#948a74"/><path d="M85 88Q113 81 139 88V121Q113 130 85 121Z" fill="#ead9b9" stroke="#bfa681" stroke-width=".6"/><ellipse cx="112" cy="88" rx="27" ry="5" fill="#f5ebcf"/><path d="M87 83V119" stroke="#fff9e8" stroke-width="1.4"/><path d="M99 93Q111 101 124 93" stroke="#9b875b" stroke-width="1.55" fill="none"/>
        <path d="M80 133H146V164H80Z" fill="${bay}" stroke="#9f8567"/><circle cx="112" cy="107" r="6" fill="${edge}" stroke="#8b775c"/><g data-craft-key="oat-spigot">${pipe('M112 107V126Q112 129 117 129H127Q131 129 131 133L130 145',7)}<ellipse data-equipment-outlet="130 145" cx="130" cy="145" rx="3" ry="1.2" fill="#514236"/></g>${platform(n,69,217,90,10)}${collecting(130,167,c.foam,q)}${dripping(130,145,130,167+42*(1-q),c.foam)}`;
    }else if(t==='gold_flake'){
      v=`${contact(n,110,217,49,7,.7)}<path d="M71 182H149L145 191H75Z" fill="url(#${n}_walnut)" stroke="#806040"/><path d="M77 190V214M143 190V214" stroke="url(#${n}_walnut)" stroke-width="7" stroke-linecap="round"/><path d="M76 184H145" stroke="#d6b382" stroke-width="1.2"/>${contact(n,110,183,48,6,.7)}<g transform="translate(110 141)"><path d="M-34 -30Q0 -36 34 -30L36 29Q36 43 0 43Q-36 43 -36 29Z" fill="url(#${n}_glass)" stroke="#b69a71" stroke-width="1.1"/><path d="M-32 24Q0 18 32 24V30Q0 42 -32 30Z" fill="#d9ad5c" opacity=".36"/><path d="M-29 -20V29" stroke="#fff2ce" stroke-width="1.7"/><path d="M-38 -35Q0 -43 38 -35V-23Q0 -16 -38 -23Z" fill="url(#${n}_bamboo)" stroke="#997b4e"/><ellipse cy="-35" rx="38" ry="8" fill="#dab671" stroke="#f0d99e" stroke-width="1.05"/>${Array.from({length:9},(_,i)=>`<path d="M${-30+i*7.5} -31v7" stroke="#88663d" stroke-width=".75"/>`).join('')}<path d="M-26 -8Q0 -3 26 -8V16Q0 21 -26 16Z" fill="#f0ddb4" stroke="#b9a075" stroke-width=".7"/><path d="M-14 4H14M-8 8H8" stroke="#958057" stroke-width=".9" stroke-linecap="round"/>${Array.from({length:7},(_,i)=>`<path d="M${i*7-23} 23l3 -5 5 4 -3 4Z" fill="#d6a840" stroke="#eecb72" stroke-width=".7"/>`).join('')}</g>${contact(n,172,199,30,6,.55)}<g transform="translate(150 195) rotate(-15)"><path d="M0 0L35 -2Q40 -1 35 2L0 3Z" fill="${edge}" stroke="#8d7e68" stroke-width=".75"/><path d="M0 0L-12 -5L-8 2L0 3Z" fill="${curve}" stroke="#8d7e68" stroke-width=".7"/><path d="M-11 -4L-16 -4M-8 2L-15 2" stroke="#e7d3b7" stroke-width=".85"/></g>`;
    }
    return `<g data-tool="${esc(t)}" data-object="equipment">${v}</g>`;
  }
  // Smoothie ingredients belong to the blender jar, never the serving
  // glass. The same jar sits on its motor in preparation and blending,
  // then lifts off as the actual purée source for the pour.
  function smoothieAction(s,n,cupX,cupTop){
    const c=palette(s),q=s.fraction,prep=s.action==='ice',blend=s.action==='blend',pour=s.action==='pour';
    const base=`<g data-equipment-part="blender-base"><path d="M78 184Q108 178 138 184L146 213Q148 223 135 225H81Q68 223 70 213Z" fill="url(#${n}_steelCase)" stroke="#957b62"/><ellipse cx="108" cy="186" rx="32" ry="7.2" fill="url(#${n}_steelEdge)" stroke="#968067"/><path d="M83 197Q108 191 133 197V217Q108 223 83 217Z" fill="url(#${n}_brewBay)" stroke="#b29e82"/>${knob(n,108,207,7.4)}<circle cx="125" cy="207" r="2.1" fill="#caa170"/><path d="M78 225h14v3H78ZM124 225h14v3h-14Z" fill="#4e4033"/></g>`;
    const lift=pour?engage(q,0,.19,.83,1):0,tilt=pour?engage(q,.12,.30,.76,.91):0,
      x=mix(108,cupX-54,lift),y=mix(102,cupTop-55,lift),angle=56*tilt,rad=angle*Math.PI/180;
    const amount=pour?1-ease(phase(q,.22,.88)):blend?ease(phase(q,.08,.64)):0,
      level=sourceLevel(35,25,0,86,angle,amount),ink='#ae4d97',clip=n+'_smoothieJar';
    const rough=prep?1:blend?1-ease(phase(q,.10,.66)):0,active=prep?ease(phase(q,.17,.86)):1;
    const positions=[[-13,77,-17],[12,72,21],[-17,57,12],[12,54,-24]];
    const fruit=[[-18,69,6],[5,81,7],[20,63,5],[-9,49,6],[12,40,5],[-17,43,5]];
    const count=Math.floor(4*active+1e-8);
    const lidLift=prep?1-ease(phase(q,.86,.94)):pour?1:0;
    const jar=`<g data-object="blender-jar" data-spout-x="38" data-spout-y="0" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})">
      <defs><clipPath id="${clip}"><path d="M-34 1Q0 -6 34 1L24 85Q0 91 -24 85Z"/></clipPath></defs>
      <path d="M-38 0Q0 -9 38 0L27 88Q0 96 -27 88Z" fill="url(#${n}_glass)" stroke="#a3876a" stroke-width="1.2"/>
      <g clip-path="url(#${clip})">
        <g data-craft-key="smoothie-puree" transform="rotate(${fmt(-angle)})" opacity="${fmt(ease(phase(amount,0,.09)))}">
          <rect x="-140" y="${fmt(level)}" width="280" height="180" fill="${ink}"/>
          <ellipse cy="${fmt(level)}" rx="38" ry="7" fill="#be64ab" stroke="#efc0df" stroke-width="1"/>
        </g>
        ${pour?'':`<g opacity="${fmt(rough)}">
          ${fruit.map(([xx,yy,r],i)=>`<circle cx="${xx}" cy="${yy}" r="${r}" fill="${i%2?'#783c78':'#a14472'}" stroke="#62385e" stroke-width=".7"/><circle cx="${xx-1.6}" cy="${yy-2}" r="1.3" fill="#e2a3c1" opacity=".7"/>`).join('')}
          ${positions.slice(0,count).map(([xx,yy,a],i)=>`<g data-blender-ice="true" data-craft-key="smoothie-settled-${i}" transform="translate(${xx} ${yy}) rotate(${a})">${iceFacet(n,.72)}</g>`).join('')}
        </g>`}
        <g opacity="${fmt(blend?engage(q,.05,.18,.81,.98):0)}" data-craft-key="smoothie-vortex">${motion('spin',0,{x:0,y:Math.max(26,level+7)},s,'',`<path d="M-23 0Q-10 -17 12 -8T19 8Q2 18 -15 3" fill="none" stroke="${c.foam}" stroke-width="2.5" opacity=".68"/>`)}</g>
      </g>
      <path d="M38 15Q66 11 62 43Q57 57 33 57" fill="none" stroke="#817766" stroke-width="8" stroke-linecap="round"/>
      <path d="M38 15Q63 13 60 42Q54 55 33 56" fill="none" stroke="#d7c9b5" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M-35 9L-25 83M35 9L25 83" stroke="#fff4df" stroke-width="1.5" opacity=".7" stroke-linecap="round"/>
      <ellipse rx="38" ry="8" fill="none" stroke="url(#${n}_rim)" stroke-width="1.3"/>
      <path d="M27 -4L38 0L29 6" fill="url(#${n}_glassbase)" stroke="#b8a68e" stroke-width=".8"/>
      <g data-craft-key="smoothie-lid" transform="translate(0 ${fmt(-lidLift*49)})" opacity="${fmt(1-lidLift)}"><path d="M-40 -9Q0 -18 40 -9Q46 -6 43 2Q0 12 -43 2Z" fill="url(#${n}_rubber)" stroke="#8a7763"/><ellipse cy="-9" rx="40" ry="6.8" fill="url(#${n}_steelEdge)" stroke="#9a796d" stroke-width=".7"/><ellipse cy="-9" rx="12" ry="4" fill="#6e6256"/></g>
    </g>`;
    let transfer='';
    if(prep){
      const take=engage(q,0,.17,.86,.94),sx=mix(46,108,take),sy=mix(185,75,take),
        nFloat=4*active,i=Math.min(3,Math.floor(nFloat+1e-8)),f=clamp(nFloat-i),[tx,ty,a]=positions[i];
      transfer=`<g data-method="load-blender">
        <ellipse cx="44" cy="207" rx="28" ry="7" fill="url(#${n}_contact)"/><path d="M17 194Q20 218 44 221Q68 218 71 194Z" fill="url(#${n}_ceramic)" stroke="#aa967c"/><ellipse cx="44" cy="194" rx="27" ry="7.8" fill="#c5d7d8" stroke="#e8dfce"/>
        ${positions.slice(count).map((_,j)=>`<g transform="translate(${27+j*11} ${190+(j%2)*4})">${iceFacet(n,.51)}</g>`).join('')}
        ${motion('scoop',0,{x:sx,y:sy,span:18*take},s,'',`<path d="M-10 0H-48" stroke="#897764" stroke-width="6" stroke-linecap="round"/><ellipse rx="16" ry="7" fill="url(#${n}_metal)" stroke="#9e856d"/>${active<1&&f<.07?`<g transform="translate(2 -5)">${iceFacet(n,.72)}</g>`:''}`)}
        ${active>0&&active<1?`<g data-solid-in-flight="true" data-craft-key="smoothie-flight-${i}" transform="translate(${fmt(mix(sx+2,108+tx,f))} ${fmt(mix(sy,102+ty,f*f))}) rotate(${fmt(mix(18*take,a,ease(f)))})" opacity="${fmt(Math.min(1,f*8))}">${iceFacet(n,.72)}</g>`:''}
      </g>`;
    }else if(pour){
      const sx=x+38*Math.cos(rad),sy=y+38*Math.sin(rad),target=cupTop+vesselShape(s.profile).height*(1-s.fill*.94),
        alpha=tilt*ease(phase(q,.19,.30))*ease(phase(amount,0,.13));
      transfer=alpha>.005?stream(s,sx,sy,cupX,target,ink,alpha,6.2,'#e8b9d6'):'';
    }
    return `<g data-method="${prep?'prepare-smoothie':blend?'blend-ingredients':'pour-smoothie'}">${contact(n,108,228,44,7)}${base}${jar}${transfer}</g>`;
  }
  function manualTool(s,n,cupX,cupTop,fromGear=false){
    if(s.id==='birthday_cake')return cakeAction(s,n,cupX,cupTop);
    if(s.id==='🥤 Smoothie'&&['ice','blend','pour'].includes(s.action))return smoothieAction(s,n,cupX,cupTop);
    const c=palette(s),q=s.fraction,action=s.action,liquid=color(s.stages[s.index]?.color,c.base);
    const x=108,y=174,depth=vesselShape(s.profile)===shapes.flute?75:vesselShape(s.profile).height;
    const targetY=cupTop+depth*(1-s.fill*.94);
    if(action==='serve')return '';
    if(action==='warm'){
      const pose=flowPose(s,cupX,cupTop,q,'kettle');
      const amount=engage(q,.16,.28,.42,.50);
      return `<g data-method="warm-vessel">${contact(n,pose.x,221,49,8,1-pose.lift*.72)}
        ${pot(n,pose.x,pose.y,pose.angle,'#d9e2d9','kettle')}
        ${vapour(s,pose.x,pose.y-19)}
        ${amount>.01?stream(s,pose.spoutX,pose.spoutY,cupX,cupTop+depth*(1-s.warmFill*.94),'#c0d9d3',amount,3.4,'#fffdf2'):''}
        ${q>.35?vapour(s,cupX,cupTop-5):''}</g>`;
    }
    // Vietnamese phin must precede generic brew. It filters directly over
    // the condensed-milk glass, not a disembodied second shot.
    if(s.id==='ca_phe_sua_da'&&action==='brew'&&!s.tool){
      const active=engage(q,0,.12,.86,1),px=cupX,py=cupTop-8;
      return `<g data-method="traditional-phin" opacity="${fmt(active)}"><g transform="translate(${px} ${py})"><g data-equipment-part="phin-filter"><ellipse cy="5" rx="41" ry="8" fill="url(#${n}_steelEdge)" stroke="#8c755f"/><path d="M-29 -34Q-30 -15 -26 1Q0 11 26 1Q30 -15 29 -34Z" fill="url(#${n}_steelCurve)" stroke="#8d7d68" stroke-width="1.15"/><ellipse cy="-34" rx="29" ry="9" fill="url(#${n}_steelEdge)" stroke="#e9ceaa"/><ellipse cy="-34" rx="23" ry="6.6" fill="#69452e"/><ellipse cy="-34" rx="19" ry="5.1" fill="#583725" stroke="#976c46" stroke-width=".6"/><path d="M-18 -23v19M20 -22v19" stroke="#fff4df" stroke-width="1.8" opacity=".72"/><path d="M-26 0Q0 12 26 0M-40 5Q0 20 40 5" fill="none" stroke="#e9dcc3" stroke-width=".9"/>${Array.from({length:7},(_,i)=>`<ellipse cx="${(i-3)*8}" cy="7.2" rx=".9" ry=".5" fill="#716150"/>`).join('')}<ellipse data-equipment-outlet="0 9" cy="9" rx="2.2" ry=".85" fill="#6f5742"/></g></g>${droplets(s,px,py+9,px,targetY,liquid)}${vapour(s,px,py-40)}</g>`;
    }
    if(action==='pour'||action==='layer'||(action==='brew'&&stageAdds(s))){
      if(s.id==='affogato'&&/gelato/.test(String(s.ingredient)))return solidTransfer(s,n,cupX,cupTop,'gelato',fromGear);
      return pouringTool(s,n,cupX,cupTop,liquid,action==='layer'?'layer-pitcher':'pouring-pitcher',fromGear?phase(q,.22,1):q,targetY);
    }
    if(action==='grind'){
      const x=108,y=174,amount=engage(q,0,.12,.88,1);
      return `<g data-method="manual-grind">${bowl(n,x,y,'#68422b',s,false)}
        <g opacity="${fmt(1-ease(phase(q,.3,.85)))}">${ingredientProp(s,84,169,.54)}${ingredientProp(s,124,170,.65)}</g>
        ${Array.from({length:18},(_,i)=>`<circle cx="${fmt(x+Math.cos(i*2.399)*(8+i*1.38))}" cy="${fmt(y+Math.sin(i*2.399)*8)}" r="${fmt(mix(1.8,.8,ease(q)))}" fill="${i%2?'#412a1b':'#855a3b'}" opacity="${fmt(ease(phase(q,0,.2)))}"/>`).join('')}
        <g opacity="${fmt(amount)}">${motion('whisk',0,{x:107,y:166},s,'',`<path d="M-12 -51L7 -4" stroke="#98704d" stroke-width="15" stroke-linecap="round"/><path d="M-15 -47L3 -9" stroke="#e3bf95" stroke-width="3" stroke-linecap="round"/>`)}</g></g>`;
    }
    if(action==='brew'&&/cold|cool/.test(String(s.ingredient).toLowerCase())){
      const h=41*ease(q);
      return `<g data-method="cold-decant">${contact(n,110,224,57,8)}<path d="M62 218V112Q62 101 73 101H147Q158 101 158 112V218" stroke="#75553d" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M62 218V112Q62 101 73 101H147Q158 101 158 112V218" stroke="url(#${n}_walnut)" stroke-width="4.8" stroke-linecap="round" fill="none"/><path d="M62 119H76M144 119H158" stroke="url(#${n}_steelEdge)" stroke-width="6" stroke-linecap="round"/>${platform(n,56,222,108,8)}<g transform="translate(110 126)"><path d="M-36 -28L-38 19Q-38 45 0 48Q38 45 38 19L36 -28Z" fill="url(#${n}_glass)" stroke="#af987c"/><ellipse cy="-28" rx="36" ry="8" fill="#b3c4b9" fill-opacity=".45" stroke="#e7ebdf"/><path d="M-36 -12Q0 -21 36 -12V19Q0 32 -36 19Z" fill="#a5bbb7" opacity=".43"/><path d="M-32 12h64l-11 23h-42Z" fill="${liquid}" opacity=".7"/><path d="M-31 39Q0 53 31 39" stroke="url(#${n}_rim)" stroke-width="1.2" fill="none"/><path d="M-5 45H5V49Q5 54 0 54Q-5 54 -5 49Z" fill="url(#${n}_steelEdge)" stroke="#897764" stroke-width=".8"/><path d="M0 49V55" stroke="#897764" stroke-width="5" stroke-linecap="round"/><ellipse data-equipment-outlet="0 55" cy="55" rx="2.2" ry=".85" fill="#665847"/><path d="M-27 -20L-30 19" stroke="#fff" opacity=".64" stroke-width="2" stroke-linecap="round"/><path d="M27 -20L30 19" stroke="#fff" opacity=".25" stroke-width=".9"/></g>${smallGlass(n,110,180,liquid,ease(q))}${droplets(s,110,181,110,222-h,liquid)}${ingredientProp(s,59,212,.7)}</g>`;
    }
    if(action==='brew'){
      // Ordinary hand brewing: water from a kettle enters a simple filter,
      // coffee gathers below it, then the shot rests ready for the next step.
      const dx=143,dy=151,f=engage(q,0,.11,.85,1),rx=77,ry=mix(171,103,f);
      const a=26*f,rad=a*Math.PI/180,sx=rx+46*Math.cos(rad)+19*Math.sin(rad),sy=ry+46*Math.sin(rad)-19*Math.cos(rad);
      return `<g data-method="manual-brew">${contact(n,rx,219,48,8,1-f*.65)}${pot(n,rx,ry,a,'#c7d5ce','kettle')}
        <g data-equipment-part="hand-filter"><path d="M112 130Q117 152 134 161H152Q169 152 174 130Z" fill="url(#${n}_ceramic)" stroke="#9e7e5c"/><path d="M173 135Q187 133 184 143Q181 151 166 152" fill="none" stroke="#aa9476" stroke-width="4.7"/>${Array.from({length:5},(_,i)=>`<path d="M${120+11*i} 135L${136+3*i} 158" stroke="#ae9575" stroke-width=".8" opacity=".65"/>`).join('')}<ellipse cx="143" cy="130" rx="31" ry="8.8" fill="#927858" stroke="#f3dfc4" stroke-width="1.1"/><ellipse cx="143" cy="130" rx="26" ry="6.6" fill="#634029"/><ellipse cx="143" cy="130" rx="19" ry="4.7" fill="#493022"/><path d="M134 159H152L150 164H136Z" fill="url(#${n}_steelEdge)" stroke="#9e8566" stroke-width=".7"/><ellipse data-equipment-outlet="143 161" cx="143" cy="161" rx="2.1" ry=".8" fill="#765439"/></g>
        ${stream(s,sx,sy,143,132,'#c4d7d5',f*.9,2.4)}
        ${smallGlass(n,143,174,liquid,ease(q))}
        <g opacity="${fmt(engage(q,.1,.2,.85,1))}">${droplets(s,143,161,143,174+42*(1-ease(q)),liquid)}${vapour(s,143,126)}</g></g>`;
    }
    if(action==='steep'){
      // Glass teapot with tea bag / leaves visible in infusion rather than
      // an unexplained floating swirl. Colour moves from pale water to tea.
      const tea=blendColor('#e2d5ab',liquid,ease(q)),a=engage(q,0,.15,.88,1);
      return `<g data-method="infuse">${contact(n,112,221,60,9)}<g transform="translate(110 165)"><path d="M-43 -18Q-62 10 -33 45Q0 59 33 45Q62 10 43 -18Z" fill="url(#${n}_glass)" stroke="#a68262" stroke-width="1.5"/><path d="M-43 7Q0 -6 43 7Q53 24 33 44Q0 57 -33 44Q-53 24 -43 7Z" fill="${tea}" opacity=".82"/><path d="M42 -7Q65 -13 72 -31Q76 -30 72 -24Q66 8 42 17Z" fill="url(#${n}_glass)" stroke="#a68262"/><path d="M45 3Q64 -8 70 -25" fill="none" stroke="#fff8e8" stroke-width="1.25" stroke-linecap="round"/><ellipse cx="72" cy="-30" rx="3.5" ry="1.3" transform="rotate(-65 72 -30)" fill="#a28e76" stroke="#fff1d2" stroke-width=".65"/><path d="M-43 -3Q-82 -13 -70 18Q-60 31 -43 23" stroke="#74624f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-43 -3Q-80 -12 -68 18Q-60 28 -43 23" stroke="#c2ab8c" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M-43 -3Q-59 -8 -67 1" stroke="#fbebcf" stroke-width="1.25" fill="none" stroke-linecap="round"/><path d="M-48 5Q-56 24 -33 39M46 6Q48 25 33 42" stroke="#fff8e7" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".7" fill="none"/><ellipse cy="-19" rx="43" ry="9" fill="url(#${n}_ceramic)" stroke="#a58b6d"/><ellipse cy="-21" rx="38" ry="6.4" fill="url(#${n}_saucer)" stroke="#e9d6b8"/><path d="M-7 -24Q-9 -34 0 -36Q9 -34 7 -24Z" fill="url(#${n}_rubber)" stroke="#93795c"/><path d="M-4 -32h7" stroke="#ba9a75" stroke-width="1" stroke-linecap="round"/><path d="M14 -28V20" stroke="#b2a48c" stroke-width="1"/><path d="M5 15L23 15L27 34Q14 39 1 34Z" fill="#b39a70" fill-opacity=".65" stroke="#ebe0c1" stroke-width=".8"/>${ingredientProp(s,14,26,.42)}${motion('bubble',0,{x:-12,y:39,span:26,scale:1.5},s,c.foam)}${motion('bubble',1,{x:26,y:43,span:31,scale:1.2},s,c.foam)}</g><g opacity="${fmt(a*.9)}">${/cold|cool/.test(String(s.ingredient))?'':vapour(s,111,130)}</g></g>`;
    }
    if(action==='press'){
      const fruit=/orange|lemon|citrus/.test(String(s.ingredient)),a=engage(q,0,.13,.86,1);
      return `<g data-method="hand-press">${contact(n,x,220,49,8)}${bowl(n,x,174,c.accent,s,false)}<g data-equipment-part="citrus-reamer"><ellipse cx="109" cy="169" rx="25" ry="6" fill="url(#${n}_stoneware)" stroke="#6d785e"/><path d="M87 168Q98 144 106 137Q110 132 114 137Q126 148 132 168Z" fill="url(#${n}_ceramic)" stroke="#9a7858"/><path d="M94 166Q102 145 109 138M101 169Q106 149 110 137M116 168Q114 149 112 137M125 166Q119 145 113 138" stroke="#ad9274" stroke-width="1.1" fill="none"/><path d="M99 157Q103 145 108 141" stroke="#fff4d9" stroke-width="1.2" stroke-linecap="round" fill="none"/></g>${motion('press',0,{x:110,y:136,span:7},s,'',ingredientProp(s,0,0,1).replace('data-object="ingredient"',''))}<g opacity="${fmt(a)}">${droplets(s,119,162,120,176,c.accent)}</g>${fruit?ingredientProp(s,56,203,.8):''}</g>`;
    }
    if(action==='ice'||action==='pearls')return solidTransfer(s,n,cupX,cupTop,action,fromGear);
    if(action==='mix'||action==='foam'){
      const intoCup=stageAdds(s),matcha=/matcha/.test(keywords(s)),prepOnly=!intoCup;
      if(fromGear&&intoCup)return pouringTool(s,n,cupX,cupTop,liquid,'pouring-pitcher',phase(q,.3,1),targetY);
      if(intoCup&&s.action==='mix'&&/matcha|cocoa|chocolate chips/.test(String(s.ingredient).toLowerCase())){
        return `<g data-method="sift-powder">${ingredientProp(s,108,211,1)}<g opacity="${fmt(1-ease(phase(q,.25,.46)))}">${garnishTool({...s,action:'garnish',fraction:phase(q,0,.43)},n,cupX,cupTop)}</g></g>`;
      }
      if(intoCup){
        const pourProgress=phase(q,0,.7);
        return `<g data-method="${action==='foam'?'hand-foam-transfer':'mix-serving-vessel'}">${pouringTool(s,n,cupX,cupTop,liquid,'pouring-pitcher',pourProgress,targetY)}${ingredientProp(s,69,211,.65)}</g>`;
      }
      return `<g data-method="${action==='foam'?'hand-whisk':'hand-mix'}">${bowl(n,x,y,liquid,s,true)}${stir(s,n,x,y-1,matcha?'matcha':'whisk')}${ingredientProp(s,51,213,.65)}${ingredientProp(s,162,214,.57)}</g>`;
    }
    if(action==='art'&&/crema/.test(String(s.ingredient))){
      return `<g data-method="settle-crema" opacity="${fmt(engage(q,0,.1,.9,1))}">${vapour(s,cupX,cupTop-8)}</g>`;
    }
    if(action==='art'&&s.id==='aurora_brew'){
      const a=engage(q,0,.18,.83,1),tx=cupX-13+26*ease(q),ty=cupTop+4;
      return `<g data-method="trace-aurora"><g transform="translate(${fmt(tx-28)} ${fmt(ty-32)}) rotate(24)"><path d="M-9 -34h18v34L1 14H-1L-9 0Z" fill="url(#${n}_glass)" stroke="#a899bd"/><path d="M-6 -6V-28H6V-6Z" fill="${liquid}"/><rect x="-10" y="-42" width="20" height="14" rx="4" fill="url(#${n}_metal)"/></g>${stream(s,tx-21,ty-18,tx,ty,liquid,a,1.55,'#e8dbef')}</g>`;
    }
    if(action==='art'||action==='garnish'){
      return garnishTool(s,n,cupX,cupTop);
    }
    return `<g data-method="prepare-ingredients">${bowl(n,x,y,liquid,s,false)}${ingredientProp(s,x-30,y-4,.8)}${ingredientProp(s,x+19,y-7,.9)}</g>`;
  }
  function solidTransfer(s,n,cupX,cupTop,kind,fromGear){
    const q=s.fraction,ice=kind==='ice',gelato=kind==='gelato',c=palette(s);
    if(s.id==='affogato'&&ice)return `<g data-method="chill-bowl">${contact(n,108,223,50,8)}${bowl(n,108,176,'#b8d1d4',s,false)}<g transform="translate(108 174)">${iceFacet(n,1)}</g><path d="M242 215q52 20 104 0" fill="none" stroke="#c8dce0" stroke-width="3" opacity="${fmt(engage(q))}"/></g>`;
    const take=engage(q,0,.18,.83,1),sx=mix(132,cupX-14,take),sy=mix(167,cupTop-30,take);
    const tilt=32*engage(q,.13,.28,.7,.88);
    const layout=gelato?null:solidLayout(s,kind),count=gelato?2:layout.length;
    const active=ease(phase(q,.17,.86)),nFloat=count*active,i=Math.min(count-1,Math.floor(nFloat+(gelato?0:1e-8))),flight=clamp(nFloat-i);
    const v=layout?.[i],scale=s.servingScale||1;
    const targetX=cupX+(gelato?(i?13:-13):v.x*scale),
      targetY=cupTop+(gelato?9:v.y*scale);
    const flyX=mix(sx+3,targetX,flight),flyY=mix(sy,targetY,flight*flight);
    // The final flight transform is precisely the same vessel translation,
    // scale, rotation, piece size and opacity as the deposited solid.
    const rotate=gelato?flight*40:mix(tilt,v.angle,ease(flight)),
      piece=gelato?`<circle r="17" fill="url(#${n}_foam)" stroke="#bd9e77"/>`:solidArt(n,kind,v),
      landedOpacity=gelato?1:solidOpacity(s,kind,visibleLiquid(s));
    return `<g data-method="${ice?'add-ice':gelato?'scoop-gelato':'add-pearls'}">${fromGear?'':bowl(n,108,174,ice?'#cbdedb':gelato?'#eee1ca':'#67442d',s,false)}
      ${fromGear?'':gelato?Array.from({length:2},(_,j)=>`<g transform="translate(${87+j%3*22} ${165+Math.floor(j/3)*10})" opacity="${fmt(Math.max(.15,1-active))}">${piece}</g>`).join(''):scatterTray(s.id+'|source|'+kind,5,29,8).map((point,j)=>`<g transform="translate(${fmt(108+point.x)} ${fmt(168+point.y)}) rotate(${fmt(point.angle)})" opacity="${fmt(Math.max(.15,1-active))}">${solidArt(n,kind,layout[j%count])}</g>`).join('')}
      ${motion('scoop',0,{x:sx,y:sy,span:tilt},s,'',`<path d="M-14 0H-58" stroke="#897764" stroke-width="6" stroke-linecap="round"/><ellipse rx="20" ry="8.5" fill="url(#${n}_metal)" stroke="#9e856d"/>${(active===0||flight<.07)&&active<.99?`<g transform="translate(2 -5)">${piece}</g>`:''}`)}
      ${active>0&&active<1?`<g data-solid-in-flight="true"${gelato?'':` data-solid-kind="${kind}" data-solid-index="${i}" data-craft-key="flight-${kind}-${i}" data-flight-target="${fmt(targetX)} ${fmt(targetY)}"`} transform="translate(${fmt(flyX)} ${fmt(flyY)}) rotate(${fmt(rotate)})${gelato?'':` scale(${fmt(scale)})`}" opacity="${fmt(gelato?Math.min(1,flight*6,(1-flight)*8):landedOpacity*Math.min(1,flight*8))}">${piece}</g>`:''}</g>`;

  }
  function garnishTool(s,n,cupX,cupTop){
    const q=s.fraction,c=palette(s),a=engage(q,0,.18,.78,1),x=mix(132,cupX-10,a),y=mix(174,cupTop-25,a),angle=23*a;
    const rad=angle*Math.PI/180,tx=x+9*Math.cos(rad),ty=y+9*Math.sin(rad);
    const k=String(s.ingredient||'').toLowerCase(),drizzle=/drizzle|syrup|cream|milk|oil|sauce|crema|microfoam/.test(k);
    const ink=color(s.stages[s.index]?.color,c.accent),amount=engage(q,.18,.32,.72,.87);
    return `<g data-method="${s.action==='art'?'hand-finish':'garnish'}">${ingredientProp(s,77,212,.75)}
      <g transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})"><path d="M-9 0H-61" stroke="#897764" stroke-width="5" stroke-linecap="round"/><ellipse rx="15" ry="6.5" fill="url(#${n}_metal)" stroke="#a18b73"/><ellipse cy="-1" rx="9" ry="3" fill="${ink}" opacity=".82"/></g>
      <g opacity="${fmt(amount)}">${drizzle?stream(s,tx,ty,cupX,cupTop+4,ink,1,1.8,c.foam):Array.from({length:3},(_,i)=>motion('fall',i,{x:tx,y:ty,dx:(i-1)*9+cupX-tx,span:Math.max(2,cupTop-ty+4)},s,'',`<circle r="${i%2?2:1.4}" fill="${ink}"/>`)).join('')}</g></g>`;
  }
  function frontAction(s,n,x,y,baseY){
    const p=s.fraction,v=vesselShape(s.profile),c=palette(s);
    if(s.done||s.action==='serve'||s.id==='birthday_cake')return '';
    if(!s.tool&&['mix','foam'].includes(s.action)&&stageAdds(s)){
      const matchaPowder=/matcha|cocoa|chocolate chips/.test(String(s.ingredient).toLowerCase())&&s.action==='mix',a=matchaPowder?engage(p,.21,.34,.87,1):engage(p,.46,.64,.87,1),surface=y+v.height*(1-s.fill*.94);
      // Cup wall obscures the lower tool tip while its handle remains visible
      // above the lip. A surface ripple is drawn over opaque stoneware.
      return `<g data-action="stir-serving" opacity="${fmt(a)}">${motion('ripple',0,{x,y:y+Math.min(8,(surface-y)*.24),span:20},s,c.foam)}${stir({...s,fraction:phase(p,matchaPowder?.19:.40,1)},n,x,y+2,/matcha/.test(keywords(s))?'matcha':'spoon')}</g>`;
    }
    if(s.action==='art'&&/crema/.test(String(s.ingredient)))return `<g opacity="${fmt(engage(p,0,.1,.9,1))}">${motion('ripple',0,{x,y:y+7,span:25},s,c.accent)}${motion('ripple',1,{x,y:y+7,span:25},s,c.foam)}</g>`;
    if(s.action==='art'&&s.id==='aurora_brew')return motion('ripple',0,{x,y:y+3,span:15},s,'#d4c6f2');
    if(['foam','mix'].includes(s.action)&&s.tool&&stageAdds(s))return `<g opacity="${fmt(engage(p,.5,.63,.86,.98))}">${motion('ripple',0,{x,y:y+3,span:19},s,c.foam)}</g>`;
    return '';
  }
  function render(id,pct,tier='house',namespace='live',options={}){
    const actual=resolve(id,pct,tier,options.reducedMotion,options.ownedEquipment);
    if(!actual)return '';
    const reduced=actual.reduced,
      snapshot=reduced&&actual.p>0&&!actual.done?mix(actual.start,actual.end,.68):actual.p;
    const s=resolve(id,snapshot,actual.tier,reduced,options.ownedEquipment),n=ns(namespace),c=palette(s),k=keywords(s);
    s.phaseSeconds=reduced?0:seconds(options.phaseSeconds??actual.p*.45);
    if(s.done){s.action='serve';s.tool=null;}
    // Warm water is a temporary rinse, not part of recipe volume. Pour, drain
    // into the catch basin, and let the vessel settle before the next stage.
    s.warmFill=s.action==='warm'?.56*ease(phase(s.fraction,.23,.46))*(1-ease(phase(s.fraction,.70,.94))):0;
    const present=s.action==='serve'?ease(s.fraction):s.index===s.stageCount-1?ease(phase(s.fraction,.86,1)):0;
    const v=vesselShape(s.profile);
    const direct=false;
    const scale=mix(1,1.25,present),
      cupX=mix(294,222,present),baseY=mix(229,234,present),cakeHeight=s.id==='birthday_cake'?(()=>{const count=cakeLayerCount(s),growth=s.fill;return [35,30,26].reduce((sum,h,i)=>sum+(h+2)*(count===null?ease(clamp((growth-i/3)/(1/3))):Number(i<count)),0)+18;})():v.height,cupTop=baseY-cakeHeight*scale,
      serving={direct,surface:cupTop+(v===shapes.flute?75:v.height)*scale*(1-s.fill*.94)};
    const effects=rarityEffects?.render(s,n,{cupX,cupTop,baseY,scale})||{defs:'',back:'',front:''};
    const rarity=String(s.profile.rarity||'common'),rare=['rare','epic','legendary'].includes(rarity),higher=['epic','legendary'].includes(rarity);
    const family=String(s.profile.family||'coffee');
    // A different physical setting, not simply changing the liquid color.
    const stationArt=family==='tea'?'<path d="M273 45q-14 -15 -22 -6q6 13 22 6q15 -14 23 -5q-7 13 -23 5" fill="#8a9c6e" opacity=".75"/>':
      /juice|smoothie|soda/.test(family)?'<circle cx="274" cy="46" r="13" fill="#d8aa5d" stroke="#f8e4b8" stroke-width="2"/><path d="M274 37v18M265 46h18" stroke="#f8e4b8" stroke-width="1.3"/>':
      family==='dessert'?'<path d="M264 50h25l-4 -16h-16Z" fill="#c9957f" stroke="#e6c7a8"/><path d="M268 34q7 -11 15 0" stroke="#fff1d4" stroke-width="3" fill="none"/>':
      '<path d="M260 40q-3 15 12 15q15 0 12-15Z" fill="#d1ab83" stroke="#edd4ad"/><path d="M284 41q13 -3 10 5q-2 5-10 5" fill="none" stroke="#dfbc92" stroke-width="2"/>';
    s.servingScale=scale;
    const gear=gearTool(s,n,serving);
    // A physical premium prep method may accompany a separate pour or a
    // garnish; display corresponding handheld action when that applies.
    const hasPour=['pour','layer','art','garnish','ice','pearls'].includes(s.action)||stageAdds(s);
    // All fills must have a visible causal transfer. During a premium prep
    // stage the gear prepares the ingredient; the handoff then fills the
    // actual vessel on the right rather than making it jump to the machine.
    const secondary=gear&&hasPour?manualTool(s,n,cupX,cupTop,true):'';
    const action=gear?`${gear}${secondary}`:manualTool(s,n,cupX,cupTop);
    const entry=1;
    const front=frontAction(s,n,cupX,cupTop,baseY);
    const warmDraining=s.action==='warm'?engage(s.fraction,.66,.76,.88,.97):0;
    const drainAngle=-13*warmDraining,drainRad=drainAngle*Math.PI/180;
    const drainPivotX=cupX,drainPivotY=baseY;
    const drainX=cupX-v.width*Math.cos(drainRad)-(-v.height)*Math.sin(drainRad);
    const drainY=baseY-v.width*Math.sin(drainRad)-v.height*Math.cos(drainRad);
    s.warmTilt=drainAngle;
    const vesselView=vessel(s,n,cupX,baseY,scale);
    const rinseDrain=warmDraining>.02&&s.warmFill>0?`<g data-action="drain-rinse">${contact(n,190,234,44,8,.8)}<ellipse cx="190" cy="228" rx="37" ry="8" fill="url(#${n}_metal)" stroke="#8a796b"/><ellipse cx="190" cy="227" rx="30" ry="5" fill="#ae9c88"/>${stream(s,drainX,drainY,190,227,'#c0d5d6',warmDraining,2.6,'#f2fff7')}</g>`:'';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280" viewBox="0 0 420 280" role="img" aria-labelledby="${n}_title ${n}_desc" data-drink-craft="true" data-drink-id="${esc(id)}" data-family="${esc(family)}" data-rarity="${esc(rarity)}" data-tier="${esc(s.tier)}" data-stage="${esc(actual.stage)}" data-action="${esc(actual.action)}" data-progress="${actual.p}" data-reduced-motion="${reduced}">
      <title id="${n}_title">${esc(s.profile.name)} · ${esc(actual.title)}</title><desc id="${n}_desc">${esc(actual.description)}</desc>
      ${defs(n,s.profile)}${effects.defs}
      <rect data-brew-room="true" x="1" y="1" width="418" height="278" rx="15" fill="url(#${n}_wall)" stroke="#ad8d69"/>
      <path data-brew-counter="true" d="M1 190H419V264Q419 279 405 279H15Q1 279 1 264Z" fill="url(#${n}_wood)" stroke="#ad8862" stroke-width=".8"/>
      <path data-brew-counter="true" d="M8 253Q213 235 411 252M49 269Q212 251 359 270" stroke="#9e7652" opacity=".28" fill="none" stroke-width=".8"/>
      <path data-brew-counter="true" d="M16 192H404" stroke="#fff0d0" opacity=".55"/>
      <g data-brew-room="true" opacity="${fmt(.85-present*.5)}"><rect x="243" y="25" width="139" height="61" rx="5" fill="#9f805d" stroke="#74583f"/><rect x="248" y="30" width="129" height="51" rx="2" fill="#5c4d40"/>${stationArt}<path d="M303 43h58M303 54h49M263 68h100" stroke="#d0b38c" opacity=".72" stroke-linecap="round" stroke-width="1.3"/>${higher?'<path d="M252 34h121v43H252Z" fill="none" stroke="#b99a72" stroke-width=".7"/>':''}</g>
      ${rare?`<g data-brew-room="true" opacity="${fmt(.48*(1-present*.4))}"><rect x="19" y="29" width="27" height="47" rx="3" fill="#b8966d" stroke="#886a4d"/><path d="M24 39h17m-17 8h17m-17 8h13m-13 8h17" stroke="#faf0d4" stroke-width="1"/></g>`:''}
      ${higher?`<g data-brew-room="true" opacity=".58"><path d="M395 18v67" stroke="#ad8c66" stroke-width=".8"/><path d="M388 26q14 8 0 16q14 8 0 16q14 8 0 16" stroke="#c8a57a" fill="none" stroke-width="1.2"/></g>`:''}
      ${effects.back}<g data-stage-props="true" opacity="${fmt(entry*(1-present))}">${action}</g>
      ${rinseDrain}${vesselView}${front}${effects.front}
      ${s.action==='serve'&&!(v===shapes.tall||v===shapes.glass)&&s.id!=='birthday_cake'?`<g opacity="${fmt(present)}" transform="translate(${fmt(cupX+100)} 246) rotate(-17)"><ellipse cx="-9" rx="15" ry="5" fill="url(#${n}_metal)" stroke="#9e8267"/><path d="M6 0H45" stroke="#897764" stroke-width="4" stroke-linecap="round"/></g>`:' '}
      ${s.action==='serve'&&s.done&&s.id!=='affogato'&&!/ice|cold|juice|smoothie|lemonade|boba|cake|soda/.test(k)?`<g opacity=".55">${vapour({...s,reduced:true},cupX,cupTop-13)}</g>`:''}
    </svg>`;
  }
  function geometryKey(id,pct,tier,reduced,owned){
    const s=resolve(id,pct,tier,reduced,owned);
    if(!s)return null;
    return [id,s.tier,s.index,s.done,!!reduced,s.p===0?'zero':reduced?'still':Math.floor(s.p*10+1e-8)].join(':');
  }
  function bindMotion(root){
    if(!root||typeof root.querySelectorAll!=='function')return null;
    const nodes=[...root.querySelectorAll('[data-motion]')].map(el=>{
      const field=k=>Number(el.getAttribute('data-'+k));
      return {el,kind:el.getAttribute('data-motion'),i:field('i'),v:{x:field('x'),y:field('y'),span:field('span'),dx:field('dx')}};
    });
    return function update(t,reduced=false){
      for(const {el,kind,i,v} of nodes){
        const attrs=motionAttrs(kind,i,v,seconds(t),reduced);
        for(const [key,value] of Object.entries(attrs)){const next=String(value);if(el.getAttribute(key)!==next)el.setAttribute(key,next);}
      }
    };
  }
  function updateMotion(binding,state,t){binding?.(t,state?.reduced);}
  function createPainter(scene,paint,namespace='live'){
    let key=null,root=null,motionBinding=null;
    const stats={geometry:0,motion:0};
    function draw(id,pct,tier,options={}){
      const keyNext=geometryKey(id,pct,tier,options.reducedMotion,options.ownedEquipment);
      if(keyNext===null)return false;
      if(keyNext!==key||root!==scene.firstElementChild||!motionBinding){
        const state=resolve(id,pct,tier,options.reducedMotion,options.ownedEquipment);
        const geometricP=state.done||state.p===0||state.reduced?state.p:Math.max(state.start,Math.floor(state.p*10+1e-8)/10);
        paint(scene,render(id,geometricP,tier,namespace,options));stats.geometry++;key=keyNext;
        root=scene.firstElementChild;
        motionBinding=bindMotion(root);
      }else if(!options.reducedMotion&&Number(pct)>0&&Number(pct)<100){
        motionBinding(seconds(options.phaseSeconds));stats.motion++;
      }
      return true;
    }
    return {draw,stats};
  }
  return Object.freeze({has,resolve,render,motionAttrs,bindMotion,updateMotion,geometryKey,createPainter,createMotionClock});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DrinkCraft;
