-- 0005: bills, installments and payments.
-- recurring: fixed monthly amount on due_day. installment: total split over total_installments
-- months; amount_centavos is the base monthly amount (floor), and the LAST installment absorbs the
-- rounding remainder (see features/bills/logic/installments.ts).

create type public.bill_kind as enum ('recurring', 'installment');

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  name text not null check (length(trim(name)) > 0),
  kind public.bill_kind not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  total_amount_centavos bigint,
  due_day smallint not null check (due_day between 1 and 31),
  -- Recurring: first month the bill applies. Installment: month of installment #1.
  start_date date not null,
  total_installments int,
  remind_days_before smallint not null default 3 check (remind_days_before between 0 and 30),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint bills_kind_fields check (
    (kind = 'recurring' and total_installments is null and total_amount_centavos is null)
    or (
      kind = 'installment'
      and total_installments > 0
      and total_amount_centavos > 0
      and amount_centavos = total_amount_centavos / total_installments
    )
  )
);

create index bills_family_idx on public.bills (family_id);

create table public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  bill_id uuid not null references public.bills (id),
  period text not null check (period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  amount_centavos bigint not null check (amount_centavos > 0),
  paid_at timestamptz not null default now(),
  paid_by uuid not null references public.profiles (id),
  household_entry_id uuid not null references public.household_entries (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- A bill period can be paid once (soft-deleted payments do not count).
create unique index bill_payments_bill_period_uidx
  on public.bill_payments (bill_id, period) where deleted_at is null;
create index bill_payments_family_idx on public.bill_payments (family_id);

-- The ledger entry points back at its payment. Deferred because payment and entry are inserted
-- in the same transaction and reference each other.
alter table public.household_entries
  add constraint household_entries_source_bill_payment_fk
  foreign key (source_bill_payment_id) references public.bill_payments (id)
  deferrable initially deferred;

create trigger bills_set_updated_at before update on public.bills
  for each row execute function public.set_updated_at();
create trigger bill_payments_set_updated_at before update on public.bill_payments
  for each row execute function public.set_updated_at();

alter table public.bills enable row level security;
alter table public.bill_payments enable row level security;

revoke all on public.bills, public.bill_payments from anon, authenticated;
grant select on public.bills, public.bill_payments to authenticated;
grant insert (id, family_id, name, kind, amount_centavos, total_amount_centavos, due_day,
  start_date, total_installments, remind_days_before, active) on public.bills to authenticated;
-- kind and family_id never change after creation.
grant update (name, amount_centavos, total_amount_centavos, due_day, start_date,
  total_installments, remind_days_before, active) on public.bills to authenticated;

create policy bills_select on public.bills for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null);
create policy bills_insert on public.bills for insert to authenticated
  with check (family_id = public.current_family_id());
create policy bills_update on public.bills for update to authenticated
  using (family_id = public.current_family_id() and deleted_at is null)
  with check (family_id = public.current_family_id());

create policy bill_payments_select on public.bill_payments for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null);

-- Marks one period of a bill paid AND creates the matching household expense in one transaction,
-- so there is never a double entry. Idempotent: an already-paid period returns its payment id.
create function public.mark_bill_paid(
  p_bill_id uuid, p_period text, p_amount_centavos bigint, p_payment_id uuid, p_entry_id uuid
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  bill public.bills;
  existing uuid;
begin
  if auth.uid() is null or public.current_family_id() is null then
    raise exception 'Not signed in to a family';
  end if;
  if p_period !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Invalid period'; end if;
  if p_amount_centavos is null or p_amount_centavos <= 0 then
    raise exception 'Amount must be more than 0';
  end if;

  -- Lock the bill so two people tapping "paid" at once are serialized.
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
     bill.name || ' · ' || p_period, auth.uid(), now(), p_payment_id);

  insert into public.bill_payments
    (id, family_id, bill_id, period, amount_centavos, paid_by, household_entry_id)
  values
    (p_payment_id, bill.family_id, p_bill_id, p_period, p_amount_centavos, auth.uid(), p_entry_id);

  return p_payment_id;
end;
$$;

-- Undo a payment: soft-deletes the payment and its ledger entry together.
create function public.unmark_bill_paid(p_payment_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  pay public.bill_payments;
begin
  select * into pay from public.bill_payments
    where id = p_payment_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Payment not found'; end if;
  update public.bill_payments set deleted_at = now() where id = p_payment_id;
  update public.household_entries set deleted_at = now()
    where id = pay.household_entry_id and deleted_at is null;
end;
$$;

-- Soft-delete a bill (admin only). Its past payments and ledger entries are kept.
create function public.delete_bill(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_user_role() is distinct from 'admin' then
    raise exception 'Only an admin can delete a bill';
  end if;
  update public.bills set deleted_at = now()
    where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  if not found then raise exception 'Bill not found'; end if;
end;
$$;

revoke execute on function public.mark_bill_paid, public.unmark_bill_paid, public.delete_bill
  from public, anon;
grant execute on function public.mark_bill_paid, public.unmark_bill_paid, public.delete_bill
  to authenticated;
