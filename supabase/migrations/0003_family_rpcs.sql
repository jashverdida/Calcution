-- 0003: RPCs for flows plain RLS cannot express (a new user has no family yet).
-- All are SECURITY DEFINER with a fixed search_path and callable by signed-in users only.

create function public.create_family(p_name text, p_display_name text)
returns public.families
language plpgsql security definer set search_path = public as $$
declare
  new_family public.families;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'You already belong to a family';
  end if;
  insert into public.families (name) values (trim(p_name)) returning * into new_family;
  insert into public.profiles (id, family_id, display_name, role)
    values (auth.uid(), new_family.id, trim(p_display_name), 'admin');
  return new_family;
end;
$$;

create function public.join_family(p_code text, p_display_name text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  target_id uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'You already belong to a family';
  end if;
  select id into target_id from public.families
    where invite_code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and deleted_at is null;
  if target_id is null then raise exception 'Invalid invite code'; end if;
  insert into public.profiles (id, family_id, display_name, role)
    values (auth.uid(), target_id, trim(p_display_name), 'member');
  return target_id;
end;
$$;

create function public.rotate_invite_code() returns text
language plpgsql security definer set search_path = public as $$
declare
  new_code text := public.generate_invite_code();
begin
  if public.current_user_role() is distinct from 'admin' then
    raise exception 'Only an admin can rotate the invite code';
  end if;
  update public.families set invite_code = new_code where id = public.current_family_id();
  return new_code;
end;
$$;

create function public.set_member_role(p_user_id uuid, p_role public.user_role)
returns void
language plpgsql security definer set search_path = public as $$
declare
  target public.profiles;
  admin_count int;
begin
  if public.current_user_role() is distinct from 'admin' then
    raise exception 'Only an admin can change roles';
  end if;
  select * into target from public.profiles
    where id = p_user_id and family_id = public.current_family_id() and deleted_at is null
    for update;
  if not found then raise exception 'Member not found'; end if;
  if target.role = 'admin' and p_role <> 'admin' then
    select count(*) into admin_count from public.profiles
      where family_id = target.family_id and role = 'admin' and deleted_at is null;
    if admin_count <= 1 then raise exception 'A family needs at least one admin'; end if;
  end if;
  update public.profiles set role = p_role where id = p_user_id;
end;
$$;

revoke execute on function public.create_family, public.join_family,
  public.rotate_invite_code, public.set_member_role from public, anon;
grant execute on function public.create_family, public.join_family,
  public.rotate_invite_code, public.set_member_role to authenticated;
