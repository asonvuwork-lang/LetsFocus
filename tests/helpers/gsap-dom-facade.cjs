const fs=require('fs'),path=require('path'),vm=require('vm');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const unesc=s=>s.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&apos;',"'").replaceAll('&amp;','&');
function createEnv(repo,extra=[]){
 let now=0,serial=0;const pending=new Map(),frames=new Map();
 const libEnv={console,Math,Date:{now:()=>now},performance:{now:()=>now},setTimeout:(fn,delay)=>{const id=++serial;pending.set(id,{fn,delay});return id;},clearTimeout:id=>pending.delete(id),requestAnimationFrame:fn=>{const id=++serial;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)};
 libEnv.exports={};libEnv.module={exports:libEnv.exports};const ctx=vm.createContext(libEnv);
 const load=f=>vm.runInContext(fs.readFileSync(path.join(repo,f),'utf8'),ctx,{filename:f}),get=k=>vm.runInContext(k,ctx);
 load('vendor/gsap-3.13.0.min.js');libEnv.gsap=libEnv.module.exports.gsap;delete libEnv.exports;delete libEnv.module;
 for(const f of ['script-latte-craft.js','script-drink-craft-profiles.js','script-drink-rarity-effects.js','script-drink-craft.js',...extra,'script-gsap-craft.js'])load('src/cafe/'+f);
 return {ctx,load,get,libEnv,pending,frames,clock:t=>now=t*1000};
}
function createScene(){
 let mounts=0, totalWrites=0,visibleWrites=0,hiddenWrites=0, changed=new Set(),oldAttrs=new Map();const scene={firstElementChild:null};
 function parse(markup){
  const stack=[],nodes=[],tokens=[];let root;
  const q=(selector,base)=>{const m=selector.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/); if(!m)throw Error('unsupported selector '+selector);return nodes.filter(n=>n!==base&&n.hasAttribute(m[1])&&(!m[2]||n.getAttribute(m[1])===m[2])&&(!base||n.ancestors.includes(base)));};
  for(const match of markup.matchAll(/<!--[\s\S]*?-->|<\/?[\w:-]+(?:\s+[^<>]*?)?\s*\/?\s*>/g)){
   const t=match[0],start=match.index,end=start+t.length;if(t.startsWith('<!--'))continue;
   if(t.startsWith('</')){stack.pop();continue;}
   const name=t.match(/^<([\w:-]+)/)[1],a=Object.fromEntries([...t.matchAll(/([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g)].map(v=>[v[1],unesc(v[2]??v[3])]));
   const parent=stack.at(-1),ancestors=parent?[...parent.ancestors,parent]:[];
   const n={name,a,parent,ancestors,start,end,self:t.endsWith('/>'),getAttribute:k=>a[k]??null,hasAttribute:k=>Object.hasOwn(a,k),setAttribute(k,v){v=String(v);if(a[k]!==v){if(!oldAttrs.has(n))oldAttrs.set(n,{...a});a[k]=v;totalWrites++;changed.add(n);}},removeAttribute(k){if(Object.hasOwn(a,k)){if(!oldAttrs.has(n))oldAttrs.set(n,{...a});delete a[k];totalWrites++;changed.add(n);}},querySelectorAll(sel){return q(sel,n)},querySelector(sel){return q(sel,n)[0]||null}};
   if(!root)root=n;nodes.push(n);tokens.push(n);if(!n.self)stack.push(n);
  }
  root.nodes=nodes; root.sourceMarkup=markup;root.parts=Object.fromEntries(nodes.flatMap(n=>Object.entries(n.a).filter(([k])=>k.startsWith('data-')&&k.endsWith('-part')).map(([_,v])=>[v,n])));
  root.reconstruct=()=>{let prev=0,s='';for(const n of tokens){s+=markup.slice(prev,n.start)+'<'+n.name+Object.entries(n.a).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')+(n.self?'/':'')+'>';prev=n.end;}return s+markup.slice(prev)};
  return root;
 }
 const visible=n=>{let alpha=1;for(const a of [...n.ancestors,n]){if(a.name==='defs'||a.a.display==='none'||a.a.visibility==='hidden')return false;alpha*=Number(a.a.opacity??1);}return alpha>=.05};
 const paint=(_,svg)=>{mounts++;scene.firstElementChild=parse(svg);changed.clear();oldAttrs.clear();};
 function flush(){let vw=0,hw=0;const visibleNodes=[],old=new Map(oldAttrs);for(const n of changed){if(n===scene.firstElementChild)continue;if(visible(n)){vw++;visibleNodes.push(n)}else hw++;}visibleWrites+=vw;hiddenWrites+=hw;changed.clear();oldAttrs.clear();return {vw,hw,visibleNodes,old};}
 return {scene,paint,flush,visible,stats:()=>({mounts,totalWrites,visibleWrites,hiddenWrites})};
}
module.exports={createEnv,createScene};
