// Crafted optical/ingredient flourishes. Pure SVG, no timing, I/O or gear logic.
// The live engine supplies stage progress and its active-only visual phase.
const DrinkRarityEffects=(()=>{
  'use strict';
  const clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0)),ease=t=>t*t*(3-2*t),fmt=n=>Number((Number.isFinite(n)?n:0).toFixed(2));
  const ids=new Set(['ca_phe_sua_da','lavender_latte','dalgona','iced_matcha','mocha','irish_coffee','vienna_coffee','affogato','rose_gold','galaxy_brew','midnight_esp','cherry_blossom','barista_secret','golden_hour','aurora_brew','the_void','birthday_cake']);
  const motifs={ca_phe_sua_da:'condensed-marble',lavender_latte:'lavender-honey',dalgona:'whipped-spiral',iced_matcha:'jade-frost',mocha:'cacao-ribbon',irish_coffee:'amber-clover',vienna_coffee:'cream-crown',affogato:'hot-cold-melt',rose_gold:'rose-bloom',galaxy_brew:'spiral-galaxy',midnight_esp:'lunar-eclipse',cherry_blossom:'sakura-branch',barista_secret:'alchemical-seal',golden_hour:'sunset-horizon',aurora_brew:'aurora-curtain',the_void:'event-horizon',birthday_cake:'birthday-celebration'};
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const PI=Math.PI;
  function motionAttrs(kind,i,v,t,reduced){
    const f=reduced?0:Math.sin((Math.max(0,Number(t)||0)/((kind==='fx-orbit')?9:4.6))*2*PI+i*.8),g=reduced?0:Math.cos((Math.max(0,Number(t)||0)/5.8)*2*PI+i*.9);
    if(kind==='fx-drift')return {transform:`translate(${fmt(v.x+v.dx*f)} ${fmt(v.y+v.span*g)})`};
    if(kind==='fx-orbit')return {transform:`translate(${fmt(v.x)} ${fmt(v.y)}) rotate(${fmt(f*v.span)})`};
    if(kind==='fx-breathe')return {transform:`translate(${fmt(v.x)} ${fmt(v.y)}) scale(${fmt(1+f*.025)})`,opacity:fmt(.94+f*.045)};
    return {};
  }
  function mover(s,kind,i,x,y,dx,span,body){
    const fixed=s.done||s.reduced;const attrs=motionAttrs(kind,i,{x,y,dx,span},fixed?0:s.phaseSeconds,fixed),attributes=Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ');
    return `<g ${fixed?'':`data-motion="${kind}" data-i="${i}" data-x="${fmt(x)}" data-y="${fmt(y)}" data-dx="${fmt(dx)}" data-span="${fmt(span)}"`} ${attributes}>${body}</g>`;
  }
  const cross=(x,y,r,c,o=.94)=>`<path d="M${fmt(x-r)} ${fmt(y)}q${r} -.6 ${r} -${r}q.6 ${r} ${r} ${r}q-${r} .6 -${r} ${r}q-.6 -${r} -${r} -${r}Z" fill="${c}" opacity="${o}"/>`;
  const star=(x,y,r,c)=>`<path d="M${x} ${fmt(y-r)}l${fmt(r*.28)} ${fmt(r*.72)} ${fmt(r*.72)} ${fmt(r*.28)}-${fmt(r*.72)} ${fmt(r*.28)}-${fmt(r*.28)} ${fmt(r*.72)}-${fmt(r*.28)}-${fmt(r*.72)}-${fmt(r*.72)}-${fmt(r*.28)} ${fmt(r*.72)}-${fmt(r*.28)}Z" fill="${c}"/>`;
  const flower=(x,y,r,petal,center,rotation=0)=>`<g transform="translate(${x} ${y}) rotate(${rotation})">${Array.from({length:5},(_,i)=>`<path d="M0 1Q-${fmt(r*.65)} -${fmt(r*.7)} 0 -${r}Q${fmt(r*.65)} -${fmt(r*.7)} 0 1Z" transform="rotate(${i*72})" fill="${petal}" stroke="${center}" stroke-width=".55"/>`).join('')}<circle r="${fmt(r*.19)}" fill="${center}"/></g>`;
  const heartPetal=(x,y,r,c,rot)=>`<path d="M0 0 Q-${r} -${fmt(r*.8)} 0 -${fmt(r*1.6)}Q${r} -${fmt(r*.8)} 0 0Z" transform="translate(${x} ${y}) rotate(${rot})" fill="${c}" stroke="#fff4df" stroke-opacity=".52" stroke-width=".6"/>`;
  const snowflake=(x,y,r,c)=>`<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="1.2" stroke-linecap="round" fill="none">${[0,60,120,180,240,300].map(a=>`<path d="M0 0V-${r} M0 -${fmt(r*.6)}l-3 -3 M0 -${fmt(r*.6)}l3 -3" transform="rotate(${a})"/>`).join('')}</g>`;
  const bean=(x,y,r,c,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${fmt(r*.65)}" ry="${r}" fill="${c}" stroke="#d6a77a" stroke-width=".7"/><path d="M0 -${fmt(r*.72)}Q-${fmt(r*.5)} 0 0 ${fmt(r*.7)}" fill="none" stroke="#f3d1a5" stroke-width="1"/></g>`;
  function render(s,n,pos){
    if(!s||!ids.has(s.id)||s.p<=0)return {defs:'',back:'',front:''};
    const {cupX,cupTop,baseY}=pos,finished=s.done,q=ease(clamp((s.p-3)/91)),on=ease(clamp(s.p/7)),
      rare=s.profile.rarity==='rare',legend=s.profile.rarity==='legendary',
      intensity=fmt(on*(rare?.31+.61*q:legend?.55+.45*q:.44+.55*q)),
      x=fmt(Math.min(340,Math.max(80,cupX))),y=fmt(Math.max(42,cupTop-32)),r=finished?1:.78+.22*q,
      gold=s.tier==='mastercraft'&&Array.isArray(s.gear)&&s.gear.includes('gold_flake');
    const fx=n+'_fx',grad=(id,stops)=>`<linearGradient id="${fx}_${id}" x1="0" y1="0" x2="1" y2="1">${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
    const radial=(id,stops)=>`<radialGradient id="${fx}_${id}">${stops.map(([offset,color,opacity=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</radialGradient>`;
    const fill=id=>`url(#${fx}_${id})`;
    const gleam=(id,c,a=.57)=>radial(id,[['0%',c,a],['65%',c,a*.42],['100%',c,0]]);
    const sw=(kind,i,xx,yy,dx,span,body)=>mover(s,kind,i,xx,yy,dx,span,body);
    let defs='',back='',front='';
    switch(s.id){
      case 'ca_phe_sua_da':{
        defs=grad('coffee',[['0%','#5c2e1b',.95],['52%','#ac7144',.76],['100%','#f8dbab',.16]])+gleam('steam','#e4b174',.45);
        back=`<ellipse cx="${x}" cy="${fmt(y+38)}" rx="87" ry="62" fill="${fill('steam')}"/>${sw('fx-drift',0,x,y,2,4,`<path d="M-36 39C-83 -9 -30 -48 -6 -22C31 9 -35 26 -14 -2C12 -30 61 -20 44 8" fill="none" stroke="${fill('coffee')}" stroke-width="7" stroke-linecap="round" opacity=".72"/><path d="M-36 39C-80 -7 -30 -45 -6 -22C31 9 -35 26 -14 -2C12 -30 61 -20 44 8" fill="none" stroke="#fff2d3" stroke-width="1.5" opacity=".8"/>`)}`;
        front=`<g opacity=".85">${bean(x-72,baseY-1,8,'#7d462b',-35)}${bean(x-60,baseY+5,7,'#684027',28)}<path d="M${fmt(x-57)} ${fmt(baseY-7)}q48 12 105 0" stroke="#e4c399" stroke-width="2" fill="none"/><path d="M${fmt(x-40)} ${fmt(baseY-4)}q32 8 70 -1" stroke="#a77048" stroke-width="1" stroke-dasharray="2 4" fill="none"/></g>`;
        break;
      }
      case 'lavender_latte':{
        defs=gleam('lilac','#a682c5',.44)+grad('honey',[['0%','#fff0a9'],['70%','#c78839'],['100%','#975a26',.2]]);
        const sprig=(rot)=>`<g transform="rotate(${rot})"><path d="M0 22Q-7 -10 3 -52" stroke="#71865c" stroke-width="2.1" fill="none"/>${Array.from({length:7},(_,i)=>`<ellipse cx="${i%2?4:-3}" cy="${-i*6-8}" rx="5.2" ry="3.7" transform="rotate(${i%2?22:-22} ${i%2?4:-3} ${-i*6-8})" fill="${i%2?'#ac82b9':'#8e68a6'}" stroke="#f2d8ed" stroke-width=".6"/>`).join('')}</g>`;
        back=`<ellipse cx="${x}" cy="${fmt(y+16)}" rx="80" ry="72" fill="${fill('lilac')}"/>${sw('fx-orbit',0,x-55,y+13,0,4,sprig(-27))}${sw('fx-orbit',1,x+52,y+12,0,5,sprig(22))}<path d="M${fmt(x-38)} ${fmt(y-24)}Q${x} ${fmt(y-61)} ${fmt(x+38)} ${fmt(y-24)}" fill="none" stroke="#c9a2d2" stroke-width="1.2" stroke-dasharray="2 5"/>`;
        front=sw('fx-drift',2,x+42,y+8,2,4,`<path d="M0 -34Q20 -11 1 18" stroke="${fill('honey')}" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M0 17Q7 25 0 28Q-7 25 0 17Z" fill="#d89d48" stroke="#fff0a7" stroke-width=".8"/>`)+flower(x-55,baseY-7,10,'#ac86bf','#e4c28c',13);
        break;
      }
      case 'dalgona':{
        defs=gleam('caramel','#e6af60',.48)+grad('whip',[['0%','#fff1cc'],['65%','#c98c50'],['100%','#a16636',.3]]);
        back=`<ellipse cx="${x}" cy="${fmt(y+10)}" rx="90" ry="73" fill="${fill('caramel')}"/>${sw('fx-orbit',0,x,y+2,0,7,`<path d="M-52 30C-78 11 -42 -19 -23 -7C-5 6 -49 17 -32 -1C-20 -16 37 -28 49 -3C64 25 18 40 0 17C-13 -1 20 -7 29 4" fill="none" stroke="${fill('whip')}" stroke-width="10" stroke-linecap="round"/><path d="M-52 30C-78 11 -42 -19 -23 -7C-5 6 -49 17 -32 -1C-20 -16 37 -28 49 -3C64 25 18 40 0 17C-13 -1 20 -7 29 4" fill="none" stroke="#fff5dc" stroke-width="1.7" stroke-linecap="round"/>`)}`;
        front=sw('fx-drift',1,x-53,y+15,3,3,`<path d="M-15 4Q-12 -11 0 -7Q9 -17 17 -6Q25 1 19 8Z" fill="#f8e1c0" stroke="#cc9761" stroke-width="1.2"/>`);
        break;
      }
      case 'iced_matcha':{
        defs=gleam('jade','#65ab86',.55)+grad('emerald',[['0%','#d8edbb',.32],['45%','#478d61',.85],['100%','#8fb778',.28]]);
        back=`<ellipse cx="${x}" cy="${fmt(y+36)}" rx="88" ry="83" fill="${fill('jade')}"/>${sw('fx-drift',0,x,y+17,3,4,`<path d="M-62 35Q-22 -1 10 15T66 -9Q39 23 6 30T-62 35Z" fill="${fill('emerald')}" opacity=".68"/><path d="M-61 35Q-23 -4 10 15T66 -9" stroke="#eff4ca" stroke-width="1.7" fill="none"/>`)}${snowflake(x-60,y-8,11,'#b0d5ce')}${snowflake(x+56,y+5,9,'#d3e4d9')}`;
        front=sw('fx-drift',1,x-55,baseY-45,1,3,snowflake(0,0,12,'#e7f2de'))+snowflake(x+58,baseY-19,8,'#c4e0d4')+`<path d="M${x-46} ${baseY+9}q48 9 93 0" fill="none" stroke="#d5ead8" stroke-width="2" stroke-dasharray="4 3"/>`;
        break;
      }
      case 'mocha':{
        defs=gleam('cocoa','#ac724d',.45)+grad('choc',[['0%','#bd7952'],['50%','#613725'],['100%','#9b5e37']]);
        back=`<ellipse cx="${x}" cy="${y+25}" rx="88" ry="67" fill="${fill('cocoa')}"/>${sw('fx-orbit',0,x,y+4,0,4,`<path d="M-67 41C-99 -5 -30 -39 -7 -10S50 38 74 -7" stroke="${fill('choc')}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M-67 39C-93 -6 -29 -35 -7 -10S48 33 74 -7" stroke="#e5b183" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M-45 19Q-21 33 3 9T53 1" fill="none" stroke="#fff0d3" stroke-width="2.1" opacity=".7"/>`)}`;
        front=`<g transform="translate(${x-78} ${baseY-5}) rotate(-12)"><rect x="-16" y="-8" width="31" height="18" rx="3" fill="#925637" stroke="#d0a074"/><path d="M-5 -8v18M5 -8v18M-16 1h31" stroke="#c08456" stroke-width="1"/></g>${bean(x-56,baseY+5,7,'#75452e',29)}${bean(x+56,baseY+4,7,'#67402b',-32)}`;
        break;
      }
      case 'irish_coffee':{
        defs=gleam('amber','#dbaa55',.55)+grad('whiskey',[['0%','#fff1be',.7],['60%','#ce9242',.72],['100%','#8f5832',.17]]);
        const clover=`<g transform="scale(.95)"><path d="M0 0Q-24 -12 -18 -25Q-5 -36 0 -15Q9 -36 23 -25Q35 -11 9 0Q34 11 20 23Q5 32 0 11Q-6 29 -20 20Q-30 7 -8 0Z" fill="#7da67d" stroke="#dce2a5" stroke-width="1"/><path d="M0 0Q2 22 -10 31" stroke="#6e8d5a" stroke-width="2" fill="none"/></g>`;
        back=`<ellipse cx="${x}" cy="${y+25}" rx="89" ry="77" fill="${fill('amber')}"/>${sw('fx-drift',0,x,y+8,3,2,`<path d="M-61 39Q-4 58 39 16Q57 -8 11 -26" stroke="${fill('whiskey')}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-61 39Q-4 58 39 16Q57 -8 11 -26" stroke="#fff0c8" stroke-width="1.5" fill="none"/>`)}${sw('fx-orbit',1,x-43,y-7,0,6,clover)}`;
        front=`<g transform="translate(${x+53} ${baseY-7}) scale(.48)">${clover}</g><path d="M${x-42} ${baseY+9}Q${x} ${baseY+20} ${x+42} ${baseY+9}" fill="none" stroke="#d7a55e" stroke-width="2"/>`;
        break;
      }
      case 'vienna_coffee':{
        defs=gleam('cream','#e7bf91',.54)+grad('piping',[['0%','#fff9e6'],['65%','#d9b186'],['100%','#ac7c55',.81]]);
        back=`<ellipse cx="${x}" cy="${y+20}" rx="83" ry="68" fill="${fill('cream')}"/>${sw('fx-breathe',0,x,y+2,0,0,`<path d="M-61 27Q-81 9 -64 -7Q-53 -17 -42 0Q-38 -28 -17 -30Q-3 -30 0 -9Q6 -30 22 -30Q46 -25 42 0Q57 -17 69 -4Q80 12 61 27" fill="none" stroke="${fill('piping')}" stroke-width="7.1" stroke-linecap="round"/><path d="M-61 28Q0 47 61 28M-40 12Q0 26 40 12" fill="none" stroke="#b99977" stroke-width="1.3" stroke-linecap="round"/><path d="M-8 -43L0 -51 8 -43 0 -36Z" fill="#be9369" stroke="#fff4d9"/>${[[-32,4],[-13,-9],[13,-8],[32,3]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="1.5" fill="#a47651" opacity=".68"/>`).join('')}`)}`;
        front=`<path d="M${x-64} ${baseY+8}q22 -10 35 1q-16 9 -21 -1q-4 -9 11 -7m52 7q22 -10 35 1q-16 9 -21 -1q-4 -9 11 -7" stroke="#ad8968" fill="none" stroke-width="1.6" stroke-linecap="round"/>${cross(x-55,y-8,2.8,'#fff5d7')}`;
        break;
      }
      case 'affogato':{
        defs=radial('thermal',[['0%','#e6b479',.8],['60%','#d58d54',.5],['100%','#c18b63',0]])+radial('frost',[['0%','#cceee9',.84],['56%','#8fc2cb',.69],['100%','#7cb2c1',0]])+grad('heat',[['0%','#a56036',.94],['58%','#d39a59',.86],['100%','#f1d1a0',.6]])+grad('cool',[['0%','#75aebc',.3],['48%','#69afc1',.9],['100%','#c9eee6',.55]]);
        back=`<ellipse cx="${x-38}" cy="${y+14}" rx="93" ry="81" fill="${fill('thermal')}"/><ellipse cx="${x+42}" cy="${y+14}" rx="93" ry="81" fill="${fill('frost')}"/>${sw('fx-drift',0,x-8,y,5,3,`<path d="M-63 28Q-95 -1 -51 -28Q-20 -43 -10 -13Q-7 3 15 -3" stroke="${fill('heat')}" stroke-width="8.4" fill="none" stroke-linecap="round"/><path d="M-56 20Q-72 -3 -44 -21" stroke="#ffebc6" stroke-width="1.5" fill="none"/>`)}${sw('fx-orbit',1,x+47,y+1,0,6,`<path d="M-12 -37Q36 -48 49 -9Q57 18 10 39" stroke="${fill('cool')}" stroke-width="7.2" stroke-linecap="round" fill="none"/>${snowflake(0,0,25,'#578b9b')}`)}<path d="M${x+34} ${y-21}q24 -14 43 2" stroke="#70a4b1" fill="none" stroke-width="1.7" stroke-dasharray="3 3"/>`;
        front=`<path d="M${x-65} ${baseY+2}Q${x-30} ${baseY+17} ${x} ${baseY+13}" stroke="#d4a071" fill="none" stroke-width="3.4"/><path d="M${x} ${baseY+13}Q${x+35} ${baseY+17} ${x+65} ${baseY+2}" stroke="#86c4d0" fill="none" stroke-width="3.4"/>${snowflake(x+59,baseY-12,10,'#73a7b6')}${bean(x-63,baseY-8,9,'#855434',26)}`;
        break;
      }
      case 'rose_gold':{
        defs=radial('rose',[['0%','#f7c6ac',.75],['52%','#d8839c',.63],['100%','#bd6385',0]])+grad('petal',[['0%','#ffe4c7'],['58%','#d4869b'],['100%','#9e4b70']]);
        const rose=`<g>${[0,1,2].map(j=>Array.from({length:6},(_,i)=>`<path d="M0 0Q-${12+j*5} -${16+j*9} 0 -${29+j*15}Q${12+j*5} -${16+j*9} 0 0Z" fill="${fill('petal')}" stroke="#b56e88" stroke-width="1.25" opacity="${fmt(.91-j*.095)}" transform="rotate(${i*60+j*26})"/>`).join('')).join('')}<circle r="9" fill="#bc707d" stroke="#f8e1bb" stroke-width="1.1"/><circle r="60" fill="none" stroke="#b86e88" stroke-width="1.2" stroke-dasharray="2 6" opacity=".75"/></g>`;
        back=`<ellipse cx="${x}" cy="${y+9}" rx="115" ry="91" fill="${fill('rose')}"/>${sw('fx-orbit',0,x,y-8,0,7,`<g transform="scale(${fmt(r*.92)})">${rose}</g>`)}<path d="M${x-95} ${y+41}Q${x-65} ${y-50} ${x+80} ${y-13}" fill="none" stroke="#ac5873" stroke-width="1.3" stroke-dasharray="3 5" opacity=".85"/>`;
        front=sw('fx-drift',1,x-69,y+46,3,5,heartPetal(0,0,12,'#d98998',-30))+sw('fx-drift',2,x+65,y+34,4,3,heartPetal(0,0,15,'#efb0a9',33))+`<path d="M${x-59} ${baseY+7}Q${x} ${baseY+19} ${x+58} ${baseY+7}" fill="none" stroke="#d4a09a" stroke-width="2"/>`;
        break;
      }
      case 'galaxy_brew':{
        defs=radial('nebula',[['0%','#6b5eb4',.96],['48%','#3b427d',.84],['76%','#6f609e',.48],['100%','#3b3867',0]])+grad('arms',[['0%','#9cc9df',.1],['48%','#b5a5ee',.78],['90%','#f6d6f0',.1]]);
        const arms=`<g transform="scale(1 .68)"><path d="M-98 15C-112 -65 -4 -103 65 -65C137 -20 46 84 -25 50C-68 29 -51 -25 -3 -28C35 -31 49 14 13 29C-11 38 -24 8 -8 -1" fill="none" stroke="${fill('arms')}" stroke-width="24" stroke-linecap="round"/><path d="M-98 15C-112 -65 -4 -103 65 -65C137 -20 46 84 -25 50C-68 29 -51 -25 -3 -28C35 -31 49 14 13 29C-11 38 -24 8 -8 -1" fill="none" stroke="#d9ceef" stroke-width="2.3" opacity=".83"/><path d="M98 -15C112 65 4 103 -65 65C-137 20 -46 -84 25 -50C68 -29 51 25 3 28" fill="none" stroke="#8cb7e0" stroke-width="10" opacity=".42" stroke-linecap="round"/></g>`;
        back=`<ellipse cx="${x-12}" cy="${Math.max(75,y+10)}" rx="142" ry="109" fill="${fill('nebula')}"/>${sw('fx-orbit',0,x-12,Math.max(75,y+10),0,18,arms)}${[[-90,-47],[-57,29],[-21,-58],[43,-52],[84,5],[65,38],[-86,56]].map(([dx,dy],i)=>cross(x+dx,Math.max(75,y+10)+dy,i%3===0?4:2.4,'#f5e4fc',.9)).join('')}`;
        front=`<path d="M${x-70} ${baseY-4}Q${x} ${baseY+21} ${x+70} ${baseY-4}" stroke="#b7aed9" stroke-width="2.1" stroke-dasharray="5 3" fill="none"/>${cross(x+74,baseY-7,4,'#eee0f9')}`;
        break;
      }
      case 'midnight_esp':{
        defs=radial('night',[['0%','#1e213b',.92],['68%','#4f4b72',.8],['100%','#77698f',0]])+radial('moon',[['0%','#fff8cf'],['65%','#e4c48b'],['100%','#ab8f71']]);
        const crescent=`<path d="M18 -50A55 55 0 1 0 40 40A44 44 0 1 1 18 -50Z" fill="${fill('moon')}" stroke="#f4e6c2" stroke-width="1.4"/><circle cx="-15" cy="-24" r="4" fill="#bda77c" opacity=".6"/><circle cx="-23" cy="13" r="6" fill="#bda77c" opacity=".4"/>`;
        back=`<ellipse cx="${x-9}" cy="${Math.max(y,80)}" rx="127" ry="106" fill="${fill('night')}"/>${sw('fx-orbit',0,x-22,Math.max(y,80)-2,0,7,crescent)}${cross(x+52,y-30,4.5,'#fff0d6')}${cross(x+72,y+9,3.2,'#f1d8bc')}${cross(x-67,y+42,2.8,'#faf0d6')}<path d="M${x-94} ${y+44}Q${x-84} ${y-70} ${x+70} ${y-37}" fill="none" stroke="#b9b0da" stroke-width="1.1" stroke-dasharray="2 4"/>`;
        front=`<path d="M${x-54} ${baseY+7}Q${x} ${baseY+17} ${x+55} ${baseY+7}" stroke="#6c698e" stroke-width="2" fill="none"/>${cross(x+55,baseY-8,3.4,'#f8e2b2')}`;
        break;
      }
      case 'cherry_blossom':{
        defs=radial('sakura',[['0%','#f9d0d5',.78],['58%','#e7a8c0',.6],['100%','#d380a3',0]])+grad('branch',[['0%','#a57572'],['100%','#62483c']]);
        const bloomBranch=`<path d="M-128 -6Q-79 -43 -28 -38T93 -68 M-62 -33Q-76 -65 -96 -69 M-24 -38Q-10 -63 5 -69 M32 -48Q52 -25 77 -26 M74 -62Q87 -84 109 -81" fill="none" stroke="${fill('branch')}" stroke-width="3.8" stroke-linecap="round"/>${[[-106,-10,13],[-93,-68,15],[-64,-36,18],[-34,-40,16],[2,-68,17],[31,-48,14],[70,-65,19],[78,-26,15],[109,-81,13]].map(([a,b,r],i)=>flower(a,b,r,i%2?'#f9d2dd':'#eaa0bb','#c281a0',i*21)).join('')}`;
        back=`<ellipse cx="${x}" cy="${Math.max(y,75)}" rx="135" ry="91" fill="${fill('sakura')}"/>${sw('fx-orbit',0,x-28,82,0,2,bloomBranch)}`;
        front=sw('fx-drift',1,x-75,y+24,5,8,heartPetal(0,0,10,'#e995b7',-55))+sw('fx-drift',2,x+68,y+14,4,7,heartPetal(0,0,13,'#f5bfd1',70))+sw('fx-drift',3,x+81,y+54,4,5,heartPetal(0,0,8,'#e5a3bf',32))+flower(x-60,baseY+1,12,'#f1b9d1','#bf7f9f',20);
        break;
      }
      case 'barista_secret':{
        defs=radial('aether',[['0%','#c5f4d0',.86],['45%','#3f9d91',.74],['76%','#214e58',.75],['100%','#16414c',0]])+grad('sigil',[['0%','#f0e0ae'],['50%','#9de4cf'],['100%','#dcc99e']]);
        const cy=Math.max(86,y+8),seal=`<circle r="78" fill="#184649" fill-opacity=".48" stroke="${fill('sigil')}" stroke-width="1.9"/><circle r="66" fill="none" stroke="#b6ead9" stroke-width="1.1" stroke-dasharray="4 5"/><circle r="52" fill="none" stroke="#b8d4ba" stroke-width="1.4"/><path d="M0 -59L51 30H-51Z M0 59L51 -30H-51Z" fill="none" stroke="${fill('sigil')}" stroke-width="1.9"/><path d="M0 -74L74 0 0 74 -74 0Z" fill="none" stroke="#b8e6cf" stroke-width="1.05"/>${Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45}) translate(0 -72)"><circle r="3.8" stroke="#f0dc9f" fill="#39746e"/><path d="M0 -8v-5" stroke="#e2d2a1" stroke-width="1.2"/></g>`).join('')}<circle r="9" fill="#b7ebc9" stroke="#fff0c0" stroke-width="1.1"/>`;
        back=`<ellipse cx="${x}" cy="${cy}" rx="160" ry="123" fill="${fill('aether')}"/>${sw('fx-orbit',0,x,cy,0,12,seal)}${sw('fx-drift',1,x-81,cy+27,3,5,`<path d="M-30 48C-63 16 -39 -30 -15 -19S23 18 46 -8" fill="none" stroke="#8fe1cc" stroke-opacity=".64" stroke-width="4" stroke-linecap="round"/>`)}${cross(x-101,cy-8,5,'#c8f2dc')}${cross(x+101,cy-21,5,'#dce9b9')}`;
        front=`<g transform="translate(${x} ${baseY+3}) scale(1 .24)" fill="none" stroke="#b5e3cb"><ellipse rx="89" ry="30" stroke-width="2.3"/><ellipse rx="69" ry="23" stroke-width="1.6" stroke-dasharray="6 5"/><path d="M-80 0L0 -28 80 0 0 28Z" stroke-width="1.5"/></g>${cross(x-85,baseY+3,4,'#cdf0d8')}${cross(x+76,baseY+7,4,'#f4dfad')}`;
        break;
      }
      case 'golden_hour':{
        defs=radial('sunlight',[['0%','#fff0a8',.94],['53%','#f3bc53',.81],['78%','#d27a46',.64],['100%','#bf7950',0]])+grad('sun',[['0%','#fff0a1'],['57%','#f3ba55'],['100%','#dc7547']])+grad('horizon',[['0%','#e0a24d',0],['35%','#f9cb75',.76],['67%','#ffe9b0',.9],['100%','#d5914d',0]]);
        const cy=Math.max(85,y+12);
        const rays=Array.from({length:12},(_,i)=>{const a=(i*15-172)*PI/180;return `<path d="M${fmt(Math.cos(a)*71)} ${fmt(Math.sin(a)*71)}L${fmt(Math.cos(a)*104)} ${fmt(Math.sin(a)*104)}" stroke="#ffdc8a" stroke-width="${i%3===0?3.8:1.6}" stroke-linecap="round" opacity=".78"/>`;}).join('');
        back=`<ellipse cx="${x}" cy="${cy}" rx="172" ry="116" fill="${fill('sunlight')}"/>${sw('fx-breathe',0,x,cy,0,0,`<circle r="62" fill="${fill('sun')}" stroke="#fff3b2" stroke-width="2.5"/><circle r="68" fill="none" stroke="#e8b55f" stroke-width="1.3"/>${rays}<path d="M-84 24H84M-98 36H98M-112 48H112" stroke="#fff1c2" fill="none" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>`)}<path d="M28 ${cy+31}H392M54 ${cy+45}H367M88 ${cy+58}H336" stroke="${fill('horizon')}" stroke-width="4" stroke-linecap="round"/>`;
        front=`<g opacity=".83"><path d="M${x-96} ${baseY+9}Q${x} ${baseY+26} ${x+96} ${baseY+9}" stroke="${fill('horizon')}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M${x-74} ${baseY+18}q74 11 148 0" stroke="#f4ca7c" stroke-width="1.5" fill="none"/>${cross(x-92,baseY-12,4.7,'#fff0a8')}${cross(x+85,baseY-7,3.8,'#ffe6a0')}</g>`;
        break;
      }
      case 'aurora_brew':{
        // Distinct broad atmospheric curtains, not just a few lines on top of a glass.
        defs=radial('polar',[['0%','#284c6a',.98],['66%','#24374f',.95],['100%','#3f5d69',0]])+
          grad('ribbon1',[['0%','#c1ffd1',.05],['31%','#8ff9aa',.86],['67%','#54d7c0',.78],['100%','#a9f6c3',.06]])+
          grad('ribbon2',[['0%','#95b7ff',.06],['34%','#72c9fb',.82],['70%','#c1a4f1',.79],['100%','#b4b4f5',.04]])+
          grad('ribbon3',[['0%','#e5baf4',.05],['45%','#ce92e7',.8],['74%','#8daccf',.65],['100%','#d8aade',0]])+
          gleam('polar-glow','#9bdccb',.6);
        const ribbon1=`<path d="M-172 32C-117 -41 -59 15 -18 -31S70 -46 108 -6S149 23 177 -24L177 0C141 56 101 24 72 3S10 -7 -19 19S-114 28 -172 63Z" fill="${fill('ribbon1')}"/><path d="M-172 32C-117 -41 -59 15 -18 -31S70 -46 108 -6S149 23 177 -24" fill="none" stroke="#c2ffdc" stroke-width="2.6" stroke-linecap="round" opacity=".94"/>${Array.from({length:7},(_,i)=>`<path d="M${-117+i*37} ${6-Math.sin(i*.95)*27}q-4 16 -8 31" stroke="#c5ffdb" stroke-width="1.2" opacity=".28" stroke-linecap="round"/>`).join('')}`;
        const ribbon2=`<path d="M-172 -4Q-112 48 -53 5T58 -14T176 12L176 34Q100 8 54 17T-51 34T-172 12Z" fill="${fill('ribbon2')}"/><path d="M-172 -4Q-112 48 -53 5T58 -14T176 12" fill="none" stroke="#b9e5fc" stroke-width="2.4" opacity=".87"/>`;
        const ribbon3=`<path d="M-157 -20Q-113 -57 -59 -35T54 -30T162 -45L162 -23Q110 -12 55 -8T-59 -15T-157 4Z" fill="${fill('ribbon3')}"/><path d="M-157 -20Q-113 -57 -59 -35T54 -30T162 -45" fill="none" stroke="#e7c2fa" stroke-width="1.9" opacity=".82"/>`;
        const cy=84;
        back=`<ellipse cx="210" cy="94" rx="199" ry="115" fill="${fill('polar')}"/><ellipse cx="${x}" cy="${fmt(y+33)}" rx="94" ry="78" fill="${fill('polar-glow')}"/>${sw('fx-drift',0,210,cy,4,6,ribbon3)}${sw('fx-drift',1,210,cy,5,7,ribbon2)}${sw('fx-drift',2,210,cy,5,4,ribbon1)}${[[33,38],[68,27],[111,45],[181,24],[272,30],[333,48],[383,29]].map(([xx,yy],i)=>cross(xx,yy,i%3===0?3.7:2.3,'#e9fff3',.86)).join('')}`;
        front=sw('fx-drift',3,x,baseY-24,3,3,`<path d="M-58 -4Q-26 -19 0 -8T58 -11" stroke="#9beadd" stroke-width="3" fill="none" stroke-linecap="round" opacity=".63"/><path d="M-55 5Q-21 -6 0 0T55 -2" stroke="#c9a5ec" stroke-width="2" fill="none" stroke-linecap="round" opacity=".61"/>`)+`<path d="M${x-69} ${baseY+9}Q${x} ${baseY+25} ${x+69} ${baseY+9}" stroke="#a8e2cf" stroke-width="3" fill="none" opacity=".78"/>`;
        break;
      }
      case 'the_void':{
        const rim=gold?'#eac866':'#ae91e8',inner=gold?'#f6dda1':'#d2b8fa';
        defs=radial('void',[['0%','#090810',1],['42%','#0b0914',1],['58%','#251738',.96],['77%','#5c427e',.72],['100%','#806aa0',0]])+
          grad('lensing',[['0%',rim,0],['38%',rim,.96],['65%',inner,.92],['100%',rim,0]]);
        const cy=Math.max(87,y+1),orbit1=`<g transform="rotate(-19)"><ellipse rx="127" ry="30" stroke="${fill('lensing')}" stroke-width="7" fill="none"/><ellipse rx="121" ry="24" stroke="${inner}" stroke-width="1.4" fill="none" opacity=".82"/></g>`;
        const orbit2=`<g transform="rotate(21)"><ellipse rx="113" ry="35" fill="none" stroke="${rim}" stroke-width="2.7" stroke-dasharray="104 29 82 18" opacity=".8"/></g>`;
        back=`<ellipse cx="${x}" cy="${cy}" rx="158" ry="110" fill="${fill('void')}"/><circle cx="${x}" cy="${cy}" r="51" fill="#07060c" stroke="${rim}" stroke-width="2.6"/><circle cx="${x}" cy="${cy}" r="57" stroke="${inner}" fill="none" stroke-width=".9" stroke-dasharray="2 4" opacity=".9"/>${sw('fx-orbit',0,x,cy,0,10,orbit1)}${sw('fx-orbit',1,x,cy,0,12,orbit2)}${cross(x-106,cy-44,3.8,inner)}${cross(x+98,cy+43,3.4,inner)}`;
        front=sw('fx-orbit',2,x,baseY-18,0,8,`<path d="M-79 -4Q-29 28 79 -6" stroke="${rim}" stroke-width="3.2" stroke-linecap="round" fill="none"/><path d="M-67 2Q-22 20 65 -2" stroke="${inner}" stroke-width="1.2" fill="none"/>`)+`<ellipse cx="${x}" cy="${baseY+8}" rx="78" ry="14" fill="none" stroke="${rim}" stroke-width="1.8" opacity=".68"/>`;
        break;
      }
      case 'birthday_cake':{
        defs=radial('party',[['0%','#fff1b7',.94],['45%','#f9cc8c',.74],['79%','#e3a4a6',.49],['100%','#e2a5a6',0]])+gleam('candle','#ffdc75',.74);
        const cy=Math.max(52,cupTop-17),colors=['#d68087','#ebbb67','#80ad8b','#a892bd','#e2a379'];
        const bunting=`<path d="M24 28Q210 86 396 28" stroke="#9b735e" stroke-width="2" fill="none"/>${Array.from({length:10},(_,i)=>{const xx=42+i*37,yy=34+Math.sin(i/9*PI)*20;return `<path d="M${xx-12} ${yy}h24l-12 19Z" fill="${colors[i%colors.length]}" stroke="#fff0cb" stroke-width=".65"/>`;}).join('')}`;
        back=`<ellipse cx="${x}" cy="${Math.max(93,cy)}" rx="149" ry="110" fill="${fill('party')}"/>${bunting}${finished||s.p>82?`<ellipse cx="${x}" cy="${cy}" rx="51" ry="47" fill="${fill('candle')}"/>`:''}${[[-102,-28],[-72,-61],[65,-63],[97,-37],[-89,37],[99,30]].map(([dx,dy],i)=>sw('fx-drift',i,x+dx,Math.max(84,cy)+dy,4,6,`<path d="M-3 -5h6v10h-6Z" fill="${colors[i%colors.length]}" transform="rotate(${i*31-30})"/>${i%2===0?cross(9,8,3.6,'#fff1c3'):''}`)).join('')}`;
        front=`<path d="M${x-92} ${baseY+5}q92 18 184 0" fill="none" stroke="#e7ad84" stroke-width="2.3"/>${Array.from({length:6},(_,i)=>`<path d="M${x-80+i*30} ${baseY+12+i%2*6}l5 -3" stroke="${colors[i%colors.length]}" stroke-width="3.2" stroke-linecap="round"/>`).join('')}`;
        break;
      }
    }
    const marker=esc(motifs[s.id]),phaseName=finished?'finished':'brewing';
    // Clip to scene silhouette instead of filters/global overlays. Back layer
    // sits behind tools and cup; small front details avoid the glass centre.
    const clip=`<clipPath id="${fx}_clip"><rect x="3" y="3" width="414" height="274" rx="13"/></clipPath>`;
    return {defs:`<defs>${clip}${defs}</defs>`,back:`<g aria-hidden="true" pointer-events="none" data-rarity-effect="${esc(s.id)}" data-effect-id="${marker}" data-effect-phase="${phaseName}" clip-path="url(#${fx}_clip)" opacity="${intensity}">${back}</g>`,front:`<g aria-hidden="true" pointer-events="none" data-effect-foreground="${marker}" clip-path="url(#${fx}_clip)" opacity="${fmt(intensity*.93)}">${front}</g>`};
  }
  // Intrinsic ingredient/magic ribbons inside the existing vessel clip,
  // separate from the scene-level spectacle. Never modify liquid volume.
  function liquid(s,n,{h,r,surface}){
    if(!ids.has(s.id)||s.fill<.13||h-surface<10)return '';
    const top=surface+4,depth=Math.max(8,h-top-3),width=r*.76,q=ease(clamp((s.p-8)/75));
    const trail=(c,w,opacity,d)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${opacity}"/>`;
    const wave=(y,amplitude,shift=0)=>`M-${fmt(width)} ${fmt(y)}Q-${fmt(width*.42)} ${fmt(y-amplitude)} 0 ${fmt(y+shift)}T${fmt(width)} ${fmt(y-amplitude*.36)}`;
    const longWave=(x)=>`M${fmt(x)} ${fmt(top)}C${fmt(x+r*.45)} ${fmt(top+depth*.18)} ${fmt(x-r*.45)} ${fmt(top+depth*.4)} ${fmt(x+r*.15)} ${fmt(top+depth*.59)}S${fmt(x-r*.25)} ${fmt(top+depth*.86)} ${fmt(x+r*.23)} ${fmt(top+depth)}`;
    let v='';
    switch(s.id){
      case 'ca_phe_sua_da':
        v=trail('#fff0c9',4.4,.77,longWave(-r*.34))+trail('#dcba83',3.1,.65,longWave(r*.2))+trail('#b98554',1.5,.67,wave(top+depth*.73,depth*.16));break;
      case 'lavender_latte':
        v=trail('#efbadc',3.3,.73,longWave(-r*.42))+trail('#f5d08b',2.2,.72,longWave(r*.29));break;
      case 'dalgona':
        v=trail('#f5d0a0',5.4,.78,wave(top+depth*.23,depth*.22))+trail('#b47c47',2.9,.64,wave(top+depth*.43,depth*.17));break;
      case 'iced_matcha':
        v=trail('#bddda6',5.2,.8,longWave(-r*.34))+trail('#327d56',4.4,.75,longWave(r*.18))+trail('#e8f3d5',1.7,.7,longWave(r*.38));break;
      case 'mocha':
        v=trail('#6e3d29',4.8,.74,longWave(-r*.22))+trail('#d7a67b',2.1,.6,longWave(r*.24));break;
      case 'irish_coffee':
        v=trail('#fff1cb',4.4,.89,wave(top+depth*.1,Math.max(4,depth*.09)))+trail('#e5ad61',1.7,.66,wave(top+depth*.62,depth*.13));break;
      case 'vienna_coffee':
        v=trail('#f3d6a8',3.1,.82,wave(top+depth*.13,depth*.13))+trail('#b57f52',2.2,.64,wave(top+depth*.44,depth*.18));break;
      case 'affogato':
        v=trail('#4f2d20',3.2,.77,longWave(-r*.26))+trail('#f5d8a4',3.4,.66,longWave(r*.2));break;
      case 'rose_gold':
        v=trail('#f5c3b1',5.2,.72,longWave(-r*.28))+trail('#cb7393',3.4,.74,longWave(r*.27));break;
      case 'cherry_blossom':
        v=trail('#f3c0d4',4.8,.78,wave(top+depth*.39,depth*.2))+trail('#fdefdc',2.3,.77,longWave(r*.22));break;
      case 'galaxy_brew':{
        const mid=top+depth*.48;
        v=trail('#b7a5f3',4.4,.86,`M-${fmt(width)} ${fmt(mid)}C-${fmt(width)} ${fmt(top-5)} ${fmt(width)} ${fmt(top+7)} ${fmt(width)} ${fmt(mid)}S-${fmt(width)} ${fmt(mid+depth*.39)} -${fmt(width*.55)} ${fmt(mid)}Q0 ${fmt(mid-15)} ${fmt(width*.45)} ${fmt(mid+5)}`)+trail('#84b1ea',2.7,.86,longWave(-r*.26))+`<circle cx="${fmt(r*.24)}" cy="${fmt(top+depth*.67)}" r="1.8" fill="#f5d9fb"/><circle cx="${fmt(-r*.26)}" cy="${fmt(top+depth*.2)}" r="1.2" fill="#f4e1f8"/>`;break;
      }
      case 'midnight_esp':
        v=trail('#937eb6',2.8,.75,wave(top+depth*.15,depth*.11))+trail('#666597',1.4,.57,wave(top+depth*.59,depth*.13));break;
      case 'barista_secret':
        v=trail('#9ee2c1',4.0,.89,longWave(-r*.27))+trail('#2e867c',3.2,.76,longWave(r*.3))+trail('#d2edd0',1.4,.7,wave(top+depth*.56,depth*.16));break;
      case 'golden_hour':
        v=trail('#ffe3a5',5.1,.86,wave(top+depth*.26,depth*.12))+trail('#f5ac55',3.2,.84,wave(top+depth*.56,depth*.14))+trail('#ffe2a5',1.5,.73,wave(top+depth*.78,depth*.11));break;
      case 'aurora_brew':
        v=trail('#a0efd0',6.3,.84,longWave(-r*.42))+trail('#8ec6ec',5.7,.84,longWave(r*.07))+trail('#d5b0ee',3.8,.83,longWave(r*.36))+trail('#e8f4cf',1.4,.8,longWave(-r*.2));break;
      case 'the_void':
        v=trail('#8873bb',3.4,.79,`M-${fmt(width)} ${fmt(top+depth*.19)}Q-${fmt(width*.25)} ${fmt(top+depth*.62)} 0 ${fmt(top+depth*.35)}T${fmt(width)} ${fmt(top+depth*.13)}`)+trail('#b9a4d6',1.3,.66,wave(top+depth*.68,depth*.14));break;
      default:return '';
    }
    return `<g data-effect-liquid="${esc(motifs[s.id])}" opacity="${fmt(.4+.6*q)}">${mover(s,'fx-drift',7,0,0,1.5,2,v)}</g>`;
  }
  return Object.freeze({has:id=>ids.has(id),render,liquid,motionAttrs,motifs:Object.freeze(motifs)});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DrinkRarityEffects;
