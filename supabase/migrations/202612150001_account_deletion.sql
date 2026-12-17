-- Let users delete their own auth account without blocking on audit references.
do $$
declare
  target record;
  constraint_name text;
begin
  for target in
    select * from (values
      ('courses', 'teacher_id'),
      ('assignments', 'created_by'),
      ('news', 'created_by'),
      ('grades', 'graded_by'),
      ('certificates', 'issued_by'),
      ('certificates', 'revoked_by')
    ) as refs(table_name, column_name)
  loop
    for constraint_name in
      select con.conname
      from pg_constraint con
      join pg_attribute att
        on att.attrelid = con.conrelid
       and att.attnum = any(con.conkey)
      where con.contype = 'f'
        and con.conrelid = format('public.%I', target.table_name)::regclass
        and con.confrelid = 'public.profiles'::regclass
        and att.attname = target.column_name
    loop
      execute format(
        'alter table public.%I drop constraint %I',
        target.table_name,
        constraint_name
      );
    end loop;

    execute format(
      'alter table public.%I add constraint %I foreign key (%I) references public.profiles(id) on delete set null',
      target.table_name,
      target.table_name || '_' || target.column_name || '_account_delete_fkey',
      target.column_name
    );
  end loop;
end
$$;

alter table public.certificates alter column issued_by drop not null;

-- Referential SET NULL updates must pass these guards. Ordinary clients cannot
-- issue such updates because the grade/certificate RLS policies are restrictive.
create or replace function public.protect_grade_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role'
    and not (public.is_admin() or public.is_teacher())
    and not (
      tg_op = 'UPDATE'
      and old.graded_by is not null
      and new.graded_by is null
      and old.student_id = new.student_id
      and old.course_id = new.course_id
      and old.score = new.score
      and old.max_score = new.max_score
      and old.comment is not distinct from new.comment
    ) then
    raise exception 'Students cannot create or change grades';
  end if;

  if tg_op = 'UPDATE'
    and old.graded_by is distinct from new.graded_by
    and new.graded_by is not null then
    raise exception 'The grade issuer cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- Issuers remain protected from reassignment; ON DELETE SET NULL is allowed so
-- the learner's certificate can remain as an audit record after issuer deletion.
create or replace function public.protect_certificate_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role'
    and not public.is_admin()
    and not (
      tg_op = 'UPDATE'
      and old.issued_by is not null
      and new.issued_by is null
      and old.student_id = new.student_id
      and old.course_id = new.course_id
    ) then
    raise exception 'Only administrators can create or change certificates';
  end if;

  if tg_op = 'UPDATE'
    and (
      old.student_id is distinct from new.student_id
      or old.course_id is distinct from new.course_id
      or (old.issued_by is distinct from new.issued_by and new.issued_by is not null)
    ) then
    raise exception 'Certificate owner, course, and issuer cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;
