-- 0010: grocery list ("lista") for the store. Same privacy rules as other store data (0007).

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id),
  name text not null check (length(trim(name)) > 0),
  qty int not null default 1 check (qty > 0),
  -- Estimated price per piece; edited to the real price while shopping. 0 = not known yet.
  unit_price_centavos bigint not null default 0 check (unit_price_centavos >= 0),
  -- Set when the item is a store product, so it can be saved as a restock.
  product_id uuid references public.products (id),
  checked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index shopping_items_family_idx on public.shopping_items (family_id);
create trigger shopping_items_set_updated_at before update on public.shopping_items
  for each row execute function public.set_updated_at();

-- True if the product is null or belongs to the caller's family (archived products included, so
-- an item stays editable after its product is removed).
create function public.is_family_product(p_product_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_product_id is null or exists (
    select 1 from public.products
    where id = p_product_id and family_id = public.current_family_id()
  )
$$;

alter table public.shopping_items enable row level security;
revoke all on public.shopping_items from anon, authenticated;
grant select on public.shopping_items to authenticated;
grant insert (id, family_id, name, qty, unit_price_centavos, product_id, checked)
  on public.shopping_items to authenticated;
grant update (name, qty, unit_price_centavos, product_id, checked)
  on public.shopping_items to authenticated;

create policy shopping_items_select on public.shopping_items for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_read_store());
create policy shopping_items_insert on public.shopping_items for insert to authenticated
  with check (family_id = public.current_family_id() and public.can_write_store()
    and public.is_family_product(product_id));
create policy shopping_items_update on public.shopping_items for update to authenticated
  using (family_id = public.current_family_id() and deleted_at is null and public.can_write_store())
  with check (family_id = public.current_family_id() and public.is_family_product(product_id));

-- Soft delete (the select policy hides deleted rows, so a plain update cannot do it).
create function public.delete_shopping_item(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_write_store() then raise exception 'Only the store owner can change the lista'; end if;
  update public.shopping_items set deleted_at = now()
    where id = p_id and family_id = public.current_family_id() and deleted_at is null;
  if not found then raise exception 'Item not found'; end if;
end;
$$;

revoke execute on function public.is_family_product, public.delete_shopping_item from public, anon;
grant execute on function public.is_family_product, public.delete_shopping_item to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.shopping_items;
exception when duplicate_object then null;
end;
$$;
