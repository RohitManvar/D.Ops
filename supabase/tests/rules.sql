-- Checks what each kind of visitor can and can't do once both steps have run.
create temp table people as select * from (values
  ('a', 'aaaaaaaa-0000-0000-0000-000000000000'), ('b', 'bbbbbbbb-0000-0000-0000-000000000000'),
  ('c', 'cccccccc-0000-0000-0000-000000000000')) v(who, id);

-- Runs one statement as a visitor and compares the result: a value, rows changed, or 'denied'
create function pg_temp.check_as(who text, what text, stmt text, expected text) returns void language plpgsql as $$
declare got text; n bigint;
begin
  perform set_config('request.jwt.claim.sub', coalesce((select id from people p where p.who = check_as.who), ''), true);
  execute 'set local role ' || case when who = 'anon' then 'anon' else 'authenticated' end;
  begin
    if stmt ilike 'select%' then execute stmt into got;
    else execute stmt; get diagnostics n = row_count; got := n::text; end if;
  exception when insufficient_privilege then got := 'denied';
  end;
  reset role;
  if got is distinct from expected then
    raise exception 'FAILED [%] %: expected %, got %', who, what, expected, got;
  end if;
  raise notice 'ok [%] %', who, what;
end $$;

begin;
select pg_temp.check_as(v.who, v.what, v.stmt, v.expected) from (values
  -- Signed out: no table is readable
  ('anon', 'read links', 'select count(*) from shared_links', 'denied'),
  ('anon', 'read notes', 'select count(*) from notes', 'denied'),
  ('anon', 'read documents', 'select count(*) from documents', 'denied'),
  ('anon', 'read profiles', 'select count(*) from profiles', 'denied'),
  ('anon', 'edit notes', 'update notes set summary = ''x''', 'denied'),

  -- Share links
  ('anon', 'note link shows its month only', 'select jsonb_array_length(get_shared_notes(''month-read'') -> ''notes'')', '1'),
  ('anon', 'note link hides other fields', 'select (get_shared_notes(''month-read'') -> ''notes'' -> 0) ? ''whatsapp_message''', 'false'),
  ('anon', 'note link hides the owner', 'select get_shared_notes(''month-read'')::text like ''%aaaaaaaa-0000%''', 'false'),
  ('anon', 'wrong token', 'select get_shared_notes(''nope'')::text', null),
  ('anon', 'document token can''t open notes', 'select get_shared_notes(''doc-read'')::text', null),
  ('anon', 'read link can''t tick', 'select set_shared_task(''month-read'', ''a0000000-0000-0000-0000-000000000001'', ''t1'', true)', 'false'),
  ('anon', 'write link ticks', 'select set_shared_task(''month-write'', ''a0000000-0000-0000-0000-000000000001'', ''t1'', true)', 'true'),
  ('anon', 'only that task changed', 'select get_shared_notes(''month-read'') -> ''notes'' -> 0 ->> ''updates''', '[{"id": "t1", "done": true, "text": "one"}, {"id": "t2", "done": true, "text": "two"}]'),
  ('anon', 'write link can''t reach other months', 'select set_shared_task(''month-write'', ''a0000000-0000-0000-0000-000000000002'', ''t1'', true)', 'false'),
  ('anon', 'write link can''t reach other people', 'select set_shared_task(''month-write'', ''b0000000-0000-0000-0000-000000000001'', ''t1'', true)', 'false'),
  ('anon', 'document link opens', 'select get_shared_document(''doc-read'') -> ''document'' ->> ''title''', 'A doc'),
  ('anon', 'link to someone else''s document', 'select get_shared_document(''doc-stolen'')::text', null),
  ('anon', 'read link can''t save', 'select save_shared_document(''doc-read'', ''x'')', 'false'),
  ('anon', 'can''t save someone else''s document', 'select save_shared_document(''doc-stolen'', ''x'')', 'false'),
  ('anon', 'write link saves', 'select save_shared_document(''doc-write'', ''new'')', 'true'),
  ('anon', 'saved text is there', 'select get_shared_document(''doc-read'') -> ''document'' ->> ''content''', 'new'),
  ('b', 'links work when signed in too', 'select get_shared_document(''doc-read'') -> ''document'' ->> ''title''', 'A doc'),

  -- Owner
  ('a', 'sees own notes', 'select count(*) from notes', '2'),
  ('a', 'sees own projects and plans', 'select (select count(*) from gantt_projects) + (select count(*) from gantt_data)', '4'),
  ('a', 'sees own links', 'select count(*) from shared_links', '5'),
  ('a', 'edits own note', 'update notes set summary = ''new'' where id = ''a0000000-0000-0000-0000-000000000001''', '1'),
  ('a', 'edits own plan', 'update gantt_data set tasks_json = ''[1]''', '2'),
  ('a', 'saves phase details', 'insert into phase_metadata values (''P'', ''a1000000-0000-0000-0000-000000000001'', true, '''') on conflict (phase_name, project_id) do update set is_starred = true', '1'),
  ('a', 'can''t give a note away', 'update notes set user_id = ''bbbbbbbb-0000-0000-0000-000000000000''', 'denied'),
  ('a', 'finds reviewers but not other people', 'select string_agg(email, '','' order by email) from profiles', 'a@example.com,c@example.com'),
  ('a', 'can''t change own role', 'update profiles set role = ''reviewer''', '0'),

  ('a', 'signing in again leaves the profile alone', 'insert into profiles (id, email, role) values (''aaaaaaaa-0000-0000-0000-000000000000'', ''a@example.com'', ''executor'') on conflict (id) do nothing', '0'),
  ('a', 'can''t create a profile for someone else', 'insert into profiles (id, role) values (''dddddddd-0000-0000-0000-000000000000'', ''executor'')', 'denied'),

  -- Another account
  ('b', 'sees only own notes', 'select string_agg(summary, '','') from notes', 'b note'),
  ('b', 'sees no links', 'select count(*) from shared_links', '0'),
  ('b', 'can''t edit others'' documents', 'update documents set content = ''x'' where title = ''A doc''', '0'),
  ('b', 'can''t delete others'' sprints', 'delete from sprints', '0'),
  ('b', 'can''t write as someone else', 'insert into notes (user_id) values (''aaaaaaaa-0000-0000-0000-000000000000'')', 'denied'),
  ('b', 'can''t add to others'' projects', 'insert into gantt_data (project_id) values (''a1000000-0000-0000-0000-000000000001'')', 'denied'),
  ('b', 'can''t fake a request from someone', 'insert into approvals (requester_id, reviewer_id) values (''aaaaaaaa-0000-0000-0000-000000000000'', ''bbbbbbbb-0000-0000-0000-000000000000'')', 'denied'),
  ('b', 'sends themselves A''s note', 'insert into approvals (requester_id, reviewer_id, target_type, target_id) values (''bbbbbbbb-0000-0000-0000-000000000000'', ''bbbbbbbb-0000-0000-0000-000000000000'', ''daily_update'', ''a0000000-0000-0000-0000-000000000002'')', '1'),
  ('b', '...and still can''t read it', 'select count(*) from notes', '1'),

  -- Reviewer
  ('c', 'reads only the note sent', 'select string_agg(id::text, '','') from notes', 'a0000000-0000-0000-0000-000000000001'),
  ('c', 'reads only the sprint sent', 'select string_agg(goal, '','') from sprints', 'sent'),
  ('c', 'reads only the project sent', 'select string_agg(name, '','') from gantt_projects', 'A sent'),
  ('c', 'reads only that project''s plan', 'select count(*) from gantt_data', '1'),
  ('c', 'reads the backlog sent', 'select string_agg(title, '','') from features', 'feature'),
  ('c', 'sees who sent it', 'select count(*) from profiles where role = ''executor''', '1'),
  ('c', 'can''t edit the note', 'update notes set summary = ''x''', '0'),
  ('c', 'can''t edit the plan', 'update gantt_data set tasks_json = ''[]''', '0'),
  ('c', 'marks requests as read', 'update approvals set status = ''Read''', '4'),
  ('c', 'can''t point a request elsewhere', 'update approvals set target_id = ''a0000000-0000-0000-0000-000000000002''', 'denied')
) as v(who, what, stmt, expected);
rollback;
