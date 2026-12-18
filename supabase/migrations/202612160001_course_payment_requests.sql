-- Course payment requests, administrator review, and atomic enrollment.

create table if not exists public.course_payment_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'KGS',
  receipt_url text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.course_payment_requests enable row level security;

create index if not exists idx_course_payment_requests_student
  on public.course_payment_requests(student_id, created_at desc);
create index if not exists idx_course_payment_requests_status
  on public.course_payment_requests(status, created_at desc);
create unique index if not exists idx_one_pending_course_payment_request
  on public.course_payment_requests(student_id, course_id)
  where status = 'pending';

-- Paid course access is granted only by the approval RPC. The catalog policy
-- from the earlier migration exposed every lesson for active courses, so
-- replace it with a rule that permits only explicitly free lessons pre-enrollment.
drop policy if exists "lessons_catalog_read" on public.lessons;
drop policy if exists "lessons_read" on public.lessons;
drop policy if exists "lessons_payment_access" on public.lessons;
create policy "lessons_payment_access"
on public.lessons for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or is_free = true
  or public.is_enrolled(course_id)
);

-- Keep direct enrollment creation available only for free courses. Paid course
-- enrollment is created inside review_course_payment_request after approval.
drop policy if exists "enrollment_student_create" on public.enrollments;
create policy "enrollment_student_create"
on public.enrollments for insert
with check (
  public.is_admin()
  or (
    student_id = auth.uid()
    and exists (
      select 1 from public.courses c
      where c.id = course_id and c.price = 0
    )
  )
);

-- A student can see only their own requests; administrators can review all.
drop policy if exists "course_payment_requests_read" on public.course_payment_requests;
create policy "course_payment_requests_read"
on public.course_payment_requests for select
using (student_id = auth.uid() or public.is_admin());

revoke all on public.course_payment_requests from anon, authenticated;
grant select on public.course_payment_requests to authenticated;

-- Students submit requests through this function so amount/status/ownership
-- cannot be spoofed by a client. A single pending request per course is allowed.
create or replace function public.submit_course_payment_request(
  p_course_id uuid,
  p_receipt_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid := auth.uid();
  v_course public.courses;
  v_request public.course_payment_requests;
begin
  if v_student_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_course
  from public.courses
  where id = p_course_id and status = 'active';

  if not found then
    raise exception 'Course is unavailable';
  end if;

  if v_course.price <= 0 then
    raise exception 'This course does not require payment';
  end if;

  if exists (
    select 1 from public.enrollments
    where student_id = v_student_id and course_id = p_course_id
      and status in ('active', 'completed')
  ) then
    raise exception 'Student is already enrolled';
  end if;

  insert into public.course_payment_requests
    (student_id, course_id, amount, receipt_url)
  values
    (v_student_id, p_course_id, v_course.price, nullif(trim(p_receipt_url), ''))
  returning * into v_request;

  insert into public.notifications (user_id, title, body, type, data)
  select p.id,
         'Жаңы төлөм өтүнмөсү',
         coalesce(v_course.title, 'Курс') || ' курсу үчүн жаңы төлөм өтүнмөсү түштү.',
         'payment',
         jsonb_build_object('request_id', v_request.id, 'course_id', p_course_id)
  from public.profiles p
  where p.role = 'admin' and p.is_active;

  return jsonb_build_object(
    'id', v_request.id,
    'status', v_request.status,
    'amount', v_request.amount,
    'currency', v_request.currency
  );
exception
  when unique_violation then
    raise exception 'A pending payment request already exists for this course';
end;
$$;

revoke execute on function public.submit_course_payment_request(uuid, text) from public, anon;
grant execute on function public.submit_course_payment_request(uuid, text) to authenticated;

-- Review, payment record, enrollment, and student notification commit or roll
-- back together. The conditional UPDATE makes concurrent reviews single-winner.
create or replace function public.review_course_payment_request(
  p_request_id uuid,
  p_decision text,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.course_payment_requests;
  v_course_title text;
  v_enrollment_id uuid;
  v_payment_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can review payment requests';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;

  update public.course_payment_requests
  set status = p_decision,
      admin_note = nullif(trim(p_admin_note), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_request_id and status = 'pending'
  returning * into v_request;

  if not found then
    raise exception 'Payment request does not exist or has already been reviewed';
  end if;

  select title into v_course_title from public.courses where id = v_request.course_id;

  if p_decision = 'approved' then
    insert into public.enrollments (student_id, course_id, status, progress_percent)
    values (v_request.student_id, v_request.course_id, 'active', 0)
    on conflict (student_id, course_id) do update
      set status = 'active', updated_at = now()
    returning id into v_enrollment_id;

    insert into public.payments
      (student_id, course_id, amount, currency, status, payment_method, paid_at)
    values
      (v_request.student_id, v_request.course_id, v_request.amount,
       v_request.currency, 'completed', 'manual_approval', now())
    returning id into v_payment_id;

    insert into public.notifications (user_id, title, body, type, data)
    values (
      v_request.student_id,
      'Төлөм ырасталды',
      coalesce(v_course_title, 'Курс') || ' курсу боюнча төлөмүңүз ырасталды. Сабактар жеткиликтүү.',
      'payment',
      jsonb_build_object('request_id', v_request.id, 'course_id', v_request.course_id,
                         'enrollment_id', v_enrollment_id, 'payment_id', v_payment_id,
                         'status', 'approved')
    );
  else
    insert into public.notifications (user_id, title, body, type, data)
    values (
      v_request.student_id,
      'Төлөм өтүнмөсү четке кагылды',
      coalesce(v_course_title, 'Курс') || ' курсу боюнча төлөм өтүнмөңүз четке кагылды.'
        || case when nullif(trim(p_admin_note), '') is null then ''
                else ' Себеби: ' || trim(p_admin_note) end,
      'payment',
      jsonb_build_object('request_id', v_request.id, 'course_id', v_request.course_id,
                         'status', 'rejected', 'admin_note', nullif(trim(p_admin_note), ''))
    );
  end if;

  return jsonb_build_object(
    'id', v_request.id,
    'status', v_request.status,
    'enrollment_id', v_enrollment_id,
    'payment_id', v_payment_id
  );
end;
$$;

revoke execute on function public.review_course_payment_request(uuid, text, text) from public, anon;
grant execute on function public.review_course_payment_request(uuid, text, text) to authenticated;
