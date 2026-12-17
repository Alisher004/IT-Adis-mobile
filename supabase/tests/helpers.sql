create schema testh;
create function testh.act(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  execute 'set role authenticated';
end $$;
create function testh.expect_fail(sql text, why text) returns void language plpgsql as $$
declare n bigint;
begin
  begin execute sql; get diagnostics n = row_count; exception when others then return; end;
  if sql ~* '^\s*update' and n = 0 then return; end if;
  raise exception 'ТЕСТ ЧЫГАРЫЛДЫ (уруксат берилбеш керек эле): %', why;
end $$;
create function testh.expect_count(sql text, expected int, why text) returns void language plpgsql as $$
declare n int;
begin
  execute 'select count(*) from (' || sql || ') q' into n;
  if n <> expected then raise exception 'ТЕСТ ЧЫГАРЫЛДЫ: % (күтүлгөн %, чыкты %)', why, expected, n; end if;
end $$;
grant usage on schema testh to authenticated;
