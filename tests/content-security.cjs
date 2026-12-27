const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const policy=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
const directives=new Map(policy.split(';').map(x=>x.trim().split(/\s+/)).filter(x=>x[0]).map(([key,...value])=>[key,value]));
assert(directives.get('script-src').includes("'self'"));
for(const forbidden of ["'unsafe-inline'","'unsafe-eval'",'*','https:','data:','blob:'])assert(!directives.get('script-src').includes(forbidden));
assert.deepEqual(directives.get('script-src-attr'),["'none'"]);
assert.deepEqual(directives.get('object-src'),["'none'"]);
assert.deepEqual(directives.get('base-uri'),["'none'"]);
assert(html.indexOf('Content-Security-Policy')<html.indexOf('<script'));
for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){assert(/src=/.test(match[1]));assert(!match[2].trim());if(/https:\/\//.test(match[1]))assert(/integrity="sha384-/.test(match[1]));}
assert(!/<[^>]+\son\w+=/i.test(html));
assert(!/onclick=/.test(fs.readFileSync('src/progress/script-xp.js','utf8')));
new (require('node:vm').Script)(fs.readFileSync('src/focus/script-timer-popout.js','utf8'));
console.log('Content policy: restricted scripts, no inline event handlers, integrity pin, and external popup controller passed.');

assert(!/supabase|script-auth\.js/i.test(html),'guest entry point must not load retired account SDK or permit its endpoint');
assert(html.includes('src/core/script-cloud.js'),'guest backup validation must remain available');
assert(html.includes('id="localDataBtn"')&&!html.includes('id="accountBtn"'));
assert(html.includes('id="recoverBrowserBtn"'));
assert(!/AuthModule\.init\(/.test(fs.readFileSync('src/core/script-main.js','utf8')));
console.log('Guest release: account SDK and remote endpoint excluded; local backup and recovery controls retained.');
