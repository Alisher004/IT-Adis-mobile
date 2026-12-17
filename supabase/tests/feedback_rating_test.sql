\set ON_ERROR_STOP on
\set t1 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
\set adm 'dddddddd-dddd-dddd-dddd-dddddddddddd'
\set c1 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'
\set a1 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1'
\set a2 'a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2'
\set a3 'a3a3a3a3-a3a3-a3a3-a3a3-a3a3a3a3a3a3'
-- Студенттер: s01..s11 (uuid: 000000NN-...)
create function pg_temp.sid(n int) returns text language sql as $$ select '000000' || lpad(n::text, 2, '0') || '-0000-0000-0000-000000000000' $$;

insert into auth.users (id) values (:'t1'), (:'adm');
insert into auth.users (id) select pg_temp.sid(n)::uuid from generate_series(1, 11) n;
update profiles set role = 'teacher', full_name = 'Азамат Касымов' where id = :'t1';
update profiles set role = 'teacher', is_admin = true, full_name = 'Админ' where id = :'adm';
-- аттар алфавит боюнча: s05 «Айдана» s02 «Бекзат» дан мурун
update profiles set full_name = case n when 1 then 'Нурсултан Асанов' when 2 then 'Бекзат Эмилбеков' when 5 then 'Айдана Сатарова'
                                  else 'Студент ' || lpad(n::text, 2, '0') end
  from (select n, pg_temp.sid(n)::uuid as id from generate_series(1, 11) n) q where profiles.id = q.id;
insert into courses values (:'c1', 'Python', :'t1');
insert into enrollments select :'c1', pg_temp.sid(n)::uuid from generate_series(1, 11) n;
insert into assignments (id, course_id, title) values (:'a1', :'c1', 'P1'), (:'a2', :'c1', 'P2'), (:'a3', :'c1', 'P3');
-- s01: 95+90 кабыл алынды; s02: 100; s05: 100 (теңдик); s03: returned 100; s04: reviewing 80; s06: submitted 70
insert into submissions (assignment_id, student_id, code_text, status, score) values
  (:'a1', pg_temp.sid(1)::uuid, 'x', 'accepted', 95), (:'a2', pg_temp.sid(1)::uuid, 'x', 'accepted', 90),
  (:'a1', pg_temp.sid(2)::uuid, 'x', 'accepted', 100), (:'a1', pg_temp.sid(5)::uuid, 'x', 'accepted', 100),
  (:'a1', pg_temp.sid(3)::uuid, 'x', 'returned', 100), (:'a1', pg_temp.sid(4)::uuid, 'x', 'reviewing', 80),
  (:'a1', pg_temp.sid(6)::uuid, 'x', 'submitted', 70);

-- ===== Рейтинг =====
do $$ declare r record; begin
  perform set_config('request.jwt.claim.sub', '00000002-0000-0000-0000-000000000000', false);
  set local role authenticated;
  if (select count(*) from leaderboard()) <> 9 then raise exception 'ТОП-9: 9 катар болушу керек'; end if;
  select * into r from leaderboard() where rank = 1;
  if r.full_name <> 'Нурсултан Асанов' or r.points <> 185 or r.progress <> 67 then raise exception 'ТЕСТ: 1-орун туура эмес %', r; end if;
  select * into r from leaderboard() where rank = 2;
  if r.full_name <> 'Айдана Сатарова' or r.points <> 100 then raise exception 'ТЕСТ: теңдикте аты боюнча (Айдана) 2-орунда болушу керек %', r; end if;
  select * into r from leaderboard() where rank = 3;
  if r.full_name <> 'Бекзат Эмилбеков' or not r.is_me then raise exception 'ТЕСТ: 3-орунда Бекзат, is_me=true %', r; end if;
  if (select count(*) from leaderboard() where is_me) <> 1 then raise exception 'ТЕСТ: is_me бирөөдө'; end if;
  -- returned / reviewing / submitted упай бербейт
  if exists (select 1 from leaderboard() where points not in (185, 100, 0)) then raise exception 'ТЕСТ: кабыл алынбаган тапшыруу упай берди'; end if;
  -- my_rating менен leaderboard бирдей эреже
  select * into r from my_rating();
  if r.rank <> 3 or r.points <> 100 or r.points_to_next <> 0 or r.total <> 11 then raise exception 'ТЕСТ: my_rating %', r; end if;
  reset role;
end $$;
do $$ declare r record; begin
  perform set_config('request.jwt.claim.sub', '00000001-0000-0000-0000-000000000000', false);
  set local role authenticated;
  select * into r from my_rating();
  if r.rank <> 1 or r.points_to_next is not null then raise exception 'ТЕСТ: 1-орундун my_rating %', r; end if;
  reset role;
  perform set_config('request.jwt.claim.sub', '0000000b-0000-0000-0000-000000000000', false);
  set local role authenticated;
  select * into r from my_rating();
  if r.rank <> 11 then raise exception 'ТЕСТ: топтон тышкары студенттин орду 11 болушу керек %', r; end if;
  if exists (select 1 from leaderboard() where full_name = 'Студент 11') then raise exception 'ТЕСТ: 11-орун ТОП-9да чыкпашы керек'; end if;
  reset role;
end $$;
select testh.act(:'t1');
select testh.expect_count('select 1 from leaderboard() where is_me', 0, 'мугалимдин өз катары жок');
reset role;
select testh.act('');
select testh.expect_count('select 1 from leaderboard()', 0, 'кирбеген колдонуучу рейтингди көрбөйт');
reset role;
-- Эреже өзгөрмөйт: упай ашса орун өзгөрөт
update submissions set status = 'accepted', score = 99 where student_id = pg_temp.sid(3)::uuid;
do $$ begin
  if (select rank from rating_all() where user_id = '00000003-0000-0000-0000-000000000000') <> 4 then raise exception 'ТЕСТ: 99 упай 4-орунда болушу керек (185,100,100,99)'; end if;
end $$;
-- кайра түшүрүү
update submissions set status = 'returned', score = 100 where student_id = pg_temp.sid(3)::uuid;

-- ===== Пикирлер =====
select testh.act(pg_temp.sid(1));
insert into feedback (rating, body) values (5, 'Академия өтө жакшы, мугалимдер жардам берет.');
select testh.expect_fail($q$insert into feedback (rating, body) values (6, 'Жетиштүү узундуктагы текст')$q$, 'рейтинг 6');
select testh.expect_fail($q$insert into feedback (rating, body) values (0, 'Жетиштүү узундуктагы текст')$q$, 'рейтинг 0');
select testh.expect_fail($q$insert into feedback (rating, body) values (4, 'кыска')$q$, 'өтө кыска текст');
select testh.expect_fail($q$insert into feedback (rating, body) values (4, '          ')$q$, 'бош боштуктар');
select testh.expect_fail($q$insert into feedback (rating, body, status) values (4, 'Өзүм жарыялайм деп аракет', 'approved')$q$, 'өзү approved коёт');
select testh.expect_fail($q$insert into feedback (student_id, rating, body) values ('00000002-0000-0000-0000-000000000000', 4, 'Башка студенттин атынан жазам')$q$, 'башка студенттин атынан');
insert into feedback (rating, body) values (3, 'Экинчи пикир, кеңири жазам азыр.');
insert into feedback (rating, body) values (2, 'Үчүнчү пикир, дагы бир сыноо.');
select testh.expect_fail($q$insert into feedback (rating, body) values (4, 'Төртүнчү пикир суткада болбойт')$q$, 'суткада 3төн ашык');
select testh.expect_fail($q$update feedback set status = 'approved'$q$, 'студент өзү approved кылат');
select testh.expect_fail($q$update feedback set body = 'өзгөртүү аракети бар экен'$q$, 'студент мазмунду өзгөртөт');
select testh.expect_count('select 1 from feedback', 3, 'студент өз пикирлерин көрөт');
reset role;

select testh.act(pg_temp.sid(2));
select testh.expect_count('select 1 from feedback', 0, 'студент 2 башка студенттин пикирин көрбөйт');
select testh.expect_count('select 1 from public_feedback()', 0, 'модерацияланбаган пикир көрүнбөйт');
reset role;

select testh.act(:'t1');
select testh.expect_fail($q$insert into feedback (rating, body) values (5, 'Мугалим пикир калтыра албайт')$q$, 'мугалим пикир калтырат');
select testh.expect_count('select 1 from feedback', 0, 'мугалим пикирлерди көрбөйт');
select testh.expect_fail($q$update feedback set status = 'approved'$q$, 'мугалим модерациялайт');
reset role;

-- Админ
select testh.act(:'adm');
select testh.expect_count('select 1 from feedback', 3, 'админ баарын көрөт');
select testh.expect_fail($q$update feedback set body = 'админ мазмунду өзгөртөт 123'$q$, 'админ мазмунду өзгөртөт');
select testh.expect_fail($q$update feedback set status = 'pending'$q$, 'админ pending кылат');
update feedback set status = 'approved' where rating = 5;
update feedback set status = 'rejected', moderation_note = 'Орунсуз' where rating = 3;
select testh.expect_count($q$select 1 from feedback where moderated_by = 'dddddddd-dddd-dddd-dddd-dddddddddddd' and moderated_at is not null$q$, 2, 'модератор жана убакыт жазылды');
reset role;

select testh.act(pg_temp.sid(2));
select testh.expect_count('select 1 from public_feedback()', 1, 'жалаң approved көрүнөт (rejected жана pending жок)');
select testh.expect_count($q$select 1 from public_feedback() where author = 'Нурсултан А.'$q$, 1, 'автордун аты кыскартылат');
select testh.expect_count('select 1 from feedback', 0, 'таблицага түз жетүү жок');
reset role;
select testh.act(pg_temp.sid(1));
select testh.expect_count($q$select 1 from feedback where status = 'rejected' and moderation_note = 'Орунсуз'$q$, 1, 'студент өз пикиринин статусун жана себебин көрөт');
reset role;
select 'БАРДЫК ТЕСТТЕР ӨТТҮ' as result;
