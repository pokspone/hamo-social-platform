-- PHANTOM VOICE V0.2 — run once in Supabase SQL Editor.
-- This schema intentionally does not create wallets, payments, gifts or admin powers.
-- Those systems require separate audited migrations and server-side business rules.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  role text not null default 'user' check (role in ('user','moderator','admin','owner')),
  vip_level smallint not null default 0 check (vip_level between 0 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name varchar(36) not null check (char_length(name) between 3 and 36),
  description varchar(160) not null default '',
  category varchar(24) not null default 'دردشة',
  icon varchar(8) not null default '🎙️',
  is_private boolean not null default false,
  is_active boolean not null default true,
  host_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists rooms_active_created_idx
  on public.rooms (is_active, created_at desc);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;

drop policy if exists "profiles readable by signed in users" on public.profiles;
create policy "profiles readable by signed in users"
  on public.profiles for select to authenticated using (true);

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "signed in users read active rooms" on public.rooms;
create policy "signed in users read active rooms"
  on public.rooms for select to authenticated using (is_active = true);

drop policy if exists "users create rooms as themselves" on public.rooms;
create policy "users create rooms as themselves"
  on public.rooms for insert to authenticated with check (host_id = auth.uid());

-- Create the profile automatically after successful Supabase Auth registration.
create or replace function public.handle_new_phantom_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_username text;
begin
  chosen_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    'user_' || substr(new.id::text, 1, 8)
  );
  insert into public.profiles (id, username, display_name)
  values (new.id, chosen_username, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), chosen_username))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_phantom_auth_user_created on auth.users;
create trigger on_phantom_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_phantom_user();
