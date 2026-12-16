-- PHANTOM VOICE V1.2: secure room seats, speaker requests, gifts and wallet ledger.
-- Run once in Supabase SQL Editor using the project owner account.
create extension if not exists pgcrypto;

create table if not exists public.wallet_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('gift_sent','gift_received','admin_credit','admin_debit','refund')),
  amount bigint not null check (amount > 0),
  balance_after bigint not null check (balance_after >= 0),
  reference_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_date_idx on public.wallet_transactions(user_id, created_at desc);
create table if not exists public.gifts (
  id text primary key,
  name text not null,
  emoji text not null,
  price bigint not null check(price > 0),
  is_active boolean not null default true,
  sort_order int not null default 0
);
insert into public.gifts(id,name,emoji,price,sort_order) values
 ('rose','وردة','🌹',10,1),('heart','قلب','💖',50,2),('crown','تاج','👑',250,3),('diamond','ماسة','💎',1000,4),('rocket','صاروخ','🚀',5000,5)
on conflict(id) do nothing;
create table if not exists public.gift_transfers (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  receiver_id uuid not null references public.profiles(id),
  gift_id text not null references public.gifts(id),
  quantity int not null check(quantity between 1 and 99),
  unit_price bigint not null,
  total_price bigint not null,
  created_at timestamptz not null default now()
);
create table if not exists public.room_seats (
 room_id uuid not null references public.rooms(id) on delete cascade,
 seat_no smallint not null check (seat_no between 1 and 12),
 user_id uuid not null references public.profiles(id) on delete cascade,
 is_muted boolean not null default true,
 joined_at timestamptz not null default now(),
 primary key(room_id, seat_no), unique(room_id, user_id)
);
create table if not exists public.room_seat_requests (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.rooms(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted','rejected','cancelled')),
 created_at timestamptz not null default now(), decided_at timestamptz
);
create unique index if not exists room_one_pending_request_per_user_idx on public.room_seat_requests(room_id,user_id) where status='pending';
create index if not exists room_seat_requests_pending_idx on public.room_seat_requests(room_id,status,created_at);

alter table public.wallet_accounts enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_transfers enable row level security;
alter table public.room_seats enable row level security;
alter table public.room_seat_requests enable row level security;
-- No client-side policies: all reads/writes are mediated by the authenticated API.

create or replace function public.phantom_send_gift(p_room uuid,p_sender uuid,p_receiver uuid,p_gift text,p_quantity int)
returns jsonb language plpgsql security definer set search_path=public as $$
declare g gifts%rowtype; total bigint; sender_balance bigint; receiver_balance bigint; transfer_id uuid;
begin
 if p_sender=p_receiver then raise exception 'CANNOT_GIFT_SELF'; end if;
 if p_quantity<1 or p_quantity>99 then raise exception 'INVALID_QUANTITY'; end if;
 select * into g from gifts where id=p_gift and is_active=true;
 if not found then raise exception 'GIFT_NOT_AVAILABLE'; end if;
 if not exists(select 1 from rooms where id=p_room and is_active=true) then raise exception 'ROOM_NOT_FOUND'; end if;
 if not exists(select 1 from room_seats where room_id=p_room and user_id=p_receiver) and not exists(select 1 from rooms where id=p_room and host_id=p_receiver) then raise exception 'RECEIVER_NOT_IN_ROOM'; end if;
 total:=g.price*p_quantity;
 insert into wallet_accounts(user_id,balance) values(p_sender,0) on conflict(user_id) do nothing;
 insert into wallet_accounts(user_id,balance) values(p_receiver,0) on conflict(user_id) do nothing;
 select balance into sender_balance from wallet_accounts where user_id=p_sender for update;
 if sender_balance<total then raise exception 'INSUFFICIENT_BALANCE'; end if;
 update wallet_accounts set balance=balance-total,updated_at=now() where user_id=p_sender returning balance into sender_balance;
 update wallet_accounts set balance=balance+total,updated_at=now() where user_id=p_receiver returning balance into receiver_balance;
 insert into gift_transfers(room_id,sender_id,receiver_id,gift_id,quantity,unit_price,total_price) values(p_room,p_sender,p_receiver,p_gift,p_quantity,g.price,total) returning id into transfer_id;
 insert into wallet_transactions(user_id,kind,amount,balance_after,reference_id,description) values
 (p_sender,'gift_sent',total,sender_balance,transfer_id,'إرسال هدية: '||g.name),
 (p_receiver,'gift_received',total,receiver_balance,transfer_id,'استلام هدية: '||g.name);
 return jsonb_build_object('transferId',transfer_id,'total',total,'senderBalance',sender_balance,'receiverBalance',receiver_balance);
end $$;
revoke all on function public.phantom_send_gift(uuid,uuid,uuid,text,int) from public,anon,authenticated;
grant execute on function public.phantom_send_gift(uuid,uuid,uuid,text,int) to service_role;

create or replace function public.phantom_accept_seat(p_room uuid,p_request uuid,p_host uuid,p_seat smallint)
returns jsonb language plpgsql security definer set search_path=public as $$
declare req room_seat_requests%rowtype; room_host uuid;
begin
 if p_seat<1 or p_seat>12 then raise exception 'INVALID_SEAT'; end if;
 select host_id into room_host from rooms where id=p_room and is_active=true for update;
 if room_host is null then raise exception 'ROOM_NOT_FOUND'; end if;
 if room_host<>p_host then raise exception 'HOST_ONLY'; end if;
 select * into req from room_seat_requests where id=p_request and room_id=p_room and status='pending' for update;
 if not found then raise exception 'REQUEST_NOT_PENDING'; end if;
 insert into room_seats(room_id,seat_no,user_id,is_muted) values(p_room,p_seat,req.user_id,true);
 update room_seat_requests set status='accepted',decided_at=now() where id=p_request;
 return jsonb_build_object('roomId',p_room,'seatNo',p_seat,'userId',req.user_id);
end $$;
revoke all on function public.phantom_accept_seat(uuid,uuid,uuid,smallint) from public,anon,authenticated;
grant execute on function public.phantom_accept_seat(uuid,uuid,uuid,smallint) to service_role;
