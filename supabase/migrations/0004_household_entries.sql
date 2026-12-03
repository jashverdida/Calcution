-- 0004: household ledger entries.
-- type: add = money in, deduction = money taken out of the pool, expense = spending.
-- Balance = add - deduction - expense (computed in app logic, not stored).

create type public.entry_type as enum ('add', 'deduction', 'expense');

create table public.household_entries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  type public.entry_type not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  category text not null check (length(trim(category)) > 0),
  note text,
  created_by uuid not null references public.profiles (id),
  occurred_at timestamptz not null default now(),
  -- Set by the Bills feature (Phase 3) when "mark paid" creates an expense. FK added then.
  source_bill_payment_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index household_entries_family_occurred_idx
  on public.household_entries (family_id, occurred_at desc);
create index household_entries_created_by_idx on public.household_entries (created_by);

create trigger household_entries_set_updated_at before update on public.household_entries
  for each row execute function public.set_updated_at();

alter table public.household_entries enable row level security;

-- Column-level grants: ownership and provenance columns can never be changed by clients.
-- Deleting is a soft delete through delete_household_entry() below.
revoke all on public.household_entries from anon, authenticated;
grant select on public.household_entries to authenticated;
grant insert (id, family_id, type, amount_centavos, category, note, created_by, occurred_at)
  on public.household_entries to authenticated;
grant update (type, amount_centavos, category, note, occurred_at)
  on public.household_entries to authenticated;

create policy household_entries_select on public.household_entries for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null);

create policy household_entries_insert on public.household_entries for insert to authenticated
  with check (family_id = public.current_family_id() and created_by = auth.uid());

-- Only the creator or an admin may edit.
create policy household_entries_update on public.household_entries for update to authenticated
  using (
    family_id = public.current_family_id()
    and deleted_at is null
    and (created_by = auth.uid() or public.current_user_role() = 'admin')
  )
  with check (family_id = public.current_family_id());

-- Soft delete. An RPC (not a plain UPDATE) because the select policy hides deleted rows,
-- which would make a client-side `deleted_at` update fail the row-visibility check.
create function public.delete_household_entry(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  entry public.household_entries;
begin
  select * into entry from public.household_entries
    where id = p_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Entry not found'; end if;
  if entry.created_by <> auth.uid() and public.current_user_role() is distinct from 'admin' then
    raise exception 'Only the creator or an admin can delete this entry';
  end if;
  update public.household_entries set deleted_at = now() where id = p_id;
end;
$$;

revoke execute on function public.delete_household_entry(uuid) from public, anon;
grant execute on function public.delete_household_entry(uuid) to authenticated;
