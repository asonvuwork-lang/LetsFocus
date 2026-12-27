const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const SHOP='letsfocus_shop',LEGACY='letsfocus_codes_redeemed';
function fixture(initialShop,legacy){
 const data=new Map();if(initialShop!==null)data.set(SHOP,JSON.stringify(initialShop));if(legacy!==null)data.set(LEGACY,legacy);
 let failMirror=false;
 const context=vm.createContext({TextEncoder,Date,console,showCustomAlert(){},localStorage:{
   getItem:key=>data.get(key)??null,setItem(key,value){if(key===LEGACY&&failMirror)throw Error('quota');data.set(key,String(value));},removeItem:key=>data.delete(key),
   get length(){return data.size;},key:i=>[...data.keys()][i]
 }});
 vm.runInContext(fs.readFileSync('src/cafe/script-shop.js','utf8').replace('return { init, awardBeans','return {redeemCodeResult,getRedeemedCodes, init, awardBeans')+';this.shop=ShopModule;',context);
 vm.runInContext(fs.readFileSync('src/core/script-cloud.js','utf8')+';this.cloud=CloudSaveModule;',context);
 return {data,shop:context.shop,cloud:context.cloud,failMirror:value=>failMirror=value,current:()=>JSON.parse(data.get(SHOP)??'null')};
}
const oldShop={owned_drinks:['birthday_cake'],code_drinks:['birthday_cake'],custom:'retained'};
const x=fixture(oldShop,'[" YouDeserveIt "]');
assert.deepEqual([...x.shop.getRedeemedCodes()],['youdeserveit']);
assert.deepEqual([...x.shop.shopSnapshotForBackup().redeemed_codes],['youdeserveit']);
assert.deepEqual(JSON.parse(x.cloud.capture().data[SHOP]).redeemed_codes,['youdeserveit']);
assert.equal(x.current().redeemed_codes,undefined,'capturing legacy snapshot does not write or mutate ownership');
x.cloud.importBackupText('{"goals":[]}');
assert.deepEqual(x.current(),oldShop,'partial unrelated import preserves raw shop and marker fallback');
assert.deepEqual([...x.shop.getRedeemedCodes()],['youdeserveit']);

// A backup from BEFORE redemption must allow the code, even if the old
// compatibility marker cannot be updated. Recovery copies retain the old state.
x.failMirror(true);
x.cloud.importBackupText('{"shop":{"owned_drinks":["espresso"]}}');
assert.deepEqual(x.current().redeemed_codes,[]);
assert.deepEqual([...x.shop.shopSnapshotForBackup().redeemed_codes],[]);
assert.deepEqual(JSON.parse(x.cloud.capture().data[SHOP]).redeemed_codes,[]);
assert.equal(x.data.get(LEGACY),'[" YouDeserveIt "]','mirror failure is deliberately simulated');
assert.equal(x.shop.redeemCodeResult('YouDeserveIt').ok,true);
assert.deepEqual([...x.shop.getOwned().drinks],['espresso','birthday_cake']);
assert.equal(x.shop.redeemCodeResult('YouDeserveIt').status,'redeemed');
x.cloud.recoverPrevious();
assert.deepEqual(x.current().owned_drinks,['birthday_cake']);
assert.equal(x.current().custom,'retained');
assert.deepEqual(x.current().redeemed_codes,['youdeserveit']);
assert.equal(x.shop.redeemCodeResult('YouDeserveIt').status,'redeemed');

// Complete former guest snapshots may store a null shop. Repair to a minimal
// explicit empty canonical marker rather than consulting a destination mirror.
const blank=fixture(null,null),target=blank.cloud.capture();
const post=fixture(oldShop,'["youdeserveit"]');post.failMirror(true);post.cloud.apply(target);
assert.deepEqual(post.current(),{redeemed_codes:[]});
assert.equal(post.shop.redeemCodeResult('YouDeserveIt').ok,true);
assert.equal(post.shop.redeemCodeResult('YouDeserveIt').status,'redeemed');

// Malformed legacy bytes are available in diagnostics and never trusted as a
// reason to reject the code from a valid explicitly restored collection.
const damaged=fixture({owned_drinks:['espresso']},'unreadable');
assert.equal(damaged.cloud.rawRecoveryArchive().current.legacyCodesRaw,'unreadable');
damaged.cloud.importBackupText('{"shop":{"owned_drinks":["espresso"]}}');
assert.equal(damaged.data.get(LEGACY),'unreadable');assert.deepEqual(damaged.current().redeemed_codes,[]);
assert(damaged.shop.redeemCodeResult('YouDeserveIt').ok);
console.log('Redemption backups: legacy capture, absent/empty canonical distinction, untouched partial restore, pre-redemption import, mirror failure and previous-copy recovery passed.');

const invalid=fixture(oldShop,'[]');
for(const key of ['code_drinks','redeemed_codes'])for(const value of [null,{},[3],'invalid']){
 const before=[...invalid.data];
 assert.throws(()=>invalid.cloud.importBackupText(JSON.stringify({shop:{[key]:value}})),/invalid/);
 assert.deepEqual([...invalid.data],before);
}
invalid.data.set(SHOP,JSON.stringify({code_drinks:{},owned_drinks:['espresso']}));
const damagedBefore=[...invalid.data];assert.equal(invalid.shop.redeemCodeResult('YouDeserveIt').status,'storage');assert.deepEqual([...invalid.data],damagedBefore);
console.log('Redemption validation: strict string lists and defensive malformed collection handling passed.');
