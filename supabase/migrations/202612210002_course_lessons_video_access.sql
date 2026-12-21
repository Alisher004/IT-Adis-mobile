alter table public.lessons
  add column if not exists youtube_url text;

update public.lessons
set youtube_url = video_url
where youtube_url is null
  and video_url ~* '^https?://(www\.)?(youtube\.com|youtu\.be)/';

create index if not exists idx_lessons_course_order
  on public.lessons(course_id, sort_order, created_at, id);

drop policy if exists "lessons_read" on public.lessons;
drop policy if exists "lessons_catalog_read" on public.lessons;
drop policy if exists "lessons_payment_access" on public.lessons;
drop policy if exists "lessons_admin_teacher_manage" on public.lessons;
drop policy if exists "lessons_admin_manage" on public.lessons;
drop policy if exists "lessons_private_read" on public.lessons;
drop policy if exists "lessons_assigned_teacher_manage" on public.lessons;

create policy "lessons_private_read"
on public.lessons for select to authenticated
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "lessons_assigned_teacher_manage"
on public.lessons for all to authenticated
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create or replace function public.get_course_lesson_titles(p_course_id uuid)
returns table (id uuid, course_id uuid, title text, "order" integer)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, l.course_id, l.title, l.sort_order
  from public.lessons as l
  join public.courses as c on c.id = l.course_id
  where l.course_id = p_course_id
    and (
      public.is_admin()
      or public.is_course_teacher(l.course_id)
      or c.status = 'active'
    )
  order by l.sort_order asc, l.created_at asc, l.id asc
$$;

revoke all on function public.get_course_lesson_titles(uuid) from public;
grant execute on function public.get_course_lesson_titles(uuid) to anon, authenticated;

create or replace function public.get_course_lesson_counts(p_course_ids uuid[])
returns table (course_id uuid, lesson_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select l.course_id, count(*)::integer
  from public.lessons as l
  join public.courses as c on c.id = l.course_id
  where l.course_id = any(coalesce(p_course_ids, array[]::uuid[]))
    and (
      public.is_admin()
      or public.is_course_teacher(l.course_id)
      or c.status = 'active'
    )
  group by l.course_id
$$;

revoke all on function public.get_course_lesson_counts(uuid[]) from public;
grant execute on function public.get_course_lesson_counts(uuid[]) to anon, authenticated;

create or replace function public.ensure_course_lesson_module(p_course_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_module_id uuid;
begin
  if not public.is_admin() and not public.is_course_teacher(p_course_id) then
    raise exception 'Not allowed to manage lessons for this course'
      using errcode = '42501';
  end if;

  perform 1
  from public.courses
  where id = p_course_id
  for update;

  if not found then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;

  select id
  into v_module_id
  from public.course_modules
  where course_id = p_course_id
  order by sort_order asc, created_at asc, id asc
  limit 1;

  if v_module_id is null then
    insert into public.course_modules (course_id, title, sort_order)
    values (p_course_id, 'Lessons', 0)
    returning id into v_module_id;
  end if;

  return v_module_id;
end;
$$;

revoke all on function public.ensure_course_lesson_module(uuid) from public;
grant execute on function public.ensure_course_lesson_module(uuid) to authenticated;

create or replace function public.move_course_lesson(
  p_lesson_id uuid,
  p_direction integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_id uuid;
  v_ids uuid[];
  v_current_position integer;
  v_target_position integer;
  v_swap_id uuid;
begin
  if p_direction not in (-1, 1) then
    raise exception 'Direction must be -1 or 1' using errcode = '22023';
  end if;

  select course_id
  into v_course_id
  from public.lessons
  where id = p_lesson_id;

  if v_course_id is null then
    raise exception 'Lesson not found' using errcode = 'P0002';
  end if;

  if not public.is_admin() and not public.is_course_teacher(v_course_id) then
    raise exception 'Not allowed to reorder lessons for this course'
      using errcode = '42501';
  end if;

  perform 1
  from public.courses
  where id = v_course_id
  for update;

  select array_agg(id order by sort_order asc, created_at asc, id asc)
  into v_ids
  from public.lessons
  where course_id = v_course_id;

  v_current_position := array_position(v_ids, p_lesson_id);
  v_target_position := v_current_position + p_direction;

  if v_target_position < 1 or v_target_position > cardinality(v_ids) then
    return;
  end if;

  v_swap_id := v_ids[v_target_position];
  v_ids[v_target_position] := p_lesson_id;
  v_ids[v_current_position] := v_swap_id;

  update public.lessons as lesson
  set sort_order = ordered.ordinality::integer - 1
  from unnest(v_ids) with ordinality as ordered(id, ordinality)
  where lesson.id = ordered.id;
end;
$$;

revoke all on function public.move_course_lesson(uuid, integer) from public;
grant execute on function public.move_course_lesson(uuid, integer) to authenticated;
