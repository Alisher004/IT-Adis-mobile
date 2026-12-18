-- Admin console data: audit trail, support, feedback, quizzes, and settings.
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  entity text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id, created_at desc);
alter table public.audit_logs enable row level security;
drop policy if exists "audit_logs_admin_read" on public.audit_logs;
create policy "audit_logs_admin_read" on public.audit_logs for select to authenticated using (public.is_admin());
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;

create or replace function public.capture_admin_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_before jsonb;
  v_after jsonb;
  v_id text;
  v_is_admin boolean := public.is_admin();
begin
  if not v_is_admin and tg_table_name = 'profiles' and tg_op <> 'INSERT' then
    if old.id = auth.uid() and old.role::text = 'admin' then
      v_is_admin := true;
    end if;
  end if;

  if not v_is_admin then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  if tg_op <> 'INSERT' then v_before := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_after := to_jsonb(new); end if;
  v_id := coalesce(v_after ->> 'id', v_before ->> 'id');

  insert into public.audit_logs(actor_id, action, entity, entity_id, before_data, after_data)
  values (auth.uid(), tg_op, tg_table_name, v_id, v_before, v_after);

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists audit_profiles_admin on public.profiles;
create trigger audit_profiles_admin after update or delete on public.profiles
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_courses_admin on public.courses;
create trigger audit_courses_admin after insert or update or delete on public.courses
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_course_modules_admin on public.course_modules;
create trigger audit_course_modules_admin after insert or update or delete on public.course_modules
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_lessons_admin on public.lessons;
create trigger audit_lessons_admin after insert or update or delete on public.lessons
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_lesson_materials_admin on public.lesson_materials;
create trigger audit_lesson_materials_admin after insert or update or delete on public.lesson_materials
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_enrollments_admin on public.enrollments;
create trigger audit_enrollments_admin after insert or update or delete on public.enrollments
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_assignments_admin on public.assignments;
create trigger audit_assignments_admin after insert or update or delete on public.assignments
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_assignment_submissions_admin on public.assignment_submissions;
create trigger audit_assignment_submissions_admin after insert or update or delete on public.assignment_submissions
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_payments_admin on public.payments;
create trigger audit_payments_admin after insert or update or delete on public.payments
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_payment_requests_admin on public.course_payment_requests;
create trigger audit_payment_requests_admin after insert or update or delete on public.course_payment_requests
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_news_admin on public.news;
create trigger audit_news_admin after insert or update or delete on public.news
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_notifications_admin on public.notifications;
create trigger audit_notifications_admin after insert or update or delete on public.notifications
for each row execute function public.capture_admin_audit_log();

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  rating integer check (rating between 1 and 5),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_reply text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "feedback_owner_insert" on public.feedback;
create policy "feedback_owner_insert" on public.feedback for insert to authenticated with check (user_id = auth.uid() and status = 'pending' and admin_reply is null and reviewed_by is null);
drop policy if exists "feedback_owner_or_admin_read" on public.feedback;
create policy "feedback_owner_or_admin_read" on public.feedback for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "feedback_admin_update" on public.feedback;
create policy "feedback_admin_update" on public.feedback for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.feedback to authenticated;
drop trigger if exists audit_feedback_admin on public.feedback;
create trigger audit_feedback_admin after insert or update or delete on public.feedback
for each row execute function public.capture_admin_audit_log();

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  admin_reply text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
drop policy if exists "support_owner_insert" on public.support_tickets;
create policy "support_owner_insert" on public.support_tickets for insert to authenticated with check (user_id = auth.uid() and status = 'open' and admin_reply is null and assigned_to is null);
drop policy if exists "support_owner_or_admin_read" on public.support_tickets;
create policy "support_owner_or_admin_read" on public.support_tickets for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "support_admin_update" on public.support_tickets;
create policy "support_admin_update" on public.support_tickets for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.support_tickets to authenticated;
drop trigger if exists audit_support_tickets_admin on public.support_tickets;
create trigger audit_support_tickets_admin after insert or update or delete on public.support_tickets
for each row execute function public.capture_admin_audit_log();

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  description text,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  points numeric(6,2) not null default 1 check (points > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
drop policy if exists "quizzes_admin_manage" on public.quizzes;
create policy "quizzes_admin_manage" on public.quizzes for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "quiz_questions_admin_manage" on public.quiz_questions;
create policy "quiz_questions_admin_manage" on public.quiz_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.quizzes, public.quiz_questions to authenticated;
drop trigger if exists audit_quizzes_admin on public.quizzes;
create trigger audit_quizzes_admin after insert or update or delete on public.quizzes
for each row execute function public.capture_admin_audit_log();
drop trigger if exists audit_quiz_questions_admin on public.quiz_questions;
create trigger audit_quiz_questions_admin after insert or update or delete on public.quiz_questions
for each row execute function public.capture_admin_audit_log();

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
drop policy if exists "platform_settings_admin_manage" on public.platform_settings;
create policy "platform_settings_admin_manage" on public.platform_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.platform_settings to authenticated;
drop trigger if exists audit_platform_settings_admin on public.platform_settings;
create trigger audit_platform_settings_admin after insert or update or delete on public.platform_settings
for each row execute function public.capture_admin_audit_log();

insert into public.platform_settings(key, value)
values ('language', '"ky"'::jsonb), ('theme', '"system"'::jsonb)
on conflict (key) do nothing;
