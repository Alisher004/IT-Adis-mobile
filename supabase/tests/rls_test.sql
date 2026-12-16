-- Иштетүү: psql -v ON_ERROR_STOP=1 -f supabase/tests/stub.sql -f supabase/migrations/20261216_homework.sql -f supabase/tests/rls_test.sql
-- Ар бир текшерүү ката берсе — иш токтойт.
\set ON_ERROR_STOP on
\set s1 '11111111-1111-1111-1111-111111111111'
\set s2 '22222222-2222-2222-2222-222222222222'
\set t1 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
\set t2 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
\set c1 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'
\set c2 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2'
\set a1 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1'
\set a2 'a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2'

-- Маалымат (кожоюн ролунда).
insert into auth.users (id) values (:'s1'), (:'s2'), (:'t1'), (:'t2');
update profiles set role = 'teacher', full_name = 'Азамат К.' where id = :'t1';
update profiles set role = 'teacher', full_name = 'Башка мугалим' where id = :'t2';
insert into courses values (:'c1', 'Python', :'t1'), (:'c2', 'Web', :'t2');
insert into enrollments values (:'c1', :'s1'), (:'c1', :'s2'), (:'c2', :'s2');
insert into assignments (id, course_id, title) values (:'a1', :'c1', 'Практика 1'), (:'a2', :'c2', 'Практика 2');

create schema testh;
create function testh.act(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  execute 'set role authenticated';
end $$;
create function testh.expect_fail(sql text, why text) returns void language plpgsql as $$
declare n bigint;
begin
  -- Ката берсе же UPDATE бир да катарга тийбесе (RLS жашырат) — тыюу иштеди.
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

-- === Студент 1 тапшырат ===
select testh.act(:'s1');
insert into submissions (assignment_id, file_path, file_name)
  values (:'a1', :'s1' || '/' || :'a1' || '/x1.py', 'main.py');
select testh.expect_fail($q$insert into submissions (assignment_id, code_text) values ('a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2', 'print(1)')$q$, 'катталбаган курска тапшыруу');
select testh.expect_fail($q$insert into submissions (assignment_id, file_path) values ('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', '11111111-1111-1111-1111-111111111111/a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1/v.exe')$q$, '.exe формат');
select testh.expect_fail($q$insert into submissions (assignment_id, student_id, code_text) values ('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', '22222222-2222-2222-2222-222222222222', 'x')$q$, 'башка студенттин атынан тапшыруу');
select testh.expect_fail($q$insert into submissions (assignment_id) values ('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1')$q$, 'бош тапшыруу');
select testh.expect_fail($q$update submissions set score = 100$q$, 'студент өзүнө балл коёт');
select testh.expect_fail($q$update submissions set code_text = 'hack'$q$, 'студент текшерилип жаткан тапшырманы өзгөртөт');
select testh.expect_fail($q$update profiles set role = 'teacher' where id = auth.uid()$q$, 'студент ролун өзгөртөт');

-- Storage: өз папкасына .py болот, .exe жана башка студенттин папкасы болбойт.
insert into storage.objects (bucket_id, name) values ('submissions', :'s1' || '/' || :'a1' || '/ok.py');
select testh.expect_fail(format($q$insert into storage.objects (bucket_id, name) values ('submissions', '%s/%s/bad.exe')$q$, :'s1', :'a1'), 'Storage .exe');
select testh.expect_fail(format($q$insert into storage.objects (bucket_id, name) values ('submissions', '%s/%s/a.py')$q$, :'s2', :'a1'), 'Storage башка студенттин папкасы');
select testh.expect_fail(format($q$insert into storage.objects (bucket_id, name) values ('submissions', '%s/%s/a.py')$q$, :'s1', :'a2'), 'Storage катталбаган курс');

-- === Студент 2 студент 1'дин маалыматын көрбөйт ===
reset role; select testh.act(:'s2');
insert into submissions (assignment_id, code_text) values (:'a1', 'print(2)');
select testh.expect_count('select 1 from submissions', 1, 'студент 2 жалаң өзүнүн тапшырууларын көрөт');
select testh.expect_count($q$select 1 from submissions where student_id = '11111111-1111-1111-1111-111111111111'$q$, 0, 'студент 2 студент 1ди көрбөйт');
select testh.expect_count($q$select 1 from storage.objects where name like '11111111%'$q$, 0, 'студент 2 студент 1дин файлын көрбөйт');
select testh.expect_count('select 1 from assignments', 2, 'студент 2 эки курстун тапшырмасын көрөт');

-- === Студент 1 дагы өз маалыматын гана көрөт ===
reset role; select testh.act(:'s1');
select testh.expect_count('select 1 from submissions', 1, 'студент 1 жалаң өзүн көрөт');
select testh.expect_count('select 1 from assignments', 1, 'студент 1 жалаң өз курсунун тапшырмасын көрөт');

-- === Мугалим 1: өз курсу ===
reset role; select testh.act(:'t1');
select testh.expect_count('select 1 from submissions', 2, 'мугалим 1 өз курсунун 2 тапшырмасын көрөт');
select testh.expect_count('select 1 from storage.objects', 1, 'мугалим 1 өз курсунун файлын көрөт');
select testh.expect_fail($q$update submissions set code_text = 'x'$q$, 'мугалим мазмунду өзгөртөт');
select testh.expect_fail($q$update submissions set score = 101$q$, 'максимумдан ашык балл');
update submissions set status = 'accepted', score = 95, feedback = 'Азамат!' where student_id = :'s1';
select testh.expect_count($q$select 1 from submissions where score = 95 and graded_by = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and status = 'accepted'$q$, 1, 'балл жана graded_by жазылды');
select testh.expect_fail($q$insert into assignments (course_id, title) values ('c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'x')$q$, 'мугалим бөтөн курска тапшырма кошот');

-- === Мугалим 2: башка курс, студент 2 катышкан c2 ===
reset role; select testh.act(:'t2');
select testh.expect_count('select 1 from submissions', 0, 'мугалим 2 бөтөн курстун тапшырууларын көрбөйт');
select testh.expect_count('select 1 from storage.objects', 0, 'мугалим 2 бөтөн курстун файлдарын көрбөйт');
update submissions set status = 'accepted';   -- 0 катар, бөтөн тапшырууга тийбейт
reset role;
do $$ begin
  if (select status from submissions where student_id = '22222222-2222-2222-2222-222222222222') <> 'submitted' then
    raise exception 'ТЕСТ ЧЫГАРЫЛДЫ: мугалим 2 бөтөн тапшырууну өзгөрттү'; end if;
end $$;

-- === Статус жана кайра тапшыруу ===
select testh.act(:'t1');
update submissions set status = 'returned', score = null, feedback = 'Оңдоңуз' where student_id = :'s1';
reset role; select testh.act(:'s1');
update submissions set code_text = 'print("fixed")' where assignment_id = :'a1';
select testh.expect_count($q$select 1 from submissions where status = 'submitted' and score is null and feedback is null and code_text = 'print("fixed")'$q$, 1, 'кайра тапшыруу статусту submitted кылат');

reset role;
select 'БАРДЫК ТЕСТТЕР ӨТТҮ' as result;
