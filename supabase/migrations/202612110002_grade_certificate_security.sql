-- IT-Adis Stage 1: Grade and certificate security foundations

create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null,
  assignment_id uuid,
  score numeric(5,2) not null check (score >= 0),
  max_score numeric(5,2) not null default 100 check (max_score > 0),
  comment text,
  graded_by uuid references public.profiles(id),
  graded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.grades enable row level security;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null,
  certificate_url text not null,
  certificate_number text not null unique,
  issued_at timestamptz not null default now(),
  issued_by uuid not null references public.profiles(id),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.certificates enable row level security;

create or replace function public.protect_grade_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role'
    and not (public.is_admin() or public.is_teacher()) then
    raise exception 'Students cannot create or change grades';
  end if;

  if tg_op = 'UPDATE' and old.graded_by is distinct from new.graded_by then
    raise exception 'The grade issuer cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_grades on public.grades;
create trigger protect_grades
before insert or update on public.grades
for each row execute function public.protect_grade_changes();

create or replace function public.protect_certificate_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role'
    and not public.is_admin() then
    raise exception 'Only administrators can create or change certificates';
  end if;

  if tg_op = 'UPDATE'
    and (old.student_id is distinct from new.student_id
      or old.course_id is distinct from new.course_id
      or old.issued_by is distinct from new.issued_by) then
    raise exception 'Certificate owner, course, and issuer cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_certificates on public.certificates;
create trigger protect_certificates
before insert or update on public.certificates
for each row execute function public.protect_certificate_changes();

-- Grade read/write policies.
drop policy if exists "grade_student_select" on public.grades;
create policy "grade_student_select"
on public.grades for select
using (
  auth.uid() = student_id
  or public.is_teacher()
  or public.is_admin()
);

drop policy if exists "grade_teacher_admin_insert" on public.grades;
create policy "grade_teacher_admin_insert"
on public.grades for insert
with check (public.is_teacher() or public.is_admin());

drop policy if exists "grade_teacher_admin_update" on public.grades;
create policy "grade_teacher_admin_update"
on public.grades for update
using (public.is_teacher() or public.is_admin())
with check (public.is_teacher() or public.is_admin());

drop policy if exists "grade_admin_delete" on public.grades;
create policy "grade_admin_delete"
on public.grades for delete
using (public.is_admin());

-- Certificate policies: only the student owner and administrators can read.
drop policy if exists "certificate_owner_or_admin_select" on public.certificates;
create policy "certificate_owner_or_admin_select"
on public.certificates for select
using (auth.uid() = student_id or public.is_admin());

drop policy if exists "certificate_admin_insert" on public.certificates;
create policy "certificate_admin_insert"
on public.certificates for insert
with check (public.is_admin());

drop policy if exists "certificate_admin_update" on public.certificates;
create policy "certificate_admin_update"
on public.certificates for update
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "certificate_admin_delete" on public.certificates;
create policy "certificate_admin_delete"
on public.certificates for delete
using (public.is_admin());

revoke insert, update, delete on public.grades from anon;
revoke insert, update, delete on public.certificates from anon;
grant select, insert, update on public.grades to authenticated;
grant select, insert, update, delete on public.certificates to authenticated;