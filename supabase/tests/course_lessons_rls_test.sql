\set ON_ERROR_STOP on

create schema testh;
create function testh.act_as(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  execute 'set role authenticated';
end $$;
create function testh.act_as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', false);
  execute 'set role anon';
end $$;
create function testh.expect_fail(sql text, why text) returns void language plpgsql as $$
declare n bigint;
begin
  begin execute sql; get diagnostics n = row_count; exception when others then return; end;
  if sql ~* '^\s*update' and n = 0 then return; end if;
  raise exception 'Operation unexpectedly succeeded: %', why;
end $$;
create function testh.expect_count(sql text, expected int, why text) returns void language plpgsql as $$
declare n int;
begin
  execute 'select count(*) from (' || sql || ') q' into n;
  if n <> expected then
    raise exception '% (expected %, got %)', why, expected, n;
  end if;
end $$;
create function testh.expect_value(actual text, expected text, why text) returns void language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception '% (expected %, got %)', why, expected, actual;
  end if;
end $$;
grant usage on schema testh to anon, authenticated;
grant execute on all functions in schema testh to anon, authenticated;

select testh.expect_value(
  (select youtube_url from public.lessons where id = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'),
  'https://youtu.be/ABCDEFGHIJK',
  'Migration backfills existing YouTube links'
);

select testh.act_as_anon();
select testh.expect_count(
  $q$select id from public.get_course_lesson_titles('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1')$q$,
  2,
  'Anonymous users can see active-course lesson titles'
);
select testh.expect_count(
  $q$select id from public.get_course_lesson_titles('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1') where "order" = 0 and title = 'First lesson'$q$,
  1,
  'Lesson title RPC returns the zero-based database order'
);
select testh.expect_count(
  $q$select course_id from public.get_course_lesson_counts(array['c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'::uuid]) where lesson_count = 2$q$,
  1,
  'Public lesson counts expose no lesson details'
);
select testh.expect_count(
  $q$select youtube_url from public.lessons where course_id = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'$q$,
  0,
  'Anonymous users cannot read lesson details or video URLs'
);
reset role;

select testh.act_as('33333333-3333-3333-3333-333333333333');
select testh.expect_count(
  $q$select id from public.get_course_lesson_titles('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1')$q$,
  2,
  'Unenrolled students can see lesson titles'
);
select testh.expect_count(
  $q$select youtube_url from public.lessons where course_id = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'$q$,
  0,
  'Unenrolled students cannot read lesson details or video URLs'
);
select testh.expect_fail(
  $q$insert into public.lessons (id,course_id,module_id,title) values ('f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1','Unauthorized')$q$,
  'Students cannot create lessons'
);
reset role;

select testh.act_as('11111111-1111-1111-1111-111111111111');
select testh.expect_count(
  $q$select youtube_url from public.lessons where id = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1' and youtube_url = 'https://youtu.be/ABCDEFGHIJK'$q$,
  1,
  'Enrolled students can read lesson URLs'
);
reset role;

select testh.act_as('22222222-2222-2222-2222-222222222222');
select testh.expect_count(
  $q$select youtube_url from public.lessons where id = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1' and youtube_url = 'https://youtu.be/ABCDEFGHIJK'$q$,
  1,
  'Completed students retain lesson access for replay'
);
reset role;

select testh.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into public.lessons (id,course_id,module_id,title,youtube_url,sort_order) values
  ('f3f3f3f3-f3f3-f3f3-f3f3-f3f3f3f3f3f3','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1','Teacher created lesson','https://www.youtube.com/watch?v=ABCDEFGHIJK',2);
select public.move_course_lesson('e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2', -1);
select testh.expect_count(
  $q$select id from public.lessons where course_id = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1' and sort_order = 0 and id = 'e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2'$q$,
  1,
  'Assigned teachers can reorder lessons'
);
select public.ensure_course_lesson_module('c3c3c3c3-c3c3-c3c3-c3c3-c3c3c3c3c3c3');
select testh.expect_count(
  $q$select id from public.course_modules where course_id = 'c3c3c3c3-c3c3-c3c3-c3c3-c3c3c3c3c3c3'$q$,
  1,
  'Assigned teachers can create the required default module'
);
select testh.expect_fail(
  $q$insert into public.lessons (id,course_id,module_id,title) values ('f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2','c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2','d2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2','Other teacher course')$q$,
  'Teachers cannot create lessons for another teacher course'
);
reset role;

select testh.act_as('cccccccc-cccc-cccc-cccc-cccccccccccc');
select testh.expect_count('select id from public.lessons', 4, 'Admins can read lessons from every course');
insert into public.lessons (id,course_id,module_id,title,sort_order) values
  ('f4f4f4f4-f4f4-f4f4-f4f4-f4f4f4f4f4f4','c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2','d2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2','Admin created lesson',1);
update public.lessons set title = 'Admin updated lesson'
where id = 'f4f4f4f4-f4f4-f4f4-f4f4-f4f4f4f4f4f4';
delete from public.lessons
where id = 'f4f4f4f4-f4f4-f4f4-f4f4-f4f4f4f4f4f4';
select testh.expect_count('select id from public.lessons', 4, 'Admins can create, update and delete lessons');
reset role;

select 'COURSE LESSON RLS TESTS PASSED' as result;
