-- Read-only inventory. Run as the project owner; contains no study records or credentials.
-- Review every permissive policy together: PostgreSQL combines them with OR.
select jsonb_build_object(
 'tables_and_views', (select jsonb_agg(jsonb_build_object(
   'schema',n.nspname,'name',c.relname,'kind',c.relkind,
   'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
   'anon_select',has_table_privilege('anon',c.oid,'SELECT'),
   'anon_insert',has_table_privilege('anon',c.oid,'INSERT'),
   'anon_update',has_table_privilege('anon',c.oid,'UPDATE'),
   'anon_delete',has_table_privilege('anon',c.oid,'DELETE'),
   'authenticated_select',has_table_privilege('authenticated',c.oid,'SELECT'),
   'authenticated_insert',has_table_privilege('authenticated',c.oid,'INSERT'),
   'authenticated_update',has_table_privilege('authenticated',c.oid,'UPDATE'),
   'authenticated_delete',has_table_privilege('authenticated',c.oid,'DELETE')))
   from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname in ('public','storage') and c.relkind in ('r','p','v','m')),
 'policies',(select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')),
 'public_functions',(select jsonb_agg(jsonb_build_object(
   'signature',p.oid::regprocedure::text,'security_definer',p.prosecdef,'config',p.proconfig,
   'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),
   'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
   'definition',case when p.prosecdef then pg_get_functiondef(p.oid) else null end))
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.prokind='f'
   and not exists(select 1 from pg_depend d where d.objid=p.oid and d.classid='pg_proc'::regclass and d.deptype='e')),
 'default_grants',(select jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'schema',n.nspname,'kind',d.defaclobjtype,'acl',d.defaclacl)) from pg_default_acl d left join pg_namespace n on n.oid=d.defaclnamespace),
 'buckets',(select jsonb_agg(jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types)) from storage.buckets),
 'publications',(select jsonb_agg(to_jsonb(p)) from pg_publication_tables p)
) as audit;
