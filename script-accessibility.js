// Focus management for the existing custom café overlays. Native dialogs retain their own behavior.
const CafeA11y = (() => {
  const stack = [];
  const originallyInert = new Map();
  const active = () => stack[stack.length-1];
  const isGuard = el => el?.id === 'writerGuardDialog';
  const canPresent = () => typeof TabGuardModule === 'undefined' || TabGuardModule.canWrite();
  const selector = 'button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"]),a[href]';
  const shown = el => !!el?.isConnected && el.getClientRects().length > 0 && !el.closest('[inert],[hidden],.hidden') && getComputedStyle(el).visibility !== 'hidden';
  const tabStops = root => [...root.querySelectorAll(selector)].filter(el => el.tabIndex >= 0 && shown(el));
  function applyInert() {
    originallyInert.forEach((value,el) => { if(el.isConnected)el.inert=isGuard(el)?false:value; });
    const current=active();
    if (!current) { originallyInert.clear(); return; }
    for(const el of document.body.children) {
      if(isGuard(el)){el.inert=false;continue;}
      if(el===current.root||el.contains(current.root)||['SCRIPT','STYLE','LINK'].includes(el.tagName))continue;
      if(!originallyInert.has(el))originallyInert.set(el,el.inert);
      el.inert=true;
    }
  }
  function close(root, restore = true) {
    const index=stack.findIndex(entry=>entry.root===root);
    if(index<0)return;
    const top=active()?.root===root;
    const [{opener}]=stack.splice(index,1);
    applyInert();
    if(top&&restore){
      if(shown(opener))opener.focus({preventScroll:true});
      else if(active())focusFirst(active().root);
    }
  }
  function open(root, {label, cancel, initial, opener = document.activeElement} = {}) {
    if (!root || isGuard(root)) return;
    if (!canPresent()){close(root,false);root.remove();return;}
    if (active()?.root === root) { focusFirst(root, initial); return; }
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    if (label) root.setAttribute('aria-label', label);
    root.tabIndex = -1;
    stack.push({root, opener, cancel});
    applyInert();
    focusFirst(root, initial);
  }
  function focusFirst(root, initial) {
    const node = typeof initial === 'string' ? root.querySelector(initial) : initial;
    (shown(node) ? node : tabStops(root)[0] || root).focus({preventScroll:true});
  }
  document.addEventListener('letsfocus:writerlost',()=>{
    const roots=stack.splice(0).map(entry=>entry.root);
    applyInert();
    roots.forEach(root=>{if(!isGuard(root))root.remove();});
  });
  document.addEventListener('keydown', event => {
    if (!active() || !canPresent() || document.querySelector('dialog[open]')) return;
    const {root, cancel} = active();
    if (!shown(root)) { close(root); return; }
    if (event.key === 'Escape' && cancel) {
      event.preventDefault(); event.stopImmediatePropagation(); cancel(); return;
    }
    if (event.key !== 'Tab') return;
    const stops = tabStops(root), current = document.activeElement, index = stops.indexOf(current);
    if (!stops.length || (event.shiftKey ? index <= 0 : index < 0 || index === stops.length - 1)) {
      event.preventDefault(); event.stopImmediatePropagation();
      (stops[event.shiftKey ? stops.length - 1 : 0] || root).focus();
    }
  }, true);
  // Safety net for dynamic modal removal and hidden overlays.
  new MutationObserver(() => { if (active() && !shown(active().root)) close(active().root); }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  // Only the intentionally styled, div-backed static controls use this keyboard bridge.
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || !['Enter',' '].includes(event.key) || !event.target?.matches?.('#coffeeCup,#backToGoals,#backFromShop')) return;
    event.preventDefault(); event.target.click();
  });
  return {open,close,focusFirst};
})();
