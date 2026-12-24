// A separate presentation preference, never part of study/reward/layout data.
const SessionMenuModule=(()=>{
  const KEY='letsfocus_session_view_v1';
  let page,grid,toolbar,dialog,menuButton,fullButton,calmButton,accessories,toolbarHost,moveNodes=[],mode,status,swapLabel;
  const canWrite=()=>typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();
  const normalize=(value,custom=false)=>['calm','full'].includes(value)?value:custom?'full':'calm';
  function read(){try{return localStorage.getItem(KEY);}catch{return null;}}
  function save(){
    if(!canWrite())return;
    try{localStorage.setItem(KEY,mode);status.textContent='';}
    catch{status.textContent='View changed for this visit. Browser storage is unavailable.';}
  }
  function close(restore=true){
    if(!dialog?.open)return;
    dialog.close();
    menuButton.setAttribute('aria-expanded','false');
    if(restore&&!page.classList.contains('hidden')&&canWrite())menuButton.focus({preventScroll:true});
  }
  function open(){
    if(mode!=='calm'||page.classList.contains('hidden')||dialog.open||!canWrite())return false;
    dialog.showModal();menuButton.setAttribute('aria-expanded','true');
    dialog.scrollTop=0;dialog.querySelector('#sessionMenuClose').focus({preventScroll:true});
    return true;
  }
  // Keep actual live controls and their attached handlers. Store their original
  // DOM positions so Full controls restores exactly the original structure.
  function move(node,host){
    if(!node||!host)return;
    const marker=document.createComment('session-menu-position');
    node.before(marker);moveNodes.push({node,marker});host.append(node);
  }
  function restoreNodes(){
    for(const {node,marker} of moveNodes){marker.replaceWith(node);}
    moveNodes=[];
  }
  function setMode(next,{persist=false,restoreFocus=false}={}){
    if(!['calm','full'].includes(next)||!page||!canWrite())return false;
    if(next===mode)return true;
    if(next==='calm'){
      if(typeof FocusModeModule!=='undefined'&&FocusModeModule.isActive())FocusModeModule.setActive(false,false);
      TimerLayoutModule.finishEditing();
      mode=next;page.classList.add('session-calm');
      TimerLayoutModule.setAccessoryHost(accessories);
      move(toolbar,toolbarHost);
      move(document.getElementById('resetBtn'),dialog.querySelector('#sessionMenuActions'));
      const swap=document.getElementById('drinkSwapBtn');if(swap){swapLabel=swap.textContent;swap.textContent='Change drink';move(swap,dialog.querySelector('#sessionMenuActions'));}
      move(page.querySelector('.session-stats'),dialog.querySelector('#sessionMenuContext'));
      move(page.querySelector('.kbd-shortcuts-hint'),dialog.querySelector('#sessionMenuContext'));
      move(document.getElementById('drinkRecipeBill'),dialog.querySelector('#sessionMenuDrinkDetails'));
      move(document.getElementById('timerShelfStrip'),dialog.querySelector('#sessionMenuDrinkDetails'));
      if(restoreFocus&&!page.classList.contains('hidden'))menuButton.focus({preventScroll:true});
    }else{
      close(false);restoreNodes();const swap=document.getElementById('drinkSwapBtn');if(swap&&swapLabel!==undefined)swap.textContent=swapLabel;mode=next;page.classList.remove('session-calm');
      TimerLayoutModule.setAccessoryHost(null);
      if(restoreFocus&&!page.classList.contains('hidden'))calmButton.focus({preventScroll:true});
    }
    if(persist)save();
    return true;
  }
  function init(){
    page=document.getElementById('timerPage');grid=page?.querySelector('.customizable-layout');toolbar=page?.querySelector('.timer-layout-toolbar');
    if(!page||!grid||!toolbar||dialog)return;
    const header=document.createElement('div');header.className='session-calm-header';
    menuButton=document.createElement('button');menuButton.id='sessionMenuBtn';menuButton.type='button';menuButton.textContent='☰ Session menu';
    menuButton.setAttribute('aria-haspopup','dialog');menuButton.setAttribute('aria-controls','sessionMenuDialog');menuButton.setAttribute('aria-expanded','false');
    header.append(menuButton);grid.before(header);
    calmButton=document.createElement('button');calmButton.id='sessionCalmViewBtn';calmButton.type='button';calmButton.textContent='Calm view';toolbar.prepend(calmButton);
    dialog=document.createElement('dialog');dialog.id='sessionMenuDialog';dialog.setAttribute('aria-labelledby','sessionMenuTitle');
    dialog.innerHTML='<div class="session-menu-header"><div><h2 id="sessionMenuTitle">Session menu</h2><p>Opening this menu does not change your timer or sounds.</p></div><button id="sessionMenuClose" type="button" aria-label="Close session menu">✕ Close</button></div><div class="session-menu-body"><div id="sessionMenuActions" class="session-menu-actions"><button type="button" id="sessionFullViewBtn">Full controls</button></div><div id="sessionMenuContext" class="session-menu-context"><h3>Session details</h3></div><div id="sessionMenuAccessories"></div><details class="session-menu-detail"><summary>Drink recipe &amp; recent cups</summary><div id="sessionMenuDrinkDetails"></div></details><section class="session-menu-settings"><h3>Appearance &amp; layout</h3><p>Layout presets and panel visibility apply to Full controls. Edit layout opens the full view.</p><div id="sessionMenuToolbar"></div></section><p role="status" id="sessionViewStatus"></p></div>';
    page.append(dialog);
    accessories=dialog.querySelector('#sessionMenuAccessories');toolbarHost=dialog.querySelector('#sessionMenuToolbar');status=dialog.querySelector('#sessionViewStatus');
    fullButton=dialog.querySelector('#sessionFullViewBtn');
    menuButton.addEventListener('click',open);
    dialog.querySelector('#sessionMenuClose').addEventListener('click',()=>close());
    calmButton.addEventListener('click',()=>setMode('calm',{persist:true,restoreFocus:true}));
    fullButton.addEventListener('click',()=>setMode('full',{persist:true,restoreFocus:true}));
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('close',()=>{menuButton.setAttribute('aria-expanded','false');});
    // Native dialog's backdrop click targets the dialog, not its descendants.
    let outsideDown=false;
    function outside(e){const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;}
    dialog.addEventListener('pointerdown',e=>{outsideDown=e.target===dialog&&outside(e);});
    dialog.addEventListener('click',e=>{if(outsideDown&&e.target===dialog&&outside(e))close();outsideDown=false;});
    dialog.addEventListener('keydown',e=>{
      if(e.key==='Escape'){
        const openDetails=[...dialog.querySelectorAll('details[open]')].filter(el=>el.getClientRects().length);
        if(openDetails.length){e.preventDefault();openDetails.at(-1).open=false;openDetails.at(-1).querySelector('summary')?.focus();e.stopPropagation();return;}
      }
      // Let native dialog implement Escape and the tab cycle. Do not let
      // timer keyboard shortcuts see keys from the dialog.
      e.stopPropagation();
    });
    // Editing needs a visible board; hand off before the existing handler.
    document.getElementById('editTimerLayout')?.addEventListener('click',e=>{
      if(mode==='calm'){setMode('full',{persist:true,restoreFocus:false});e.currentTarget.focus();}
    },true);
    // The drink picker is a custom overlay, so release native top layer first.
    document.getElementById('drinkSwapBtn')?.addEventListener('click',()=>{if(mode==='calm')close();},true);
    new MutationObserver(()=>{if(page.classList.contains('hidden'))close(false);}).observe(page,{attributes:true,attributeFilter:['class']});
    document.addEventListener('letsfocus:writerlost',()=>close(false));
    setMode(normalize(read(),TimerLayoutModule.hasSavedCustomLayout()),{persist:false});
  }
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,open,close,setMode,getMode:()=>mode};
})();
