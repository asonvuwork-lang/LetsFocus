// Generalized retained SVG stagecraft for the 33 built-in recipes outside
// the bespoke Matcha/Latte pilot. Original DrinkCraft artwork is authoritative.
// A small, lazily-built stage atlas preserves its unique objects and liquid
// geometry. A paused GSAP timeline interpolates the atlas; the app's one
// active visual clock drives the timeline + the original material micro-motion.
const GsapDrinkCraft=(()=>{
  'use strict';
  const VERSION='3.13.0',F=x=>Number((Number.isFinite(x)?x:0).toFixed(2)),
    clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:0)),
    mix=(a,b,t)=>a+(b-a)*t,phase=(x,a,b)=>clamp((x-a)/(b-a)),smooth=q=>q*q*(3-2*q);
  const lib=()=>typeof gsap!=='undefined'&&gsap.version===VERSION?gsap:null;
  const supports=id=>id!=='🍵 Matcha'&&id!=='latte'&&typeof DrinkCraft!=='undefined'&&DrinkCraft.has(id);
  const available=id=>supports(id)&&!!lib();
  if(lib())lib().ticker.sleep();
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const decode=s=>s.replace(/&(?:lt|gt|amp|quot|apos|#39);/g,x=>({'&lt;':'<','&gt;':'>','&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'"}[x]));
  // This small tokenizer only reads our own deterministic SVG strings. It
  // does not interpret HTML or arbitrary input. Building the retained tree
  // requires one real DOM paint per stage, not one parse per keyframe.
  function parse(source){
    const stack=[],roots=[],re=/<!--[\s\S]*?-->|<\/[\w:-]+\s*>|<[\w:-]+(?:\s+[^<>]*?)?\s*\/?>|[^<]+/g;
    for(const m of source.matchAll(re)){
      const t=m[0];if(t.startsWith('<!--'))continue;
      if(t.startsWith('</')){if(stack.length)stack.pop();continue;}
      if(t.startsWith('<')){
        const tag=t.match(/^<([\w:-]+)/)?.[1];if(!tag)continue;
        const attrs={};for(const a of t.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g))attrs[a[1]]=decode(a[2]);
        const node={tag,attrs,children:[],text:''};
        const p=stack.at(-1);if(p)p.children.push(node);else roots.push(node);
        if(!/\/\s*>$/.test(t))stack.push(node);
      }else if(t.trim()&&stack.length)stack.at(-1).text+=decode(t);
    }
    if(roots.length!==1||roots[0].tag!=='svg'||stack.length)throw Error('Invalid stage SVG');
    return roots[0];
  }
  const numberSource='[-+]?(?:\\d*\\.\\d+|\\d+\\.?\\d*)(?:e[-+]?\\d+)?';
  const allNums=new RegExp(numberSource,'gi'),onlyNumber=new RegExp('^'+numberSource+'$','i');
  const skeleton=s=>String(s||'').replace(allNums,'#').replace(/\s+/g,' ');
  function signature(node){
    const a=node.attrs,t=node.tag;
    if(a.id)return t+'#'+a.id;
    if(a['data-craft-key'])return t+':key:'+a['data-craft-key'];
    if(a['data-motion'])return t+':motion:'+a['data-motion']+':'+a['data-i'];
    const marks=Object.keys(a).filter(k=>k.startsWith('data-')&&!['data-x','data-y','data-span','data-dx','data-source-tilt','data-progress','data-effect-phase','data-reduced-motion'].includes(k)).sort();
    if(marks.length)return t+marks.map(k=>':'+k+'='+a[k]).join('');
    if(t==='defs')return 'defs:'+node.children.find(x=>x.attrs.id)?.attrs.id;
    if(t==='stop')return 'stop:'+a.offset;
    const shape=t==='path'?skeleton(a.d):['polygon','polyline'].includes(t)?skeleton(a.points):'';
    // URL paint identity differentiates optical overlays from bulk color
    // without treating a gradual change in pigment as a different object.
    const paint=[a.fill,a.stroke].map(v=>String(v||'').startsWith('url(#')?v:v==='none'?'none':'').join(':');
    const attrs=Object.keys(a).filter(k=>!['opacity','fill-opacity','stroke-opacity','transform','d','points','fill','stroke','style'].includes(k)).sort().join(',');
    return t+':'+shape+':'+paint+':'+attrs;
  }
  function unionNode(n,k){
    return {tag:n.tag,sig:signature(n),samples:new Map([[k,n.attrs]]),texts:new Map([[k,n.text]]),children:n.children.map(x=>unionNode(x,k))};
  }
  function merge(node,fresh,k){
    node.samples.set(k,fresh.attrs);node.texts.set(k,fresh.text);
    const a=node.children,b=fresh.children,an=a.length,bn=b.length;
    if(!an&&!bn)return;
    const sa=a.map(n=>n.sig),sb=b.map(signature);
    if(an===bn&&sa.every((sig,i)=>sig===sb[i])){
      for(let i=0;i<an;i++)merge(a[i],b[i],k);
      return;
    }
    // Ordered longest matching subsequence maintains stacking and prevents a
    // conditional stream/solid/optical detail from morphing a different prop.
    const dp=Array.from({length:an+1},()=>new Uint16Array(bn+1));
    for(let i=an-1;i>=0;i--)for(let j=bn-1;j>=0;j--)
      dp[i][j]=sa[i]===sb[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
    const out=[];let i=0,j=0;
    while(i<an||j<bn){
      if(i<an&&j<bn&&sa[i]===sb[j]){merge(a[i],b[j],k);out.push(a[i]);i++;j++;}
      else if(i<an&&(j>=bn||dp[i+1][j]>=dp[i][j+1]))out.push(a[i++]);
      else if(j<bn)out.push(unionNode(b[j++],k));
    }
    node.children=out;
  }
  function nearest(samples,k){
    if(samples.has(k))return samples.get(k);
    let best=null,dist=Infinity;for(const [i,v] of samples){const d=Math.abs(k-i);if(d<dist){dist=d;best=v;}}
    return best||{};
  }
  const isHex=s=>/^#[a-f\d]{6}$/i.test(s||'');
  function colorAt(a,b,t){
    return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
  }
  function interpolate(a,b,key,gs){
    if(a===b)return null;
    if(a==null||b==null)return t=>t<.5?a:b;
    if(onlyNumber.test(a)&&onlyNumber.test(b)){
      const x=Number(a),delta=Number(b)-x;return t=>String(F(x+delta*t));
    }
    if(isHex(a)&&isHex(b))return t=>colorAt(a,b,t);
    if(!['id','href','clip-path','fill','stroke','aria-labelledby','visibility','display'].includes(key)&&!String(a).includes('url(#')&&!String(b).includes('url(#')&&
        skeleton(a)===skeleton(b)&&a.match(allNums)?.length){
      // Precompile compatible complex numeric SVG strings once. Numeric
      // formatting is bounded and flags unchanged, without per-frame parsing.
      const av=[...a.matchAll(allNums)].map(m=>Number(m[0])),bv=[...b.matchAll(allNums)].map(m=>Number(m[0]));
      if(av.length===bv.length){
        const split=a.split(allNums),delta=av.map((v,i)=>bv[i]-v);
        return t=>{
          let result=split[0];
          for(let i=0;i<av.length;i++){
            const v=F(av[i]+delta[i]*t);
            if(i>0&&split[i]===''&&v>=0)result+=' ';
            result+=v+split[i+1];
          }
          return result;
        };
      }
    }
    return t=>t<1?a:b;
  }
  function inverseSmooth(y){let a=0,b=1;for(let i=0;i<26;i++){const q=(a+b)/2;if(smooth(q)<y)a=q;else b=q;}return (a+b)/2;}
  const EPS=.00003;
  function knotsFor(s){
    const q=new Set([0,.13,.25,.40,.58,.74,.88,1-EPS]);
    const add=x=>{if(x>0&&x<1-EPS)q.add(F(x*100000)/100000);};
    const event=x=>{add(x-.00025);add(x);add(x+.00025);};
    if(s.action==='warm'){[.16,.27,.42,.50,.54,.61,.62,.66,.70,.76,.97].forEach(add);}
    if(['pour','layer','brew','mix','foam'].includes(s.action)){[.18,.27,.54,.79,.92].forEach(add);}
    const solids=['ice','pearls'].includes(s.action)||s.id==='affogato'&&s.action==='layer'&&/gelato/i.test(s.ingredient);
    if(solids){
      if(s.id==='🥤 Smoothie'){add(.90);add(.94);}
      // Include the first launch and final landing, not only the intermediate
      // deposit edges. Otherwise the last keyed flight can freeze at its
      // last sampled midair pose before its visibility switches to settled.
      event(.17);event(.86);
      const count=s.action==='pearls'?8:s.id==='aurora_brew'?1:s.id==='affogato'||s.profile.rarity==='rare'||s.profile.rarity==='epic'||s.profile.rarity==='legendary'?2:4;
      for(let i=1;i<count;i++)event(.17+.69*inverseSmooth(i/count));
      for(let i=0;i<count;i++)add(.17+.69*inverseSmooth((i+.5)/count));
    }
    if(s.id==='birthday_cake'&&s.action==='layer'){[.4,.8,.90].forEach(event);}
    if(s.tool&&['brew','pour','layer','mix','foam'].includes(s.action)){[.39,.52,.64,.91].forEach(add);event(.48);}
    if(['mix','foam'].includes(s.action)){[.34,.46,.64,.87].forEach(add);}
    return [...q].filter(x=>x>=0&&x<1).sort((a,b)=>a-b);
  }
  const durationFor=s=>{
    if(s.action==='warm')return {duration:6.1,a:.62,b:.62};
    if(s.action==='serve')return {duration:2.9,a:.98,b:.98};
    if(s.id==='birthday_cake'&&['layer','garnish','art'].includes(s.action))return {duration:6.1,a:.95,b:.95};
    if(['ice','pearls'].includes(s.action)||s.id==='affogato'&&s.action==='layer'&&/gelato/i.test(s.ingredient))
      return {duration:5.3,a:.94,b:.94}; // one complete deposit, then rest
    if(['art','garnish'].includes(s.action))return {duration:5.3,a:.90,b:.9};
    if(s.action==='brew')return {duration:s.tool?7:6.1,a:s.tool?.22:.2,b:s.tool?.39:.80};
    if(['pour','layer'].includes(s.action))return {duration:5.7,a:s.tool?.42:.28,b:.73};
    if(['foam','mix'].includes(s.action))return {duration:6.2,a:s.tool?.52:.55,b:.81};
    if(['steep','grind','press','blend'].includes(s.action))return {duration:5.8,a:.19,b:.82};
    return {duration:5.5,a:.21,b:.8};
  };
  const strictDeposit=a=>['stationary-collector','stationary-pitcher','serving-transfer'].includes(a['data-craft-key'])||['data-liquid-star','data-deposited-scoop','data-deposited-solid','data-blender-ice','data-cake-tier','data-quiet-ice','data-liquid-band'].some(k=>Object.hasOwn(a,k))||a['data-material']==='tapioca'||(Object.hasOwn(a,'data-solid-in-flight')&&!!a['data-craft-key']);
  const defTags=new Set(['defs','clipPath','linearGradient','radialGradient','stop','pattern','mask','filter']);
  function stageBuilder(s,ns,gs){
    const knots=knotsFor(s),records=[],ids=new Set(),keyframes=knots.length;
    let sample=0,tree=null,root=null,stack=null,result=null;
    function prepareNode(n,parent=null,underDefs=false){
      const first=nearest(n.samples,0),id=first.id;
      if(id){if(ids.has(id))throw Error('Duplicate SVG definition '+id);ids.add(id);}
      const def=underDefs||defTags.has(n.tag),isRoot=n.tag==='svg',isMotion=!!first['data-motion'];
      const keys=new Set();for(const a of n.samples.values())for(const key of Object.keys(a))keys.add(key);
      keys.delete('data-progress');keys.delete('data-reduced-motion');
      const descriptor={i:records.length,base:{...first},parent,tag:n.tag,children:[],tracks:[],motion:isMotion,kind:first['data-motion'],motionIndex:Number(first['data-i']||0),hidden:false,visibleAlpha:1,def,strict:strictDeposit(first)};
      records.push(descriptor);if(parent)parent.children.push(descriptor);else root=descriptor;
      const presence=Array.from({length:keyframes},(_,i)=>def||isRoot||n.samples.has(i)||parent&&!parent.rawPresence[i]);
      descriptor.rawPresence=Array.from({length:keyframes},(_,i)=>n.samples.has(i));descriptor.presence=presence;
      if(!def&&!isRoot&&presence.some(v=>!v))keys.add('opacity');
      const sampled=Array.from({length:keyframes},(_,i)=>n.samples.get(i)||nearest(n.samples,i));
      for(const key of keys){
        if(isMotion&&['transform','opacity'].includes(key))continue;
        const values=sampled.map((a,i)=>key==='opacity'&&!def&&!presence[i]?'0':a[key]??(key==='opacity'?'1':first[key]??null));
        if(values[0]!==null)descriptor.base[key]=values[0];
        if(values.some(v=>v!==values[0])){
          const interpolation=values.slice(1).map((b,i)=>{
            const a=values[i];if(key==='opacity'&&descriptor.strict&&presence[i]!==presence[i+1])return t=>t<1?a:b;
            return interpolate(a,b,key,gs);
          });
          const track={key,values,interpolation};
          if(key==='opacity')descriptor.opacityTrack=track;else descriptor.tracks.push(track);
        }
      }
      if(isMotion&&!presence[0])descriptor.base.opacity='0';
      descriptor.initialOpacity=Number(descriptor.base.opacity??1);
      descriptor.base['data-atlas-node']=String(descriptor.i);
      descriptor.text=nearest(n.texts,0);if(typeof descriptor.text!=='string')descriptor.text='';
      for(let i=n.children.length-1;i>=0;i--)stack.push([n.children[i],descriptor,def]);
    }
    function markup(n){
      const attrs=Object.entries(n.base).map(([key,val])=>` ${key}="${esc(val)}"`).join('');
      return `<${n.tag}${attrs}>${n.children.map(markup).join('')}${n.text?esc(n.text):''}</${n.tag}>`;
    }
    // Build exactly one upcoming stage in finite work slices through the
    // app's active RAF. No new idle or animation scheduler.
    function advance(limit=32){
      if(result)return result;
      if(sample<keyframes){
        const q=knots[sample],fresh=parse(DrinkCraft.render(s.id,mix(s.start,s.end,q),s.tier,ns,{ownedEquipment:s.gear,phaseSeconds:0,reducedMotion:false}));
        if(!tree)tree=unionNode(fresh,sample);else merge(tree,fresh,sample);
        sample++;return null;
      }
      if(!stack)stack=[[tree,null,false]];
      for(let i=0;i<limit&&stack.length;i++){const [n,parent,def]=stack.pop();prepareNode(n,parent,def);}
      if(stack.length)return null;
      const state={q:0},timeline=gs.timeline({paused:true,defaults:{lazy:false}});
      timeline.fromTo(state,{q:0},{q:1,duration:1,ease:'none',immediateRender:false,lazy:false},0);
      timeline.render(1,true,true);timeline.render(0,true,true);gs.ticker.sleep();
      result={root,records,markup:markup(root),state,timeline,knots,timing:durationFor(s)};
      tree=null;stack=null;
      return result;
    }
    return {advance,finish(){while(!result)advance(256);return result;},get result(){return result;},get samples(){return sample;}};
  }
  // Original native procedural micro-motion is retained and reanchored to
  // interpolated geometry. Static renderers exported the exact same function.
  function nativeMotion(kind,i,v,t,reduced){
    if(typeof DrinkCraft.motionAttrs==='function')return DrinkCraft.motionAttrs(kind,i,v,t,reduced);
    if(kind.startsWith('fx-'))return typeof DrinkRarityEffects!=='undefined'?DrinkRarityEffects.motionAttrs(kind,i,v,t,reduced):{};
    const cycle=x=>x-Math.floor(x),f=reduced?.38:cycle(t/(kind==='drop'?.68:kind==='steam'?2.5:kind==='bubble'?2.7:kind==='fall'?1.1:2.8)+i*.23);
    if(kind==='drop'||kind==='fall')return {transform:`translate(${F(v.x+(v.dx||0)*f)} ${F(v.y+v.span*f)}) rotate(${F(kind==='fall'?f*90:0)})`,opacity:F(Math.sin(Math.PI*f))};
    if(kind==='steam')return {transform:`translate(${F(v.x+Math.sin(f*6.283+i)*3)} ${F(v.y-f*14)})`,opacity:F(Math.sin(Math.PI*f)*.68)};
    if(kind==='bubble')return {transform:`translate(${F(v.x+Math.sin(f*6.283+i)*2)} ${F(v.y-v.span*f)})`,opacity:F(Math.sin(Math.PI*f)*.52)};
    if(kind==='ripple')return {transform:`translate(${F(v.x)} ${F(v.y)}) scale(${F(.22+f*.78)} ${F(.12+f*.24)})`,opacity:F(Math.sin(Math.PI*f)*.42)};
    if(kind==='scoop')return {transform:`translate(${F(v.x)} ${F(v.y+Math.sin(f*6.283)*1.15)}) rotate(${F(v.span+Math.sin(f*6.283)*1.2)})`};
    if(kind==='press')return {transform:`translate(${F(v.x)} ${F(v.y+Math.sin(f*Math.PI)*v.span)}) rotate(${F(Math.sin(f*6.283)*16)})`};
    if(kind==='whisk')return {transform:`translate(${F(v.x+Math.sin(f*6.283)*3)} ${F(v.y+Math.cos(f*6.283)*4)}) rotate(${F(Math.sin(f*6.283)*9)})`};
    if(kind==='spin')return {transform:`translate(${F(v.x)} ${F(v.y)}) scale(1 .42) rotate(${F(f*360)})`};
    return {};
  }
  function pick(track,i,f){return track.interpolation[i]?track.interpolation[i](f):track.values[i];}
  // SVG reads cross the DOM boundary. Cache our exclusively owned stage
  // attributes, keeping setAttribute for actual mutations only.
  const attrCache=new WeakMap();
  function getAttr(el,key){
    let cache=attrCache.get(el);if(!cache){cache=Object.create(null);attrCache.set(el,cache);}
    if(!Object.hasOwn(cache,key))cache[key]=el.getAttribute(key);
    return cache[key];
  }
  function put(el,key,value){
    if(!el||value==null)return 0;const v=String(value);
    if(getAttr(el,key)===v)return 0;
    el.setAttribute(key,v);attrCache.get(el)[key]=v;return 1;
  }
  function bind(root,atlas){
    const lookup=new Map([[String(atlas.root.i),root]]);
    for(const el of root.querySelectorAll('[data-atlas-node]'))lookup.set(el.getAttribute('data-atlas-node'),el);
    for(const record of atlas.records){record.el=lookup.get(String(record.i));if(record.el)attrCache.delete(record.el);}
    if(atlas.records.some(r=>!r.el))throw Error('Incomplete stage SVG mount');
    // Stream paths are linked to source by hierarchy, not arbitrary query
    // selectors. Recompute exact moving outlet coordinates after geometry.
    atlas.transfers=atlas.records.filter(r=>r.base['data-fluid-transfer']==='true').map(group=>{
      let parent=group.parent,pot=null;
      while(parent&&!pot&&!parent.base['data-stage-props']){
        pot=parent.children.find(n=>['kettle','pouring-pitcher','layer-pitcher','ganache-pitcher','coffee-pot','brew-collector','blender-jar'].includes(n.base['data-object']));
        if(!pot)parent=parent.parent;
      }
      const paths=group.children.filter(x=>x.tag==='path'),drops=group.children.filter(x=>x.kind==='drop'),ripple=group.children.find(x=>x.kind==='ripple');
      return pot&&paths.length?{group,pot,paths,drops,ripple}:null;
    }).filter(Boolean);
    atlas.motions=atlas.records.filter(r=>r.motion);
    const active=new Set();
    for(const r of atlas.records)if(r.motion||r.tracks.length||r.opacityTrack){
      for(let p=r;p&&!active.has(p);p=p.parent)active.add(p);
    }
    for(const x of atlas.transfers){
      // Linked fluid track geometry is applied once, at the corrected tip,
      // never first written at an obsolete sampled pose and overwritten.
      x.pathTrack=x.paths[0].tracks.find(tr=>tr.key==='d');
      for(const r of x.paths){r.linkedKeys=new Set(['d']);}
      for(const r of [...x.drops,x.ripple].filter(Boolean))r.linkedKeys=new Set(['data-x','data-y','data-span','data-dx']);
      for(const r of [x.group,x.pot,...x.paths,...x.drops,x.ripple].filter(Boolean))
        for(let p=r;p&&!active.has(p);p=p.parent)active.add(p);
    }
    atlas.active=atlas.records.filter(r=>active.has(r));
    atlas.lastQ=null;atlas.fxTick=-1;atlas.lastReduced=null;
  }
  function apply(atlas,q,t,reduced){
    const gs=lib(),n=atlas.knots.length;
    atlas.timeline.render(clamp(q,0,atlas.knots.at(-1)),true,false);gs.ticker.sleep();
    const at=atlas.state.q;let i=0;
    while(i<n-2&&at>=atlas.knots[i+1]-1e-10)i++;
    const f=phase(at,atlas.knots[i],atlas.knots[i+1]);
    let writes=0;
    const geometryChanged=at!==atlas.lastQ||atlas.lastReduced!==reduced;
    // Slow atmospheric gradients repaint a much larger region than drink
    // tools. Update their ornamental intensity at 15 Hz with the same
    // deterministic clock; all principal geometry remains frame-driven.
    const fxTick=Math.floor(t*15+1e-7),fxChanged=fxTick!==atlas.fxTick||atlas.lastReduced!==reduced;
    if(geometryChanged)for(const r of atlas.active){
      const parentAlpha=r.parent?r.parent.visibleAlpha:1,appear=r.presence[i]?1:0,appearNext=r.presence[i+1]?1:0;
      const presence=r.strict?(f<.99999?appear:appearNext):mix(appear,appearNext,f);
      let ownAlpha=r.motion?presence:r.initialOpacity;
      // Visibility must be updated even on an entering node, but invisible
      // descendants do not need geometry work until their next visible draw.
      const trackOpacity=r.opacityTrack;
      if(trackOpacity)ownAlpha=Number(pick(trackOpacity,i,f));
      r.visibleAlpha=r.def?1:parentAlpha*clamp(ownAlpha);
      if(trackOpacity){
        const ambient=r.base['data-rarity-effect']||r.base['data-effect-foreground'];
        if(!ambient||fxChanged||atlas.lastQ===null)writes+=put(r.el,'opacity',F(ambient?Math.round(ownAlpha*50)/50:ownAlpha));
      }
      if(r.motion){r.motionAlpha=presence;if(!r.visibleAlpha)writes+=put(r.el,'opacity',0);}
      if(r.def||r.visibleAlpha>0||r===atlas.root){
        for(const tr of r.tracks)if(!r.linkedKeys?.has(tr.key))writes+=put(r.el,tr.key,pick(tr,i,f));
      }
    }
    if(geometryChanged)for(const {group,pot,paths,drops,ripple,pathTrack} of atlas.transfers){
      if(group.visibleAlpha<.005)continue;
      const p=getAttr(pot.el,'transform')?.match(/translate\(([-.\d]+) ([-.\d]+)\)\s*rotate\(([-.\d]+)\)/);
      const d=(pathTrack?pick(pathTrack,i,f):getAttr(paths[0].el,'d'))?.match(/^M([-.\d]+) ([-.\d]+) Q([-.\d]+) ([-.\d]+) ([-.\d]+) ([-.\d]+)$/);
      if(!p||!d)continue;
      const angle=Number(p[3])*Math.PI/180,tipX=Number(pot.base['data-spout-x']??46),tipY=Number(pot.base['data-spout-y']??-19),
        x=Number(p[1])+tipX*Math.cos(angle)-tipY*Math.sin(angle),
        y=Number(p[2])+tipX*Math.sin(angle)+tipY*Math.cos(angle),tx=Number(d[5]),ty=Number(d[6]);
      const path=`M${F(x)} ${F(y)} Q${F(mix(x,tx,.33))} ${F(mix(y,ty,.35))} ${F(tx)} ${F(ty)}`;
      for(const el of paths)writes+=put(el.el,'d',path);
      for(const drop of drops){writes+=put(drop.el,'data-x',F(x));writes+=put(drop.el,'data-y',F(y));writes+=put(drop.el,'data-dx',F(tx-x));writes+=put(drop.el,'data-span',F(ty-y));}
      if(ripple){writes+=put(ripple.el,'data-x',F(tx));writes+=put(ripple.el,'data-y',F(ty));}
    }
    for(const r of atlas.motions){
      if(r.visibleAlpha<=0)continue;
      const decorative=r.kind.startsWith('fx-');
      if(decorative&&!fxChanged&&atlas.lastQ!==null)continue;
      const get=k=>Number(getAttr(r.el,'data-'+k)),v={x:get('x'),y:get('y'),dx:get('dx'),span:get('span')};
      const attrs=nativeMotion(r.kind,r.motionIndex,v,t,reduced);
      for(const [key,value] of Object.entries(attrs))writes+=put(r.el,key,key==='opacity'?F(Number(value)*r.motionAlpha):value);
      if(!Object.hasOwn(attrs,'opacity'))writes+=put(r.el,'opacity',F(r.motionAlpha));
    }
    atlas.lastQ=at;atlas.fxTick=fxTick;atlas.lastReduced=reduced;
    return writes;
  }
  function createPainter(scene,paint,namespace='live'){
    let atlas=null,root=null,key='',stageIndex=-1,startPhase=0,startOffset=0,lastPhase=-1,lastPct=-1,lastDuration=0,done=false,
      upcoming=null,late=null,fallback=null;
    const stats={mounts:0,geometry:0,motion:0,frames:0,stageTransitions:0,keyframes:0,attributeWrites:0,peakNodes:0,prewarmed:0,lateBuilds:0};
    const identity=s=>[s.id,s.tier,s.index,s.done,namespace].join(':');
    function discard(job){job?.builder?.result?.timeline.kill();}
    function destroy(){atlas?.timeline.kill();discard(upcoming);discard(late);atlas=null;root=null;key='';stageIndex=-1;lastPhase=-1;lastPct=-1;done=false;upcoming=null;late=null;fallback=null;lib()?.ticker.sleep();}
    function mount(compiled){
      atlas=compiled;paint(scene,atlas.markup);root=scene.firstElementChild;
      if(!root||typeof root.querySelectorAll!=='function')return false;
      bind(root,atlas);stats.mounts++;stats.geometry++;stats.keyframes+=atlas.knots.length;stats.peakNodes=Math.max(stats.peakNodes,atlas.records.length);fallback=null;late=null;
      return true;
    }
    function nextJob(s,gs){
      if(s.index===s.stageCount-1)return null;
      const nxt=DrinkCraft.resolve(s.id,s.end+.000001,s.tier,false,s.gear),id=identity(nxt);
      if(upcoming?.key===id)return upcoming;
      discard(upcoming);return {key:id,builder:stageBuilder(nxt,namespace,gs),counted:false};
    }
    function draw(id,pct,tier,opts={}){
      if(!available(id))return false;
      const reduced=!!opts.reducedMotion,owned=opts.ownedEquipment||[],s=DrinkCraft.resolve(id,pct,tier,reduced,owned);
      if(!s)return false;
      const gs=lib(),p=s.p,activeSecs=Number.isFinite(opts.phaseSeconds)?Math.max(0,opts.phaseSeconds):0,next=identity(s);
      const duration=Number.isFinite(opts.durationSeconds)&&opts.durationSeconds>0?opts.durationSeconds:lastDuration||((p>0&&activeSecs>.1)?Math.max(15,activeSecs*100/p):45);
      const stageLength=Math.max(.15,duration*(s.end-s.start)/100);
      if(s.done){
        if(key!==next||!root||scene.firstElementChild!==root||!done){
          atlas?.timeline.kill();atlas=null;discard(upcoming);discard(late);upcoming=null;late=null;fallback=null;
          paint(scene,DrinkCraft.render(id,100,s.tier,namespace,{ownedEquipment:s.gear,reducedMotion:reduced,phaseSeconds:0}));
          root=scene.firstElementChild;key=next;done=true;stats.mounts++;stats.geometry++;
          if(root){put(root,'data-live-engine','gsap-atlas-'+VERSION);put(root,'data-pilot-fill',1);put(root,'data-atlas-visual-progress',100);}
          gs.ticker.sleep();
        }
        return true;
      }
      if(next!==key||scene.firstElementChild!==root||(!atlas&&!late)){
        const first=!key;
        atlas?.timeline.kill();atlas=null;
        const prepared=upcoming?.key===next?upcoming.builder.result:null;
        const pending=upcoming?.key===next?upcoming.builder:null;
        if(upcoming?.key!==next)discard(upcoming);
        upcoming=null;discard(late);late=null;fallback=null;key=next;done=false;stageIndex=-1;
        if(prepared){if(!mount(prepared))return false;}
        else if(first&&p===0&&!opts.activeAtZero){
          // Stable pre-brew selection compiles the opening stage once.
          if(!mount(stageBuilder(s,namespace,gs).finish()))return false;
        }else{
          // Restore/abrupt seek may have no prewarmed stage. Render one
          // authoritative still, build lazily and never block the timer.
          late={builder:pending||stageBuilder(s,namespace,gs)};
          paint(scene,DrinkCraft.render(id,p,s.tier,namespace,{ownedEquipment:s.gear,reducedMotion:reduced,phaseSeconds:activeSecs}));
          root=scene.firstElementChild;if(!root)return false;
          fallback=DrinkCraft.bindMotion(root);stats.mounts++;stats.geometry++;stats.lateBuilds++;
        }
      }
      if(stageIndex!==s.index||activeSecs<lastPhase||p<lastPct||Math.abs(duration-lastDuration)>.001){
        stageIndex=s.index;startPhase=activeSecs;startOffset=s.fraction*stageLength;stats.stageTransitions++;
      }
      lastDuration=duration;
      let elapsed=clamp(startOffset+activeSecs-startPhase,0,stageLength);
      const authoritative=s.fraction*stageLength;
      if(!(p===0&&opts.activeAtZero)&&Math.abs(authoritative-elapsed)>1.25){startPhase=activeSecs;startOffset=authoritative;elapsed=authoritative;}
      const timing=atlas?.timing||durationFor(s),{duration:full,a,b}=timing,approach=a*full,release=(1-b)*full;
      let q;
      if(p===0&&(!opts.activeAtZero||reduced))q=0;
      else if(reduced)q=.68;
      else if(stageLength<=full+.01)q=elapsed/stageLength;
      else if(elapsed<=approach)q=elapsed/full;
      else if(elapsed>=stageLength-release)q=b+(elapsed-(stageLength-release))/full;
      else q=mix(a,b,phase(elapsed,approach,stageLength-release));
      q=clamp(q,0,1-EPS);
      if(late){const compiled=late.builder.advance();if(compiled&&!mount(compiled))return false;}
      if(atlas)stats.attributeWrites+=apply(atlas,q,reduced?0:activeSecs,reduced);else fallback?.(reduced?0:activeSecs,reduced);
      const visualPct=mix(s.start,s.end,q),visual=DrinkCraft.resolve(id,visualPct,s.tier,false,s.gear);
      for(const [name,value] of Object.entries({'data-live-engine':'gsap-atlas-'+VERSION,'data-progress':F(p),'data-stage':s.stage,'data-action':s.action,'data-reduced-motion':String(reduced),
        'data-pilot-stage-time':F(q*full),'data-pilot-stage-duration':full,'data-atlas-keyframes':atlas?.knots.length||0,'data-atlas-visual-progress':F(visualPct),'data-pilot-fill':F(visual.fill)}))
        stats.attributeWrites+=put(root,name,value);
      lastPhase=activeSecs;lastPct=p;stats.frames++;stats.motion++;
      // No scheduled background work. Pause, break, hidden and reduced motion
      // leave this builder dormant. Only one next stage is retained.
      if(atlas&&!reduced&&(activeSecs>0||opts.activeAtZero)&&s.index<s.stageCount-1){
        if(!upcoming)upcoming=nextJob(s,gs);if(upcoming&&!upcoming.builder.result)upcoming.builder.advance();
        if(upcoming?.builder.result&&!upcoming.counted){upcoming.counted=true;stats.prewarmed++;}
      }
      return true;
    }
    return {draw,destroy,stats};
  }
  return Object.freeze({supports,available,createPainter,version:VERSION});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GsapDrinkCraft;
