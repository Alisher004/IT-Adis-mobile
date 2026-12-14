-- IT-Adis Course System: courses, modules, lessons, materials, progress, assignments

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  short_description text,
  thumbnail_url text,
  price numeric(12,2) not null default 0 check (price >= 0),
  duration_months integer not null default 1 check (duration_months > 0),
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  teacher_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.courses enable row level security;

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.course_modules enable row level security;

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  content text,
  video_url text,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  sort_order integer not null default 0,
  is_free boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lessons enable row level security;

create table if not exists public.lesson_materials (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  file_url text not null,
  file_type text,
  file_size integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.lesson_materials enable row level security;

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  progress_percent numeric(5,2) not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.enrollments enable row level security;

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

alter table public.lesson_progress enable row level security;

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  description text,
  deadline timestamptz,
  max_score numeric(5,2) not null default 100 check (max_score > 0),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.assignments enable row level security;

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  answer_text text,
  file_url text,
  status text not null default 'submitted' check (status in ('draft', 'submitted', 'reviewed', 'returned')),
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

alter table public.assignment_submissions enable row level security;

create index if not exists idx_course_modules_course on public.course_modules(course_id);
create index if not exists idx_lessons_course on public.lessons(course_id);
create index if not exists idx_lessons_module on public.lessons(module_id);
create index if not exists idx_lesson_progress_student on public.lesson_progress(student_id);
create index if not exists idx_assignments_course on public.assignments(course_id);
create index if not exists idx_submissions_assignment on public.assignment_submissions(assignment_id);

create or replace function public.is_course_teacher(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.is_admin()
    or exists (
      select 1
      from public.courses
      where id = p_course_id
        and teacher_id = auth.uid()
    ),
    false
  )
$$;

create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    exists (
      select 1
      from public.enrollments
      where course_id = p_course_id
        and student_id = auth.uid()
        and status in ('active', 'completed')
    ),
    false
  )
$$;

create or replace function public.refresh_lesson_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_course_id uuid;
  v_completed integer;
  v_total integer;
  v_progress numeric(5,2);
begin
  if tg_op = 'DELETE' then
    v_course_id := (select course_id from public.lessons where id = old.lesson_id);
  else
    v_course_id := (select course_id from public.lessons where id = new.lesson_id);
  end if;

  select count(*) into v_completed
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  where lp.student_id = coalesce(new.student_id, old.student_id)
    and l.course_id = v_course_id
    and lp.is_completed = true;

  select count(*) into v_total
  from public.lessons
  where course_id = v_course_id;

  v_progress := case when v_total = 0 then 0 else round(v_completed * 100.0 / v_total, 2) end;

  update public.enrollments
  set
    progress_percent = v_progress,
    status = case when v_progress >= 100 then 'completed' else status end,
    completed_at = case when v_progress >= 100 then coalesce(completed_at, now()) else null end,
    updated_at = now()
  where course_id = v_course_id
    and student_id = coalesce(new.student_id, old.student_id);

  return coalesce(new, old);
end;
$$;

drop trigger if exists lesson_progress_refresh on public.lesson_progress;
create trigger lesson_progress_refresh
after insert or update or delete on public.lesson_progress
for each row execute function public.refresh_lesson_progress();

create or replace function public.prevent_enrollment_privilege_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
    and old.student_id is distinct from new.student_id
    and not public.is_admin() then
    raise exception 'Only administrators can change enrollment ownership';
  end if;

  if tg_op = 'UPDATE'
    and old.course_id is distinct from new.course_id
    and not public.is_admin() then
    raise exception 'Only administrators can change enrollment course';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_enrollment_changes on public.enrollments;
create trigger protect_enrollment_changes
before insert or update on public.enrollments
for each row execute function public.prevent_enrollment_privilege_changes();

-- Re-run safe policy setup.
drop policy if exists "courses_public_select" on public.courses;
drop policy if exists "courses_admin_manage" on public.courses;
drop policy if exists "courses_teacher_update" on public.courses;
drop policy if exists "modules_read" on public.course_modules;
drop policy if exists "modules_admin_teacher_manage" on public.course_modules;
drop policy if exists "lessons_read" on public.lessons;
drop policy if exists "lessons_admin_teacher_manage" on public.lessons;
drop policy if exists "materials_read" on public.lesson_materials;
drop policy if exists "materials_admin_teacher_manage" on public.lesson_materials;
drop policy if exists "enrollment_student_select" on public.enrollments;
drop policy if exists "enrollment_admin_manage" on public.enrollments;
drop policy if exists "enrollment_student_create" on public.enrollments;
drop policy if exists "enrollment_student_update" on public.enrollments;
drop policy if exists "enrollment_admin_delete" on public.enrollments;
drop policy if exists "lesson_progress_owner" on public.lesson_progress;
drop policy if exists "assignments_read" on public.assignments;
drop policy if exists "assignments_admin_teacher_manage" on public.assignments;
drop policy if exists "submission_owner_or_teacher" on public.assignment_submissions;
drop policy if exists "submission_student_create" on public.assignment_submissions;
drop policy if exists "submission_student_update" on public.assignment_submissions;
drop policy if exists "submission_teacher_manage" on public.assignment_submissions;

-- Public courses and published course structure.
create policy "courses_public_select"
on public.courses for select
using (status = 'published' or public.is_admin() or public.is_course_teacher(id));

create policy "courses_admin_manage"
on public.courses for all
using (public.is_admin())
with check (public.is_admin());

create policy "courses_teacher_update"
on public.courses for update
using (teacher_id = auth.uid())
with check (teacher_id = auth.uid());

create policy "modules_read"
on public.course_modules for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or exists (
    select 1 from public.courses
    where id = course_id and status = 'published'
  )
);

create policy "modules_admin_teacher_manage"
on public.course_modules for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "lessons_read"
on public.lessons for select
using (
  is_free = true
  or public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "lessons_admin_teacher_manage"
on public.lessons for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "materials_read"
on public.lesson_materials for select
using (
  public.is_admin()
  or public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
  or exists (
    select 1
    from public.lessons l
    where l.id = lesson_id
      and public.is_enrolled(l.course_id)
  )
);

create policy "materials_admin_teacher_manage"
on public.lesson_materials for all
using (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
)
with check (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
);

create policy "enrollment_student_select"
on public.enrollments for select
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_student_create"
on public.enrollments for insert
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "enrollment_student_update"
on public.enrollments for update
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_admin_delete"
on public.enrollments for delete
using (public.is_admin());

create policy "lesson_progress_owner"
on public.lesson_progress for all
using (
  student_id = auth.uid()
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "assignments_read"
on public.assignments for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "assignments_admin_teacher_manage"
on public.assignments for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "submission_owner_or_teacher"
on public.assignment_submissions for select
using (
  student_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

create policy "submission_student_create"
on public.assignment_submissions for insert
with check (
  student_id = auth.uid()
  and exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_enrolled(a.course_id)
  )
);

create policy "submission_student_update"
on public.assignment_submissions for update
using (student_id = auth.uid())
with check (student_id = auth.uid());

create policy "submission_teacher_manage"
on public.assignment_submissions for update
using (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

-- Private course materials: enrolled students and course admins/teachers can read.
drop policy if exists "course_materials_owner_read" on storage.objects;
create policy "course_materials_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_enrolled_read" on storage.objects;
create policy "course_materials_enrolled_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and public.is_enrolled((storage.foldername(name))[1]::uuid)
);

drop policy if exists "course_materials_manage" on storage.objects;
create policy "course_materials_manage"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_update" on storage.objects;
create policy "course_materials_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
)
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_delete" on storage.objects;
create policy "course_materials_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

revoke insert, update, delete on public.courses from anon;
revoke insert, update, delete on public.course_modules from anon;
revoke insert, update, delete on public.lessons from anon;
revoke insert, update, delete on public.lesson_materials from anon;
revoke insert, update, delete on public.enrollments from anon;
revoke insert, update, delete on public.lesson_progress from anon;
revoke insert, update, delete on public.assignments from anon;
revoke insert, update, delete on public.assignment_submissions from anon;

grant select on public.courses to anon, authenticated;
grant select, insert, update, delete on public.course_modules to authenticated;
grant select, insert, update, delete on public.lessons to authenticated;
grant select, insert, update, delete on public.lesson_materials to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update, delete on public.assignment_submissions to authenticated;

-- Re-run safe policy setup.
drop policy if exists "courses_public_select" on public.courses;
drop policy if exists "courses_admin_manage" on public.courses;
drop policy if exists "courses_teacher_update" on public.courses;
drop policy if exists "modules_read" on public.course_modules;
drop policy if exists "modules_admin_teacher_manage" on public.course_modules;
drop policy if exists "lessons_read" on public.lessons;
drop policy if exists "lessons_admin_teacher_manage" on public.lessons;
drop policy if exists "materials_read" on public.lesson_materials;
drop policy if exists "materials_admin_teacher_manage" on public.lesson_materials;
drop policy if exists "enrollment_student_select" on public.enrollments;
drop policy if exists "enrollment_admin_manage" on public.enrollments;
drop policy if exists "enrollment_student_create" on public.enrollments;
drop policy if exists "enrollment_student_update" on public.enrollments;
drop policy if exists "enrollment_admin_delete" on public.enrollments;
drop policy if exists "lesson_progress_owner" on public.lesson_progress;
drop policy if exists "assignments_read" on public.assignments;
drop policy if exists "assignments_admin_teacher_manage" on public.assignments;
drop policy if exists "submission_owner_or_teacher" on public.assignment_submissions;
drop policy if exists "submission_student_create" on public.assignment_submissions;
drop policy if exists "submission_student_update" on public.assignment_submissions;
drop policy if exists "submission_teacher_manage" on public.assignment_submissions;

-- Public courses and published course structure.
create policy "courses_public_select"
on public.courses for select
using (status = 'published' or public.is_admin() or public.is_course_teacher(id));

create policy "courses_admin_manage"
on public.courses for all
using (public.is_admin())
with check (public.is_admin());

create policy "courses_teacher_update"
on public.courses for update
using (teacher_id = auth.uid())
with check (teacher_id = auth.uid());

create policy "modules_read"
on public.course_modules for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or exists (
    select 1 from public.courses
    where id = course_id and status = 'published'
  )
);

create policy "modules_admin_teacher_manage"
on public.course_modules for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "lessons_read"
on public.lessons for select
using (
  is_free = true
  or public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "lessons_admin_teacher_manage"
on public.lessons for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "materials_read"
on public.lesson_materials for select
using (
  public.is_admin()
  or public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
  or exists (
    select 1
    from public.lessons l
    where l.id = lesson_id
      and public.is_enrolled(l.course_id)
  )
);

create policy "materials_admin_teacher_manage"
on public.lesson_materials for all
using (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
)
with check (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
);

create policy "enrollment_student_select"
on public.enrollments for select
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_student_create"
on public.enrollments for insert
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "enrollment_student_update"
on public.enrollments for update
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_admin_delete"
on public.enrollments for delete
using (public.is_admin());

create policy "lesson_progress_owner"
on public.lesson_progress for all
using (
  student_id = auth.uid()
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "assignments_read"
on public.assignments for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "assignments_admin_teacher_manage"
on public.assignments for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "submission_owner_or_teacher"
on public.assignment_submissions for select
using (
  student_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

create policy "submission_student_create"
on public.assignment_submissions for insert
with check (
  student_id = auth.uid()
  and exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_enrolled(a.course_id)
  )
);

create policy "submission_student_update"
on public.assignment_submissions for update
using (student_id = auth.uid())
with check (student_id = auth.uid());

create policy "submission_teacher_manage"
on public.assignment_submissions for update
using (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

-- Private course materials: enrolled students and course admins/teachers can read.
drop policy if exists "course_materials_owner_read" on storage.objects;
create policy "course_materials_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_enrolled_read" on storage.objects;
create policy "course_materials_enrolled_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and public.is_enrolled((storage.foldername(name))[1]::uuid)
);

drop policy if exists "course_materials_manage" on storage.objects;
create policy "course_materials_manage"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_update" on storage.objects;
create policy "course_materials_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
)
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_delete" on storage.objects;
create policy "course_materials_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

revoke insert, update, delete on public.courses from anon;
revoke insert, update, delete on public.course_modules from anon;
revoke insert, update, delete on public.lessons from anon;
revoke insert, update, delete on public.lesson_materials from anon;
revoke insert, update, delete on public.enrollments from anon;
revoke insert, update, delete on public.lesson_progress from anon;
revoke insert, update, delete on public.assignments from anon;
revoke insert, update, delete on public.assignment_submissions from anon;

grant select on public.courses to anon, authenticated;
grant select, insert, update, delete on public.course_modules to authenticated;
grant select, insert, update, delete on public.lessons to authenticated;
grant select, insert, update, delete on public.lesson_materials to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update, delete on public.assignment_submissions to authenticated;

-- Re-run safe policy setup.
drop policy if exists "courses_public_select" on public.courses;
drop policy if exists "courses_admin_manage" on public.courses;
drop policy if exists "courses_teacher_update" on public.courses;
drop policy if exists "modules_read" on public.course_modules;
drop policy if exists "modules_admin_teacher_manage" on public.course_modules;
drop policy if exists "lessons_read" on public.lessons;
drop policy if exists "lessons_admin_teacher_manage" on public.lessons;
drop policy if exists "materials_read" on public.lesson_materials;
drop policy if exists "materials_admin_teacher_manage" on public.lesson_materials;
drop policy if exists "enrollment_student_select" on public.enrollments;
drop policy if exists "enrollment_admin_manage" on public.enrollments;
drop policy if exists "enrollment_student_create" on public.enrollments;
drop policy if exists "enrollment_student_update" on public.enrollments;
drop policy if exists "enrollment_admin_delete" on public.enrollments;
drop policy if exists "lesson_progress_owner" on public.lesson_progress;
drop policy if exists "assignments_read" on public.assignments;
drop policy if exists "assignments_admin_teacher_manage" on public.assignments;
drop policy if exists "submission_owner_or_teacher" on public.assignment_submissions;
drop policy if exists "submission_student_create" on public.assignment_submissions;
drop policy if exists "submission_student_update" on public.assignment_submissions;
drop policy if exists "submission_teacher_manage" on public.assignment_submissions;

-- Public courses and published course structure.
create policy "courses_public_select"
on public.courses for select
using (status = 'published' or public.is_admin() or public.is_course_teacher(id));

create policy "courses_admin_manage"
on public.courses for all
using (public.is_admin())
with check (public.is_admin());

create policy "courses_teacher_update"
on public.courses for update
using (teacher_id = auth.uid())
with check (teacher_id = auth.uid());

create policy "modules_read"
on public.course_modules for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or exists (
    select 1 from public.courses
    where id = course_id and status = 'published'
  )
);

create policy "modules_admin_teacher_manage"
on public.course_modules for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "lessons_read"
on public.lessons for select
using (
  is_free = true
  or public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "lessons_admin_teacher_manage"
on public.lessons for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "materials_read"
on public.lesson_materials for select
using (
  public.is_admin()
  or public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
  or exists (
    select 1
    from public.lessons l
    where l.id = lesson_id
      and public.is_enrolled(l.course_id)
  )
);

create policy "materials_admin_teacher_manage"
on public.lesson_materials for all
using (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
)
with check (
  public.is_course_teacher((select course_id from public.lessons where id = lesson_id))
);

create policy "enrollment_student_select"
on public.enrollments for select
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_student_create"
on public.enrollments for insert
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "enrollment_student_update"
on public.enrollments for update
using (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_course_teacher(course_id)
  or public.is_admin()
);

create policy "enrollment_admin_delete"
on public.enrollments for delete
using (public.is_admin());

create policy "lesson_progress_owner"
on public.lesson_progress for all
using (
  student_id = auth.uid()
  or public.is_admin()
)
with check (
  student_id = auth.uid()
  or public.is_admin()
);

create policy "assignments_read"
on public.assignments for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
);

create policy "assignments_admin_teacher_manage"
on public.assignments for all
using (public.is_course_teacher(course_id))
with check (public.is_course_teacher(course_id));

create policy "submission_owner_or_teacher"
on public.assignment_submissions for select
using (
  student_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

create policy "submission_student_create"
on public.assignment_submissions for insert
with check (
  student_id = auth.uid()
  and exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_enrolled(a.course_id)
  )
);

create policy "submission_student_update"
on public.assignment_submissions for update
using (student_id = auth.uid())
with check (student_id = auth.uid());

create policy "submission_teacher_manage"
on public.assignment_submissions for update
using (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.assignments a
    where a.id = assignment_id
      and public.is_course_teacher(a.course_id)
  )
);

-- Private course materials: enrolled students and course admins/teachers can read.
drop policy if exists "course_materials_owner_read" on storage.objects;
create policy "course_materials_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_enrolled_read" on storage.objects;
create policy "course_materials_enrolled_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'course-materials'
  and public.is_enrolled((storage.foldername(name))[1]::uuid)
);

drop policy if exists "course_materials_manage" on storage.objects;
create policy "course_materials_manage"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_update" on storage.objects;
create policy "course_materials_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
)
with check (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "course_materials_delete" on storage.objects;
create policy "course_materials_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'course-materials'
  and (
    public.is_admin()
    or public.is_course_teacher((storage.foldername(name))[1]::uuid)
  )
);

revoke insert, update, delete on public.courses from anon;
revoke insert, update, delete on public.course_modules from anon;
revoke insert, update, delete on public.lessons from anon;
revoke insert, update, delete on public.lesson_materials from anon;
revoke insert, update, delete on public.enrollments from anon;
revoke insert, update, delete on public.lesson_progress from anon;
revoke insert, update, delete on public.assignments from anon;
revoke insert, update, delete on public.assignment_submissions from anon;

grant select on public.courses to anon, authenticated;
grant select, insert, update, delete on public.course_modules to authenticated;
grant select, insert, update, delete on public.lessons to authenticated;
grant select, insert, update, delete on public.lesson_materials to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update, delete on public.assignment_submissions to authenticated;
