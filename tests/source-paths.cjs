const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

// A relative path must stay beneath the app's directory even when it is
// published at /LetsFocus/ rather than at the host's root. Exact-case checks
// catch paths that work on a case-insensitive filesystem but 404 on Pages.
const deployments = ['https://preview.invalid/', 'https://example.invalid/LetsFocus/'];
function checkLocal(baseFile, target) {
  if (/^(?:https?:|data:|blob:|#)/i.test(target)) return false;
  assert(!target.startsWith('/') && !target.includes('\\'), `non-portable URL: ${target}`);
  for (const deployment of deployments) {
    const base = new URL(deployment);
    const resolved = new URL(target, new URL(baseFile, base));
    assert.equal(resolved.origin, base.origin);
    assert(resolved.pathname.startsWith(base.pathname), `URL escaped the deployment: ${target}`);
    const relative = decodeURIComponent(resolved.pathname.slice(base.pathname.length));
    let location = root;
    for (const part of relative.split('/')) {
      assert(fs.readdirSync(location).includes(part), `missing or case-mismatched file: ${relative}`);
      location = path.join(location, part);
    }
    assert(fs.statSync(location).isFile(), relative);
  }
  return true;
}

function references(markup) {
  const scripts = [...markup.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  const styles = [...markup.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)].map(m => m[1]);
  return { scripts, styles };
}
const fileName = value => path.posix.basename(value.split('?')[0]);
const localEntry = (html, name) => {
  const {scripts,styles} = references(html);
  const local = [...scripts, ...styles].filter(target => checkLocal(name, target));
  return { scripts, styles, local };
};
const entry = localEntry(read('index.html'), 'index.html');
assert.equal(entry.scripts.length, 39);
assert.equal(entry.styles.length, 29);
// Global scripts still load in their established order. The three theme
// preference scripts must be before first paint; bootstrap remains last.
assert.deepEqual(entry.scripts.map(fileName), [
  'script-appearance.js','script-cafe-atmosphere.js','script-break-window.js',
  'script-accessibility.js','script-cloud.js','script-categories.js','script-goals.js',
  'script-session-completion.js','script-timer.js','script-music.js','script-stats.js',
  'script-cafe-journal.js','script-drink-recipes.js','script-latte-craft.js',
  'script-drink-craft-profiles.js','script-drink-rarity-effects.js','script-drink-craft.js',
  'gsap-3.13.0.min.js','script-gsap-craft.js','script-gsap-drink-craft.js','script-drink.js','script-xp.js','script-templates.js','script-tour.js','script-shop.js',
  'script-daily-orders.js','script-order-stats.js','script-workshop-renderer.js',
  'script-workshop.js','script-collection.js','script-shelf.js','script-timer-layout.js',
  'script-focus-mode.js','script-session-menu.js','script-main-controls.js',
  'script-leaderboard.js','script-tab-guard.js','script-completion-journal.js','script-main.js'
]);
assert(entry.local.every(target => target.startsWith('src/')||target==='vendor/gsap-3.13.0.min.js'), 'entry source stays organized');
assert(entry.scripts.every(target => !target.startsWith('src/integrations/')), 'guest app must not load deferred integrations');

const studio = localEntry(read('latte-studio.html'), 'latte-studio.html');
assert.deepEqual(studio.scripts.map(fileName), ['script-latte-craft.js','gsap-3.13.0.min.js','script-gsap-craft.js','latte-studio.js']);
assert.deepEqual(studio.styles.map(fileName), ['latte-studio.css']);

// Build the actual dynamic pop-out HTML. Its initial about:blank document
// inherits the opener's base URL; it does not inherit script-timer.js's folder.
const timer = read('src/focus/script-timer.js').replace(
  'return { init, showTimerPage',
  'return { buildPopOutHTML, init, showTimerPage');
const context = vm.createContext({});
vm.runInContext(timer, context);
const popup = vm.runInContext(
  'TimerModule.buildPopOutHTML({}, {running:false,remaining:150,total:300,h:0,m:2,s:30,drinkPct:25}, null)',
  context);
const pop = localEntry(popup, 'index.html');
assert.deepEqual(pop.scripts.map(fileName), [
  'script-appearance.js','script-cafe-atmosphere.js','script-workshop-renderer.js','script-workshop.js',
  'script-drink-recipes.js','script-latte-craft.js','script-drink-craft-profiles.js',
  'script-drink-rarity-effects.js','script-drink-craft.js','script-timer.js','script-timer-popout.js'
]);
assert.deepEqual(pop.styles.map(fileName), ['styles-appearance.css','styles-cafe-atmosphere.css']);

// CSS image URLs are relative to their stylesheet, not index.html. Include
// image-set fallbacks as well as the preferred WebP and prep-station assets.
const sourceFolders = fs.readdirSync(path.join(root, 'src'), {withFileTypes:true})
  .filter(entry=>entry.isDirectory()).map(entry=>entry.name);
let cssAssets = 0;
for (const folder of sourceFolders) {
  for (const name of fs.readdirSync(path.join(root,'src',folder))) {
    if (!name.endsWith('.css')) continue;
    const file = `src/${folder}/${name}`;
    for (const match of read(file).matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/g)) {
      if (checkLocal(file, match[1] || match[2] || match[3])) cssAssets++;
    }
  }
}
assert(cssAssets >= 20, 'all scenic and fallback asset references are covered');

// The review gallery is generated by drinks.cjs, so validate its embedded
// markup rather than depending on a previously generated, ignored HTML file.
const generated = references(read('tests/drinks.cjs'));
assert.deepEqual(generated.scripts.map(fileName), ['script-drink-recipes.js','script-drink.js']);
for (const target of generated.scripts) checkLocal('tests/review.html', target);
for (const name of fs.readdirSync(root)) {
  assert(!/\.(?:js|css)$/.test(name), `source file at root: ${name}`);
}
console.log(`Source paths: main (${entry.local.length} local files), studio, generated pop-out and gallery, ${cssAssets} CSS asset references, root and /LetsFocus/ hosting verified.`);
