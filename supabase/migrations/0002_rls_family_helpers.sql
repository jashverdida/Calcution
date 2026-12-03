-- 0002: RLS helpers and policies for families and profiles.

-- SECURITY DEFINER so policies can look up the caller's profile without recursing into RLS.
create function public.current_family_id() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from public.profiles where id = auth.uid() and deleted_at is null
$$;

create function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and deleted_at is null
$$;

alter table public.families enable row level security;
alter table public.profiles enable row level security;

-- Writes happen through RPCs (0003) or the narrow column grants below, never plain INSERT/DELETE.
revoke insert, update, delete on public.families from anon, authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.families, public.profiles to authenticated;
-- Admins may rename the family and toggle store sharing; users may edit their own display name.
grant update (name, store_shared_with_family) on public.families to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy families_select on public.families for select to authenticated
  using (id = public.current_family_id() and deleted_at is null);

create policy families_update_admin on public.families for update to authenticated
  using (id = public.current_family_id() and public.current_user_role() = 'admin')
  with check (id = public.current_family_id());

create policy profiles_select on public.profiles for select to authenticated
  using (family_id = public.current_family_id() and deleted_at is null);

create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and family_id = public.current_family_id());
