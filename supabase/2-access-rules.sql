-- Step 2 of 2. Run only after step 1 AND after the app version that uses the share
-- functions is live, or existing share links stop opening.
--
-- Replaces every access rule on D.Ops tables with:
--   * you can read and change your own rows
--   * a reviewer can read only the items sent to them
--   * signed-out visitors can't read any table; share links go through step 1's functions
--
-- The old rules are saved first. undo-access-rules.sql puts them back.
-- It runs as one transaction: if anything fails, nothing changes. Safe to run again.

begin;

create schema if not exists dops_private;
revoke all on schema dops_private from public;
grant usage on schema dops_private to authenticated;

create temp table dops_tables on commit drop as
select t.name, to_regclass('public.' || t.name) as oid
from unnest(array[
  'profiles', 'notes', 'tasks', 'sprints', 'features', 'documents', 'gantt_projects',
  'gantt_data', 'phase_metadata', 'approvals', 'shared_links', 'pomodoro_sessions'
]) as t(name)
where to_regclass('public.' || t.name) is not null;

-- 1. Save what is there now ---------------------------------------------------------

create table if not exists dops_private.access_backup (
  restore_sql text primary key,
  saved_at timestamptz not null default now()
);

-- Row security switches and table permissions: only the first time, before we change them
insert into dops_private.access_backup (restore_sql)
select s.sql
from (
  select format('alter table public.%I %s row level security', t.name,
                case when c.relrowsecurity then 'enable' else 'disable' end) as sql
  from dops_tables t join pg_class c on c.oid = t.oid
  union all
  select format('grant %s on public.%I to %I', a.privilege_type, t.name, r.rolname)
  from dops_tables t
  join pg_class c on c.oid = t.oid
  cross join lateral aclexplode(c.relacl) a
  join pg_roles r on r.oid = a.grantee
  where r.rolname in ('anon', 'authenticated')
) s
where not exists (select 1 from dops_private.access_backup);

insert into dops_private.access_backup (restore_sql)
select format('create policy %I on public.%I as %s for %s to %s%s%s',
  p.policyname, p.tablename, p.permissive, p.cmd,
  (select string_agg(case when r = 'public' then 'public' else quote_ident(r) end, ', ') from unnest(p.roles) r),
  coalesce(' using (' || p.qual || ')', ''),
  coalesce(' with check (' || p.with_check || ')', ''))
from pg_policies p
join dops_tables t on t.name = p.tablename
where p.schemaname = 'public' and p.policyname not like 'dops\_%'
on conflict do nothing;

-- 2. Clear the old rules ------------------------------------------------------------

do $$
declare r record;
begin
  for r in
    select p.policyname, p.tablename from pg_policies p
    join dops_tables t on t.name = p.tablename where p.schemaname = 'public'
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;

  for r in select name from dops_tables loop
    execute format('alter table public.%I enable row level security', r.name);
    execute format('revoke all on public.%I from anon, authenticated, public', r.name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', r.name);
  end loop;
end
$$;

-- A reviewer may only mark an item as read. Being able to change target_id would let
-- them point the request at something that was never sent to them.
revoke update on public.approvals from authenticated;
grant update (status) on public.approvals to authenticated;

-- 3. Add the new rules --------------------------------------------------------------

-- True when p_owner sent this item to the signed-in reviewer. Checking the owner matters:
-- without it anyone could "send" themselves another person's item.
create or replace function dops_private.sent_to_me(p_type text, p_target text, p_owner uuid)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.approvals a
    where a.reviewer_id = (select auth.uid())
      and a.requester_id = p_owner
      and a.target_type = p_type
      and a.target_id::text = p_target
  )
$$;
revoke execute on function dops_private.sent_to_me(text, text, uuid) from public;
grant execute on function dops_private.sent_to_me(text, text, uuid) to authenticated;

-- Tables with a user_id column: the owner can do everything
do $$
declare t text;
begin
  for t in select name from dops_tables
    where name in ('notes', 'tasks', 'sprints', 'features', 'documents', 'gantt_projects', 'shared_links', 'pomodoro_sessions')
  loop
    execute format(
      'create policy dops_owner on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end
$$;

-- Tables that belong to a project: whoever owns the project
create policy dops_owner on public.gantt_data for all to authenticated
  using (exists (select 1 from public.gantt_projects p where p.id = project_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.gantt_projects p where p.id = project_id and p.user_id = (select auth.uid())));

do $$
begin
  if to_regclass('public.phase_metadata') is not null then
    create policy dops_owner on public.phase_metadata for all to authenticated
      using (exists (select 1 from public.gantt_projects p where p.id::text = project_id::text and p.user_id = (select auth.uid())))
      with check (exists (select 1 from public.gantt_projects p where p.id::text = project_id::text and p.user_id = (select auth.uid())));
  end if;
end
$$;

-- Items sent to a reviewer: read only
create policy dops_reviewer on public.notes for select to authenticated
  using (dops_private.sent_to_me('daily_update', id::text, user_id));
create policy dops_reviewer on public.sprints for select to authenticated
  using (dops_private.sent_to_me('sprint_plan', id::text, user_id));
create policy dops_reviewer on public.gantt_projects for select to authenticated
  using (dops_private.sent_to_me('project_gantt', id::text, user_id));
create policy dops_reviewer on public.gantt_data for select to authenticated
  using (exists (
    select 1 from public.gantt_projects p
    where p.id = project_id and dops_private.sent_to_me('project_gantt', p.id::text, p.user_id)));
-- A shared backlog is recorded against its owner's id
create policy dops_reviewer on public.features for select to authenticated
  using (dops_private.sent_to_me('product_backlog', user_id::text, user_id));

-- Review requests
create policy dops_read on public.approvals for select to authenticated
  using ((select auth.uid()) in (requester_id, reviewer_id));
create policy dops_send on public.approvals for insert to authenticated
  with check (requester_id = (select auth.uid()));
create policy dops_mark_read on public.approvals for update to authenticated
  using (reviewer_id = (select auth.uid())) with check (reviewer_id = (select auth.uid()));
create policy dops_withdraw on public.approvals for delete to authenticated
  using (requester_id = (select auth.uid()));

-- Profiles: your own, reviewers you could send work to, and people who sent you work.
-- There is no update rule, so nobody can change their role after signing up.
create policy dops_read on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or role = 'reviewer'
    or exists (select 1 from public.approvals a where a.requester_id = profiles.id and a.reviewer_id = (select auth.uid()))
  );
create policy dops_create on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role in ('executor', 'reviewer'));

-- 4. Report -------------------------------------------------------------------------

create temp table dops_report (table_name text, status text, rows_without_owner bigint);
do $$
declare
  r record;
  orphans bigint;
begin
  for r in
    select c.oid, c.relname, c.relkind, c.relrowsecurity,
           has_table_privilege('anon', c.oid, 'select') as anon_read,
           t.name is not null as ours,
           exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped) as has_owner
    from pg_class c
    left join dops_tables t on t.oid = c.oid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
  loop
    orphans := null;
    if r.ours and r.has_owner then
      execute format('select count(*) from public.%I where user_id is null', r.relname) into orphans;
    end if;
    insert into dops_report values (r.relname, case
      when r.ours then 'Locked by D.Ops rules'
      when not r.anon_read then 'Not handled here; closed to the public'
      when r.relkind in ('r', 'p') and r.relrowsecurity then 'Not handled here; check its own rules'
      else 'CHECK: anyone on the internet may be able to read this' end, orphans);
  end loop;
end
$$;

commit;

select * from dops_report order by status, table_name;
