-- IT-Adis Analytics: courses, enrollments, payments, progress, and admin RPC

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

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'KGS',
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  payment_method text,
  external_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payments enable row level security;

create index if not exists idx_enrollments_student on public.enrollments(student_id);
create index if not exists idx_enrollments_course on public.enrollments(course_id);
create index if not exists idx_payments_paid_at on public.payments(paid_at);
create index if not exists idx_payments_course on public.payments(course_id);

-- Admin sees all analytics data. Public course listings remain available separately.
drop policy if exists "course_public_select_published" on public.courses;
create policy "course_public_select_published"
on public.courses for select
using (status = 'published' or public.is_admin() or public.is_teacher());

drop policy if exists "course_admin_manage" on public.courses;
create policy "course_admin_manage"
on public.courses for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "enrollment_student_select" on public.enrollments;
create policy "enrollment_student_select"
on public.enrollments for select
using (student_id = auth.uid() or public.is_admin() or public.is_teacher());

drop policy if exists "enrollment_admin_manage" on public.enrollments;
create policy "enrollment_admin_manage"
on public.enrollments for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "payment_admin_select" on public.payments;
create policy "payment_admin_select"
on public.payments for select
using (public.is_admin());

drop policy if exists "payment_admin_manage" on public.payments;
create policy "payment_admin_manage"
on public.payments for all
using (public.is_admin())
with check (public.is_admin());

revoke insert, update, delete on public.courses from anon;
revoke insert, update, delete on public.enrollments from anon;
revoke insert, update, delete on public.payments from anon;

grant select on public.courses to anon, authenticated;
grant select, insert, update, delete on public.courses to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.payments to authenticated;

create or replace function public.get_admin_analytics(
  p_month_start timestamptz default date_trunc('month', now()),
  p_month_end timestamptz default (date_trunc('month', now()) + interval '1 month'),
  p_course_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can access analytics';
  end if;

  select jsonb_build_object(
    'summary', jsonb_build_object(
      'total_students', (
        select count(*) from public.profiles
        where role = 'student'
      ),
      'active_students', (
        select count(*) from public.profiles
        where role = 'student' and is_active = true
      ),
      'total_teachers', (
        select count(*) from public.profiles
        where role = 'teacher'
      ),
      'total_courses', (
        select count(*) from public.courses
        where (p_course_id is null or id = p_course_id)
      ),
      'total_revenue', (
        select coalesce(sum(amount), 0)
        from public.payments
        where status = 'completed'
          and (p_course_id is null or course_id = p_course_id)
      ),
      'monthly_revenue', (
        select coalesce(sum(amount), 0)
        from public.payments
        where status = 'completed'
          and paid_at >= p_month_start
          and paid_at < p_month_end
          and (p_course_id is null or course_id = p_course_id)
      ),
      'completed_enrollments', (
        select count(*)
        from public.enrollments
        where status = 'completed'
          and (p_course_id is null or course_id = p_course_id)
      ),
      'average_progress', (
        select coalesce(round(avg(progress_percent), 2), 0)
        from public.enrollments
        where (p_course_id is null or course_id = p_course_id)
      )
    ),
    'course_stats', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'price', c.price,
        'status', c.status,
        'enrolled_students', count(e.id) filter (where e.id is not null),
        'completed_students', count(e.id) filter (where e.status = 'completed'),
        'average_progress', round(coalesce(avg(e.progress_percent), 0), 2),
        'completion_rate', case
          when count(e.id) = 0 then 0
          else round(count(e.id) filter (where e.status = 'completed') * 100.0 / count(e.id), 2)
        end
      ) order by c.title), '[]'::jsonb)
      from public.courses c
      left join public.enrollments e on e.course_id = c.id
      where p_course_id is null or c.id = p_course_id
      group by c.id, c.title, c.price, c.status
    ),
    'monthly_revenue_chart', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'month', to_char(month_value, 'YYYY-MM'),
        'revenue', coalesce((
          select sum(py.amount)
          from public.payments py
          where py.status = 'completed'
            and py.paid_at >= month_value
            and py.paid_at < month_value + interval '1 month'
            and (p_course_id is null or py.course_id = p_course_id)
        ), 0)
      ) order by month_value), '[]'::jsonb)
      from generate_series(
        date_trunc('month', p_month_end - interval '11 months'),
        date_trunc('month', p_month_end - interval '1 month'),
        interval '1 month'
      ) month_value
    ),
    'payment_stats', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'status', payment_status.status,
        'payment_count', payment_status.payment_count,
        'total_amount', payment_status.total_amount
      ) order by payment_status.status), '[]'::jsonb)
      from (
        select
          status,
          count(*) as payment_count,
          coalesce(sum(amount), 0) as total_amount
        from public.payments
        where (p_course_id is null or course_id = p_course_id)
          and created_at >= p_month_start
          and created_at < p_month_end
        group by status
      ) payment_status
    ),
    'student_progress', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'student_id', pr.id,
        'first_name', pr.first_name,
        'last_name', pr.last_name,
        'enrolled_courses', count(e.id),
        'completed_courses', count(e.id) filter (where e.status = 'completed'),
        'average_progress', round(coalesce(avg(e.progress_percent), 0), 2)
      ) order by pr.last_name, pr.first_name), '[]'::jsonb)
      from public.profiles pr
      left join public.enrollments e
        on e.student_id = pr.id
        and (p_course_id is null or e.course_id = p_course_id)
      where pr.role = 'student'
        and pr.is_active = true
      group by pr.id, pr.first_name, pr.last_name
      having p_course_id is null or count(e.id) > 0
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.get_admin_analytics(timestamptz, timestamptz, uuid) from public, anon;
grant execute on function public.get_admin_analytics(timestamptz, timestamptz, uuid) to authenticated;