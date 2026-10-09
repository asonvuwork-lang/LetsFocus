-- Reduce excess privileges only. No records or ownership policies are changed.
-- Signed-in CRUD remains protected by each legacy table's auth.uid() policy.
begin;
revoke all on table public.bill_positions, public.categories, public.goals,
  public.session_notes, public.stats, public.xp from anon, public;
revoke truncate, references, trigger on table public.bill_positions, public.categories,
  public.goals, public.session_notes, public.stats, public.xp from authenticated;
-- PostgreSQL 17+ adds MAINTAIN, which is also unnecessary for browser clients.
do $$ begin
  if current_setting('server_version_num')::integer >= 170000 then
    execute 'revoke maintain on table public.bill_positions, public.categories, public.goals, public.session_notes, public.stats, public.xp from authenticated';
  end if;
end $$;
commit;
