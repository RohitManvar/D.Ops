-- A stand-in for a Supabase project: roles, auth.uid(), wide-open tables and sample rows.
create role anon nologin;
create role authenticated nologin;
create schema auth;
grant usage on schema auth, public to anon, authenticated;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated;

create table profiles (id uuid primary key, email text, role text, full_name text);
create table gantt_projects (id uuid primary key default gen_random_uuid(), user_id uuid, name text);
create table gantt_data (id uuid primary key default gen_random_uuid(), project_id uuid, user_id uuid, tasks_json jsonb);
create table phase_metadata (phase_name text, project_id uuid, is_starred boolean, note text, unique (phase_name, project_id));
create table notes (id uuid primary key default gen_random_uuid(), user_id uuid, date date, project text, summary text,
  updates jsonb, blockers text, tomorrow text, whatsapp_message text, tags text[], updated_at timestamptz);
create table sprints (id uuid primary key default gen_random_uuid(), user_id uuid, project_id uuid, goal text, status text);
create table tasks (id uuid primary key default gen_random_uuid(), user_id uuid, title text);
create table features (id uuid primary key default gen_random_uuid(), user_id uuid, title text);
create table documents (id uuid primary key default gen_random_uuid(), user_id uuid, title text, content text, updated_at timestamptz);
create table approvals (id uuid primary key default gen_random_uuid(), requester_id uuid, reviewer_id uuid,
  target_type text, target_id uuid, status text default 'Pending', feedback text);
create table shared_links (id uuid primary key default gen_random_uuid(), token text unique, user_id uuid, share_type text,
  document_id uuid, date_range_start date, date_range_end date, custom_message text, permission_level text);
create table unrelated (id int);

alter table notes enable row level security;
create policy "Anyone can read notes" on notes for select using (true);
create policy "Anyone can edit" on notes for update to anon, authenticated using (true) with check (true);

-- a = owner, b = another owner, c = reviewer
insert into profiles values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@example.com', 'executor'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@example.com', 'executor'),
  ('cccccccc-0000-0000-0000-000000000000', 'c@example.com', 'reviewer');
insert into notes (id, user_id, date, summary, updates, whatsapp_message) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', '2026-03-10', 'shared day', '[{"id":"t1","text":"one","done":false},{"id":"t2","text":"two","done":true}]', 'private message'),
  ('a0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', '2026-04-01', 'other month', '[{"id":"t1","text":"x","done":false}]', null),
  ('b0000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', '2026-03-10', 'b note', '[]', null);
insert into gantt_projects values
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'A sent'),
  ('a1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'A private');
insert into gantt_data (project_id, user_id, tasks_json) select id, user_id, '[]' from gantt_projects;
insert into sprints (id, user_id, goal) values
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'sent'),
  ('a2000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', 'private');
insert into tasks (user_id, title) values ('aaaaaaaa-0000-0000-0000-000000000000', 'task');
insert into features (user_id, title) values ('aaaaaaaa-0000-0000-0000-000000000000', 'feature'), ('bbbbbbbb-0000-0000-0000-000000000000', 'b feature');
insert into documents (id, user_id, title, content) values
  ('a3000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'A doc', '<p>hi</p>'),
  ('b3000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'B doc', '<p>secret</p>');
insert into shared_links (token, user_id, share_type, document_id, date_range_start, date_range_end, permission_level) values
  ('month-read', 'aaaaaaaa-0000-0000-0000-000000000000', 'month', null, '2026-03-01', '2026-03-31', 'read'),
  ('month-write', 'aaaaaaaa-0000-0000-0000-000000000000', 'month', null, '2026-03-01', '2026-03-31', 'write'),
  -- Document links carry a date range that must never expose notes
  ('doc-read', 'aaaaaaaa-0000-0000-0000-000000000000', 'document', 'a3000000-0000-0000-0000-000000000001', '2026-03-10', '2026-03-10', 'read'),
  ('doc-write', 'aaaaaaaa-0000-0000-0000-000000000000', 'document', 'a3000000-0000-0000-0000-000000000001', '2026-03-10', '2026-03-10', 'write'),
  ('doc-stolen', 'aaaaaaaa-0000-0000-0000-000000000000', 'document', 'b3000000-0000-0000-0000-000000000001', '2026-03-10', '2026-03-10', 'write');
insert into approvals (requester_id, reviewer_id, target_type, target_id) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000000', 'daily_update', 'a0000000-0000-0000-0000-000000000001'),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000000', 'sprint_plan', 'a2000000-0000-0000-0000-000000000001'),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000000', 'project_gantt', 'a1000000-0000-0000-0000-000000000001'),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000000', 'product_backlog', 'aaaaaaaa-0000-0000-0000-000000000000');
