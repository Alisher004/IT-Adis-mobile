-- Course catalog status, categories, and strict administrator-only management.
alter table public.courses add column if not exists category text;

-- Migrate the existing public state to the catalog's active state.
update public.courses set status = 'active' where status = 'published';
alter table public.courses drop constraint if exists courses_status_check;
alter table public.courses add constraint courses_status_check
  check (status in ('draft', 'active', 'archived'));
create index if not exists idx_courses_catalog on public.courses(status, category, price);

-- Only admins may create or update any course field (including price/status/teacher_id).
drop policy if exists "courses_teacher_update" on public.courses;
drop policy if exists "courses_public_select" on public.courses;
create policy "courses_catalog_read" on public.courses for select
using (status = 'active' or public.is_admin() or public.is_course_teacher(id));

-- Courses and lessons are maintained by administrators. Teachers are readers.
drop policy if exists "modules_admin_teacher_manage" on public.course_modules;
create policy "modules_admin_manage" on public.course_modules for all
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "lessons_admin_teacher_manage" on public.lessons;
create policy "lessons_admin_manage" on public.lessons for all
using (public.is_admin()) with check (public.is_admin());

-- Active course outlines are visible without exposing lesson content to visitors.
drop policy if exists "lessons_read" on public.lessons;
create policy "lessons_catalog_read" on public.lessons for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
  or exists (select 1 from public.courses c where c.id = course_id and c.status = 'active')
);

-- A course may display the assigned teacher's public identity in its catalog card.
drop policy if exists "profiles_teacher_catalog_read" on public.profiles;
create policy "profiles_teacher_catalog_read" on public.profiles for select
using (role = 'teacher' and is_active = true and auth.uid() is not null);
