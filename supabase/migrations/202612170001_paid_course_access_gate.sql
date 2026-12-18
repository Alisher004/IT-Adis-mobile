-- Paid course lessons must remain private until a student is enrolled.
-- `is_free` is only a preview flag for courses whose full price is zero.
drop policy if exists "lessons_payment_access" on public.lessons;
create policy "lessons_payment_access"
on public.lessons for select
using (
  public.is_admin()
  or public.is_course_teacher(course_id)
  or public.is_enrolled(course_id)
  or (
    is_free = true
    and exists (
      select 1
      from public.courses c
      where c.id = course_id
        and c.price = 0
        and c.status = 'active'
    )
  )
);
