-- After undo, the original rules and permissions are back
do $$
begin
  assert (select count(*) from pg_policies where policyname like 'dops\_%') = 0, 'new rules remain';
  assert (select count(*) from pg_policies where tablename = 'notes') = 2, 'old rules missing';
  assert (select roles::text from pg_policies where policyname = 'Anyone can edit') = '{anon,authenticated}', 'roles changed';
  assert (select relrowsecurity from pg_class where oid = 'public.notes'::regclass), 'notes row security changed';
  assert not (select relrowsecurity from pg_class where oid = 'public.documents'::regclass), 'documents row security changed';
  assert has_table_privilege('anon', 'public.documents', 'select'), 'anon permission missing';
  assert has_table_privilege('authenticated', 'public.approvals', 'update'), 'approvals permission missing';
  raise notice 'ok undo';
end $$;
