-- Mis Cuentas — Etapa 0
-- Import this migration in a new Supabase project before configuring .env.local.

create extension if not exists pgcrypto;

create type public.transaction_type as enum (
  'expense', 'income', 'reimbursement', 'internal_transfer', 'card_payment', 'adjustment', 'shared_expense'
);
create type public.payment_state as enum ('paid', 'pending', 'void');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'America/Santiago',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  account_type text not null check (account_type in ('bank', 'cash', 'credit_card', 'other')),
  institution text,
  last_four text check (last_four is null or last_four ~ '^\\d{4}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  parent_id uuid references public.categories(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_filename text not null,
  import_type text not null check (import_type in ('excel', 'csv', 'ofx')),
  status text not null default 'reviewed' check (status in ('reviewed', 'completed', 'failed')),
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  occurred_on date not null,
  amount_clp bigint not null check (amount_clp > 0),
  type public.transaction_type not null,
  payment_state public.payment_state not null default 'paid',
  description text not null,
  merchant text,
  note text,
  source_reference text,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((payment_state <> 'void') or (voided_at is not null and void_reason is not null))
);

create table public.recurring_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  account_id uuid references public.accounts(id) on delete set null,
  provider text not null,
  estimated_amount_clp bigint check (estimated_amount_clp is null or estimated_amount_clp > 0),
  due_date date not null,
  frequency text not null default 'monthly' check (frequency in ('monthly', 'quarterly', 'yearly', 'one_off')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'overdue', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.budget_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  income_clp bigint not null check (income_clp >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.budget_lines (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.budget_scenarios(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  amount_clp bigint not null check (amount_clp >= 0),
  created_at timestamptz not null default now(),
  unique (scenario_id, name)
);

create table public.utility_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  provider text not null check (provider in ('electricity', 'water')),
  period_date date not null,
  consumption numeric(12,2) not null check (consumption > 0),
  unit text not null check (unit in ('kWh', 'm3')),
  amount_clp bigint not null check (amount_clp > 0),
  created_at timestamptz not null default now(),
  unique (user_id, provider, period_date)
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  occurred_on date not null,
  workshop text not null,
  odometer_km integer not null check (odometer_km >= 0),
  services text not null,
  amount_clp bigint not null check (amount_clp > 0),
  note text,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_user_category_idx on public.transactions (user_id, category_id);
create index recurring_bills_user_due_idx on public.recurring_bills (user_id, due_date);
create index utility_readings_user_period_idx on public.utility_readings (user_id, period_date desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_user();

create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
create trigger accounts_updated_at before update on public.accounts for each row execute procedure public.set_updated_at();
create trigger categories_updated_at before update on public.categories for each row execute procedure public.set_updated_at();
create trigger transactions_updated_at before update on public.transactions for each row execute procedure public.set_updated_at();
create trigger recurring_bills_updated_at before update on public.recurring_bills for each row execute procedure public.set_updated_at();
create trigger budget_scenarios_updated_at before update on public.budget_scenarios for each row execute procedure public.set_updated_at();
create trigger vehicles_updated_at before update on public.vehicles for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.import_batches enable row level security;
alter table public.transactions enable row level security;
alter table public.recurring_bills enable row level security;
alter table public.budget_scenarios enable row level security;
alter table public.budget_lines enable row level security;
alter table public.utility_readings enable row level security;
alter table public.vehicles enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.audit_events enable row level security;

create policy "profiles are private" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "accounts are private" on public.accounts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categories are private" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "imports are private" on public.import_batches for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions are private" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "bills are private" on public.recurring_bills for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budget scenarios are private" on public.budget_scenarios for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budget lines follow scenario ownership" on public.budget_lines for all
  using (exists (select 1 from public.budget_scenarios s where s.id = scenario_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.budget_scenarios s where s.id = scenario_id and s.user_id = auth.uid()));
create policy "utilities are private" on public.utility_readings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "vehicles are private" on public.vehicles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "maintenance is private" on public.maintenance_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "audit events are private" on public.audit_events for select using (auth.uid() = user_id);
create policy "audit events can be recorded" on public.audit_events for insert with check (auth.uid() = user_id);

-- Atomic, authenticated import. The API validates the JSON with Zod before this function is called.
create or replace function public.import_migration(p_preview jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_batch uuid;
  v_item jsonb;
  v_scenario uuid;
  v_vehicle uuid;
  v_category uuid;
  v_slug text;
begin
  if v_user is null then
    raise exception 'Authentication is required for imports';
  end if;

  insert into public.import_batches (user_id, source_filename, import_type, status, summary)
  values (
    v_user,
    p_preview ->> 'sourceFileName',
    'excel',
    'reviewed',
    jsonb_build_object('generated_at', p_preview ->> 'generatedAt')
  ) returning id into v_batch;

  for v_item in select * from jsonb_array_elements(coalesce(p_preview -> 'transactions', '[]'::jsonb)) loop
    v_slug := trim(both '-' from regexp_replace(lower(v_item ->> 'category'), '[^a-z0-9]+', '-', 'g'));
    insert into public.categories (user_id, name, slug)
    values (v_user, v_item ->> 'category', v_slug)
    on conflict (user_id, slug) do update set name = excluded.name
    returning id into v_category;

    insert into public.transactions (
      user_id, import_batch_id, category_id, occurred_on, amount_clp, type,
      payment_state, description, note, source_reference
    ) values (
      v_user, v_batch, v_category, (v_item ->> 'occurredOn')::date,
      (v_item ->> 'amountClp')::bigint, (v_item ->> 'type')::public.transaction_type,
      'paid', v_item ->> 'description', nullif(v_item ->> 'note', ''), v_item ->> 'sourceId'
    );
  end loop;

  for v_item in select * from jsonb_array_elements(coalesce(p_preview -> 'budgets', '[]'::jsonb)) loop
    insert into public.budget_scenarios (user_id, name, income_clp)
    values (v_user, v_item ->> 'name', (v_item ->> 'incomeClp')::bigint)
    on conflict (user_id, name) do update set income_clp = excluded.income_clp
    returning id into v_scenario;
    delete from public.budget_lines where scenario_id = v_scenario;
    insert into public.budget_lines (scenario_id, name, amount_clp)
    select v_scenario, line ->> 'name', (line ->> 'amountClp')::bigint
    from jsonb_array_elements(coalesce(v_item -> 'lines', '[]'::jsonb)) as line;
  end loop;

  insert into public.utility_readings (
    user_id, import_batch_id, provider, period_date, consumption, unit, amount_clp
  )
  select
    v_user, v_batch, item ->> 'provider', (item ->> 'periodDate')::date,
    (item ->> 'consumption')::numeric, item ->> 'unit', (item ->> 'amountClp')::bigint
  from jsonb_array_elements(coalesce(p_preview -> 'utilityReadings', '[]'::jsonb)) as item
  on conflict (user_id, provider, period_date) do update set
    import_batch_id = excluded.import_batch_id,
    consumption = excluded.consumption,
    unit = excluded.unit,
    amount_clp = excluded.amount_clp;

  if jsonb_array_length(coalesce(p_preview -> 'maintenanceRecords', '[]'::jsonb)) > 0 then
    insert into public.vehicles (user_id, name)
    values (v_user, 'Vehículo principal')
    on conflict (user_id, name) do update set name = excluded.name
    returning id into v_vehicle;

    insert into public.maintenance_records (
      user_id, import_batch_id, vehicle_id, occurred_on, workshop, odometer_km, services, amount_clp, note
    )
    select
      v_user, v_batch, v_vehicle, (item ->> 'occurredOn')::date, item ->> 'workshop',
      (item ->> 'odometerKm')::integer, item ->> 'services', (item ->> 'amountClp')::bigint,
      nullif(item ->> 'note', '')
    from jsonb_array_elements(p_preview -> 'maintenanceRecords') as item
    where not exists (
      select 1 from public.maintenance_records mr
      where mr.user_id = v_user
        and mr.occurred_on = (item ->> 'occurredOn')::date
        and mr.workshop = item ->> 'workshop'
        and mr.amount_clp = (item ->> 'amountClp')::bigint
    );
  end if;

  update public.import_batches set status = 'completed' where id = v_batch;
  insert into public.audit_events (user_id, event_type, entity_type, entity_id, metadata)
  values (v_user, 'import_completed', 'import_batch', v_batch, jsonb_build_object(
    'transactions', jsonb_array_length(coalesce(p_preview -> 'transactions', '[]'::jsonb)),
    'utilities', jsonb_array_length(coalesce(p_preview -> 'utilityReadings', '[]'::jsonb))
  ));

  return jsonb_build_object(
    'batchId', v_batch,
    'transactions', jsonb_array_length(coalesce(p_preview -> 'transactions', '[]'::jsonb)),
    'utilityReadings', jsonb_array_length(coalesce(p_preview -> 'utilityReadings', '[]'::jsonb)),
    'maintenanceRecords', jsonb_array_length(coalesce(p_preview -> 'maintenanceRecords', '[]'::jsonb))
  );
end;
$$;

grant execute on function public.import_migration(jsonb) to authenticated;
