-- PHANTOM VOICE Phase 2: secure room stage and speaker requests. Run in Supabase SQL Editor.
create table if not exists public.room_seats (
 room_id uuid not null references public.rooms(id) on delete cascade,
 seat_no smallint not null check (seat_no between 1 and 12),
 user_id uuid not null references public.profiles(id) on delete cascade,
 is_muted boolean not null default false,
 joined_at timestamptz not null default now(),
 primary key(room_id, seat_no),
 unique(room_id, user_id)
);
create table if not exists public.room_seat_requests (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.rooms(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted','rejected','cancelled')),
 created_at timestamptz not null default now(),
 decided_at timestamptz,
);
create index if not exists room_seat_requests_pending_idx on public.room_seat_requests(room_id,status,created_at);
alter table public.room_seats enable row level security;
alter table public.room_seat_requests enable row level security;
-- All writes and reads go through authenticated backend using service role. No browser policies.

create unique index if not exists room_one_pending_request_per_user_idx on public.room_seat_requests(room_id,user_id) where status = 'pending';
