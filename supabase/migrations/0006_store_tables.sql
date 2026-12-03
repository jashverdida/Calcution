-- 0006: Store (sari-sari) tables. Access rules are in 0007, write RPCs in 0008.
-- Money is integer centavos. Sales snapshot price and cost at the time of sale.
-- products.stock_qty is kept correct by triggers on sales and restocks; it may go negative
-- (selling before restocking is allowed, the app warns).

create type public.credit_type as enum ('charge', 'payment');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  name text not null check (length(trim(name)) > 0),
  unit_cost_centavos bigint not null check (unit_cost_centavos >= 0),
  unit_price_centavos bigint not null check (unit_price_centavos > 0),
  stock_qty int not null default 0,
  low_stock_threshold int not null default 0 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  name text not null check (length(trim(name)) > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  product_id uuid not null references public.products (id),
  qty int not null check (qty > 0),
  -- Snapshots: editing the product later never changes past profit.
  unit_price_centavos bigint not null check (unit_price_centavos > 0),
  unit_cost_centavos bigint not null check (unit_cost_centavos >= 0),
  sold_at timestamptz not null default now(),
  sold_by uuid not null references public.profiles (id),
  -- Set when sold on credit (utang); a matching credit_entries charge exists.
  customer_id uuid references public.customers (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.restocks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  product_id uuid not null references public.products (id),
  qty int not null check (qty > 0),
  unit_cost_centavos bigint not null check (unit_cost_centavos >= 0),
  restocked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.store_expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  amount_centavos bigint not null check (amount_centavos > 0),
  category text not null check (length(trim(category)) > 0),
  note text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.credit_entries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  customer_id uuid not null references public.customers (id),
  type public.credit_type not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  occurred_at timestamptz not null default now(),
  sale_id uuid references public.sales (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index products_family_idx on public.products (family_id);
create index customers_family_idx on public.customers (family_id);
create index sales_family_sold_idx on public.sales (family_id, sold_at desc);
create index sales_product_idx on public.sales (product_id);
create index restocks_family_idx on public.restocks (family_id, restocked_at desc);
create index store_expenses_family_idx on public.store_expenses (family_id, occurred_at desc);
create index credit_entries_customer_idx on public.credit_entries (customer_id, occurred_at desc);

create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();
create trigger sales_set_updated_at before update on public.sales
  for each row execute function public.set_updated_at();
create trigger restocks_set_updated_at before update on public.restocks
  for each row execute function public.set_updated_at();
create trigger store_expenses_set_updated_at before update on public.store_expenses
  for each row execute function public.set_updated_at();
create trigger credit_entries_set_updated_at before update on public.credit_entries
  for each row execute function public.set_updated_at();

-- Stock follows sales and restocks (and their voids), so clients never write stock directly
-- when selling or restocking.
create function public.apply_sale_stock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.deleted_at is null then
    update public.products set stock_qty = stock_qty - new.qty where id = new.product_id;
  elsif tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null then
    update public.products set stock_qty = stock_qty + old.qty where id = old.product_id;
  end if;
  return new;
end;
$$;

create function public.apply_restock_stock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.deleted_at is null then
    update public.products set stock_qty = stock_qty + new.qty where id = new.product_id;
  elsif tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null then
    update public.products set stock_qty = stock_qty - old.qty where id = old.product_id;
  end if;
  return new;
end;
$$;

create trigger sales_apply_stock after insert or update on public.sales
  for each row execute function public.apply_sale_stock();
create trigger restocks_apply_stock after insert or update on public.restocks
  for each row execute function public.apply_restock_stock();
