do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;

create schema if not exists auth;
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.profiles (
  id uuid primary key,
  role text not null,
  is_active boolean not null default true
);

create table public.courses (
  id uuid primary key,
  teacher_id uuid not null references public.profiles(id),
  status text not null
);

create table public.enrollments (
  student_id uuid not null references public.profiles(id),
  course_id uuid not null references public.courses(id),
  status text not null
);

create table public.course_modules (
  id uuid primary key,
  course_id uuid not null references public.courses(id),
  title text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key,
  course_id uuid not null references public.courses(id),
  module_id uuid not null references public.course_modules(id),
  title text not null,
  description text,
  content text,
  video_url text,
  duration_minutes integer not null default 0,
  sort_order integer not null default 0,
  is_free boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.lessons enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  )
$$;

create or replace function public.is_course_teacher(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.courses
    where id = p_course_id and teacher_id = auth.uid()
  )
$$;

create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.enrollments
    where course_id = p_course_id
      and student_id = auth.uid()
      and status in ('active', 'completed')
  )
$$;

grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant execute on function public.is_admin(), public.is_course_teacher(uuid), public.is_enrolled(uuid)
  to anon, authenticated;
grant select on public.courses, public.profiles, public.enrollments, public.course_modules
  to anon, authenticated;
grant select, insert, update, delete on public.lessons to authenticated;
grant select on public.lessons to anon;

insert into public.profiles (id, role) values
  ('11111111-1111-1111-1111-111111111111', 'student'),
  ('22222222-2222-2222-2222-222222222222', 'student'),
  ('33333333-3333-3333-3333-333333333333', 'student'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'teacher'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'teacher'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'admin');

insert into public.courses (id, teacher_id, status) values
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'active'),
  ('c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'active'),
  ('c3c3c3c3-c3c3-c3c3-c3c3-c3c3c3c3c3c3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'draft');

insert into public.course_modules (id, course_id, title) values
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'Module 1'),
  ('d2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2', 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'Module 2');

insert into public.enrollments (student_id, course_id, status) values
  ('11111111-1111-1111-1111-111111111111', 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'active'),
  ('22222222-2222-2222-2222-222222222222', 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'completed'),
  ('22222222-2222-2222-2222-222222222222', 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'active');

insert into public.lessons (id, course_id, module_id, title, video_url, sort_order, is_free) values
  ('e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'First lesson', 'https://youtu.be/ABCDEFGHIJK', 0, true),
  ('e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2', 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'Second lesson', 'https://www.youtube.com/watch?v=LMNOPQRSTUV', 1, false),
  ('e3e3e3e3-e3e3-e3e3-e3e3-e3e3e3e3e3e3', 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'd2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2', 'Other course lesson', null, 0, false);
