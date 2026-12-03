-- 0007: Store privacy. Default: only users with the store_owner role can read or write store data.
-- If families.store_shared_with_family is true, every family member can READ (never write).

create function public.can_write_store() returns boolean
language sql stable security definer set search_path = public as $$
  select public.current_user_role() = 'store_owner'
$$;

create function public.can_read_store() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    join public.families f on f.id = p.family_id
    where p.id = auth.uid() and p.deleted_at is null
      and (p.role = 'store_owner' or f.store_shared_with_family)
  )
$$;

alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.restocks enable row level security;
alter table public.store_expenses enable row level security;
alter table public.credit_entries enable row level security;

revoke all on public.products, public.customers, public.sales, public.restocks,
  public.store_expenses, public.credit_entries from anon, authenticated;
grant select on public.products, public.customers, public.sales, public.restocks,
  public.store_expenses, public.credit_entries to authenticated;

-- Direct writes: products, customers, store_expenses only (sales, restocks and credit entries
-- are written by the RPCs in 0008). family_id is never updatable. Deleting is via an RPC.
grant insert (id, family_id, name, unit_cost_centavos, unit_price_centavos, stock_qty,
  low_stock_threshold) on public.products to authenticated;
grant update (name, unit_cost_centavos, unit_price_centavos, stock_qty, low_stock_threshold)
  on public.products to authenticated;
grant insert (id, family_id, name, note) on public.customers to authenticated;
grant update (name, note) on public.customers to authenticated;
grant insert (id, family_id, amount_centavos, category, note, occurred_at)
  on public.store_expenses to authenticated;
grant update (amount_centavos, category, note, occurred_at)
  on public.store_expenses to authenticated;

create policy products_select on public.products for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy customers_select on public.customers for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy sales_select on public.sales for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy restocks_select on public.restocks for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy store_expenses_select on public.store_expenses for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy credit_entries_select on public.credit_entries for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());

create policy products_insert on public.products for insert to authenticated
  with check (family_id = public.current_family_id() and public.can_write_store());
create policy products_update on public.products for update to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_write_store())
  with check (family_id = public.current_family_id());

create policy customers_insert on public.customers for insert to authenticated
  with check (family_id = public.current_family_id() and public.can_write_store());
create policy customers_update on public.customers for update to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_write_store())
  with check (family_id = public.current_family_id());

create policy store_expenses_insert on public.store_expenses for insert to authenticated
  with check (family_id = public.current_family_id() and public.can_write_store());
create policy store_expenses_update on public.store_expenses for update to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_write_store())
  with check (family_id = public.current_family_id());
