\set ON_ERROR_STOP on
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
update profiles set full_name = 'Эски Ат' where id = '11111111-1111-1111-1111-111111111111';
update profiles set full_name = 'Башка Адам' where id = '22222222-2222-2222-2222-222222222222';
select testh.act('11111111-1111-1111-1111-111111111111');
do $$ begin
  if update_my_name('  Айбек   Токтогулов ') <> 'Айбек Токтогулов' then raise exception 'ТЕСТ: боштуктар тазаланышы керек'; end if;
  if (select full_name from profiles where id = '11111111-1111-1111-1111-111111111111') <> 'Айбек Токтогулов' then raise exception 'ТЕСТ: ат өзгөрбөдү'; end if;
end $$;
select testh.expect_fail($q$select update_my_name('А')$q$, 'өтө кыска ат');
select testh.expect_fail($q$select update_my_name('   ')$q$, 'бош ат');
select testh.expect_fail($q$select update_my_name(repeat('а', 61))$q$, 'өтө узун ат');
select testh.expect_fail($q$update profiles set role = 'teacher' where id = auth.uid()$q$, 'роль өзгөртүү');
select testh.expect_fail($q$update profiles set is_admin = true where id = auth.uid()$q$, 'админ болуп алуу');
select testh.expect_fail($q$update profiles set full_name = 'Хак' where id = '22222222-2222-2222-2222-222222222222'$q$, 'бөтөндүн атын өзгөртүү');
reset role;
do $$ begin
  if (select full_name from profiles where id = '22222222-2222-2222-2222-222222222222') <> 'Башка Адам' then raise exception 'ТЕСТ: бөтөндүн аты өзгөрүп калды'; end if;
  if (select role from profiles where id = '11111111-1111-1111-1111-111111111111') <> 'student' then raise exception 'ТЕСТ: роль өзгөрдү'; end if;
end $$;
-- кирбеген колдонуучу
select testh.act('');
select testh.expect_fail($q$select update_my_name('Аноним')$q$, 'кирбеген колдонуучу');
reset role;
select 'БАРДЫК ТЕСТТЕР ӨТТҮ' as result;
