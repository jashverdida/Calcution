-- 0011: utang amounts typed in by hand (old balances, cash lent), not tied to a sale.

create function public.add_credit_charge(
  p_id uuid, p_customer_id uuid, p_amount_centavos bigint, p_occurred_at timestamptz default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  customer public.customers;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can add utang'; end if;
  if p_amount_centavos is null or p_amount_centavos <= 0 then raise exception 'Amount must be more than 0'; end if;
  if exists (select 1 from public.credit_entries where id = p_id) then return p_id; end if; -- idempotent

  select * into customer from public.customers
    where id = p_customer_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Customer not found'; end if;

  insert into public.credit_entries (id, family_id, customer_id, type, amount_centavos, occurred_at)
  values (p_id, customer.family_id, customer.id, 'charge', p_amount_centavos,
          coalesce(public.check_not_future(p_occurred_at), now()));
  return p_id;
end;
$$;

-- Undo a hand-typed amount. Charges from sales are removed by voiding the sale instead.
create function public.void_credit_charge(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  entry public.credit_entries;
  owed bigint;
begin
  if not public.can_write_store() then raise exception 'Only the store owner can remove utang'; end if;
  select * into entry from public.credit_entries
    where id = p_id and type = 'charge' and sale_id is null
      and family_id = public.current_family_id() and deleted_at is null;
  if not found then raise exception 'Utang not found'; end if;

  perform 1 from public.customers where id = entry.customer_id for update;
  select coalesce(sum(case type when 'charge' then amount_centavos else -amount_centavos end), 0)
    into owed from public.credit_entries
    where customer_id = entry.customer_id and deleted_at is null;
  if owed < entry.amount_centavos then
    raise exception 'Part of this is already paid. Undo the payment first';
  end if;
  update public.credit_entries set deleted_at = now() where id = p_id;
end;
$$;

revoke execute on function public.add_credit_charge, public.void_credit_charge from public, anon;
grant execute on function public.add_credit_charge, public.void_credit_charge to authenticated;
