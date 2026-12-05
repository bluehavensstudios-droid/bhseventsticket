create table public.refund_requests (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id),
 buyer_id uuid not null references public.profiles(id),
 reason text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled')),
 admin_note text,
 refund_id uuid references public.refunds(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index one_open_refund_request_per_order on public.refund_requests(order_id) where status in ('pending','approved');
create index refund_requests_admin_queue_idx on public.refund_requests(status,created_at desc);
alter table public.refund_requests enable row level security;
create policy "buyers and admins read refund requests" on public.refund_requests for select using(buyer_id=auth.uid() or public.is_admin());
create policy "buyers request refunds for their paid orders" on public.refund_requests for insert with check(
 buyer_id=auth.uid() and exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid() and o.status='paid')
);
create policy "admins update refund requests" on public.refund_requests for update using(public.is_admin()) with check(public.is_admin());
