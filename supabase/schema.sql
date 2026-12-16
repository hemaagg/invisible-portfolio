-- The Invisible Portfolio: database schema, Row Level Security and helper functions.
-- Run once in the Supabase dashboard: SQL Editor → paste this file → Run.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 120),
  target_months int not null default 6 check (target_months between 1 and 60),
  none jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Child tables carry user_id and reference (household_id, user_id) together,
-- so a row can never be attached to somebody else's household.
create table public.assets (
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) <= 80),
  category text not null check (category in ('cash','savings','current','fixed_deposit','recurring_deposit','mutual_fund','equity','bonds','gsec','gold','residential_property','commercial_property','other')),
  name text not null default '' check (char_length(name) <= 120),
  value numeric check (value >= 0),
  tier int check (tier between 1 and 4),
  haircut numeric check (haircut between 0 and 100),
  primary key (household_id, id),
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

create table public.liabilities (
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) <= 80),
  category text not null check (category in ('home','education','personal','vehicle','credit_card','other')),
  name text not null default '' check (char_length(name) <= 120),
  balance numeric check (balance >= 0),
  rate numeric check (rate between 0 and 100),
  payment numeric check (payment >= 0),
  months int check (months between 0 and 720),
  floating boolean not null default false,
  primary key (household_id, id),
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

create table public.incomes (
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) <= 80),
  category text not null check (category in ('salary','business','freelance','rental','interest','investment','other')),
  name text not null default '' check (char_length(name) <= 120),
  monthly numeric check (monthly >= 0),
  stable boolean not null,
  primary key (household_id, id),
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

create table public.expenses (
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) <= 80),
  category text not null check (category in ('housing','food','transport','education','healthcare','utilities','insurance','family','discretionary','other')),
  name text not null default '' check (char_length(name) <= 120),
  monthly numeric check (monthly >= 0),
  essential boolean not null,
  primary key (household_id, id),
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

create table public.scenarios (
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) <= 80),
  name text not null check (char_length(name) <= 120),
  shock jsonb not null,
  primary key (household_id, id),
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

-- A dated copy of the household as it was. Used to regenerate a past report
-- and to compare the household's position over time.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  household jsonb not null,
  shock jsonb not null,
  foreign key (household_id, user_id) references public.households (id, user_id) on delete cascade
);

do $$
declare t text;
begin
  foreach t in array array['households','assets','liabilities','incomes','expenses','scenarios','reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "owner only" on public.profiles for select to authenticated using ((select auth.uid()) = id);
revoke all on public.profiles from anon;
grant select on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Saves a household and all its rows in one transaction. Runs with the caller's
-- privileges (security invoker), so Row Level Security applies to every statement.
create function public.save_household(p_id uuid, p jsonb, p_scenarios jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_id is null then
    insert into public.households (name, target_months, none)
      values (p->>'name', (p->>'targetMonths')::int, coalesce(p->'none', '{}')) returning id into hid;
  else
    update public.households set name = p->>'name', target_months = (p->>'targetMonths')::int,
      none = coalesce(p->'none', '{}'), updated_at = now() where id = p_id returning id into hid;
    if hid is null then raise exception 'household not found'; end if;
  end if;
  delete from public.assets where household_id = hid;
  delete from public.liabilities where household_id = hid;
  delete from public.incomes where household_id = hid;
  delete from public.expenses where household_id = hid;
  delete from public.scenarios where household_id = hid;
  insert into public.assets (household_id, id, category, name, value, tier, haircut)
    select hid, id, category, name, value, tier, haircut from jsonb_to_recordset(p->'assets')
    as x(id text, category text, name text, value numeric, tier int, haircut numeric);
  insert into public.liabilities (household_id, id, category, name, balance, rate, payment, months, floating)
    select hid, id, category, name, balance, rate, payment, months, floating from jsonb_to_recordset(p->'liabilities')
    as x(id text, category text, name text, balance numeric, rate numeric, payment numeric, months int, floating boolean);
  insert into public.incomes (household_id, id, category, name, monthly, stable)
    select hid, id, category, name, monthly, stable from jsonb_to_recordset(p->'incomes')
    as x(id text, category text, name text, monthly numeric, stable boolean);
  insert into public.expenses (household_id, id, category, name, monthly, essential)
    select hid, id, category, name, monthly, essential from jsonb_to_recordset(p->'expenses')
    as x(id text, category text, name text, monthly numeric, essential boolean);
  insert into public.scenarios (household_id, id, name, shock)
    select hid, id, name, shock from jsonb_to_recordset(p_scenarios) as x(id text, name text, shock jsonb);
  return hid;
end $$;
revoke execute on function public.save_household(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_household(uuid, jsonb, jsonb) to authenticated;

-- Lets a signed-in person delete their own account. Cascades to every table above.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
