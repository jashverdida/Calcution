-- 0009: offline sync support.
-- 1. RPCs accept the client's own timestamps (and, for sales, the price/cost the client saw), so
--    something recorded offline keeps its real time and price when it syncs later. Old
--    signatures are dropped so PostgREST has one unambiguous function per name.
-- 2. stock_adjustments: recounts are stored as +/- deltas so an offline recount cannot overwrite
--    sales made on another phone.
-- 3. Realtime: tables are published so other family members' changes arrive live.

-- Rejects timestamps more than 10 minutes in the future (wrong device clocks).
create function public.check_not_future(p_ts timestamptz) returns timestamptz
language plpgsql immutable as $$
begin
  if p_ts is not null and p_ts > now() + interval '10 minutes' then
    raise exception 'Date is in the future';
  end if;
  return p_ts;
end;
$$;

drop function public.log_sale(uuid, uuid, int, uuid, uuid);
drop function public.log_restock(uuid, uuid, int, bigint, boolean);
drop function public.record_credit_payment(uuid, uuid, bigint);
drop function public.mark_bill_paid(uuid, text, bigint, uuid, uuid);

create function public.log_sale(
  p_id uuid, p_product_id uuid, p_qty int,
  p_customer_id uuid default null, p_credit_id uuid default null,
  p_unit_price_centavos bigint default null, p_unit_cost_centavos bigint default null,
  p_sold_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  product public.products;
  price bigint;
  cost bigint;
  sold timestamptz := coalesce(public.check_not_future(p_sold_at), now());
begin
  if not public.can_write_store() then raise exception 'Only the store owner can record sales'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be more than 0'; end if;
  if exists (select 1 from public.sales where id = p_id) then return p_id; end if; -- idempotent

  select * into product from public.products
    where id = p_product_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Product not found'; end if;

  -- Use the price and cost the seller saw; fall back to the current ones.
  price := coalesce(p_unit_price_centavos, product.unit_price_centavos);
  cost := coalesce(p_unit_cost_centavos, product.unit_cost_centavos);
  if price <= 0 or cost < 0 then raise exception 'Invalid price or cost'; end if;

  if p_customer_id is not null then
    if p_credit_id is null then raise exception 'A credit id is required for utang sales'; end if;
    if not exists (select 1 from public.customers
      where id = p_customer_id and family_id = product.family_id and deleted_at is null) then
      raise exception 'Customer not found';
    end if;
  end if;

  insert into public.sales
    (id, family_id, product_id, qty, unit_price_centavos, unit_cost_centavos, sold_at, sold_by,
     customer_id)
  values (p_id, product.family_id, product.id, p_qty, price, cost, sold, auth.uid(), p_customer_id);

  if p_customer_id is not null then
    insert into public.credit_entries
      (id, family_id, customer_id, type, amount_centavos, occurred_at, sale_id)
    values (p_credit_id, product.family_id, p_customer_id, 'charge', p_qty * price, sold, p_id);
  end if;
  return p_id;
end;
$$;

create function public.log_restock(
  p_id uuid, p_product_id uuid, p_qty int, p_unit_cost_centavos bigint, p_update_cost boolean,
  p_restocked_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  product public.products;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can restock'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be more than 0'; end if;
  if p_unit_cost_centavos is null or p_unit_cost_centavos < 0 then raise exception 'Invalid cost'; end if;
  if exists (select 1 from public.restocks where id = p_id) then return p_id; end if; -- idempotent

  select * into product from public.products
    where id = p_product_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Product not found'; end if;

  insert into public.restocks (id, family_id, product_id, qty, unit_cost_centavos, restocked_at)
  values (p_id, product.family_id, product.id, p_qty, p_unit_cost_centavos,
          coalesce(public.check_not_future(p_restocked_at), now()));
  if p_update_cost then
    update public.products set unit_cost_centavos = p_unit_cost_centavos where id = product.id;
  end if;
  return p_id;
end;
$$;

create function public.record_credit_payment(
  p_id uuid, p_customer_id uuid, p_amount_centavos bigint, p_occurred_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  customer public.customers;
  owed bigint;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can record payments'; end if;
  if p_amount_centavos is null or p_amount_centavos <= 0 then raise exception 'Amount must be more than 0'; end if;
  if exists (select 1 from public.credit_entries where id = p_id) then return p_id; end if; -- idempotent

  select * into customer from public.customers
    where id = p_customer_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Customer not found'; end if;

  select coalesce(sum(case type when 'charge' then amount_centavos else -amount_centavos end), 0)
    into owed from public.credit_entries
    where customer_id = p_customer_id and deleted_at is null;
  if p_amount_centavos > owed then raise exception 'Payment is more than what is owed'; end if;

  insert into public.credit_entries (id, family_id, customer_id, type, amount_centavos, occurred_at)
  values (p_id, customer.family_id, customer.id, 'payment', p_amount_centavos,
          coalesce(public.check_not_future(p_occurred_at), now()));
  return p_id;
end;
$$;

create function public.mark_bill_paid(
  p_bill_id uuid, p_period text, p_amount_centavos bigint, p_payment_id uuid, p_entry_id uuid,
  p_paid_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  bill public.bills;
  existing uuid;
  paid timestamptz := coalesce(public.check_not_future(p_paid_at), now());
begin
  if auth.uid() is null or public.current_family_id() is null then
    raise exception 'Not signed in to a family';
  end if;
  if p_period !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Invalid period'; end if;
  if p_amount_centavos is null or p_amount_centavos <= 0 then
    raise exception 'Amount must be more than 0';
  end if;

  select * into bill from public.bills
    where id = p_bill_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Bill not found'; end if;

  select id into existing from public.bill_payments
    where bill_id = p_bill_id and period = p_period and deleted_at is null;
  if existing is not null then return existing; end if;

  insert into public.household_entries
    (id, family_id, type, amount_centavos, category, note, created_by, occurred_at,
     source_bill_payment_id)
  values
    (p_entry_id, bill.family_id, 'expense', p_amount_centavos, 'Bills',
     bill.name || ' · ' || p_period, auth.uid(), paid, p_payment_id);

  insert into public.bill_payments
    (id, family_id, bill_id, period, amount_centavos, paid_at, paid_by, household_entry_id)
  values
    (p_payment_id, bill.family_id, p_bill_id, p_period, p_amount_centavos, paid, auth.uid(),
     p_entry_id);

  return p_payment_id;
end;
$$;

-- Stock recounts as deltas (idempotent on the adjustment id).
create table public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  product_id uuid not null references public.products (id),
  delta int not null check (delta <> 0),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index stock_adjustments_product_idx on public.stock_adjustments (product_id);
create trigger stock_adjustments_set_updated_at before update on public.stock_adjustments
  for each row execute function public.set_updated_at();

alter table public.stock_adjustments enable row level security;
revoke all on public.stock_adjustments from anon, authenticated;
grant select on public.stock_adjustments to authenticated;
create policy stock_adjustments_select on public.stock_adjustments for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());

create function public.adjust_stock(p_id uuid, p_product_id uuid, p_delta int) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  product public.products;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can adjust stock'; end if;
  if p_delta is null or p_delta = 0 then raise exception 'Adjustment cannot be 0'; end if;
  if exists (select 1 from public.stock_adjustments where id = p_id) then return p_id; end if; -- idempotent

  select * into product from public.products
    where id = p_product_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Product not found'; end if;

  insert into public.stock_adjustments (id, family_id, product_id, delta, created_by)
  values (p_id, product.family_id, product.id, p_delta, auth.uid());
  update public.products set stock_qty = stock_qty + p_delta where id = product.id;
  return p_id;
end;
$$;

revoke execute on function public.check_not_future, public.log_sale, public.log_restock,
  public.record_credit_payment, public.mark_bill_paid, public.adjust_stock from public, anon;
grant execute on function public.check_not_future, public.log_sale, public.log_restock,
  public.record_credit_payment, public.mark_bill_paid, public.adjust_stock to authenticated;

-- Realtime: other family members' changes arrive live (RLS still decides who receives what).
do $$
declare
  t text;
begin
  foreach t in array array[
    'families', 'profiles', 'household_entries', 'bills', 'bill_payments',
    'products', 'customers', 'sales', 'restocks', 'store_expenses', 'credit_entries'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end;
$$;
