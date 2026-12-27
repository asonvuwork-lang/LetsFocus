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
    const [a,b]=solid?[.17,.86]:kind==='serve'?[0,1]:blend&&tool?[.44,.91]:blend?[.13,.61]:tool?[.36,.88]:[.19,.84];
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
    const hasLiquid=s.stages.slice(0,s.index+1).some((step,i)=>liquidActions.has(step.action)&&!['ice','pearls'].includes(step.action)&&s.fill>(i?s.fills[i-1]:0)&&s.fills[i]>(i?s.fills[i-1]:0));
    const liquid=hasLiquid||s.done?clamp(s.fill):0,surface=fmt(depth*(1-liquid*.94)),
      topRx=fmt(mix(r*(g===shapes.flute?.20:.64),r*.925,liquid)),topRy=fmt(mix(r*.19,r*.28,liquid)), finishStage=s.stages.findIndex(v=>['art','garnish','serve'].includes(v.action)),
      finish=finishStage<0?ease(phase(s.p,83,100)):clamp((s.index-finishStage+s.fraction)/Math.max(1,s.stageCount-finishStage));
    const clean=cleanHigh(s.id),bands=clean?cleanLiquidBands(s):null,fillColor=clean?(bands.find(b=>liquid<=b.end+1e-9)||bands[bands.length-1]).fill:layerTone(s),k=keywords(s),ice=s.id!=='affogato'&&s.stages.some(step=>step.action==='ice'),pearls=s.stages.some(step=>step.action==='pearls'),cake=/birthday.cake/.test(k);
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
      content+=pureWater?`<rect data-water-body="true" x="-65" y="${surface}" width="130" height="${fmt(depth+12-surface)}" fill="#b5cbc9" opacity=".34"/>`:`<rect x="-65" y="${surface}" width="130" height="${fmt(depth+12-surface)}" fill="url(#${n}_beverage)"/>`;
      if(!pureWater&&(s.stages.some(step=>step.action==='layer')||/macchiato|dalgona|egg.coffee|condensed|golden|aurora|affogato/.test(k))){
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
    if(ice&&iceAmount>0&&clean){
      const goal=s.id==='aurora_brew'?1:2;
      for(let i=0;i<Math.floor(iceAmount*goal+1e-8);i++){
        const ix=(i?1:-1)*r*.48,iy=liquid>.12?Math.max(10,surface+6+i*12):h-16-i*9;
        content+=`<g data-quiet-ice="true" transform="translate(${fmt(ix)} ${fmt(iy)}) rotate(${i?14:-19})" opacity="${liquid>.12?(s.id==='aurora_brew'?.5:.64):.83}">${iceFacet(n,s.id==='aurora_brew'?.86:.98)}</g>`;
      }
    }else if(ice&&iceAmount>0){for(let i=0;i<Math.floor(iceAmount*4+1e-8);i++){const q=(i+1)/4,x=(i-1.5)*r*.39,y=mix(h-18,Math.max(8,surface+9),q);content+=`<g transform="translate(${fmt(x)} ${fmt(y)}) rotate(${i*13-22})" opacity=".83">${iceFacet(n,1)}</g>`;}}
    if(pearls&&pearlsAmount>0){for(let i=0;i<Math.floor(pearlsAmount*8+1e-8);i++){const x=(i%4-1.5)*r*.34,y=h-10-Math.floor(i/4)*10;content+=`<circle data-material="tapioca" cx="${fmt(x)}" cy="${fmt(y)}" r="5.2" fill="url(#${n}_pearl)" stroke="#412b22" stroke-width=".35"/><ellipse cx="${fmt(x-1.5)}" cy="${fmt(y-2)}" rx="1.25" ry=".65" fill="#f2d4ad" opacity=".45"/>`;}}
    if(cake&&liquid>.5)content+=`<path d="M-60 ${fmt(h*.42)} Q0 ${fmt(h*.49)} 60 ${fmt(h*.42)} M-60 ${fmt(h*.69)} Q0 ${fmt(h*.76)} 60 ${fmt(h*.69)}" stroke="${colors.foam}" stroke-width="5" fill="none"/>`;
    return `<g data-object="serving-vessel" data-vessel="${esc(s.profile.vessel)}" transform="translate(${fmt(x)} ${fmt(baseY-h*scale)}) scale(${fmt(scale)})">
      <defs>
        <clipPath id="${n}_vessel"><path d="${g===shapes.flute?'M-29 0Q-33 53 -8 74Q0 78 8 74Q33 53 29 0Z':g.path}"/><ellipse rx="${r}" ry="${fmt(r*.29)}"/></clipPath>
        <linearGradient id="${n}_beverage" x2=".15" y2="1"><stop stop-color="${blendColor(fillColor,'#faf1ce',.15)}"/><stop offset=".4" stop-color="${fillColor}"/><stop offset="1" stop-color="${blendColor(fillColor,'#22160c',.16)}"/></linearGradient>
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
    return motion('whisk',0,{x,y},s,'',`<path d="M0 -48v34" stroke="${metal?'#b1a69a':'#81593a'}" stroke-width="7" stroke-linecap="round"/><path d="M0 -15v13" stroke="#cbbca8" stroke-width="3"/><path d="M0 -3Q-18 7 0 12Q18 7 0 -3 M0 -3Q-8 8 0 12Q8 8 0 -3" fill="none" stroke="#7f6c59" stroke-width="1.6"/>`);
  }
  function bowl(n,x,y,fill,s,swirl=false){
    return `<g transform="translate(${fmt(x)} ${fmt(y)})"><ellipse cy="43" rx="49" ry="6" fill="#72513c" opacity=".18"/><path d="M-43 0Q-33 41 0 43Q33 41 43 0Z" fill="url(#${n}_ceramic)" stroke="#99775a" stroke-width="1.2"/><ellipse rx="43" ry="13" fill="#b68c66" stroke="#fff6e6" stroke-width="1.4"/><ellipse rx="36" ry="10" fill="${fill}" stroke="#d2ab7c" stroke-width=".8"/>${swirl?motion('spin',0,{x:0,y:0},s,'',`<path d="M-27 0Q-14 -22 17 -15Q36 0 16 15Q-15 24 -16 0Q0 -12 12 1" stroke="#fff1d2" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`):''}<path d="M-32 6Q-27 26 -14 32" stroke="#fff8e8" stroke-width="2" fill="none" opacity=".65"/></g>`;
  }
  function contact(n,x,y,rx=43,ry=8,opacity=1){
    return `<ellipse data-tool-shadow="true" cx="${fmt(x+4)}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="url(#${n}_contact)" opacity="${fmt(opacity)}"/>`;
  }
  const engage=(q,a=.06,b=.20,c=.79,d=.96)=>ease(phase(q,a,b))*(1-ease(phase(q,c,d)));
  const stageAdds=s=>s.fills[s.index]>(s.index?s.fills[s.index-1]:0)+1e-7;
  function flowPose(s,cupX,cupTop,q,kind){
    const kettle=kind==='kettle',rest={x:101,y:kettle?171:183,angle:0};
    const lift=engage(q,0,.16,.84,1),tilt=engage(q,.09,.27,.76,.91);
    const x=mix(rest.x,cupX-66,lift),y=mix(rest.y,cupTop-48,lift),angle=46*tilt;
    const rad=angle*Math.PI/180;
    return {x,y,angle,spoutX:x+46*Math.cos(rad)+19*Math.sin(rad),spoutY:y+46*Math.sin(rad)-19*Math.cos(rad),lift,tilt};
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
    const pose=flowPose(s,cupX,cupTop,q,kind),v=vesselShape(s.profile);
    if(/^(warm|hot|cold|cool|filtered|sparkling) water$/i.test(String(s.ingredient)))liquid='#c2d5d3';
    const ty=targetY??cupTop+(v===shapes.flute?75:v.height)*(1-s.fill*.94),alpha=pose.tilt*ease(phase(q,.16,.25));
    return `<g data-method="hand-pour" data-source-tilt="${fmt(pose.angle)}">
      ${contact(n,pose.x,221,43+pose.lift*12,7+pose.lift*3,1-pose.lift*.72)}
      ${pot(n,pose.x,pose.y,pose.angle,liquid,kind)}
      ${alpha>.005?stream(s,pose.spoutX,pose.spoutY,cupX,ty,liquid,alpha,s.action==='layer'?2.8:4.2,palette(s).foam):''}
    </g>`;
  }
  function stir(s,n,x,y,kind='whisk'){
    const a=engage(s.fraction,0,.14,.85,1);
    const z=mix(-54,0,a),local={...s};
    if(kind==='matcha')return `<g opacity="${fmt(a)}">${motion('whisk',0,{x,y:y+z},local,'',`<path d="M0 -58v26" stroke="#9a6b35" stroke-width="12" stroke-linecap="round"/><path d="M-4 -45h8" stroke="#eed5a2" stroke-width="1.3"/><path d="M0 -32Q-23 -20 -16 1M0 -32Q-12 -13 -8 2M0 -32V3M0 -32Q12 -13 8 2M0 -32Q23 -20 16 1" fill="none" stroke="#b88745" stroke-width="2.2" stroke-linecap="round"/>`)}</g>`;
    return `<g opacity="${fmt(a)}">${kind==='spoon'?motion('whisk',0,{x,y:y+z},local,'',`<path d="M0 -58V-9" stroke="#897764" stroke-width="5" stroke-linecap="round"/><ellipse cy="-3" rx="7" ry="11" fill="url(#${n}_metal)" stroke="#9f8971"/>`):whisk(local,x,y+z,false)}</g>`;
  }
  function pot(n,x,y,angle,liquid,kind='pot'){
    const body=kind==='kettle'?'M-30 -10 Q-40 14 -29 43 Q0 55 29 43 Q40 14 30 -10Z':'M-32 -12 L-31 31Q0 44 31 31 L32 -12Z';
    return `<g data-object="${kind}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})"><path d="${body}" fill="url(#${n}_metal)" stroke="#90755d" stroke-width="1.4"/><ellipse cy="-12" rx="32" ry="9.5" fill="#92765b" stroke="#fff8e8" stroke-width="1.3"/><ellipse cy="-12" rx="26" ry="6.5" fill="${liquid}"/><path d="M-32 0Q-57 -11 -53 15Q-46 29 -31 22" fill="none" stroke="#73513b" stroke-width="8" stroke-linecap="round"/><path d="M30 -9Q40 -17 46 -19L41 -6 32 9Z" fill="url(#${n}_metal)" stroke="#92765d"/><path d="M-25 5Q-24 22 -20 28" fill="none" stroke="#fff9e9" stroke-width="2.3" stroke-linecap="round" opacity=".7"/></g>`;
  }
  function smallGlass(n,x,y,fill,q=.7){
    return `${contact(n,x,y+43,28,5,.8)}<g transform="translate(${x} ${y})"><path d="M-21 0L-17 41Q0 46 17 41L21 0Z" fill="url(#${n}_glass)" stroke="#a98666"/><path d="M-19 ${fmt(42*(1-q))}L19 ${fmt(42*(1-q))}L16 40Q0 45 -16 40Z" fill="${fill}" opacity=".86"/><ellipse rx="21" ry="7" fill="none" stroke="#fff9ed" stroke-width="1.4"/><path d="M-15 5l3 31" stroke="#fffaf0" stroke-width="1.7" opacity=".8"/></g>`;
  }
  function ingredientProp(s,x,y,size=1){
    const k=keywords(s),c=palette(s),name=String(s.ingredient||'').toLowerCase();
    let v='';
    if(/matcha|spirulina|cocoa|powder|grounds/.test(name)&&!/leaf/.test(name)){
      const green=/matcha|spirulina/.test(name),ink=green?(name.includes('spirulina')?'#3b7daf':'#6a903a'):'#68412a';
      v=`<ellipse cy="4" rx="17" ry="5.8" fill="#c3a47f" stroke="#8f7559"/><path d="M-15 3Q-7 -13 0 -11Q7 -17 15 3Q0 10 -15 3Z" fill="${ink}" stroke="#7a6a44" stroke-width=".45"/>${Array.from({length:8},(_,i)=>`<circle cx="${(i-3.5)*3.4}" cy="${fmt(Math.sin(i*1.7)*3)}" r=".65" fill="#d1c79b" opacity=".55"/>`).join('')}`;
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
  function gearTool(s,n,serving){
    if(!s.tool)return '';
    const c=palette(s),t=s.tool,transfer=stageAdds(s),q=transfer&&s.action==='brew'?ease(phase(s.fraction,0,.39))*(1-ease(phase(s.fraction,.48,.98))):ease(s.fraction),metal='url(#'+n+'_metal)',ceramic='url(#'+n+'_ceramic)';
    let v='';
    if(t==='espresso_machine'){
      v=`<ellipse cx="111" cy="220" rx="82" ry="8" fill="#6e4b36" opacity=".2"/><rect x="30" y="58" width="162" height="154" rx="12" fill="${ceramic}" stroke="#977657" stroke-width="1.5"/><rect x="43" y="109" width="136" height="86" rx="4" fill="#655144"/><path d="M49 120H174M49 139H174M49 158H174M49 177H174" stroke="#b38a63" opacity=".3"/><rect x="30" y="58" width="162" height="53" rx="10" fill="${ceramic}" stroke="#9e7e62"/><circle cx="57" cy="84" r="14" fill="#eee1c7" stroke="#785a40" stroke-width="1.5"/><path d="M57 84l6 -9" stroke="#664731" stroke-width="2"/><rect x="91" y="73" width="38" height="19" rx="4" fill="#584238"/><path d="M96 83h28" stroke="#d0ab72" stroke-width="2"/><circle cx="163" cy="83" r="8" fill="${c.accent}" stroke="#9b775a"/><ellipse cx="110" cy="115" rx="26" ry="6" fill="#3e3028"/><path d="M89 115l-30 15" stroke="#8b6d55" stroke-width="9" stroke-linecap="round"/><path d="M105 120v9m12-9v9" stroke="${metal}" stroke-width="5"/><rect x="25" y="205" width="172" height="14" rx="5" fill="${metal}" stroke="#8f755f"/>${serving?.direct?'':smallGlass(n,111,163,c.base,q)}<g opacity="${fmt(transfer?1-ease(phase(s.fraction,.4,.52)):1)}">${droplets(s,105,130,108,serving?.direct?serving.surface:164+42*(1-q),c.base)}${droplets(s,117,130,116,serving?.direct?serving.surface:164+42*(1-q),c.base)}</g>`;
    }else if(t==='steam_wand'){
      v=`${contact(n,99,221,64,8)}<path d="M54 141H138V214H54Z" fill="url(#${n}_metal)" stroke="#9a836b"/><path d="M45 214H150V221H45Z" fill="url(#${n}_metal)" stroke="#8b7866"/><rect x="40" y="56" width="113" height="88" rx="12" fill="${ceramic}" stroke="#a28566"/><circle cx="66" cy="80" r="11" fill="#795742" stroke="#d8b68e"/><path d="M140 86Q170 88 158 119L134 160" stroke="#8a7866" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M140 86Q170 88 158 119L134 160" stroke="#f3e6d0" stroke-width="2" fill="none"/>${contact(n,119,211,37,6)}${pot(n,119,169,0,c.foam,'pitcher')}${vapour(s,132,159)}`;
    }else if(t==='frother'){
      v=`${bowl(n,111,166,c.foam,s,true)}<rect x="101" y="78" width="19" height="54" rx="8" fill="${metal}" stroke="#8b7764"/><circle cx="110" cy="92" r="3" fill="#73513b"/>${whisk(s,111,162,true)}`;
    }else if(t==='syrup_shelf'){
      v=`<path d="M39 150H180" stroke="#8f6545" stroke-width="8" stroke-linecap="round"/>${[0,1,2].map(i=>`<g transform="translate(${62+i*47} 88)"><rect x="-16" y="8" width="32" height="51" rx="7" fill="${[c.base,c.accent,'#b57b4e'][i]}" stroke="#8c684b"/><rect x="-13" y="24" width="26" height="14" rx="2" fill="#efdbc1"/><path d="M-5 32h10" stroke="#8c6544"/><rect x="-7" y="-3" width="14" height="14" rx="3" fill="${metal}"/><path d="M0 -3v-10h13" stroke="#87735f" stroke-width="4" fill="none" stroke-linecap="round"/></g>`).join('')}${smallGlass(n,112,173,c.accent,q)}${droplets(s,121,145,112,177,c.accent)}`;
    }else if(t==='boba_cooker'){
      v=`<rect x="49" y="105" width="127" height="102" rx="17" fill="${ceramic}" stroke="#9d7b5a"/><ellipse cx="112" cy="109" rx="59" ry="18" fill="#6b4931" stroke="#dec19b" stroke-width="2"/><rect x="74" y="177" width="76" height="18" rx="6" fill="#5c4333"/><circle cx="112" cy="186" r="4" fill="#dca363"/>${Array.from({length:12},(_,i)=>`<circle cx="${fmt(111+Math.cos(i*2.2)*(10+i*3.1))}" cy="${fmt(110+Math.sin(i*2.2)*8)}" r="5" fill="#513222" stroke="#b08355"/>`).join('')}${vapour(s,112,98)}`;
    }else if(t==='ice_bucket'||t==='crushed_ice'){
      if(t==='ice_bucket')v=`<path d="M58 131L68 207Q112 219 158 207L168 131Z" fill="${metal}" stroke="#9a8166" stroke-width="1.6"/><ellipse cx="113" cy="131" rx="55" ry="15" fill="#c7c4b0" stroke="#fff4e2"/><path d="M59 147Q20 95 114 88Q205 99 167 147" fill="none" stroke="#9b816a" stroke-width="4"/>`;
      else v=`<rect x="60" y="66" width="103" height="111" rx="12" fill="${ceramic}" stroke="#988065"/><rect x="75" y="92" width="73" height="45" rx="5" fill="#a8bdbe" stroke="#dddcd0"/><path d="M94 137v16h34v-16" fill="${metal}" stroke="#827666"/><path d="M61 178h102v38H61Z" fill="#a7bbc0" stroke="#857969"/>`;
      v+=Array.from({length:6},(_,i)=>`<rect x="${77+i%3*24}" y="${t==='ice_bucket'?115+Math.floor(i/3)*9:181+Math.floor(i/3)*10}" width="19" height="18" rx="4" fill="#d7e5e1" stroke="#fff8e8" transform="rotate(${i*9-17} ${85+i%3*24} 130)"/>`).join('');
    }else if(t==='petal_press'){
      v=`<path d="M49 207h125M67 207V78h86v129" stroke="#946a45" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M112 49v73" stroke="#8d7c6c" stroke-width="9"/><path d="M82 55h60" stroke="#77563c" stroke-width="7" stroke-linecap="round"/><ellipse cx="112" cy="${fmt(103+q*35)}" rx="37" ry="8" fill="${metal}" stroke="#806e5b"/>${bowl(n,112,151,c.accent,s,false)}${ingredientProp(s,79,145,.55)}${ingredientProp(s,137,145,.55)}`;
    }else if(t==='pour_over'){
      v=`<path d="M52 212h120M70 211V82h105" stroke="#7d5a3e" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M79 96h70l-26 39h-18Z" fill="#c69b70" stroke="#8b6949"/><ellipse cx="114" cy="96" rx="35" ry="10" fill="#6b4228" stroke="#f3dcbb"/>${smallGlass(n,114,165,c.base,q)}${droplets(s,114,136,114,186,c.base)}${pot(n,159,66,38,'#f8e6c7','kettle')}`;
    }else if(t==='cold_brew_tower'){
      v=`<path d="M59 214H166M70 214V48H155V214" stroke="#866346" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M84 54Q68 75 84 94Q111 111 140 94Q154 76 140 54Z" fill="url(#${n}_glass)" stroke="#a48768"/><ellipse cx="112" cy="84" rx="27" ry="8" fill="#b5d4d0" opacity=".8"/><path d="M108 101v20h8v-20" fill="${metal}"/><path d="M90 124h44l-7 27H97Z" fill="${c.base}" stroke="#9e7452"/>${smallGlass(n,112,171,c.base,q)}${droplets(s,112,150,112,194,c.base)}`;
    }else if(t==='siphon'){
      v=`<path d="M48 219h134M65 217V76Q65 54 88 54H133" stroke="#866147" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="117" cy="172" r="36" fill="url(#${n}_glass)" stroke="#af8d6b" stroke-width="1.5"/><ellipse cx="117" cy="182" rx="30" ry="12" fill="${c.base}"/><path d="M114 136V100h6v38" fill="${metal}"/><path d="M84 61H150L143 111Q117 128 91 111Z" fill="url(#${n}_glass)" stroke="#a88b68"/><ellipse cx="117" cy="104" rx="25" ry="9" fill="${c.accent}" opacity=".75"/><path d="M117 215q-12 -11 0 -22q11 11 0 22Z" fill="#ed9b4d"/>${motion('bubble',0,{x:111,y:180,span:18,scale:3},s,'#fff0d5')}${motion('bubble',1,{x:123,y:184,span:22,scale:2},s,'#fff0d5')}`;
    }else if(t==='oat_dispenser'){
      v=`<rect x="67" y="64" width="90" height="102" rx="13" fill="${ceramic}" stroke="#9c7b5d"/><rect x="78" y="76" width="68" height="53" rx="8" fill="#ead9b9" stroke="#b9946d"/><path d="M112 107v21h19v16" stroke="${metal}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M93 89Q111 101 131 89" stroke="#9b875b" stroke-width="2" fill="none"/>${smallGlass(n,130,167,c.foam,q)}${droplets(s,130,145,130,188,c.foam)}`;
    }else if(t==='gold_flake'){
      v=`<g transform="translate(110 141)"><rect x="-36" y="-28" width="72" height="66" rx="12" fill="url(#${n}_glass)" stroke="#ba9565"/><rect x="-38" y="-36" width="76" height="15" rx="6" fill="#cfaa58" stroke="#977638"/><rect x="-26" y="-8" width="52" height="24" rx="4" fill="#f2db9c"/><path d="M-13 4H13" stroke="#95763b"/>${Array.from({length:7},(_,i)=>`<path d="M${i*7-23} 23l3 -5 5 4 -3 4Z" fill="#d6a840" stroke="#eecb72" stroke-width=".7"/>`).join('')}</g><path d="M142 115l41 -18" stroke="${metal}" stroke-width="4" stroke-linecap="round"/>`;
    }
    return `<g data-tool="${esc(t)}" data-object="equipment">${v}</g>`;
  }
  function manualTool(s,n,cupX,cupTop,fromGear=false){
    if(s.id==='birthday_cake')return cakeAction(s,n,cupX,cupTop);
    const c=palette(s),q=s.fraction,action=s.action,liquid=color(s.stages[s.index]?.color,c.base);
    const x=108,y=174,depth=vesselShape(s.profile)===shapes.flute?75:vesselShape(s.profile).height;
    const targetY=cupTop+depth*(1-s.fill*.94);
    if(action==='serve')return '';
    if(action==='warm'){
      const pose=flowPose(s,cupX,cupTop,q,'kettle');
      const amount=engage(q,.16,.28,.52,.68);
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
      return `<g data-method="traditional-phin" opacity="${fmt(active)}"><g transform="translate(${px} ${py})"><rect x="-28" y="-34" width="56" height="38" rx="4" fill="url(#${n}_metal)" stroke="#9d8267" stroke-width="1.4"/><ellipse cy="-34" rx="28" ry="9" fill="#8b694d" stroke="#e9ceaa"/><path d="M-19 -32Q0 -38 19 -32" stroke="#5a3523" stroke-width="4" stroke-linecap="round"/><ellipse cy="5" rx="41" ry="8" fill="url(#${n}_metal)" stroke="#8c755f"/><path d="M-20 -22v19M20 -22v19" stroke="#fff4df" stroke-width="1.8" opacity=".7"/></g>${droplets(s,px,py+9,px,targetY,liquid)}${vapour(s,px,py-40)}</g>`;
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
      return `<g data-method="cold-decant">${contact(n,110,224,57,8)}<g transform="translate(110 126)"><path d="M-36 -28L-38 19Q-38 45 0 48Q38 45 38 19L36 -28Z" fill="url(#${n}_glass)" stroke="#af987c"/><ellipse cy="-28" rx="36" ry="8" fill="#b3c4b9" fill-opacity=".45" stroke="#e7ebdf"/><path d="M-36 -12Q0 -21 36 -12V19Q0 32 -36 19Z" fill="#a5bbb7" opacity=".43"/><path d="M-32 12h64l-11 23h-42Z" fill="${liquid}" opacity=".7"/><path d="M0 48v7" stroke="#897764" stroke-width="5"/><path d="M-27 -20L-30 19" stroke="#fff" opacity=".6" stroke-width="2"/></g>${smallGlass(n,110,180,liquid,ease(q))}${droplets(s,110,181,110,222-h,liquid)}${ingredientProp(s,59,212,.7)}</g>`;
    }
    if(action==='brew'){
      // Ordinary hand brewing: water from a kettle enters a simple filter,
      // coffee gathers below it, then the shot rests ready for the next step.
      const dx=143,dy=151,f=engage(q,0,.11,.85,1),rx=77,ry=mix(171,103,f);
      const a=26*f,rad=a*Math.PI/180,sx=rx+46*Math.cos(rad)+19*Math.sin(rad),sy=ry+46*Math.sin(rad)-19*Math.cos(rad);
      return `<g data-method="manual-brew">${contact(n,rx,219,48,8,1-f*.65)}${pot(n,rx,ry,a,'#c7d5ce','kettle')}
        <path d="M112 130h62l-22 31h-18Z" fill="url(#${n}_ceramic)" stroke="#a07c57"/><ellipse cx="143" cy="130" rx="31" ry="8" fill="#725038" stroke="#f3dfc4"/><ellipse cx="143" cy="130" rx="19" ry="4.7" fill="#493022"/>
        ${stream(s,sx,sy,143,132,'#c4d7d5',f*.9,2.4)}
        ${smallGlass(n,143,174,liquid,ease(q))}
        <g opacity="${fmt(engage(q,.1,.2,.85,1))}">${droplets(s,143,161,143,174+42*(1-ease(q)),liquid)}${vapour(s,143,126)}</g></g>`;
    }
    if(action==='steep'){
      // Glass teapot with tea bag / leaves visible in infusion rather than
      // an unexplained floating swirl. Colour moves from pale water to tea.
      const tea=blendColor('#e2d5ab',liquid,ease(q)),a=engage(q,0,.15,.88,1);
      return `<g data-method="infuse">${contact(n,112,221,60,9)}<g transform="translate(110 165)"><path d="M-43 -18Q-62 10 -33 45Q0 59 33 45Q62 10 43 -18Z" fill="url(#${n}_glass)" stroke="#a68262" stroke-width="1.5"/><path d="M-43 7Q0 -6 43 7Q53 24 33 44Q0 57 -33 44Q-53 24 -43 7Z" fill="${tea}" opacity=".82"/><path d="M43 -7Q70 -17 72 -31L61 0 43 17Z" fill="url(#${n}_glass)" stroke="#a68262"/><path d="M-43 -3Q-82 -13 -70 18Q-60 31 -43 23" stroke="#b39878" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cy="-19" rx="43" ry="9" fill="url(#${n}_ceramic)" stroke="#b59470"/><circle cy="-32" r="5" fill="#a98665"/><path d="M14 -28V20" stroke="#b2a48c" stroke-width="1"/><path d="M5 15L23 15L27 34Q14 39 1 34Z" fill="#b39a70" fill-opacity=".65" stroke="#ebe0c1" stroke-width=".8"/>${ingredientProp(s,14,26,.42)}${motion('bubble',0,{x:-12,y:39,span:26,scale:1.5},s,c.foam)}${motion('bubble',1,{x:26,y:43,span:31,scale:1.2},s,c.foam)}</g><g opacity="${fmt(a*.9)}">${/cold|cool/.test(String(s.ingredient))?'':vapour(s,111,130)}</g></g>`;
    }
    if(action==='press'){
      const fruit=/orange|lemon|citrus/.test(String(s.ingredient)),a=engage(q,0,.13,.86,1);
      return `<g data-method="hand-press">${contact(n,x,220,49,8)}${bowl(n,x,174,c.accent,s,false)}<path d="M87 169Q108 132 132 169Z" fill="#e6c8a1" stroke="#9a7858"/><path d="M98 164l11 -23 11 23" stroke="#b69a78" stroke-width="1.5" fill="none"/>${motion('press',0,{x:110,y:136,span:7},s,'',ingredientProp(s,0,0,1).replace('data-object="ingredient"',''))}<g opacity="${fmt(a)}">${droplets(s,119,162,120,176,c.accent)}</g>${fruit?ingredientProp(s,56,203,.8):''}</g>`;
    }
    if(action==='ice'||action==='pearls')return solidTransfer(s,n,cupX,cupTop,action,fromGear);
    if(action==='blend'){
      return `<g data-method="blend-ingredients">${contact(n,x,228,44,7)}<rect x="73" y="188" width="70" height="37" rx="10" fill="url(#${n}_ceramic)" stroke="#957557"/><circle cx="108" cy="207" r="8" fill="#73533d" stroke="#e6c7a8"/><path d="M70 102H146L135 190Q108 198 81 190Z" fill="url(#${n}_glass)" stroke="#a3876a"/><path d="M77 134Q108 124 140 134L134 187Q108 195 82 187Z" fill="${blendColor(c.accent,liquid,ease(q))}" opacity=".9"/><ellipse cx="108" cy="134" rx="30" ry="9" fill="${c.base}" opacity=".8"/>${motion('spin',0,{x:108,y:137},s,'',`<path d="M-24 0Q-10 -18 12 -8T19 8Q2 18 -15 3" fill="none" stroke="${c.foam}" stroke-width="2.5" opacity=".65"/>`)}<path d="M146 117Q174 113 170 145Q165 159 141 159" fill="none" stroke="#bcab96" stroke-width="6"/><rect x="65" y="94" width="86" height="12" rx="5" fill="url(#${n}_metal)" stroke="#a3896b"/>${ingredientProp(s,50,205,.72)}</g>`;
    }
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
    const piece=ice?iceFacet(n,.85):gelato?`<circle r="17" fill="url(#${n}_foam)" stroke="#bd9e77"/>`:`<circle r="4.8" fill="url(#${n}_pearl)" stroke="#b18a62" stroke-width=".8"/>`;
    const take=engage(q,0,.18,.83,1),sx=mix(132,cupX-14,take),sy=mix(167,cupTop-30,take);
    const tilt=32*engage(q,.13,.28,.7,.88);
    const count=gelato?2:ice?(cleanHigh(s.id)?(s.id==='aurora_brew'?1:2):4):8;
    const active=ease(phase(q,.17,.86)),nFloat=count*active,i=Math.min(count-1,Math.floor(nFloat)),flight=nFloat-i;
    const landingY=cupTop+(gelato?9:vesselShape(s.profile).height-Math.min(14+i*3,vesselShape(s.profile).height*.35));
    const flyX=mix(sx+3,cupX+(gelato?(i?13:-13):(i%3-1)*9),flight),flyY=mix(sy,landingY,flight*flight);
    return `<g data-method="${ice?'add-ice':gelato?'scoop-gelato':'add-pearls'}">${fromGear?'':bowl(n,108,174,ice?'#cbdedb':gelato?'#eee1ca':'#67442d',s,false)}
      ${fromGear?'':Array.from({length:gelato?2:5},(_,j)=>`<g transform="translate(${87+j%3*22} ${165+Math.floor(j/3)*10})" opacity="${fmt(Math.max(.15,1-active))}">${piece}</g>`).join('')}
      ${motion('scoop',0,{x:sx,y:sy,span:tilt},s,'',`<path d="M-14 0H-58" stroke="#897764" stroke-width="6" stroke-linecap="round"/><ellipse rx="20" ry="8.5" fill="url(#${n}_metal)" stroke="#9e856d"/>${(active===0||flight<.07)&&active<.99?`<g transform="translate(2 -5)">${piece}</g>`:''}`)}
      ${active>0&&active<1?`<g data-solid-in-flight="true" transform="translate(${fmt(flyX)} ${fmt(flyY)}) rotate(${fmt(flight*40)})" opacity="${fmt(Math.min(1,flight*6,(1-flight)*8))}">${piece}</g>`:''}</g>`;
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
    if(s.done||s.action==='serve')return '';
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
    s.warmFill=s.action==='warm'?.56*ease(phase(s.fraction,.23,.58))*(1-ease(phase(s.fraction,.66,.94))):0;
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
    const warmDraining=s.action==='warm'?engage(s.fraction,.63,.72,.88,.97):0;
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
  return Object.freeze({has,resolve,render,bindMotion,updateMotion,geometryKey,createPainter,createMotionClock});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DrinkCraft;
