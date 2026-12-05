create or replace function public.expire_stale_checkout_orders()
returns integer language plpgsql security definer set search_path=public
as $$
declare o record; item record; released integer:=0;
begin
 for o in select id from public.orders where status='pending' and reservation_expires_at<=now() for update skip locked loop
  for item in select ticket_type_id,quantity from public.order_items where order_id=o.id loop
   update public.ticket_types set quantity_reserved=greatest(0,quantity_reserved-item.quantity),updated_at=now()
   where id=item.ticket_type_id;
  end loop;
  update public.orders set status='expired',updated_at=now() where id=o.id;
  update public.payment_transactions set status='abandoned',updated_at=now() where order_id=o.id and status in ('initialized','pending');
  released:=released+1;
 end loop;
 return released;
end; $$;
revoke all on function public.expire_stale_checkout_orders() from public,anon,authenticated;
grant execute on function public.expire_stale_checkout_orders() to service_role;
