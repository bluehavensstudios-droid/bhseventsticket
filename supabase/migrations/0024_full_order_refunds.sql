alter table public.orders add column if not exists refunded_amount bigint not null default 0;
alter table public.commission_entries add column if not exists reversed_commission bigint not null default 0;
create unique index if not exists one_open_full_refund_per_order on public.refunds(order_id) where status in ('requested','processing');

create or replace function public.complete_order_refund(
 target_transaction_reference text,
 target_refund_reference text default null
) returns jsonb language plpgsql security definer set search_path=public
as $$
declare o public.orders%rowtype; r public.refunds%rowtype; p public.payment_transactions%rowtype;
 org_id uuid; net_amount bigint:=0; sale_status text;
begin
 select * into p from public.payment_transactions where provider_reference=target_transaction_reference for update;
 if not found then raise exception 'Original payment reference not found'; end if;
 select * into o from public.orders where id=p.order_id for update;
 if o.status='refunded' then return jsonb_build_object('status','already_refunded','order_id',o.id); end if;
 select * into r from public.refunds where order_id=o.id and status in ('requested','processing') order by created_at desc limit 1 for update;
 if not found then raise exception 'No active refund request exists for this order'; end if;
 if r.amount<>o.total_amount then raise exception 'Only full order refunds are currently supported'; end if;
 select organizer_net into net_amount from public.orders where id=o.id;
 select status into sale_status from public.organizer_ledger_entries where order_id=o.id and entry_type='sale' for update;

 update public.refunds set status='completed',provider_reference=coalesce(target_refund_reference,provider_reference),processed_at=now() where id=r.id;
 update public.orders set status='refunded',refunded_amount=r.amount,updated_at=now() where id=o.id;
 update public.payment_transactions set status='reversed',updated_at=now() where id=p.id;
 update public.tickets set status='refunded',refunded_at=now() where order_id=o.id and status in ('valid','checked_in');
 update public.commission_entries set reversed_commission=commission_amount,
  calculation_snapshot=calculation_snapshot||jsonb_build_object('refund_completed',true,'refund_amount',r.amount)
 where order_id=o.id;

 if net_amount>0 and sale_status is not null then
  if sale_status='pending' then
   update public.organizer_balances set pending_amount=greatest(0,pending_amount-net_amount),lifetime_earnings=greatest(0,lifetime_earnings-net_amount),updated_at=now() where organizer_id=(select organizer_id from public.events where id=o.event_id);
  else
   update public.organizer_balances set available_amount=available_amount-net_amount,lifetime_earnings=greatest(0,lifetime_earnings-net_amount),updated_at=now() where organizer_id=(select organizer_id from public.events where id=o.event_id);
  end if;
  update public.organizer_ledger_entries set status='reversed',description='Sale proceeds reversed after full customer refund' where order_id=o.id and entry_type='sale';
  select organizer_id into org_id from public.events where id=o.event_id;
  insert into public.organizer_ledger_entries(organizer_id,order_id,entry_type,amount,currency,status,description)
  values(org_id,o.id,'refund',-net_amount,o.currency,'paid','Organiser net reversed for customer refund');
 end if;

 if o.buyer_id is not null then
  insert into public.notifications(user_id,type,title,body,action_url)
  values(o.buyer_id,'refund_completed','Your refund has been processed','Your full order refund has been confirmed by the payment provider.','/tickets');
 end if;
 select organizer_id into org_id from public.events where id=o.event_id;
 insert into public.notifications(user_id,type,title,body,action_url)
 select owner_id,'order_refunded','An order was refunded','A full ticket order refund has been processed.','/organiser'
 from public.organizers where id=org_id;
 return jsonb_build_object('status','refunded','order_id',o.id,'refund_id',r.id);
end; $$;
revoke all on function public.complete_order_refund(text,text) from public,anon,authenticated;
grant execute on function public.complete_order_refund(text,text) to service_role;
