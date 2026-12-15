-- PHANTOM VOICE V0.5 — Supabase schema. Run once in SQL Editor.
-- Roles/VIP are server-owned. Never expose service-role credentials in the browser.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  display_name text not null default 'New User',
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
  icon varchar(12) not null default '🎙️',
  is_private boolean not null default false,
  is_active boolean not null default true,
  host_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.rooms add column if not exists is_active boolean not null default true;
create index if not exists rooms_active_created_idx on public.rooms(is_active, created_at desc);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
-- Browser clients can read profiles, but cannot change role, VIP, or any profile field.
drop policy if exists "profiles readable by signed in users" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "users insert own profile" on public.profiles;
create policy "profiles readable by signed in users" on public.profiles
  for select to authenticated using (true);
-- Only active public rooms are visible through direct client access. Private room
-- authorization and all writes are enforced by the authenticated backend.
drop policy if exists "signed in users read active public rooms" on public.rooms;
drop policy if exists "signed in users read active rooms" on public.rooms;
drop policy if exists "users create rooms as themselves" on public.rooms;
create policy "signed in users read active public rooms" on public.rooms
  for select to authenticated using (is_active = true and is_private = false);
-- Deliberately no client insert/update/delete policies on either table.

create or replace function public.handle_new_phantom_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  base_username text;
  chosen_username text;
  chosen_display_name text;
begin
  base_username := lower(coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), 'user_' || substr(new.id::text, 1, 8)));
  base_username := regexp_replace(base_username, '[^a-z0-9_]', '', 'g');
  base_username := left(base_username, 24);
  if char_length(base_username) < 3 then base_username := 'user_' || substr(new.id::text, 1, 8); end if;
  chosen_username := base_username;
  if exists (select 1 from public.profiles p where p.username = chosen_username) then
    chosen_username := left(base_username, 14) || '_' || substr(new.id::text, 1, 8);
  end if;
  chosen_display_name := coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), chosen_username);
  insert into public.profiles(id, username, display_name, role, vip_level)
  values(new.id, chosen_username, chosen_display_name, 'user', 0)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_phantom_auth_user_created on auth.users;
create trigger on_phantom_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_phantom_user();
