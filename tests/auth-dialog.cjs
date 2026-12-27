const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let user={id:'owner-a',email:'a@example.test'}, mounts=0,unmounts=0,closed;
const listeners=new Set(),nodes=new Map();
function element(){const children=new Map();return {appended:[],append(...items){this.appended.push(...items);},textContent:'',setAttribute(){},focus(){},showModal(){},remove(){nodes.delete(this.id);},addEventListener(event,fn){if(event==='close')closed=fn;},querySelector(selector){if(!children.has(selector))children.set(selector,element());return children.get(selector);}};}
const c={document:{activeElement:element(),getElementById:id=>nodes.get(id),createElement:element,body:{append(el){nodes.set(el.id,el);}}},SupabaseModule:{getUser:()=>user,onAuthChange(fn){listeners.add(fn);return()=>listeners.delete(fn);}},CloudSaveModule:{mount(){mounts++;return()=>unmounts++;}}};
vm.createContext(c);vm.runInContext(fs.readFileSync('src/integrations/script-auth.js','utf8')+';globalThis.api=AuthModule;',c);
c.api.openAccount();assert.equal(mounts,1);
const dialog=nodes.get('accountDialog'),clearButton=dialog.appended[0],confirmation=dialog.appended[1];clearButton.onclick();assert.equal(confirmation.hidden,false);
for(const fn of listeners)fn(user);assert.equal(confirmation.hidden,false);assert.equal(mounts,1,'token refresh retains in-progress cloud confirmation');assert.equal(unmounts,0);
user={id:'owner-b',email:'b@example.test'};for(const fn of listeners)fn(user);assert.equal(confirmation.hidden,true,'account switch cancels deletion confirmation');assert.equal(mounts,2);assert.equal(unmounts,1,'account changes invalidate old cloud controls');
user=null;for(const fn of listeners)fn(user);assert.equal(unmounts,2);assert.equal(nodes.get('accountDialog').querySelector('.account-primary').textContent,'Continue with Google');
closed();assert.equal(listeners.size,0);
console.log('Account dialog: same-account refresh preserves controls; account switching and closing revoke old controls.');
