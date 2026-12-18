-- Үй тапшырмалар: таблицалар, RLS, Storage уруксаттары.
-- Supabase SQL Editor'до же `supabase db push` менен иштетилет.

create type public.user_role as enum ('student', 'teacher');
create type public.submission_status as enum ('submitted', 'reviewing', 'accepted', 'returned');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'student'
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  teacher_id uuid not null references public.profiles (id)
);

create table public.enrollments (
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  primary key (course_id, student_id)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_at timestamptz,
  max_score int not null default 100 check (max_score > 0)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  file_path text,
  file_name text,
  code_text text,
  comment text,
  status public.submission_status not null default 'submitted',
  score int check (score >= 0),
  feedback text,
  graded_by uuid references public.profiles (id),
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id),
  -- Жок дегенде файл же код болушу керек.
  constraint has_content check (file_path is not null or length(btrim(coalesce(code_text, ''))) > 0),
  constraint code_size check (length(coalesce(code_text, '')) <= 50000),
  constraint comment_size check (length(coalesce(comment, '')) <= 2000),
  -- Уруксат берилген форматтар (клиент менен Storage'ге кошумча экинчи коргоо).
  constraint allowed_format check (file_path is null or lower(file_path) ~ '\.(py|zip|png|jpe?g|webp)$'),
  -- Файл ушул студенттин ушул тапшырмасынын папкасында гана болушу керек.
  constraint own_folder check (file_path is null or file_path like student_id::text || '/' || assignment_id::text || '/%')
);

create index on public.assignments (course_id);
create index on public.enrollments (student_id);
create index on public.submissions (student_id);

-- Жардамчы функциялар: RLS ичинде өз ара чексиз чакырууну болтурбоо үчүн security definer.
create function public.is_teacher_of(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from courses where id = p_course and teacher_id = auth.uid());
$$;

create function public.is_enrolled(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from enrollments where course_id = p_course and student_id = auth.uid());
$$;

create function public.assignment_course(p_assignment uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select course_id from assignments where id = p_assignment;
$$;

-- Жаңы колдонуучуга ар дайым student ролу берилет, ролду колдонуучу өзү өзгөртө албайт.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Тапшырманын талааларын ким өзгөртө аларын чектейт.
create function public.guard_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_course uuid := assignment_course(old.assignment_id);
  v_max int;
begin
  if auth.uid() is null then return new; end if;  -- service role

  new.updated_at := now();
  if new.assignment_id <> old.assignment_id or new.student_id <> old.student_id then
    raise exception 'assignment_id/student_id өзгөртүлбөйт';
  end if;

  if is_teacher_of(v_course) then
    if new.file_path is distinct from old.file_path or new.file_name is distinct from old.file_name
       or new.code_text is distinct from old.code_text or new.comment is distinct from old.comment then
      raise exception 'Мугалим студенттин тапшырмасынын мазмунун өзгөртө албайт';
    end if;
    if new.status = 'submitted' then
      raise exception 'Мугалим статусун submitted кылып коё албайт';
    end if;
    select max_score into v_max from assignments where id = old.assignment_id;
    if new.score is not null and new.score > v_max then
      raise exception 'Балл % ашпашы керек', v_max;
    end if;
    new.graded_by := auth.uid();
    new.graded_at := now();
  elsif old.student_id = auth.uid() then
    -- Студент кайра иштөөгө жөнөтүлгөн тапшырманы гана кайра тапшыра алат.
    if old.status <> 'returned' then
      raise exception 'Тапшырманы азыр өзгөртүүгө болбойт';
    end if;
    new.status := 'submitted';
    new.score := null;
    new.feedback := null;
    new.graded_by := null;
    new.graded_at := null;
  else
    raise exception 'Уруксат жок';
  end if;
  return new;
end;
$$;
create trigger submissions_guard before update on public.submissions
  for each row execute function public.guard_submission();

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (
  id = auth.uid()
  or exists (select 1 from courses c join enrollments e on e.course_id = c.id
             where c.teacher_id = auth.uid() and e.student_id = profiles.id)
  or exists (select 1 from courses c join enrollments e on e.course_id = c.id
             where e.student_id = auth.uid() and c.teacher_id = profiles.id)
);

create policy courses_read on public.courses for select to authenticated
  using (teacher_id = auth.uid() or is_enrolled(id));

create policy enrollments_read on public.enrollments for select to authenticated
  using (student_id = auth.uid() or is_teacher_of(course_id));

create policy assignments_read on public.assignments for select to authenticated
  using (is_teacher_of(course_id) or is_enrolled(course_id));
create policy assignments_write on public.assignments for all to authenticated
  using (is_teacher_of(course_id)) with check (is_teacher_of(course_id));

create policy submissions_read on public.submissions for select to authenticated
  using (student_id = auth.uid() or is_teacher_of(assignment_course(assignment_id)));

create policy submissions_insert on public.submissions for insert to authenticated with check (
  student_id = auth.uid()
  and is_enrolled(assignment_course(assignment_id))
  and status = 'submitted' and score is null and feedback is null and graded_by is null and graded_at is null
);

create policy submissions_update on public.submissions for update to authenticated
  using (is_teacher_of(assignment_course(assignment_id)) or (student_id = auth.uid() and status = 'returned'))
  with check (is_teacher_of(assignment_course(assignment_id)) or student_id = auth.uid());

-- ============ Storage ============
-- Жеке бакет. Файлдар: <student_id>/<assignment_id>/<аты>.<кеңейтүү>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('submissions', 'submissions', false, 10485760,
        array['text/x-python', 'application/zip', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy submissions_files_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'submissions'
  and name ~* '^[0-9a-f-]{36}/[0-9a-f-]{36}/[^/]+\.(py|zip|png|jpe?g|webp)$'
  and (storage.foldername(name))[1] = auth.uid()::text
  and is_enrolled(assignment_course(((storage.foldername(name))[2])::uuid))
);

create policy submissions_files_read on storage.objects for select to authenticated using (
  bucket_id = 'submissions'
  and name ~* '^[0-9a-f-]{36}/[0-9a-f-]{36}/'
  and ((storage.foldername(name))[1] = auth.uid()::text
       or is_teacher_of(assignment_course(((storage.foldername(name))[2])::uuid)))
);
