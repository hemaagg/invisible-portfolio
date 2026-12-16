-- Security hardening. Run once, after schema.sql.

-- Least privilege: the app never needs these, and TRUNCATE is not subject to Row Level Security.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- Cap the size of free-form JSON columns.
alter table public.households add constraint households_none_size check (octet_length(none::text) <= 2048);
alter table public.scenarios add constraint scenarios_shock_size check (octet_length(shock::text) <= 16384);
alter table public.reports add constraint reports_household_size check (octet_length(household::text) <= 1048576);
alter table public.reports add constraint reports_shock_size check (octet_length(shock::text) <= 16384);

-- Cap how many rows one account or household can create, so nobody can fill the database.
create function public.enforce_row_cap() returns trigger
language plpgsql set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where %I = $1', tg_table_name, tg_argv[0])
    into n using (to_jsonb(new)->>tg_argv[0])::uuid;
  if n >= tg_argv[1]::int then
    raise exception 'Storage limit reached. Delete something you no longer need and try again.';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_row_cap() from public, anon, authenticated;

create trigger row_cap before insert on public.households for each row execute function public.enforce_row_cap('user_id', '50');
create trigger row_cap before insert on public.reports for each row execute function public.enforce_row_cap('user_id', '500');
create trigger row_cap before insert on public.assets for each row execute function public.enforce_row_cap('household_id', '500');
create trigger row_cap before insert on public.liabilities for each row execute function public.enforce_row_cap('household_id', '500');
create trigger row_cap before insert on public.incomes for each row execute function public.enforce_row_cap('household_id', '500');
create trigger row_cap before insert on public.expenses for each row execute function public.enforce_row_cap('household_id', '500');
create trigger row_cap before insert on public.scenarios for each row execute function public.enforce_row_cap('household_id', '100');
