-- Access-control test for schema.sql. Paste into the Supabase SQL Editor and run.
-- It ends by raising an exception ON PURPOSE: that prints the results and rolls everything back,
-- so no test users or rows are left behind.
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); ha uuid; hb uuid; n int; out text := '';
  p jsonb := '{"name":"A","targetMonths":6,"none":{},"assets":[{"id":"x","category":"savings","name":"s","value":100}],"liabilities":[],"incomes":[],"expenses":[]}';
begin
  insert into auth.users (id, email) values (a, 'rls-a@example.invalid'), (b, 'rls-b@example.invalid');
  select count(*) into n from public.profiles where id in (a,b);
  out := out || format('1 signup trigger creates profiles (want 2): %s%s', n, E'\n');

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role','authenticated')::text, true);
  set local role authenticated;
  ha := public.save_household(null, p, '[{"id":"s1","name":"job loss","shock":{}}]');
  select count(*) into n from public.assets; out := out || format('2 A sees own asset (want 1): %s%s', n, E'\n');
  insert into public.reports (household_id, household, shock) values (ha, p, '{}');

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role','authenticated')::text, true);
  select count(*) into n from public.households; out := out || format('3 B sees A households (want 0): %s%s', n, E'\n');
  select (select count(*) from public.assets)+(select count(*) from public.scenarios)+(select count(*) from public.reports) into n;
  out := out || format('4 B sees A assets/scenarios/reports (want 0): %s%s', n, E'\n');
  update public.assets set value = 1; get diagnostics n = row_count;
  out := out || format('5 B updates A rows (want 0): %s%s', n, E'\n');
  delete from public.households where id = ha; get diagnostics n = row_count;
  out := out || format('6 B deletes A household (want 0): %s%s', n, E'\n');
  begin perform public.save_household(ha, p, '[]'); out := out || E'7 B overwrites via rpc: ALLOWED (bad)\n';
  exception when others then out := out || format('7 B overwrites via rpc: blocked (%s)%s', sqlerrm, E'\n'); end;
  begin insert into public.assets (household_id, id, category) values (ha, 'evil', 'cash'); out := out || E'8 B attaches row to A household: ALLOWED (bad)\n';
  exception when others then out := out || format('8 B attaches row to A household: blocked (%s)%s', sqlerrm, E'\n'); end;
  begin insert into public.assets (household_id, user_id, id, category) values (ha, a, 'evil', 'cash'); out := out || E'9 B forges user_id=A: ALLOWED (bad)\n';
  exception when others then out := out || format('9 B forges user_id=A: blocked (%s)%s', sqlerrm, E'\n'); end;
  hb := public.save_household(null, p, '[]');

  reset role;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin select count(*) into n from public.households; out := out || E'10 anon reads households: ALLOWED (bad)\n';
  exception when insufficient_privilege then out := out || E'10 anon reads households: blocked\n'; end;
  begin perform public.save_household(null, p, '[]'); out := out || E'11 anon calls save: ALLOWED (bad)\n';
  exception when insufficient_privilege then out := out || E'11 anon calls save: blocked\n'; end;
  begin perform public.delete_my_account(); out := out || E'12 anon calls delete_my_account: ALLOWED (bad)\n';
  exception when insufficient_privilege then out := out || E'12 anon calls delete_my_account: blocked\n'; end;

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role','authenticated')::text, true);
  set local role authenticated;
  perform public.delete_my_account();
  reset role;
  select (select count(*) from public.households where user_id=a)+(select count(*) from public.assets where user_id=a)+(select count(*) from public.scenarios where user_id=a)+(select count(*) from public.reports where user_id=a)+(select count(*) from public.profiles where id=a)+(select count(*) from auth.users where id=a) into n;
  out := out || format('13 rows left after A deletes account (want 0): %s%s', n, E'\n');
  select count(*) into n from public.households where user_id = b;
  out := out || format('14 B untouched by A deletion (want 1): %s%s', n, E'\n');
  raise exception E'RESULTS (rolled back)\n%', out;
end $$;
