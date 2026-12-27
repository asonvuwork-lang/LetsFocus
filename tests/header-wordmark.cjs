const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html');
const main=read('src/core/script-main.js');
const css=read('src/ui/styles-accessibility.css');

// Brand is present once in semantic HTML from first paint, even offline or
// with script/remote fonts unavailable. Runtime must never replace it with
// an external canvas whose intrinsic width/height can vary with zoom.
assert.match(html,/<header>\s*<div id="welcome-container"><span>LetsFocus<\/span><\/div>/);
assert.equal((html.match(/id="welcome-container"/g)||[]).length,1);
assert.doesNotMatch(html,/vara@|SatisfySL\.json|id="welcome-art"/i);
assert.doesNotMatch(main,/\bVara\b|initHandwriting|welcome-art|visually-hidden-brand/);
assert.match(html,/script-src 'self'; script-src-attr 'none';/);
assert.match(html,/connect-src 'self';/);
assert.match(html,/src\/ui\/styles-accessibility\.css\?v=focus-contrast-1/);
assert.match(html,/src\/core\/script-main\.js\?v=acceptance-1/);

// Header wordmark and actions remain in flow. Higher-specificity :root
// selectors beat the older width/min-width rules at every breakpoint.
const box=css.match(/:root #mainPage > header > #welcome-container\s*\{([^}]+)\}/)[1];
const text=css.match(/:root #mainPage > header > #welcome-container > span\s*\{([^}]+)\}/)[1];
const actions=css.match(/:root #mainPage > header > \.header-actions\s*\{([^}]+)\}/)[1];
for(const property of ['flex:0 0 auto','width:max-content','min-width:0','max-width:100%','height:auto']) assert(box.includes(property),property);
for(const property of ['white-space:nowrap','overflow:hidden','text-overflow:ellipsis','overflow-wrap:normal','max-width:100%']) assert(text.includes(property),property);
assert.match(actions,/min-width:0/);
assert.match(actions,/max-width:100%/);
assert.match(actions,/flex-wrap:wrap/);
for(const rule of [box,text,actions]) assert.doesNotMatch(rule,/position\s*:\s*absolute|transform\s*:/);
console.log('Header wordmark: static accessible full text, no handwriting dependency, safe one-line sizing and wrapping header actions, cache keys and CSP verified.');
