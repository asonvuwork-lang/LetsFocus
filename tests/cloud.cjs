const vm=require('node:vm'),fs=require('node:fs'),a=require('node:assert/strict');const values=new Map();let failKey=null, failFrom=null, writes=0;
const storage={getItem:k=>values.get(k)??null,setItem(k,v){writes++;if(failFrom!==null&&writes>=failFrom)throw Error('persistent quota');if(k===failKey){failKey=null;throw Error('quota');}values.set(k,v);},removeItem:k=>values.delete(k)};
const c={localStorage:storage,TextEncoder};vm.createContext(c);vm.runInContext(fs.readFileSync('script-cloud.js','utf8')+';globalThis.cloud=CloudSaveModule;',c);const api=c.cloud;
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
const beforeQuota=[...values];failKey='letsfocus_cloud_recovery';a.throws(()=>api.importBackupText('{"goals":[]}'),/quota/);a.deepEqual([...values],beforeQuota,'failed recovery write must leave all live keys untouched');
console.log('Cloud/import security: nested shape, prototype keys, depth/size limits, legacy partial backup compatibility and pre-write recovery failure passed.');

const recoveryBefore=api.capture();writes=0;failFrom=3;
const persistentChange=JSON.parse(JSON.stringify(recoveryBefore));persistentChange.data.goals='[{"text":"partial"}]';
a.throws(()=>api.apply(persistentChange),/recovery copy/,'repeated storage failures must not claim rollback succeeded');
a.equal(JSON.parse(storage.getItem('letsfocus_cloud_recovery')).data.goals,recoveryBefore.data.goals);
failFrom=null;api.apply(JSON.parse(storage.getItem('letsfocus_cloud_recovery')));a.equal(storage.getItem('goals'),recoveryBefore.data.goals);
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
