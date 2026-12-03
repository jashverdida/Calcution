-- 0001: families and profiles.
-- Offline-ready columns on every table: client-generated uuid id, created_at, updated_at, deleted_at.

create type public.user_role as enum ('admin', 'store_owner', 'member');

-- Keeps updated_at current on every UPDATE (used by every table).
create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Random 8-char invite code (no 0/O/1/I). Uses uuid bytes, which are cryptographically random.
create function public.generate_invite_code() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  code text := '';
  i int;
begin
  for i in 0..7 loop
    code := code || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return code;
end;
$$;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  invite_code text not null unique default public.generate_invite_code(),
  -- Store privacy: false = only the store_owner can see store data. true = whole family, read-only.
  store_shared_with_family boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- A profile exists only once the user has created or joined a family, so family_id is required.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null references public.families (id),
  display_name text not null check (length(trim(display_name)) > 0),
  role public.user_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index profiles_family_id_idx on public.profiles (family_id);

create trigger families_set_updated_at before update on public.families
  for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
