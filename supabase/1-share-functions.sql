-- Step 1 of 2. Safe to run at any time: it only adds functions and changes no access.
--
-- Shared pages call these instead of reading tables. Each one takes the secret token
-- from the link and returns only what that link covers, so the tables themselves
-- no longer need to be readable by the public.

begin;

-- Daily notes behind a /share/<token> link. Returns null when the token is unknown.
create or replace function public.get_shared_notes(p_token text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'link', jsonb_build_object(
      'share_type', l.share_type,
      'date_range_start', l.date_range_start,
      'date_range_end', l.date_range_end,
      'custom_message', l.custom_message,
      'permission_level', coalesce(l.permission_level, 'read')
    ),
    'notes', coalesce((
      -- Named fields only, so columns added to notes later are not shared by accident
      select jsonb_agg(jsonb_build_object(
        'id', n.id,
        'date', n.date,
        'project', n.project,
        'summary', n.summary,
        'updates', n.updates,
        'blockers', n.blockers,
        'tomorrow', n.tomorrow,
        'tags', to_jsonb(n) -> 'tags'
      ) order by n.date desc)
      from public.notes n
      where n.user_id = l.user_id
        and n.date::text between l.date_range_start::text and l.date_range_end::text
    ), '[]'::jsonb)
  )
  from public.shared_links l
  where l.token = p_token
    and l.share_type in ('note', 'week', 'month')
$$;

-- Tick or untick one task through a link with write access. Nothing else can be changed.
create or replace function public.set_shared_task(p_token text, p_note_id text, p_task_id text, p_done boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.notes n
  set updates = (
        select jsonb_agg(
          case when t.item ->> 'id' = p_task_id
            then t.item || jsonb_build_object('done', coalesce(p_done, false))
            else t.item end
          order by t.position)
        from jsonb_array_elements(n.updates::jsonb) with ordinality as t(item, position)
      ),
      updated_at = now()
  from public.shared_links l
  where l.token = p_token
    and l.permission_level = 'write'
    and l.share_type in ('note', 'week', 'month')
    and n.id::text = p_note_id
    and n.user_id = l.user_id
    and n.date::text between l.date_range_start::text and l.date_range_end::text
    and exists (
      select 1 from jsonb_array_elements(n.updates::jsonb) as e(item)
      where e.item ->> 'id' = p_task_id
    );
  return found;
end
$$;

-- The document behind a /doc/<token> link. Returns null when the token is unknown.
create or replace function public.get_shared_document(p_token text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'permission_level', coalesce(l.permission_level, 'read'),
    'document', jsonb_build_object('title', d.title, 'content', d.content)
  )
  from public.shared_links l
  -- The owner check stops someone creating a link to a document that isn't theirs
  join public.documents d on d.id::text = l.document_id::text and d.user_id = l.user_id
  where l.token = p_token
    and l.share_type = 'document'
$$;

-- Save a document through a link with write access. The title and owner can't be changed.
create or replace function public.save_shared_document(p_token text, p_content text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.documents d
  set content = p_content, updated_at = now()
  from public.shared_links l
  where l.token = p_token
    and l.permission_level = 'write'
    and l.share_type = 'document'
    and d.id::text = l.document_id::text
    and d.user_id = l.user_id
    and p_content is not null;
  return found;
end
$$;

revoke execute on function
  public.get_shared_notes(text),
  public.set_shared_task(text, text, text, boolean),
  public.get_shared_document(text),
  public.save_shared_document(text, text)
from public;

grant execute on function
  public.get_shared_notes(text),
  public.set_shared_task(text, text, text, boolean),
  public.get_shared_document(text),
  public.save_shared_document(text, text)
to anon, authenticated;

commit;

-- Make the new functions visible to the app straight away
notify pgrst, 'reload schema';
