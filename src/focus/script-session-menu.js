// A separate presentation preference, never part of study/reward/layout data.
const SessionMenuModule=(()=>{
  const KEY='letsfocus_session_view_v1';
  const PIN_KEY='letsfocus_session_display_v1';
  const PIN_IDS=['goal','sounds','quote','recipe'];
  let page,grid,toolbar,dialog,menuButton,fullButton,calmButton,accessories,toolbarHost,moveNodes=[],mode,status,swapLabel;
  let mainDisplay,pinnedRecipe,recipeDetails,recipeDrawer,displayStatus,pinReset,pins=[];
  const pinControls={};
  const canWrite=()=>typeof TabGuardModule==='undefined'||TabGuardModule.canWrite();
  const normalize=(value,custom=false)=>['calm','full'].includes(value)?value:custom?'full':'calm';
  function read(){try{return localStorage.getItem(KEY);}catch{return null;}}
  const normalizePins=value=>PIN_IDS.filter(id=>Array.isArray(value)&&value.includes(id));
  function readPins(){try{return normalizePins(JSON.parse(localStorage.getItem(PIN_KEY)||'[]'));}catch{return [];}}
  function refreshPinControls(){
    for(const id of PIN_IDS){
      const on=pins.includes(id),control=pinControls[id];
      if(control){control.input.checked=on;control.badge.textContent=on?'On display':'In menu';}
    }
    if(pinReset)pinReset.disabled=pins.length===0;
  }
  function routePins(){
    if(mode!=='calm')return;
    // Re-use TimerLayout's own routing on every screen-size change or preset.
    TimerLayoutModule.setAccessoryHost(accessories,mainDisplay,pins);
    const showRecipe=pins.includes('recipe');
    const recipeHost=showRecipe?pinnedRecipe:recipeDetails;
    for(const id of ['drinkRecipeBill','timerShelfStrip']){
      const node=document.getElementById(id);
      if(node&&node.parentNode!==recipeHost)recipeHost.append(node);
    }
    recipeDrawer.hidden=showRecipe;
    pinnedRecipe.hidden=!showRecipe;
    mainDisplay.hidden=pins.length===0;
    refreshPinControls();
  }
  function setPins(value){
    if(!canWrite()||mode!=='calm'||dialog?.hasAttribute('data-tour-preview')){refreshPinControls();return false;}
    const next=normalizePins(value);
    if(next.join()===pins.join()){refreshPinControls();return true;}
    pins=next;routePins();
    try{localStorage.setItem(PIN_KEY,JSON.stringify(pins));displayStatus.textContent=pins.length?'Your main display is updated.':'Classic Calm display restored.';}
    catch{displayStatus.textContent='Display updated for this visit. Browser storage is unavailable.';}
    return true;
  }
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
      move(toolbar,toolbarHost);
      move(document.getElementById('timerAtmosphereControl'),dialog.querySelector('#sessionAtmosphereHost'));
      move(document.getElementById('resetBtn'),dialog.querySelector('#sessionMenuActions'));
      const swap=document.getElementById('drinkSwapBtn');if(swap){swapLabel=swap.textContent;swap.textContent='Change drink';move(swap,dialog.querySelector('#sessionMenuActions'));}
      move(page.querySelector('.session-stats'),dialog.querySelector('#sessionMenuContext'));
      move(page.querySelector('.kbd-shortcuts-hint'),dialog.querySelector('#sessionMenuContext'));
      move(document.getElementById('drinkRecipeBill'),dialog.querySelector('#sessionMenuDrinkDetails'));
      move(document.getElementById('timerShelfStrip'),recipeDetails);
      routePins();
      if(restoreFocus&&!page.classList.contains('hidden'))menuButton.focus({preventScroll:true});
    }else{
      close(false);restoreNodes();const swap=document.getElementById('drinkSwapBtn');if(swap&&swapLabel!==undefined)swap.textContent=swapLabel;mode=next;page.classList.remove('session-calm');
      mainDisplay.hidden=true;pinnedRecipe.hidden=true;recipeDrawer.hidden=false;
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
    if(typeof CafeAtmosphereModule!=='undefined')header.append(CafeAtmosphereModule.makeClarityButton());
    header.append(menuButton);grid.before(header);
    calmButton=document.createElement('button');calmButton.id='sessionCalmViewBtn';calmButton.type='button';calmButton.textContent='Calm view';toolbar.prepend(calmButton);
    mainDisplay=document.createElement('div');mainDisplay.id='sessionMainDisplay';mainDisplay.hidden=true;
    mainDisplay.setAttribute('role','region');mainDisplay.setAttribute('aria-label','Pinned session panels');
    pinnedRecipe=document.createElement('section');pinnedRecipe.id='sessionPinnedRecipe';pinnedRecipe.hidden=true;
    pinnedRecipe.className='session-pinned-recipe';pinnedRecipe.setAttribute('aria-label','Drink recipe and recent cups');
    const recipeHeading=document.createElement('h3');recipeHeading.textContent='Drink recipe & recent cups';
    const recipeEmpty=document.createElement('p');recipeEmpty.className='session-pinned-recipe-empty';recipeEmpty.textContent='Choose a drink to see its recipe and brew a cup to start your shelf.';
    pinnedRecipe.append(recipeHeading,recipeEmpty);mainDisplay.append(pinnedRecipe);grid.after(mainDisplay);
    dialog=document.createElement('dialog');dialog.id='sessionMenuDialog';dialog.setAttribute('aria-labelledby','sessionMenuTitle');
    dialog.innerHTML='<div class="session-menu-header"><div><h2 id="sessionMenuTitle">Session menu</h2><p>Opening this menu does not change your timer or sounds.</p></div><button id="sessionMenuClose" type="button" aria-label="Close session menu">✕ Close</button></div><div class="session-menu-body"><div id="sessionMenuActions" class="session-menu-actions"><button type="button" id="sessionFullViewBtn">Full controls</button></div><div id="sessionAtmosphereHost"></div><section class="session-display-settings" aria-labelledby="sessionDisplayTitle"><h3 id="sessionDisplayTitle">Show on main display</h3><p>The timer and brew stay visible. Choose which extras to pin in Calm view.</p><div class="session-display-options"><label><input id="sessionPinGoal" type="checkbox" aria-label="Show current goal on main display"><span>Current goal<span class="session-pin-location" id="sessionPinGoalStatus"></span></span></label><label><input id="sessionPinSounds" type="checkbox" aria-label="Show ambient sounds on main display"><span>Ambient sounds<span class="session-pin-location" id="sessionPinSoundsStatus"></span></span></label><label><input id="sessionPinQuote" type="checkbox" aria-label="Show focus quote on main display"><span>Focus quote<span class="session-pin-location" id="sessionPinQuoteStatus"></span></span></label><label><input id="sessionPinRecipe" type="checkbox" aria-label="Show drink recipe and recent cups on main display"><span>Drink recipe &amp; recent cups<span class="session-pin-location" id="sessionPinRecipeStatus"></span></span></label></div><button id="sessionResetDisplay" type="button">Show only timer &amp; brew</button><p id="sessionDisplayStatus" role="status"></p></section><div id="sessionMenuContext" class="session-menu-context"><h3>Session details</h3></div><div id="sessionMenuAccessories"></div><details id="sessionMenuRecipeDrawer" class="session-menu-detail"><summary>Drink recipe &amp; recent cups</summary><div id="sessionMenuDrinkDetails"></div></details><section class="session-menu-settings"><h3>Appearance &amp; layout</h3><p>Layout presets and panel visibility apply to Full controls. Edit layout opens the full view.</p><div id="sessionMenuToolbar"></div></section><p role="status" id="sessionViewStatus"></p></div>';
    page.append(dialog);
    accessories=dialog.querySelector('#sessionMenuAccessories');toolbarHost=dialog.querySelector('#sessionMenuToolbar');status=dialog.querySelector('#sessionViewStatus');
    recipeDetails=dialog.querySelector('#sessionMenuDrinkDetails');recipeDrawer=dialog.querySelector('#sessionMenuRecipeDrawer');
    displayStatus=dialog.querySelector('#sessionDisplayStatus');pinReset=dialog.querySelector('#sessionResetDisplay');
    pins=readPins();
    for(const id of PIN_IDS){
      const stem='#sessionPin'+id[0].toUpperCase()+id.slice(1);
      const input=dialog.querySelector(stem),badge=dialog.querySelector(stem+'Status');
      pinControls[id]={input,badge};
      input.addEventListener('change',()=>setPins(input.checked?[...pins,id]:pins.filter(value=>value!==id)));
    }
    pinReset.addEventListener('click',()=>setPins([]));refreshPinControls();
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
    const initialMode=normalize(read(),TimerLayoutModule.hasSavedCustomLayout());
    setMode(initialMode,{persist:false});
  }
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,normalizePins,open,close,setMode,setPins,getPins:()=>[...pins],getMode:()=>mode};
})();
