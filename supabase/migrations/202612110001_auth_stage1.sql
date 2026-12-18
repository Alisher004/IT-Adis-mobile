-- IT-Adis Stage 1: Authentication, profiles, roles, and storage security

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'app_role'
  ) then
    create type public.app_role as enum ('student', 'teacher', 'admin');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  phone text,
  email text not null,
  avatar_url text,
  role public.app_role not null default 'student',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.get_my_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.get_my_role() = 'admin', false)
$$;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.get_my_role() = 'teacher', false)
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    first_name,
    last_name,
    phone,
    email,
    role,
    is_active
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.email, ''),
    'student',
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.prevent_profile_privilege_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role is distinct from new.role then
    if coalesce(auth.jwt()->>'role', '') <> 'service_role'
      and not public.is_admin() then
      raise exception 'Only administrators can change user roles';
    end if;
  end if;

  if old.is_active is distinct from new.is_active then
    if coalesce(auth.jwt()->>'role', '') <> 'service_role'
      and not public.is_admin() then
      raise exception 'Only administrators can change account status';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
before update on public.profiles
for each row execute function public.prevent_profile_privilege_changes();

-- Profiles: users can read/edit themselves; admins can manage all profiles.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles for select
using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
on public.profiles for update
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert"
on public.profiles for insert
with check (public.is_admin());

drop policy if exists "profiles_admin_delete" on public.profiles;
create policy "profiles_admin_delete"
on public.profiles for delete
using (public.is_admin());

-- Role changes must never be editable by ordinary profile policy callers.
revoke insert, update, delete on public.profiles from anon;
grant select, update on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('course-public', 'course-public', true, 104857600, array['image/jpeg','image/png','image/webp','video/mp4','application/pdf']),
  ('course-materials', 'course-materials', false, 104857600, null),
  ('assignment-submissions', 'assignment-submissions', false, 104857600, null),
  ('certificates', 'certificates', false, 10485760, array['application/pdf','image/png','image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public avatars and public course assets.
drop policy if exists "public_avatars_read" on storage.objects;
create policy "public_avatars_read"
on storage.objects for select
using (bucket_id = 'avatars');

drop policy if exists "public_course_assets_read" on storage.objects;
create policy "public_course_assets_read"
on storage.objects for select
using (bucket_id = 'course-public');

drop policy if exists "avatar_owner_insert" on storage.objects;
create policy "avatar_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "avatar_owner_update" on storage.objects;
create policy "avatar_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "avatar_owner_delete" on storage.objects;
create policy "avatar_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "course_public_admin_teacher_manage" on storage.objects;
create policy "course_public_admin_teacher_manage"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'course-public'
  and (public.is_admin() or public.is_teacher())
);

drop policy if exists "course_public_admin_teacher_update" on storage.objects;
create policy "course_public_admin_teacher_update"
on storage.objects for update
to authenticated
with check (
  bucket_id = 'course-public'
  and (public.is_admin() or public.is_teacher())
);

drop policy if exists "course_public_admin_teacher_delete" on storage.objects;
create policy "course_public_admin_teacher_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'course-public'
  and (public.is_admin() or public.is_teacher())
);

-- Private assignment submissions: only owner can upload/read.
drop policy if exists "submission_owner_insert" on storage.objects;
create policy "submission_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'assignment-submissions'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "submission_owner_read" on storage.objects;
create policy "submission_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'assignment-submissions'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "submission_owner_update" on storage.objects;
create policy "submission_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'assignment-submissions'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'assignment-submissions'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "submission_owner_delete" on storage.objects;
create policy "submission_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'assignment-submissions'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

-- Certificates: students read only their own folder; admins manage all certificates.
drop policy if exists "certificate_owner_read" on storage.objects;
create policy "certificate_owner_read"
on storage.objects for select
to authenticated
using (
  bucket_id = 'certificates'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "certificate_admin_insert" on storage.objects;
create policy "certificate_admin_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'certificates'
  and public.is_admin()
);

drop policy if exists "certificate_admin_update" on storage.objects;
create policy "certificate_admin_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'certificates'
  and public.is_admin()
)
with check (
  bucket_id = 'certificates'
  and public.is_admin()
);

drop policy if exists "certificate_admin_delete" on storage.objects;
create policy "certificate_admin_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'certificates'
  and public.is_admin()
);