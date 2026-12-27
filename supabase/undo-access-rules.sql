-- Puts back the access rules that 2-access-rules.sql replaced.
-- Only for emergencies: it also brings back whatever public access existed before.

begin;

do $$
declare r record;
begin
  if not exists (select 1 from dops_private.access_backup) then
    raise exception 'No saved rules found, so nothing was changed';
  end if;

  for r in select policyname, tablename from pg_policies
    where schemaname = 'public' and policyname like 'dops\_%'
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;

  for r in select restore_sql from dops_private.access_backup loop
    execute r.restore_sql;
  end loop;

  truncate dops_private.access_backup;
end
$$;

commit;
