-- Additive: no existing tables or study records are modified.
begin;
create table public.cloud_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 2000000),
  updated_at timestamptz not null default now()
);
alter table public.cloud_saves enable row level security;
revoke all on public.cloud_saves from anon, authenticated;
grant select on public.cloud_saves to authenticated;
create policy cloud_save_owner_read on public.cloud_saves for select to authenticated using ((select auth.uid()) = user_id);
-- Updates only through the checked function; callers cannot choose another owner.
create function public.save_private_cloud(expected_revision bigint, new_payload jsonb)
returns table(revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); saved_revision bigint; saved_at timestamptz;
begin
  if owner_id is null then raise exception 'Authentication required'; end if;
  if expected_revision is null or expected_revision < 0 then raise exception 'Invalid revision'; end if;
  if new_payload is null or jsonb_typeof(new_payload) <> 'object' or new_payload->>'version' is distinct from '1' or jsonb_typeof(new_payload->'data') is distinct from 'object' or octet_length(new_payload::text) > 2000000 then raise exception 'Invalid save'; end if;
  if expected_revision = 0 then
    insert into public.cloud_saves(user_id,payload) values(owner_id,new_payload)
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
