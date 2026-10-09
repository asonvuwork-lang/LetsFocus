-- Run as project owner in SQL editor. Random synthetic identities only.
-- Everything, including fixtures and timestamp adjustments, is rolled back.
begin;
select set_config('letsfocus.audit_a',gen_random_uuid()::text,true),
       set_config('letsfocus.audit_b',gen_random_uuid()::text,true);
insert into auth.users(id) values(current_setting('letsfocus.audit_a')::uuid),(current_setting('letsfocus.audit_b')::uuid);
select set_config('letsfocus.audit_payload',jsonb_build_object('version',1,'data',jsonb_build_object(
 'goals','[]','letsfocus_categories_v2','[]','letsfocus_stats','{}','letsfocus_xp','{}',
 'letsfocus_volumes','{}','letsfocus_shelf','[]','letsfocus_shop','{}','letsfocus_beans','0','letsfocus_session_notes',null))::text,true);
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('letsfocus.audit_a'),true);
do $$
declare p jsonb:=current_setting('letsfocus.audit_payload')::jsonb; result_revision bigint; blocked boolean;
begin
  select revision into result_revision from public.save_private_cloud(0,p);
  if result_revision<>1 or (select count(*) from public.cloud_saves)<>1 then raise exception 'FAIL owner create/read'; end if;
  blocked:=false;
  begin perform public.save_private_cloud(1,p); exception when raise_exception then blocked:=sqlerrm='Please wait five seconds between cloud saves'; end;
  if not blocked then raise exception 'FAIL rapid write was not rate limited'; end if;
  blocked:=false;
  begin update public.cloud_saves set revision=999; exception when insufficient_privilege then blocked:=true; end;
  if not blocked then raise exception 'FAIL direct write permitted'; end if;
  -- Each malformed envelope must fail before reaching the rate-limit check.
  begin perform public.save_private_cloud(1,p-'version'); raise exception 'FAIL missing version'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{version}','"1"')); raise exception 'FAIL version string'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,p||'{"extra":true}'::jsonb); raise exception 'FAIL envelope extra'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data}',(p->'data')-'goals')); raise exception 'FAIL missing snapshot field'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data}',((p->'data')-'goals')||'{"token":"[]"}'::jsonb)); raise exception 'FAIL unknown snapshot field'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data,goals}','[]')); raise exception 'FAIL unencoded array'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data,goals}','"{"')); raise exception 'FAIL invalid inner JSON'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data,goals}','"{}"')); raise exception 'FAIL wrong inner type'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,jsonb_set(p,'{data,letsfocus_beans}','"-1"')); raise exception 'FAIL negative beans'; exception when invalid_parameter_value then null; end;
  begin perform public.save_private_cloud(1,p||jsonb_build_object('padding',repeat('x',2000001))); raise exception 'FAIL oversized payload'; exception when invalid_parameter_value then null; end;
end $$;
-- Age only the synthetic owner's save, rather than sleeping or altering real data.
reset role;
update public.cloud_saves set updated_at=clock_timestamp()-interval '6 seconds' where user_id=current_setting('letsfocus.audit_a')::uuid;
set local role authenticated;
do $$
declare p jsonb:=current_setting('letsfocus.audit_payload')::jsonb; r bigint; blocked boolean:=false;
begin
  begin perform public.save_private_cloud(0,p); exception when raise_exception then blocked:=sqlerrm='Cloud save changed. Refresh before saving.'; end;
  if not blocked then raise exception 'FAIL stale revision accepted'; end if;
  select revision into r from public.save_private_cloud(1,p);
  if r<>2 then raise exception 'FAIL next revision'; end if;
end $$;
select set_config('request.jwt.claim.sub',current_setting('letsfocus.audit_b'),true);
do $$
declare p jsonb:=current_setting('letsfocus.audit_payload')::jsonb; r bigint;
begin
  if exists(select 1 from public.cloud_saves) then raise exception 'FAIL foreign row visible'; end if;
  select revision into r from public.save_private_cloud(0,p);
  if r<>1 or (select count(*) from public.cloud_saves)<>1 then raise exception 'FAIL separate account write'; end if;
end $$;
reset role;
do $$
begin
 if has_table_privilege('anon','public.cloud_saves','SELECT') or has_function_privilege('anon','public.save_private_cloud(bigint,jsonb)','EXECUTE') then raise exception 'FAIL anonymous grants'; end if;
 if (select count(*) from public.cloud_saves where user_id in(current_setting('letsfocus.audit_a')::uuid,current_setting('letsfocus.audit_b')::uuid))<>2 then raise exception 'FAIL fixture ownership'; end if;
end $$;
rollback;
select 'PASS: owner isolation, anonymous/direct-write denial, snapshot validation, stale revisions and five-second write limit; all fixtures rolled back' as result;
