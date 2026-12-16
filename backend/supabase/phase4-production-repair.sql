-- PHANTOM VOICE V1.3 — repair migration for the EXISTING project schema.
-- Safe/additive: does not drop rooms, profiles, users, gifts or wallet balances.
-- Run once in Supabase SQL Editor as project owner.

create extension if not exists pgcrypto;

-- Existing project uses UUID gifts.id, numeric gifts.price and bigint gifts.diamond_price.
-- Keep that model; do NOT convert ids to text.
alter table public.gifts
  alter column id set default gen_random_uuid();
alter table public.gifts add column if not exists emoji text;
alter table public.gifts add column if not exists price numeric;
alter table public.gifts add column if not exists diamond_price bigint;
alter table public.gifts add column if not exists is_active boolean default true;
alter table public.gifts add column if not exists sort_order integer default 0;

update public.gifts
set emoji = coalesce(nullif(emoji,''),'🎁'),
    price = coalesce(price, diamond_price::numeric, 10),
    diamond_price = coalesce(diamond_price, price::bigint, 10),
    is_active = coalesce(is_active,true),
    sort_order = coalesce(sort_order,0);

-- Add catalog entries only if an equivalent name is not already present.
insert into public.gifts(id,name,emoji,price,diamond_price,is_active,sort_order)
select gen_random_uuid(), v.name, v.emoji, v.price, v.price, true, v.sort_order
from (values
  ('وردة','🌹',10::numeric,1),
  ('قلب','💖',50::numeric,2),
  ('تاج','👑',250::numeric,3),
  ('ماسة','💎',1000::numeric,4),
  ('صاروخ','🚀',5000::numeric,5)
) as v(name,emoji,price,sort_order)
where not exists (select 1 from public.gifts g where g.name=v.name);

create table if not exists public.wallet_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check(balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check(kind in ('gift_sent','gift_received','admin_credit','admin_debit','refund')),
  amount bigint not null check(amount > 0),
  balance_after bigint not null check(balance_after >= 0),
  reference_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_date_idx
  on public.wallet_transactions(user_id,created_at desc);

create table if not exists public.gift_transfers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  receiver_id uuid not null references public.profiles(id),
  gift_id uuid not null references public.gifts(id),
  quantity integer not null check(quantity between 1 and 99),
  unit_price bigint not null check(unit_price > 0),
  total_price bigint not null check(total_price > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.room_seats (
  room_id uuid not null references public.rooms(id) on delete cascade,
  seat_no smallint not null check(seat_no between 1 and 12),
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_muted boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key(room_id,seat_no),
  unique(room_id,user_id)
);

create table if not exists public.room_seat_requests (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check(status in ('pending','accepted','rejected','cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists room_one_pending_request_idx
  on public.room_seat_requests(room_id,user_id) where status='pending';
create index if not exists room_seat_requests_pending_idx
  on public.room_seat_requests(room_id,status,created_at);

alter table public.wallet_accounts enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_transfers enable row level security;
alter table public.room_seats enable row level security;
alter table public.room_seat_requests enable row level security;

-- Atomic room creation: a room and its host seat are created together.
create or replace function public.phantom_create_room(
  p_host uuid, p_name text, p_description text, p_category text, p_icon text, p_private boolean
) returns public.rooms
language plpgsql security definer set search_path=public as $$
declare created public.rooms%rowtype;
begin
  if not exists(select 1 from public.profiles where id=p_host) then
    raise exception 'PROFILE_NOT_FOUND';
  end if;
  insert into public.rooms(name,description,category,icon,is_private,is_active,host_id)
  values(left(trim(p_name),36),coalesce(left(p_description,160),''),coalesce(p_category,'دردشة'),coalesce(p_icon,'🎙️'),coalesce(p_private,false),true,p_host)
  returning * into created;
  insert into public.room_seats(room_id,seat_no,user_id,is_muted)
  values(created.id,1,p_host,true);
  return created;
end;
$$;
revoke all on function public.phantom_create_room(uuid,text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.phantom_create_room(uuid,text,text,text,text,boolean) to service_role;

-- Host-only seat acceptance, with row locks and explicit availability checks.
create or replace function public.phantom_accept_seat(
  p_room uuid,p_request uuid,p_host uuid,p_seat smallint
) returns jsonb
language plpgsql security definer set search_path=public as $$
declare req public.room_seat_requests%rowtype; room_host uuid;
begin
  if p_seat < 1 or p_seat > 12 then raise exception 'INVALID_SEAT'; end if;
  select host_id into room_host from public.rooms
    where id=p_room and is_active=true for update;
  if room_host is null then raise exception 'ROOM_NOT_FOUND'; end if;
  if room_host <> p_host then raise exception 'HOST_ONLY'; end if;
  if exists(select 1 from public.room_seats where room_id=p_room and seat_no=p_seat) then
    raise exception 'SEAT_OCCUPIED';
  end if;
  select * into req from public.room_seat_requests
    where id=p_request and room_id=p_room and status='pending' for update;
  if not found then raise exception 'REQUEST_NOT_PENDING'; end if;
  if exists(select 1 from public.room_seats where room_id=p_room and user_id=req.user_id) then
    raise exception 'USER_ALREADY_ON_STAGE';
  end if;
  insert into public.room_seats(room_id,seat_no,user_id,is_muted)
    values(p_room,p_seat,req.user_id,true);
  update public.room_seat_requests set status='accepted',decided_at=now() where id=p_request;
  return jsonb_build_object('roomId',p_room,'seatNo',p_seat,'userId',req.user_id);
end;
$$;
revoke all on function public.phantom_accept_seat(uuid,uuid,uuid,smallint) from public,anon,authenticated;
grant execute on function public.phantom_accept_seat(uuid,uuid,uuid,smallint) to service_role;

-- Gift IDs are UUIDs in this project's real gifts table.
create or replace function public.phantom_send_gift(
  p_room uuid,p_sender uuid,p_receiver uuid,p_gift uuid,p_quantity integer
) returns jsonb
language plpgsql security definer set search_path=public as $$
declare g public.gifts%rowtype; total bigint; sender_balance bigint; receiver_balance bigint; transfer_id uuid;
begin
  if p_sender=p_receiver then raise exception 'CANNOT_GIFT_SELF'; end if;
  if p_quantity < 1 or p_quantity > 99 then raise exception 'INVALID_QUANTITY'; end if;
  select * into g from public.gifts where id=p_gift and is_active=true for share;
  if not found then raise exception 'GIFT_NOT_AVAILABLE'; end if;
  if not exists(select 1 from public.rooms where id=p_room and is_active=true) then raise exception 'ROOM_NOT_FOUND'; end if;
  if not exists(select 1 from public.room_seats where room_id=p_room and user_id=p_receiver)
     and not exists(select 1 from public.rooms where id=p_room and host_id=p_receiver and is_active=true) then
    raise exception 'RECEIVER_NOT_IN_ROOM';
  end if;
  total := (g.price * p_quantity)::bigint;
  if total <= 0 then raise exception 'INVALID_GIFT_PRICE'; end if;
  insert into public.wallet_accounts(user_id,balance) values(p_sender,0) on conflict(user_id) do nothing;
  insert into public.wallet_accounts(user_id,balance) values(p_receiver,0) on conflict(user_id) do nothing;
  -- Lock both wallet rows in stable order to avoid concurrent transfer deadlocks.
  perform 1 from public.wallet_accounts
    where user_id in (p_sender,p_receiver) order by user_id for update;
  select balance into sender_balance from public.wallet_accounts where user_id=p_sender;
  if sender_balance < total then raise exception 'INSUFFICIENT_BALANCE'; end if;
  update public.wallet_accounts set balance=balance-total,updated_at=now()
    where user_id=p_sender returning balance into sender_balance;
  update public.wallet_accounts set balance=balance+total,updated_at=now()
    where user_id=p_receiver returning balance into receiver_balance;
  insert into public.gift_transfers(room_id,sender_id,receiver_id,gift_id,quantity,unit_price,total_price)
    values(p_room,p_sender,p_receiver,p_gift,p_quantity,g.price::bigint,total)
    returning id into transfer_id;
  insert into public.wallet_transactions(user_id,kind,amount,balance_after,reference_id,description) values
    (p_sender,'gift_sent',total,sender_balance,transfer_id,'إرسال هدية: '||g.name),
    (p_receiver,'gift_received',total,receiver_balance,transfer_id,'استلام هدية: '||g.name);
  return jsonb_build_object('transferId',transfer_id,'total',total,
    'senderBalance',sender_balance,'receiverBalance',receiver_balance);
end;
$$;
revoke all on function public.phantom_send_gift(uuid,uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.phantom_send_gift(uuid,uuid,uuid,uuid,integer) to service_role;

notify pgrst,'reload schema';
select 'PHANTOM_VOICE_V1_3_REPAIR_OK' as status,
       (select count(*) from public.gifts) as gifts_count,
       (select count(*) from public.rooms) as rooms_count;
