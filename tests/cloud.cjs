const vm=require('node:vm'),fs=require('node:fs'),a=require('node:assert/strict');const values=new Map();let failKey=null, failFrom=null, writes=0;
const storage={getItem:k=>values.get(k)??null,setItem(k,v){writes++;if(failFrom!==null&&writes>=failFrom)throw Error('persistent quota');if(k===failKey){failKey=null;throw Error('quota');}values.set(k,v);},removeItem:k=>values.delete(k)};
const c={localStorage:storage,TextEncoder};vm.createContext(c);vm.runInContext(fs.readFileSync('src/core/script-cloud.js','utf8')+';globalThis.cloud=CloudSaveModule;',c);const api=c.cloud;
values.set('goals','[{"text":"original"}]');values.set('letsfocus-auth','secret not to upload');const original=api.capture();a.equal(Object.hasOwn(original.data,'letsfocus-auth'),false);a.equal(Object.keys(original.data).length,9);
const changed=JSON.parse(JSON.stringify(original));changed.data.goals='[{"text":"new"}]';api.apply(changed);a.equal(storage.getItem('goals'),changed.data.goals);a.equal(JSON.parse(storage.getItem('letsfocus_cloud_recovery')).data.goals,original.data.goals);
api.apply(original);changed.data.letsfocus_xp='{}';failKey='letsfocus_xp';a.throws(()=>api.apply(changed),/retained/);a.equal(storage.getItem('goals'),original.data.goals);
const bad=JSON.parse(JSON.stringify(original));bad.data['letsfocus-auth']='"token"';a.throws(()=>api.validate(bad),/unsupported/);delete bad.data['letsfocus-auth'];bad.data.goals='{}';a.throws(()=>api.validate(bad),/invalid/);bad.data.goals='[';a.throws(()=>api.validate(bad));delete bad.data.goals;a.throws(()=>api.validate(bad),/incomplete/);
a.throws(()=>api.validate({version:2,data:{}}),/unsupported/);console.log('Cloud data tests passed: allowlist, token exclusion, complete snapshots, recovery, rollback and invalid payload rejection.');
// Invalid nested structures must fail before any local key is changed.
function rejectValue(key,value){const snapshot=api.capture(),before=[...values],payload=JSON.parse(JSON.stringify(snapshot));payload.data[key]=JSON.stringify(value);a.throws(()=>api.apply(payload));a.deepEqual([...values],before);a.equal(storage.getItem('goals'),snapshot.data.goals);}
rejectValue('goals',[null]);rejectValue('goals',[{text:'valid',subgoals:{}}]);rejectValue('goals',[{text:{}}]);
rejectValue('letsfocus_categories_v2',[42]);rejectValue('letsfocus_xp',{xpLog:[null]});rejectValue('letsfocus_xp',{unlockedAchievements:{}});rejectValue('letsfocus_xp',{totalXP:{}});
rejectValue('letsfocus_shop',{owned_drinks:{}});rejectValue('letsfocus_stats',{daily:{today:'oops'}});rejectValue('letsfocus_volumes',{rain:101});
rejectValue('letsfocus_session_notes',[{text:42}]);
rejectValue('goals',JSON.parse('[{"text":"unsafe","__proto__":{"polluted":true}}]'));
let deep={};for(let i=0;i<30;i++)deep={next:deep};rejectValue('letsfocus_stats',deep);
a.throws(()=>api.importBackupText('x'.repeat(1500001)),/large/);
a.throws(()=>api.importBackupText('{"goals":[],"constructor":{}}'),/invalid/);
a.throws(()=>api.importBackupText('{"unrelated":true}'),/no supported/);
// Legacy partial backups replace only their known fields, keeping newer data.
values.set('letsfocus_beans','140');api.importBackupText(JSON.stringify({goals:[{text:'legacy',subgoals:[{text:'nested',completed:false}]}],exportedAt:'2025-01-01'}));
a.equal(JSON.parse(storage.getItem('goals'))[0].text,'legacy');a.equal(storage.getItem('letsfocus_beans'),'140');
a.equal(JSON.parse(storage.getItem('letsfocus_cloud_recovery')).data.goals,original.data.goals);
const beforeQuota=[...values];failKey='letsfocus_restore_pending_v1';a.throws(()=>api.importBackupText('{"goals":[]}'),/quota/);a.deepEqual([...values],beforeQuota,'failed pre-restore copy must leave all live keys untouched');
const previousCopy=storage.getItem('letsfocus_cloud_recovery');failKey='letsfocus_cloud_recovery';a.throws(()=>api.importBackupText('{"goals":[]}'),/retained/);a.deepEqual([...values],beforeQuota,'promotion failure rolls back live data and preserves earlier recovery');a.equal(storage.getItem('letsfocus_cloud_recovery'),previousCopy);
console.log('Cloud/import security: nested shape, prototype keys, depth/size limits, legacy partial backup compatibility and pre-write recovery failure passed.');

const recoveryBefore=api.capture();writes=0;failFrom=3;
const persistentChange=JSON.parse(JSON.stringify(recoveryBefore));persistentChange.data.goals='[{"text":"partial"}]';
a.throws(()=>api.apply(persistentChange),/Recovery data is saved/,'repeated storage failures must not claim rollback succeeded');
a.equal(storage.getItem('letsfocus_cloud_recovery'),previousCopy,'earlier snapshot is not overwritten on failed restore');
a.equal(JSON.parse(storage.getItem('letsfocus_restore_pending_v1')).data.goals,recoveryBefore.data.goals);a.equal(api.requiresRecovery(),true);
const pendingCopy=storage.getItem('letsfocus_restore_pending_v1');failFrom=null;api.recoverPrevious();a.equal(storage.getItem('goals'),recoveryBefore.data.goals);
a.equal(storage.getItem('letsfocus_cloud_recovery'),pendingCopy,'pending snapshot preserved byte-for-byte after recovery');a.equal(storage.getItem('letsfocus_recovery_archive'),previousCopy);a.equal(api.requiresRecovery(),false);
console.log('Repeated storage failure: recovery retained, truthful failure message, and later recovery succeeds.');

const missingCategoryName=JSON.parse(JSON.stringify(original));missingCategoryName.data.letsfocus_categories_v2='[{"name":null}]';a.throws(()=>api.validate(missingCategoryName),/invalid/);

const legacyVolume=JSON.parse(JSON.stringify(api.capture()));legacyVolume.data.letsfocus_volumes=JSON.stringify({rain:'35',fire:70});a.doesNotThrow(()=>api.validate(legacyVolume));
rejectValue('letsfocus_volumes',{rain:'loud'});rejectValue('letsfocus_volumes',{rain:''});rejectValue('letsfocus_volumes',{rain:'101'});
console.log('Legacy numeric-string volumes accepted; nonnumeric, empty and out-of-range volumes rejected.');

// Workshop recipes travel with shop data in local and private cloud backups.
const recipe={id:'recipe_backup',name:'Rose café',cup:'glass',base:'coffee',flavor:'rose',cream:'whipped',topping:'petals',favorite:true,createdAt:1234};
const workshop={version:1,recipes:[recipe],selectedRecipeId:recipe.id};
api.importBackupText(JSON.stringify({shop:{owned_drinks:['espresso'],workshop},shelf:[],beans:140,notes:[]}));
a.equal(JSON.parse(storage.getItem('letsfocus_shop')).workshop.recipes[0].name,recipe.name);
const workshopCloud=api.capture();storage.setItem('letsfocus_shop','{}');api.apply(workshopCloud);
a.equal(JSON.parse(storage.getItem('letsfocus_shop')).workshop.recipes[0].favorite,true);
rejectValue('letsfocus_shop',{workshop:{...workshop,recipes:[{...recipe,cup:'<script>'}]}});
rejectValue('letsfocus_shop',{workshop:{...workshop,recipes:[{...recipe,name:'x'.repeat(41)}]}});
rejectValue('letsfocus_shop',{workshop:{...workshop,recipes:[recipe,recipe]}});
rejectValue('letsfocus_shop',{workshop:{...workshop,selectedRecipeId:'missing'}});
rejectValue('letsfocus_shop',{workshop:{...workshop,recipes:Array.from({length:41},(_,i)=>({...recipe,id:'recipe_'+i}))}});
const workshopBefore=storage.getItem('letsfocus_shop');api.importBackupText(JSON.stringify({goals:[]}));a.equal(storage.getItem('letsfocus_shop'),workshopBefore,'legacy backup preserves recipes');
console.log('Workshop backups: local/cloud round trip, favorites, malformed recipes, limits and legacy preservation passed.');

// Custom styling is copied without losing old recipes or finished drink snapshots.
const styledRecipe={...recipe,color:'#aBc123',accentColor:'#FfEEDD',effect:'shimmer',motion:'lively'};
const finishedCup={drinkKey:'signature:'+recipe.id,sessionSeconds:1500,customRecipe:styledRecipe};
api.importBackupText(JSON.stringify({shop:{workshop:{...workshop,recipes:[styledRecipe]}},shelf:[finishedCup,{drinkKey:'espresso'}, {customRecipe:recipe}]}));
const styledCloud=api.capture();storage.setItem('letsfocus_shop','{}');storage.setItem('letsfocus_shelf','[]');api.apply(styledCloud);
a.deepEqual(JSON.parse(storage.getItem('letsfocus_shop')).workshop.recipes[0],styledRecipe);
a.deepEqual(JSON.parse(storage.getItem('letsfocus_shelf'))[0],finishedCup);
a.deepEqual(JSON.parse(storage.getItem('letsfocus_shelf'))[2].customRecipe,recipe,'legacy snapshot remains unchanged');
for(const fields of [{color:null,accentColor:null},{effect:'marble',motion:'gentle'},{effect:'bubbles',motion:'off'},{effect:'still'}]){
  const payload=api.capture();payload.data.letsfocus_shop=JSON.stringify({workshop:{...workshop,recipes:[{...recipe,...fields}]}});a.doesNotThrow(()=>api.validate(payload));
}
for(const fields of [{color:'url(https://example.com)'},{color:'#fff'},{color:'#11223344'},{color:'#112233\n'},{accentColor:'" onload="alert(1)'},{accentColor:[]},{effect:'<animate>'},{effect:null},{motion:'fast'},{motion:null}]){
  rejectValue('letsfocus_shop',{workshop:{...workshop,recipes:[{...recipe,...fields}]}});
  rejectValue('letsfocus_shelf',[{...finishedCup,customRecipe:{...recipe,...fields}}]);
}
console.log('Workshop colors/effects: exact round trip, legacy snapshots, nullable colors, enum allowlists and hostile shop/shelf values passed.');


// A corrupted live key must not prevent a valid backup from restoring it.
// The original unreadable bytes and useful prior snapshot stay available.
const priorRecovery=storage.getItem('letsfocus_cloud_recovery');
values.set('goals','not-json');
a.deepEqual([...api.invalidKeys()],['goals']);a.throws(()=>api.capture());
const corruptedBefore=[...values];
a.throws(()=>api.importBackupText('{"beans":50}'),/does not replace all damaged/);
a.deepEqual([...values],corruptedBefore);
api.importBackupText('{"goals":[{"text":"Recovered from a file"}]}');
a.equal(JSON.parse(storage.getItem('goals'))[0].text,'Recovered from a file');
a.equal(JSON.parse(storage.getItem('letsfocus_invalid_recovery')).data.goals,'not-json');
a.equal(storage.getItem('letsfocus_cloud_recovery'),priorRecovery,'prior good snapshot was not overwritten by damaged data');
a.equal(api.invalidKeys().length,0);
a.equal(JSON.parse(api.rawRecoveryArchive().recovery.letsfocus_invalid_recovery).data.goals,'not-json');
values.set('goals','broken again');
const savedCopy=storage.getItem('letsfocus_cloud_recovery');
failKey='goals';a.throws(()=>api.recoverPrevious(),/retained/);
a.equal(storage.getItem('goals'),'broken again');a.equal(storage.getItem('letsfocus_cloud_recovery'),savedCopy);
api.recoverPrevious();a.equal(storage.getItem('goals'),JSON.parse(savedCopy).data.goals);a.equal(storage.getItem('letsfocus_cloud_recovery'),savedCopy);
a.equal(api.hasRecoveryCopy(),true);
console.log('Guest recovery: invalid live JSON repaired, incomplete backup rejected, raw damage quarantined, prior copy unchanged on failure and success.');

// Legacy beans and new wallet balance coexist; stale mirrors must not invalidate
// backups or silently replace the canonical balance during round trips.
values.set('letsfocus_shop',JSON.stringify({owned_drinks:['espresso'],bean_balance:470,custom:'preserve'}));
values.set('letsfocus_beans','500');
a.equal(api.capture().data.letsfocus_beans,'470');
api.importBackupText('{"beans":125}');
a.equal(JSON.parse(storage.getItem('letsfocus_shop')).bean_balance,125);
a.equal(storage.getItem('letsfocus_beans'),'125');
api.importBackupText('{"shop":{"owned_drinks":["espresso"]}}');
a.equal(JSON.parse(storage.getItem('letsfocus_shop')).bean_balance,undefined);
a.equal(storage.getItem('letsfocus_beans'),'125');
api.importBackupText('{"shop":{"owned_drinks":["espresso"],"bean_balance":999},"beans":210}');
a.equal(JSON.parse(storage.getItem('letsfocus_shop')).bean_balance,210);
a.equal(storage.getItem('letsfocus_beans'),'210');
rejectValue('letsfocus_shop',{bean_balance:-1});rejectValue('letsfocus_shop',{bean_balance:null});rejectValue('letsfocus_shop',{bean_balance:'210'});
console.log('Wallet backups: canonical balance, stale legacy mirror, legacy partial backups and explicit beans import remain compatible.');

// Regression: malformed prior data + failed persistent rollback can leave
// syntactically valid but mixed live values. The durable raw marker must gate reboot.
function interruptedFixture(){
  const raw=new Map([['goals','not-json'],['letsfocus_stats','{"totalSeconds":100}']]);
  let armed=false,blocked=false;
  const storage={
    getItem:key=>raw.get(key)??null,
    setItem(key,value){
      if(armed&&key==='letsfocus_stats')blocked=true;
      if(blocked)throw Error('persistent quota');
      raw.set(key,String(value));
    },
    removeItem:key=>raw.delete(key),
    get length(){return raw.size;},key:i=>[...raw.keys()][i]
  };
  function reboot(){const ctx={localStorage:storage,TextEncoder};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/core/script-cloud.js','utf8')+';this.api=CloudSaveModule;',ctx);return ctx.api;}
  return {raw,reboot,arm(){armed=true;},unblock(){armed=blocked=false;}};
}
const interrupted=interruptedFixture();let repair=interrupted.reboot();
const chosenBackup='{"goals":[{"text":"new goal"}],"stats":{"totalSeconds":200}}';
interrupted.arm();a.throws(()=>repair.importBackupText(chosenBackup),/Recovery data is saved/);
a.equal(JSON.parse(interrupted.raw.get('goals'))[0].text,'new goal');
a.equal(JSON.parse(interrupted.raw.get('letsfocus_stats')).totalSeconds,100);
const marker=JSON.parse(interrupted.raw.get('letsfocus_restore_pending_v1'));
a.equal(marker.rawRecovery,true);a(marker.repairKeys.includes('goals'));a(marker.repairKeys.includes('letsfocus_stats'));
a.equal(JSON.parse(interrupted.raw.get(marker.quarantineKey)).data.goals,'not-json');
repair=interrupted.reboot();a.equal(repair.invalidKeys().length,0,'partial live values can all parse');a.equal(repair.requiresRecovery(),true,'reboot remains recovery-only');a.equal(repair.hasRecoveryCopy(),false,'invalid pending marker is not a valid previous backup');
a.equal(JSON.parse(repair.rawRecoveryArchive().recovery[marker.quarantineKey]).data.goals,'not-json');
interrupted.unblock();
a.throws(()=>repair.importBackupText('{"goals":[{"text":"new goal"}]}'),/all data affected/);
a.equal(repair.requiresRecovery(),true);
repair.importBackupText(chosenBackup);
a.equal(JSON.parse(interrupted.raw.get('letsfocus_stats')).totalSeconds,200);
a.equal(repair.requiresRecovery(),false);a.equal(repair.hasRecoveryCopy(),false,'mixed data was not promoted as a good copy');
a.equal(JSON.parse(interrupted.raw.get(marker.quarantineKey)).data.goals,'not-json');

// The same failure while recovering a prior valid copy keeps that copy intact.
const direct=interruptedFixture();let directApi=direct.reboot();
direct.raw.set('goals','[{"text":"good old goal"}]');const good=JSON.stringify(directApi.capture());direct.raw.set('letsfocus_cloud_recovery',good);
direct.raw.set('goals','not-json');direct.raw.set('letsfocus_stats','{"totalSeconds":300}');
direct.arm();a.throws(()=>directApi.recoverPrevious(),/Recovery data is saved/);
directApi=direct.reboot();a.equal(directApi.requiresRecovery(),true);a.equal(directApi.hasRecoveryCopy(),true);a.equal(direct.raw.get('letsfocus_cloud_recovery'),good);
direct.unblock();directApi.recoverPrevious();a.equal(directApi.requiresRecovery(),false);a.equal(direct.raw.get('letsfocus_cloud_recovery'),good);a.equal(JSON.parse(direct.raw.get('goals'))[0].text,'good old goal');a.equal(JSON.parse(direct.raw.get('letsfocus_stats')).totalSeconds,100);
console.log('Interrupted corrupt restore: persistent rollback failure gates reboot, raw bytes stay available, incomplete retry rejected, successful repair clears gate and prior recovery survives.');

// Legacy one-time redemption markers travel inside the portable shop object.
values.set('letsfocus_codes_redeemed','[" MASTERbrew ","YouDeserveIt"]');
values.set('letsfocus_shop','{"owned_drinks":["espresso"]}');
const portable=api.capture();
a.deepEqual(JSON.parse(portable.data.letsfocus_shop).redeemed_codes,['masterbrew','youdeserveit']);
a.equal(values.get('letsfocus_codes_redeemed'),'[" MASTERbrew ","YouDeserveIt"]','legacy storage is not modified by export');
values.delete('letsfocus_codes_redeemed');api.apply(portable);
a.deepEqual(JSON.parse(storage.getItem('letsfocus_shop')).redeemed_codes,['masterbrew','youdeserveit']);
values.set('letsfocus_codes_redeemed','["stale"]');
a.deepEqual(JSON.parse(api.capture().data.letsfocus_shop).redeemed_codes,['masterbrew','youdeserveit'],'canonical marker is authoritative when present');
rejectValue('letsfocus_shop',{code_drinks:{invalid:true}});
console.log('Portable redemption markers: normalized legacy/canonical merge, round trip and malformed code-drink validation passed.');
