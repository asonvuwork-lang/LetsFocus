// A single main editing tab prevents stale browser snapshots from replacing newer work.
// The pop-out timer loads its own controller, not this module.
const TabGuardModule = (() => {
  const LOCK = 'letsfocus-main-writer-v1', LEASE = 'letsfocus_writer_lease_v1';
  const TTL = 70000, HEARTBEAT = 10000, SETTLE = 100;
  const passiveKeys = new Set(['letsfocus_timer_cmd', 'letsfocus_volumes', 'letsfocus_appearance_v1', 'letsfocus_cafe_atmosphere_v1', 'letsfocus_cafe_clarity_v1', 'letsfocus_cafe_solid_colour_v1', 'letsfocus_cafe_photo_style_v1', 'letsfocus_cafe_sketch_colour_v1', 'letsfocus_cafe_photo_revision_v1', 'letsfocus_break_window_v1', 'letsfocus_goal_view_v1']);
  const legacyKeys = new Set(['goals', 'categories', 'timerData']);
  let state = 'idle', mode = null, token, releaseLock, heartbeat, onReady, panel;

  function lease() {
    const raw = localStorage.getItem(LEASE);
    try { return JSON.parse(raw); } catch (_) { return null; }
  }
  function ownLease() { return lease()?.owner === token; }
  function writeLease() {
    localStorage.setItem(LEASE, JSON.stringify({ owner: token, expires: Date.now() + TTL }));
  }

  function showPanel(title, message, waiting = false) {
    // Close any remaining native overlays once ownership is lost. Their normal
    // close handlers must not be able to cover the reload guard.
    if (!waiting) {
      for (const other of document.querySelectorAll?.('dialog[open]') || []) {
        if (other === panel || other.id === 'writerGuardDialog') continue;
        other.close?.(); other.remove?.();
      }
    }
    if (!panel) {
      panel = document.createElement('dialog');
      panel.id = 'writerGuardDialog';
      panel.className = 'main-action-dialog';
      panel.setAttribute('aria-labelledby', 'writerGuardTitle');
      panel.setAttribute('aria-describedby', 'writerGuardMessage');
      panel.setAttribute('aria-modal', 'true');
      const heading = document.createElement('h2'); heading.id = 'writerGuardTitle';
      const description = document.createElement('p'); description.id = 'writerGuardMessage';
      const reload = document.createElement('button');
      reload.id = 'writerGuardReload'; reload.type = 'button'; reload.textContent = 'Reload LetsFocus';
      reload.onclick = () => location.reload();
      panel.append(heading, description, reload);
      panel.addEventListener('cancel', event => event.preventDefault());
      document.body.append(panel);
      if (typeof panel.showModal === 'function') panel.showModal();
      else {
        // Older contexts without the native dialog still block the app's controls.
        panel.setAttribute('open', '');
        panel.style.cssText = 'position:fixed;inset:0;margin:auto;z-index:2147483647;max-width:90vw;height:max-content;box-shadow:0 0 0 100vmax #28160ab8';
      }
    }
    panel.inert = false;
    panel.querySelector('#writerGuardTitle').textContent = title;
    panel.querySelector('#writerGuardMessage').textContent = message;
    const reload = panel.querySelector('#writerGuardReload');
    reload.hidden = waiting;
    if (!waiting) reload.focus();
  }

  function dismissPanel() {
    if (!panel) return;
    if (panel.open && typeof panel.close === 'function') panel.close();
    panel.remove(); panel = null;
  }

  function release() {
    clearInterval(heartbeat);
    heartbeat = null;
    if (releaseLock) { const done = releaseLock; releaseLock = null; done(); }
    if (mode === 'lease') {
      try { if (ownLease()) localStorage.removeItem(LEASE); } catch (_) {}
    }
    mode = null;
  }

  function block(message = 'Another tab changed your study data. Reload before editing again. Unsaved changes in this tab were not committed.') {
    const wasOwner = state === 'owner';
    if (state === 'departed') return;
    state = 'blocked';
    if (wasOwner) document.dispatchEvent(new Event('letsfocus:writerlost'));
    release();
    showPanel('Your café is paused', message);
  }

  function busy() {
    block('LetsFocus is already open in another main tab. Close that tab, then reload here. Your saved study data has not been changed by this tab.');
  }

  function canWrite() {
    if (state !== 'owner') return false;
    if (mode === 'lease') {
      try {
        const current = lease();
        if (current?.owner !== token) { block(); return false; }
        // A background tab may have missed heartbeat ticks. Renew only its own
        // unchanged lease; another owner is never replaced by a resumed tab.
        if (current.expires <= Date.now()) writeLease();
      } catch (_) {
        block('Browser storage could not be checked. Reload before making more changes.');
        return false;
      }
    }
    return true;
  }

  function depart() {
    if (state === 'departed') return;
    state = 'departed';
    release();
  }

  function becomeOwner(kind) {
    mode = kind; state = 'owner';
    try {
      dismissPanel();
      onReady();
    } catch (error) {
      block('LetsFocus could not finish opening safely. Reload to try again.');
      console.error(error);
    } finally {
      // Register after app startup so pagehide recovery and pending goal-undo
      // handlers can finish while this tab still owns the lock.
      window.addEventListener('pagehide', depart, { once: true });
    }
  }

  function fallback() {
    if (state !== 'waiting') return;
    // Web Locks may be unavailable (older browsers or an insecure origin).
    // A short settling interval and a renewable lease reject stale editors.
    // This fallback is advisory: localStorage has no atomic compare-and-swap.
    try {
      const active = lease();
      if (active?.owner && Number.isFinite(active.expires) && active.expires > Date.now()) { busy(); return; }
      token = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
      mode = 'lease';
      writeLease();
      setTimeout(() => {
        if (state !== 'waiting') return;
        try {
          if (!ownLease()) { busy(); return; }
          heartbeat = setInterval(() => {
            if (!canWrite()) return;
            try { writeLease(); }
            catch (_) { block('Browser storage could not be checked. Reload before making more changes.'); }
          }, HEARTBEAT);
          becomeOwner('lease');
        } catch (_) { block('Safe editing could not start. Check browser storage and reload.'); }
      }, SETTLE);
    } catch (_) {
      block('This browser could not coordinate safe editing. Enable site storage and reload.');
    }
  }

  function storageChanged(event) {
    if (event.storageArea && event.storageArea !== localStorage) return;
    if (state !== 'owner') return;
    if (event.key === LEASE) {
      if (mode === 'lease') canWrite();
      return;
    }
    if (passiveKeys.has(event.key)) return;
    // App-owned keys from an older/unsupported concurrent tab are also a
    // conflict even when our own Web Lock is held.
    if (event.key === null || legacyKeys.has(event.key) || event.key?.startsWith('letsfocus_')) block();
  }

  function guardInteraction(event) {
    if (state === 'owner' && canWrite()) return;
    if (panel?.contains(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function start(callback) {
    if (state !== 'idle') return;
    state = 'waiting'; onReady = callback;
    ['click', 'keydown', 'change', 'submit', 'pointerdown'].forEach(event =>
      document.addEventListener(event, guardInteraction, true));
    window.addEventListener('storage', storageChanged);
    window.addEventListener('pagehide', () => { if (state !== 'owner') depart(); }, { once: true });
    // Back-forward cache can revive old module state after another tab acquired
    // the lock. Never reuse the previous in-memory goals on such a resume.
    window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    showPanel('Preparing your café', 'Checking that your study data is safe to edit.', true);
    if (!globalThis.navigator?.locks?.request) { fallback(); return; }
    try {
      Promise.resolve(navigator.locks.request(LOCK, { mode: 'exclusive', ifAvailable: true }, lock => {
        if (state !== 'waiting') return;
        if (!lock) { busy(); return; }
        const hold = new Promise(resolve => { releaseLock = resolve; });
        becomeOwner('web-lock');
        return hold;
      })).catch(() => {
        if (state === 'waiting') fallback();
        else if (state === 'owner') block('Editing access was lost. Reload before making changes.');
      });
    } catch (_) { fallback(); }
  }

  return { start, canWrite, block, state: () => state, mode: () => mode };
})();
