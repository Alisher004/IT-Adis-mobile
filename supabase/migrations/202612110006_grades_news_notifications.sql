-- IT-Adis Assignment grading, grade notifications, and news management

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  content text not null,
  cover_image_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.news enable row level security;

create or replace function public.generate_slug(p_title text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_slug text;
begin
  v_slug := lower(trim(p_title));
  v_slug := regexp_replace(v_slug, '[^a-zа-яё0-9]+', '-', 'gi');
  v_slug := trim(both '-' from v_slug);
  if v_slug = '' then
    v_slug := 'news-' || replace(gen_random_uuid()::text, '-', '');
  end if;
  return v_slug;
end;
$$;

create or replace function public.set_news_slug()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or nullif(new.slug, '') is null then
    new.slug := public.generate_slug(new.title);
  end if;
  new.updated_at := now();
  if new.is_published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists set_news_slug on public.news;
create trigger set_news_slug
before insert or update on public.news
for each row execute function public.set_news_slug();

drop policy if exists "news_public_select" on public.news;
create policy "news_public_select"
on public.news for select
using (is_published = true or public.is_admin());

drop policy if exists "news_admin_manage" on public.news;
create policy "news_admin_manage"
on public.news for all
using (public.is_admin())
with check (public.is_admin());

revoke insert, update, delete on public.news from anon;
grant select on public.news to anon, authenticated;
grant select, insert, update, delete on public.news to authenticated;

create or replace function public.can_grade_submission(p_submission_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.is_admin() or exists (
    select 1
    from public.assignment_submissions s
    join public.assignments a on a.id = s.assignment_id
    join public.courses c on c.id = a.course_id
    where s.id = p_submission_id
      and c.teacher_id = auth.uid()
  ), false)
$$;

create or replace function public.notify_grade_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_course_title text;
begin
  if not public.is_admin()
    and not exists (
      select 1 from public.courses
      where id = new.course_id and teacher_id = auth.uid()
    ) then
    raise exception 'User cannot grade this course';
  end if;

  select title into v_course_title
  from public.courses
  where id = new.course_id;

  insert into public.notifications (user_id, title, body, type, data)
  values (
    new.student_id,
    'Баа коюлду',
    coalesce(v_course_title, 'Курс') || ' курсу боюнча бааңыз жаңырды.',
    'grade',
    jsonb_build_object('assignment_id', new.assignment_id, 'submission_id', new.id)
  );

  return new;
end;
$$;

-- This trigger assumes assignment grades are stored in grades.assignment_id.
drop trigger if exists notify_grade_change on public.grades;
create trigger notify_grade_change
after insert or update on public.grades
for each row execute function public.notify_grade_change();

create or replace function public.notify_assignment_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher_id uuid;
  v_assignment_title text;
begin
  select a.title, c.teacher_id
  into v_assignment_title, v_teacher_id
  from public.assignments a
  join public.courses c on c.id = a.course_id
  where a.id = new.assignment_id;

  if v_teacher_id is not null then
    insert into public.notifications (user_id, title, body, type, data)
    values (
      v_teacher_id,
      'Жаңы тапшырма жообу',
      coalesce(v_assignment_title, 'Тапшырма') || ' тапшырмасы үчүн жаңы жооп келди.',
      'assignment',
      jsonb_build_object('assignment_id', new.assignment_id, 'submission_id', new.id)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists notify_assignment_submission on public.assignment_submissions;
create trigger notify_assignment_submission
after insert or update on public.assignment_submissions
for each row execute function public.notify_assignment_submission();

create or replace function public.enroll_student(p_course_id uuid, p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enrollment public.enrollments;
begin
  if not public.is_admin()
    and auth.uid() <> p_student_id
    and not exists (
      select 1 from public.courses
      where id = p_course_id and teacher_id = auth.uid()
    ) then
    raise exception 'User cannot enroll this student';
  end if;

  insert into public.enrollments (student_id, course_id, status, progress_percent)
  values (p_student_id, p_course_id, 'active', 0)
  on conflict (student_id, course_id) do update
  set status = 'active', updated_at = now()
  returning * into v_enrollment;

  return jsonb_build_object('id', v_enrollment.id, 'status', v_enrollment.status);
end;
$$;

revoke execute on function public.enroll_student(uuid, uuid) from public, anon;
grant execute on function public.enroll_student(uuid, uuid) to authenticated;