drop policy if exists "buyers request refunds for their paid orders" on public.refund_requests;
create policy "buyers request refunds for their paid orders" on public.refund_requests
for insert with check(
 buyer_id=auth.uid()
 and status='pending'
 and admin_note is null
 and refund_id is null
 and exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid() and o.status='paid')
 and not exists(select 1 from public.refunds r where r.order_id=refund_requests.order_id and r.status in ('requested','processing','needs_attention'))
);
