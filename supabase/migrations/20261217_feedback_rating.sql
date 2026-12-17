-- Пикирлер (модерация менен) жана ТОП-9 рейтинг.

alter table public.profiles add column is_admin boolean not null default false;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

create function public.is_student() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'student');
$$;

create policy profiles_admin_read on public.profiles for select to authenticated using (is_admin());

-- ============ Пикирлер ============
create type public.feedback_status as enum ('pending', 'approved', 'rejected');

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 10 and 2000),
  status public.feedback_status not null default 'pending',
  moderation_note text check (char_length(moderation_note) <= 500),
  moderated_by uuid references public.profiles (id),
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.feedback (status, created_at desc);
create index on public.feedback (student_id);

alter table public.feedback enable row level security;

-- Студент өз пикирин (бардык статуста), админ баарын көрөт.
-- Башкаларга жарыяланган пикирлер public_feedback() аркылуу гана (студенттин аты кыскартылып).
create policy feedback_read on public.feedback for select to authenticated
  using (student_id = auth.uid() or is_admin());

create policy feedback_insert on public.feedback for insert to authenticated with check (
  student_id = auth.uid() and is_student()
  and status = 'pending' and moderated_by is null and moderated_at is null and moderation_note is null
);

create policy feedback_moderate on public.feedback for update to authenticated
  using (is_admin()) with check (is_admin());

-- Спамга каршы: сутка ичинде 3 пикирден ашык эмес.
create function public.limit_feedback() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if (select count(*) from feedback where student_id = new.student_id and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Сутка ичинде 3 пикирден ашык калтырууга болбойт';
  end if;
  return new;
end;
$$;
create trigger feedback_limit before insert on public.feedback
  for each row execute function public.limit_feedback();

-- Админ статусту жана эскертмени гана өзгөртө алат.
create function public.guard_feedback() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.student_id <> old.student_id or new.rating <> old.rating or new.body <> old.body or new.created_at <> old.created_at then
    raise exception 'Пикирдин мазмунун өзгөртүүгө болбойт';
  end if;
  if new.status = 'pending' then
    raise exception 'Модерациядан кийин статус approved же rejected болушу керек';
  end if;
  new.moderated_by := auth.uid();
  new.moderated_at := now();
  return new;
end;
$$;
create trigger feedback_guard before update on public.feedback
  for each row execute function public.guard_feedback();

create function public.short_name(n text) returns text
language sql immutable as $$
  select case
    when btrim(coalesce(n, '')) = '' then 'Студент'
    when array_length(regexp_split_to_array(btrim(n), '\s+'), 1) = 1 then btrim(n)
    else (regexp_split_to_array(btrim(n), '\s+'))[1] || ' ' || left((regexp_split_to_array(btrim(n), '\s+'))[2], 1) || '.'
  end;
$$;

-- Модерацияланган (approved) пикирлер гана.
create function public.public_feedback(p_limit int default 50)
returns table (id uuid, rating int, body text, author text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select f.id, f.rating, f.body, short_name(p.full_name), f.created_at
  from feedback f join profiles p on p.id = f.student_id
  where f.status = 'approved' and auth.uid() is not null
  order by f.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- ============ Рейтинг ============
-- ЖАЛГЫЗ эсептөө эрежеси (docs/rating-rules.md):
--   упай     = кабыл алынган (accepted) тапшыруулардын баллдарынын суммасы;
--   прогресс = кабыл алынган тапшыруулар / катталган курстардагы бардык тапшырмалар, %;
--   орун     = упай ↓, прогресс ↓, аты ↑, id ↑ боюнча катар номери (теңдик болбойт).
-- Бардык экрандар ушул функциядан гана окуйт, клиентте эсептөө жок.
create function public.rating_all()
returns table (user_id uuid, full_name text, points int, progress int, rank int)
language sql stable security definer set search_path = public as $$
  with stats as (
    select p.id, p.full_name,
      coalesce((select sum(s.score) from submissions s where s.student_id = p.id and s.status = 'accepted'), 0)::int as points,
      (select count(*) from submissions s where s.student_id = p.id and s.status = 'accepted')::int as accepted_n,
      (select count(*) from enrollments e join assignments a on a.course_id = e.course_id where e.student_id = p.id)::int as total_n
    from profiles p
    where p.role = 'student' and exists (select 1 from enrollments e where e.student_id = p.id)
  ), scored as (
    select id, full_name, points,
      case when total_n = 0 then 0 else least(100, round(100.0 * accepted_n / total_n))::int end as progress
    from stats
  )
  select id, full_name, points, progress,
         (row_number() over (order by points desc, progress desc, full_name asc, id asc))::int
  from scored;
$$;

create function public.leaderboard()
returns table (rank int, full_name text, points int, progress int, is_me boolean)
language sql stable security definer set search_path = public as $$
  select r.rank, r.full_name, r.points, r.progress, r.user_id = auth.uid()
  from rating_all() r
  where auth.uid() is not null and r.rank <= 9
  order by r.rank;
$$;

create function public.my_rating()
returns table (rank int, total int, points int, progress int, points_to_next int)
language sql stable security definer set search_path = public as $$
  with r as (
    select *, lag(points) over (order by rank) as prev_points, count(*) over () as total from rating_all()
  )
  select r.rank, r.total::int, r.points, r.progress, r.prev_points - r.points
  from r where r.user_id = auth.uid();
$$;

revoke all on function public.rating_all() from public, anon, authenticated;
revoke all on function public.leaderboard(), public.my_rating(), public.public_feedback(int) from public, anon;
grant execute on function public.leaderboard(), public.my_rating(), public.public_feedback(int) to authenticated;
