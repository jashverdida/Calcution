-- 0008: Store write RPCs. All are SECURITY DEFINER, authenticated only, and re-check
-- can_write_store() themselves. Each takes client-generated ids and is idempotent where noted.

create function public.log_sale(
  p_id uuid, p_product_id uuid, p_qty int,
  p_customer_id uuid default null, p_credit_id uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  product public.products;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can record sales'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be more than 0'; end if;
  if exists (select 1 from public.sales where id = p_id) then return p_id; end if; -- idempotent

  select * into product from public.products
    where id = p_product_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Product not found'; end if;

  if p_customer_id is not null then
    if p_credit_id is null then raise exception 'A credit id is required for utang sales'; end if;
    if not exists (select 1 from public.customers
      where id = p_customer_id and family_id = product.family_id and deleted_at is null) then
      raise exception 'Customer not found';
    end if;
  end if;

  -- Snapshot the price and cost at the time of sale.
  insert into public.sales
    (id, family_id, product_id, qty, unit_price_centavos, unit_cost_centavos, sold_by, customer_id)
  values
    (p_id, product.family_id, product.id, p_qty, product.unit_price_centavos,
     product.unit_cost_centavos, auth.uid(), p_customer_id);

  if p_customer_id is not null then
    insert into public.credit_entries (id, family_id, customer_id, type, amount_centavos, sale_id)
    values (p_credit_id, product.family_id, p_customer_id, 'charge',
            p_qty * product.unit_price_centavos, p_id);
  end if;
  return p_id;
end;
$$;

-- Voids a sale: restores stock (trigger) and removes its utang charge.
create function public.void_sale(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_write_store() then raise exception 'Only the store owner can void sales'; end if;
  update public.sales set deleted_at = now()
    where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  if not found then raise exception 'Sale not found'; end if;
  update public.credit_entries set deleted_at = now() where sale_id = p_id and deleted_at is null;
end;
$$;

create function public.log_restock(
  p_id uuid, p_product_id uuid, p_qty int, p_unit_cost_centavos bigint, p_update_cost boolean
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

  insert into public.restocks (id, family_id, product_id, qty, unit_cost_centavos)
  values (p_id, product.family_id, product.id, p_qty, p_unit_cost_centavos);
  if p_update_cost then
    update public.products set unit_cost_centavos = p_unit_cost_centavos where id = product.id;
  end if;
  return p_id;
end;
$$;

create function public.void_restock(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_write_store() then raise exception 'Only the store owner can void restocks'; end if;
  update public.restocks set deleted_at = now()
    where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  if not found then raise exception 'Restock not found'; end if;
end;
$$;

-- Records a utang payment (partial allowed). Refuses to take more than what is owed.
create function public.record_credit_payment(p_id uuid, p_customer_id uuid, p_amount_centavos bigint)
returns uuid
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

  insert into public.credit_entries (id, family_id, customer_id, type, amount_centavos)
  values (p_id, customer.family_id, customer.id, 'payment', p_amount_centavos);
  return p_id;
end;
$$;

create function public.void_credit_payment(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_write_store() then raise exception 'Only the store owner can void payments'; end if;
  update public.credit_entries set deleted_at = now()
    where id = p_id and type = 'payment' and family_id = public.current_family_id()
      and deleted_at is null;
  if not found then raise exception 'Payment not found'; end if;
end;
$$;

-- Soft-deletes (archives) a product, customer (only when they owe nothing) or store expense.
create function public.delete_store_record(p_table text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_write_store() then raise exception 'Only the store owner can do this'; end if;
  if p_table = 'products' then
    update public.products set deleted_at = now()
      where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  elsif p_table = 'customers' then
    if (select coalesce(sum(case type when 'charge' then amount_centavos else -amount_centavos end), 0)
        from public.credit_entries where customer_id = p_id and deleted_at is null) <> 0 then
      raise exception 'This customer still owes money';
    end if;
    update public.customers set deleted_at = now()
      where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  elsif p_table = 'store_expenses' then
    update public.store_expenses set deleted_at = now()
      where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  else
    raise exception 'Unknown table';
  end if;
  if not found then raise exception 'Record not found'; end if;
end;
$$;

revoke execute on function public.log_sale, public.void_sale, public.log_restock,
  public.void_restock, public.record_credit_payment, public.void_credit_payment,
  public.delete_store_record from public, anon;
grant execute on function public.log_sale, public.void_sale, public.log_restock,
  public.void_restock, public.record_credit_payment, public.void_credit_payment,
  public.delete_store_record to authenticated;
