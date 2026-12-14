-- IT-Adis Notifications and Electronic Certificates

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'general' check (type in ('general', 'lesson', 'assignment', 'grade', 'certificate', 'payment')),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null,
  platform text not null check (platform in ('android', 'ios', 'web')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

alter table public.push_tokens enable row level security;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  certificate_url text not null,
  certificate_number text not null unique,
  verification_code text not null unique,
  status text not null default 'active' check (status in ('active', 'revoked')),
  issued_at timestamptz not null default now(),
  issued_by uuid not null references public.profiles(id),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.certificates enable row level security;

alter table public.certificates
  add column if not exists verification_code text,
  add column if not exists status text;

update public.certificates
set verification_code = replace(gen_random_uuid()::text, '-', '')
where verification_code is null;

update public.certificates
set status = 'active'
where status is null;

alter table public.certificates
  alter column verification_code set not null,
  alter column status set not null,
  alter column status set default 'active';

alter table public.certificates
  drop constraint if exists certificates_status_check,
  add constraint certificates_status_check
  check (status in ('active', 'revoked'));

create index if not exists idx_notifications_user on public.notifications(user_id);
create index if not exists idx_notifications_read on public.notifications(user_id, read_at);
create index if not exists idx_push_tokens_user on public.push_tokens(user_id);
create index if not exists idx_certificates_student on public.certificates(student_id);
create index if not exists idx_certificates_number on public.certificates(certificate_number);
create index if not exists idx_certificates_verification on public.certificates(verification_code);

create or replace function public.generate_certificate_number()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_number text;
begin
  loop
    v_number := 'IT-ADIS-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.certificates where certificate_number = v_number);
  end loop;
  return v_number;
end;
$$;

create or replace function public.issue_certificate(
  p_student_id uuid,
  p_course_id uuid,
  p_certificate_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_issuer uuid := auth.uid();
  v_number text;
  v_verification text;
  v_certificate public.certificates;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can issue certificates';
  end if;

  if not exists (
    select 1 from public.enrollments
    where student_id = p_student_id
      and course_id = p_course_id
      and status = 'completed'
      and progress_percent >= 100
  ) then
    raise exception 'Student has not completed the course';
  end if;

  select * into v_certificate
  from public.certificates
  where student_id = p_student_id
    and course_id = p_course_id;

  if v_certificate.id is not null then
    return jsonb_build_object(
      'id', v_certificate.id,
      'certificate_number', v_certificate.certificate_number,
      'verification_code', v_certificate.verification_code,
      'status', v_certificate.status
    );
  end if;

  v_number := public.generate_certificate_number();
  v_verification := replace(gen_random_uuid()::text, '-', '');

  insert into public.certificates (
    student_id,
    course_id,
    certificate_url,
    certificate_number,
    verification_code,
    issued_by,
    status
  ) values (
    p_student_id,
    p_course_id,
    p_certificate_url,
    v_number,
    v_verification,
    v_issuer,
    'active'
  )
  returning * into v_certificate;

  insert into public.notifications (user_id, title, body, type, data)
  values (
    p_student_id,
    'Сертификат берилди',
    'Курс аяктоо сертификатыңыз даяр.',
    'certificate',
    jsonb_build_object('certificate_id', v_certificate.id, 'certificate_number', v_number)
  );

  return jsonb_build_object(
    'id', v_certificate.id,
    'certificate_number', v_certificate.certificate_number,
    'verification_code', v_certificate.verification_code,
    'status', v_certificate.status
  );
end;
$$;

create or replace function public.verify_certificate(p_verification_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'valid', c.status = 'active',
    'status', c.status,
    'certificate_number', c.certificate_number,
    'issued_at', c.issued_at,
    'student_name', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
    'course_title', co.title
  )
  from public.certificates c
  join public.profiles p on p.id = c.student_id
  join public.courses co on co.id = c.course_id
  where c.verification_code = p_verification_code
  limit 1
$$;

drop policy if exists "notification_owner_select" on public.notifications;
create policy "notification_owner_select"
on public.notifications for select
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "notification_owner_update" on public.notifications;
create policy "notification_owner_update"
on public.notifications for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "notification_admin_insert" on public.notifications;
create policy "notification_admin_insert"
on public.notifications for insert
with check (public.is_admin());

drop policy if exists "push_token_owner" on public.push_tokens;
create policy "push_token_owner"
on public.push_tokens for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "certificate_owner_or_admin_select" on public.certificates;
create policy "certificate_owner_or_admin_select"
on public.certificates for select
using (student_id = auth.uid() or public.is_admin());

drop policy if exists "certificate_admin_insert" on public.certificates;
create policy "certificate_admin_insert"
on public.certificates for insert
with check (public.is_admin());

drop policy if exists "certificate_admin_update" on public.certificates;
create policy "certificate_admin_update"
on public.certificates for update
using (public.is_admin())
with check (public.is_admin());

revoke insert, update, delete on public.notifications from anon;
revoke insert, update, delete on public.push_tokens from anon;
revoke insert, update, delete on public.certificates from anon;

grant select, update on public.notifications to authenticated;
grant insert on public.notifications to authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select, insert, update on public.certificates to authenticated;

revoke execute on function public.verify_certificate(text) from public, anon;
grant execute on function public.verify_certificate(text) to anon, authenticated;
revoke execute on function public.issue_certificate(uuid, uuid, text) from public, anon;
grant execute on function public.issue_certificate(uuid, uuid, text) to authenticated;
