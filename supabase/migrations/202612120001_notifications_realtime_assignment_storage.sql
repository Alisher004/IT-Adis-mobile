-- Make notification changes available to signed-in clients through Realtime.
do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication is missing';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;

-- Teachers may read an uploaded assignment file only when they teach its course.
drop policy if exists "submission_owner_read" on storage.objects;
drop policy if exists "submission_owner_teacher_read" on storage.objects;
create policy "submission_owner_teacher_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'assignment-submissions'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
    or exists (
      select 1
      from public.assignments a
      where a.id::text = (storage.foldername(name))[2]
        and public.is_course_teacher(a.course_id)
    )
  )
);
