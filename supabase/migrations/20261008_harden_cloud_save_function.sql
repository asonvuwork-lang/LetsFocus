-- Preserve existing rows, signature, owner-only RLS, and callers' grants.
begin;
create or replace function public.save_private_cloud(expected_revision bigint, new_payload jsonb)
returns table(revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  saved_revision bigint; saved_at timestamptz; previous_save timestamptz;
  item record; parsed jsonb; expected_type text;
  allowed_keys constant text[] := array['goals','letsfocus_categories_v2','letsfocus_stats','letsfocus_xp','letsfocus_volumes','letsfocus_shelf','letsfocus_shop','letsfocus_beans','letsfocus_session_notes'];
begin
  if owner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if expected_revision is null or expected_revision < 0 then raise exception 'Invalid revision' using errcode='22023'; end if;
  if new_payload is null or jsonb_typeof(new_payload) <> 'object'
     or new_payload->'version' is distinct from '1'::jsonb
     or jsonb_typeof(new_payload->'data') is distinct from 'object'
     or octet_length(new_payload::text) > 2000000 then
    raise exception 'Invalid save' using errcode='22023';
  end if;
  if (select count(*) from jsonb_object_keys(new_payload)) <> 2
     or (select count(*) from jsonb_object_keys(new_payload->'data')) <> cardinality(allowed_keys)
     or not (new_payload->'data' ?& allowed_keys) then
    raise exception 'Invalid save fields' using errcode='22023';
  end if;
  for item in select key,value from jsonb_each(new_payload->'data') loop
    if item.value = 'null'::jsonb then continue; end if;
    if jsonb_typeof(item.value) <> 'string' then raise exception 'Invalid save value' using errcode='22023'; end if;
    begin
      parsed := (item.value #>> '{}')::jsonb;
    exception when invalid_text_representation then
      raise exception 'Invalid save JSON' using errcode='22023';
    end;
    expected_type := case
      when item.key in ('goals','letsfocus_categories_v2','letsfocus_shelf','letsfocus_session_notes') then 'array'
      when item.key = 'letsfocus_beans' then 'number'
      else 'object' end;
    if jsonb_typeof(parsed) is distinct from expected_type then
      raise exception 'Invalid save data type' using errcode='22023';
    end if;
    if item.key = 'letsfocus_beans' and (parsed::text)::numeric < 0 then
      raise exception 'Invalid bean balance' using errcode='22023';
    end if;
  end loop;
  -- Serializes first inserts as well as updates for the same authenticated owner.
  -- A hash collision only makes unrelated owners wait; it cannot grant access.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner_id::text,0));
  select c.updated_at into previous_save from public.cloud_saves c where c.user_id=owner_id;
  if previous_save is not null and clock_timestamp() < previous_save + interval '5 seconds' then
    raise exception 'Please wait five seconds between cloud saves' using errcode='P0001';
  end if;
  if expected_revision = 0 then
    insert into public.cloud_saves(user_id,payload,updated_at) values(owner_id,new_payload,clock_timestamp())
    on conflict (user_id) do nothing returning cloud_saves.revision,cloud_saves.updated_at into saved_revision,saved_at;
  else
    update public.cloud_saves set payload=new_payload,revision=cloud_saves.revision+1,updated_at=clock_timestamp()
    where user_id=owner_id and cloud_saves.revision=expected_revision
    returning cloud_saves.revision,cloud_saves.updated_at into saved_revision,saved_at;
  end if;
  if saved_revision is null then raise exception 'Cloud save changed. Refresh before saving.'; end if;
  return query select saved_revision,saved_at;
end;
$$;
revoke all on function public.save_private_cloud(bigint,jsonb) from public, anon;
grant execute on function public.save_private_cloud(bigint,jsonb) to authenticated;
commit;
