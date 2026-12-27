const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html');
const css = read('src/ui/styles-responsive-layout.css');

// The fix must load after the old component rules; the old toolbar sizing
// contains !important and component CSS can otherwise undo phone fixes.
const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
const fix = sheets.findIndex(s=>s.startsWith('src/ui/styles-responsive-layout.css?v='));
assert(fix>0);
for (const name of ['src/ui/styles-main.css','src/ui/styles-responsive.css','src/ui/styles-appearance.css','src/focus/styles-session-menu.css','src/cafe/styles-drink-craft.css']) { const component=sheets.findIndex(s=>s.split('?')[0]===name); assert(component>=0 && component<fix, name); }
assert(sheets.slice(fix+1).every(s=>s.startsWith('src/ui/styles-tour.css?v=')));
assert(html.includes('src/goals/script-goals.js?v=quick-focus-copy-1'));
assert(html.includes('width=device-width, initial-scale=1.0'));

// Goals uses generated wrappers for each dropdown; test the actual wrapper
// creation rather than depending on classes that only appear in mock HTML.
const wrapperNodes = [];
const parent = {insertBefore(wrapper, button) { assert.equal(button.parentNode, this);wrapperNodes.push(wrapper); }};
const doc = {createElement() { return {children:[],style:{},appendChild(child){this.children.push(child); child.parentNode=this;}} }};
const context = vm.createContext({document:doc,console});
let source=read('src/goals/script-goals.js');
source=source.replace('  function closeAllDropdowns(except) {','  globalThis.auditWrapDropdown = wrapDropdown;\n  function closeAllDropdowns(except) {');
vm.runInContext(source,context);
for (const id of ['sortDropdown','pickCategoryDropdown','filterCategoryDropdown']) {
  const button={parentNode:parent}, popup={id}, wrapperCount=wrapperNodes.length;
  context.auditWrapDropdown(button,popup);
  assert.equal(wrapperNodes.length,wrapperCount+1);
  assert.equal(wrapperNodes.at(-1).className,'goal-toolbar-menu');
  assert.deepEqual(wrapperNodes.at(-1).children,[button,popup]);
}

// Guard the unclipped in-flow menu contract across every toolbar popup.
assert.match(css, /\.controls-center > :is\(\.goal-toolbar-menu,\.goal-settings-wrap,\.goal-deadline-toolbar-wrap\)\s*\{[^}]*display:contents!important/);
const menus=css.match(/\.controls-center :is\(\.sort-dropdown,\.pick-category-dropdown,\.filter-category-dropdown,\.goal-settings-dropdown\)\s*\{([^}]+)\}/)[1];
assert.match(menus,/position:static/);
assert.match(menus,/flex:1 0 100%/);
assert.match(menus,/max-width:100%/);
assert.match(menus,/overflow:auto/);
assert.match(css,/\.floating-deadline-picker\s*\{[^}]*position:static[^}]*transform:none[^}]*min-width:0/);

// Mobile reflow must explicitly override the legacy fixed paddings and
// miniature toolbar buttons. Using just overflow-wrap once left a subgoal's
// text at zero width; keeping the nested card and input flexible matters.
assert.match(css,/@media\(max-width:420px\)\s*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(css,/\.goal-input-wrap\s*\{[^}]*flex:1 1 calc\(100% - 54px\)[^}]*min-width:0/);
assert.match(css,/\.subgoals-container\s*\{[^}]*margin-left:10px[^}]*padding-left:8px/);
assert.match(css,/\.subgoal-item\s*\{[^}]*flex-wrap:wrap/);
assert.match(css,/\.subgoal-item \.goal-text\s*\{[^}]*flex:1 1 60px[^}]*min-width:0/);
assert.match(css,/#addGoalBtn,#goalSettingsBtn\)\s*\{[^}]*min-width:44px/);
assert.match(css,/\.col-info-panel\s*\{[^}]*max-height:78dvh/);
assert.match(css,/#earlyShiftModal > div,\s*#appearanceDatePicker > div\s*\{[^}]*max-height:calc\(100dvh - 40px\)[^}]*overflow-y:auto/);
assert.match(css,/#timerPage:not\(\.session-calm\) \.timer-layout-toolbar \.panel-visibility-options\s*\{[^}]*position:static[^}]*width:100%/);
console.log('Responsive goal-toolbar wrapper, late cascade, narrow navigation, compact subgoal hierarchy and viewport sheets passed. Real viewport geometry is checked separately in browser.');
