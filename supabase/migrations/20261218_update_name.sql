-- Колдонуучу өз атын өзгөртө алат. profiles таблицасына түз UPDATE саясаты КОШУЛБАЙТ
-- (антпесе роль/is_admin өзгөртүүгө мүмкүн болмок): ат жалаң ушул функция аркылуу.
create function public.update_my_name(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then raise exception 'Кирүү керек'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'Ат 2–60 белги болушу керек';
  end if;
  update profiles set full_name = v_name where id = auth.uid();
  return v_name;
end;
$$;
revoke all on function public.update_my_name(text) from public, anon;
grant execute on function public.update_my_name(text) to authenticated;
