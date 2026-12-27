const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function fixture({fail=false,active=false,pending=false,blocked=false}={}){
 const local=new Map([['goals','private'],['letsfocus_cloud_recovery','private'],['letsfocus_timer_sync','private'],['letsfocus_drink_sync','private'],['other-app','keep']]);
 const session=new Map([['letsfocus_tour_step','2'],['other-app-session','keep']]);let signedOut=false,calls=0;
 const context={SupabaseModule:{getUser:()=>({id:'a'}),async signOut(){calls++;if(fail)throw Error('signout failed');signedOut=true;}},TimerModule:{hasActiveSession:()=>active,getPendingSession:()=>pending},localStorage:{removeItem(k){assert.ok(signedOut,'must sign out first');if(blocked)throw Error('blocked');local.delete(k);}},sessionStorage:{removeItem:k=>session.delete(k)}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('src/integrations/script-auth.js','utf8')+';globalThis.api=AuthModule;',context);
 return {api:context.api,local,session,get calls(){return calls;}};
}
(async()=>{
 let f=fixture();assert.equal(await f.api.clearOnSignOut(false),false);assert.equal(f.calls,0);assert.ok(f.local.has('goals'));
 f=fixture({fail:true});await assert.rejects(f.api.clearOnSignOut(true),/signout failed/);assert.ok(f.local.has('goals'));
 for(const option of [{active:true},{pending:true}]){f=fixture(option);await assert.rejects(f.api.clearOnSignOut(true),/Finish or end/);assert.equal(f.calls,0);assert.ok(f.local.has('goals'));}
 f=fixture();assert.equal(await f.api.clearOnSignOut(true),true);assert.deepEqual([...f.local],[['other-app','keep']]);assert.deepEqual([...f.session],[['other-app-session','keep']]);
 f=fixture({blocked:true});await assert.rejects(f.api.clearOnSignOut(true),/could not be fully cleared/);
 console.log('Account privacy: cancel, failed sign-out, active/saved session guard, owned-only deletion, and storage failure passed.');
})().catch(e=>{console.error(e);process.exit(1);});
