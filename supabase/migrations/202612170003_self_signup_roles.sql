-- Self-service signup may create only student and parent profiles. Staff roles
-- are assigned only by the admin-only Edge Function after Auth user creation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_role text := new.raw_user_meta_data ->> 'role';
begin
  if selected_role not in ('student', 'parent') or selected_role is null then
    selected_role := 'student';
  end if;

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
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.email, ''),
    selected_role::public.app_role,
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;
