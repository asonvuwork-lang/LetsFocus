const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let dialog,source,queued=0,intervals=0,finished=0;const docEvents={};
function node(initial={}){
  const attrs={...initial},classes=new Set();
  return {textContent:'',hidden:false,isConnected:true,children:{},listeners:{},appended:[],
    get id(){return attrs.id||'';},set id(v){attrs.id=v;},
    get attributes(){return Object.entries(attrs).map(([name,value])=>({name,value}));},
    classList:{add(name){classes.add(name);},contains:name=>classes.has(name)},
    setAttribute(k,v){attrs[k]=String(v);},removeAttribute(k){delete attrs[k];},getAttribute:k=>attrs[k]??null,
    append(n){this.appended.push(n);},focus(){},close(){this.open=false;},remove(){this.isConnected=false;},showModal(){this.open=true;},
    addEventListener(name,fn){this.listeners[name]=fn;},querySelector(name){return this.children[name] ||= node();}
  };
}
function artworkSource(rarity,progress,craft=true){
  const artwork=node({'data-drink-craft':String(craft),'data-drink-id':'aurora_brew','data-rarity':rarity,'data-progress':String(progress)});
  const root=node({id:'drinkScene'});root.childElementCount=1;
  root.querySelector=selector=>selector==='svg[data-drink-craft="true"]'&&craft?artwork:null;
  root.cloneNode=()=>{
    const clone=node({id:'drinkScene'}),svg=node({id:'art','aria-labelledby':'title desc','aria-describedby':'desc'});
    const title=node({id:'title'}),desc=node({id:'desc'}),gradient=node({id:'glow'});
    const path=node({fill:'url(#glow)',stroke:'url(#glow)',href:'#art'});
    const children=[svg,title,desc,gradient,path];
    clone.querySelectorAll=selector=>selector==='[id]'?children.filter(x=>x.id):children;
    return clone;
  };
  return root;
}
const context=vm.createContext({
  document:{hidden:false,addEventListener:(k,fn)=>docEvents[k]=fn,activeElement:node(),createElement(){return dialog=node();},querySelector:()=>source,getElementById:()=>node(),body:{append(){}}},
  DrinkCraftProfiles:{aurora_brew:{name:'Aurora Brew'}},
  Date:{now:()=>0},setTimeout(){queued++;return 1;},clearTimeout(){},setInterval(){intervals++;return 1;},clearInterval(){},
  localStorage:{getItem(){throw Error('completion must be purely presentational');},setItem(){throw Error('completion must not write storage');}}
});
vm.runInContext(fs.readFileSync('src/focus/script-session-completion.js','utf8')+'\nthis.module=SessionCompletionModule;',context);
const api=context.module;
for(const rarity of ['rare','epic','legendary']){
  source=artworkSource(rarity,100);api.show({focusedSeconds:15,beansEarned:10,onFinish(){finished++;}});
  assert(dialog.open);assert(dialog.classList.contains('completion-showcase'));
  assert.equal(dialog.getAttribute('data-rarity'),rarity);
  assert.equal(dialog.getAttribute('data-brew-finished'),'true');
  assert.equal(dialog.getAttribute('data-showcase-reveal'),'true');
  context.document.hidden=true;docEvents.visibilitychange();assert.equal(dialog.getAttribute('data-showcase-reveal'),null);
  context.document.hidden=false;docEvents.visibilitychange();assert.equal(dialog.getAttribute('data-showcase-reveal'),null,'return never replays the artwork entrance');
  assert.equal(dialog.querySelector('.completion-rarity').textContent,rarity[0].toUpperCase()+rarity.slice(1)+' · Aurora Brew');
  assert.equal(dialog.querySelector('.completion-rarity').hidden,false);
  assert.equal(dialog.querySelector('.completion-eyebrow').textContent,'Your finished creation');
  assert.equal(dialog.querySelector('.completion-beans').textContent,'+10');
  const clone=dialog.querySelector('.completion-drink').appended[0];
  assert.equal(clone.id,'completion-drinkScene');const [svg,title,desc,gradient,path]=clone.querySelectorAll('*');
  assert.equal(svg.id,'completion-art');assert.equal(title.id,'completion-title');assert.equal(desc.id,'completion-desc');
  assert.equal(svg.getAttribute('aria-labelledby'),'completion-title completion-desc');
  assert.equal(svg.getAttribute('aria-describedby'),'completion-desc');
  assert.equal(gradient.id,'completion-glow');
  assert.equal(path.getAttribute('fill'),'url(#completion-glow)');assert.equal(path.getAttribute('href'),'#completion-art');
  dialog.querySelector('[data-action="finish"]').listeners.click();
}
source=artworkSource('legendary',52);api.show({focusedSeconds:8,goalComplete:true});
assert(dialog.classList.contains('completion-showcase'));assert.equal(dialog.getAttribute('data-brew-finished'),'false');assert.equal(dialog.getAttribute('data-showcase-reveal'),null);
assert.notEqual(dialog.querySelector('.completion-eyebrow').textContent,'Your finished creation','partial goal never fabricates a completed drink');
for(const config of [['base',100,true],['common',100,true],['uncommon',100,true],['legendary',100,false]]){
  source=artworkSource(...config);api.show({});
  assert(!dialog.classList.contains('completion-showcase'),'ordinary/custom presentation unchanged');
}
assert.equal(queued,0,'showcase never adds a reveal timer');assert.equal(intervals,0,'showcase never starts a motion/accounting interval');
assert.equal(finished,3);
const css=fs.readFileSync('src/focus/styles-session-completion.css','utf8');
assert.match(css,/\.session-completion\s*\{[^}]*width:min\(780px/);
assert.match(css,/\.completion-drink \.drink-scene \*[^}]*animation:none!important/);
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/animation:showcase-arrive \.52s/);
assert.match(css,/\.session-completion \.completion-drink svg \{[^}]*max-width:100%!important; max-height:100%!important;[^}]*margin-inline:auto/);
assert.match(css,/\.completion-drink \{[^}]*aspect-ratio:3\/2/);
assert.match(css,/\.completion-drink \{ max-height:30dvh; \}/);
assert.match(css,/\.completion-window \{[^}]*overflow:visible/);
console.log('Rarity completion: full vs partial, badge, accessible cloned namespaced SVG references, unchanged low/custom, no new timers or reward writes.');
