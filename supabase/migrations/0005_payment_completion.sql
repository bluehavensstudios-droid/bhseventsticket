create or replace function public.release_checkout_order(target_reference text,reason_text text default 'checkout_failed')
returns boolean language plpgsql security definer set search_path=public
as $$
declare target_order public.orders%rowtype; item record;
begin
 select o.* into target_order from public.orders o
 join public.payment_transactions p on p.order_id=o.id
 where p.provider_reference=target_reference and o.status='pending' for update of o;
 if not found then return false; end if;
 for item in select ticket_type_id,quantity from public.order_items where order_id=target_order.id loop
  update public.ticket_types set quantity_reserved=greatest(0,quantity_reserved-item.quantity),updated_at=now()
  where id=item.ticket_type_id;
 end loop;
 update public.orders set status=case when reason_text='reservation_expired' then 'expired'::public.order_status else 'failed'::public.order_status,
  reservation_expires_at=now(),updated_at=now() where id=target_order.id;
 update public.payment_transactions set status='failed',gateway_response=jsonb_build_object('release_reason',reason_text),updated_at=now()
 where order_id=target_order.id and status in ('initialized','pending');
 return true;
end; $$;
revoke all on function public.release_checkout_order(text,text) from public,anon,authenticated;
grant execute on function public.release_checkout_order(text,text) to service_role;

create or replace function public.complete_paid_order(
 target_reference text,
 provider_id text,
 paid_amount bigint,
 ticket_tokens jsonb
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare
 o public.orders%rowtype;
 p public.payment_transactions%rowtype;
 item record;
 token_item jsonb;
 generated jsonb := '[]'::jsonb;
 token_value text;
 public_ticket_id text;
 organizer_id uuid;
begin
 select orders.* into o from public.orders join public.payment_transactions on payment_transactions.order_id=orders.id
 where payment_transactions.provider_reference=target_reference for update of orders;
 if not found then raise exception 'Order reference not found'; end if;
 select * into p from public.payment_transactions where order_id=o.id and provider_reference=target_reference for update;
 if o.status='paid' then return jsonb_build_object('status','already_processed','order_id',o.id,'tickets',generated); end if;
 if o.status<>'pending' then raise exception 'Order is not payable'; end if;
 if o.reservation_expires_at is null or o.reservation_expires_at<=now() then raise exception 'Reservation expired; payment must be refunded'; end if;
 if paid_amount<>o.total_amount or p.amount<>paid_amount then raise exception 'Verified payment amount does not match order';
 end if;
 if jsonb_typeof(ticket_tokens)<>'array' then raise exception 'Ticket token payload is invalid'; end if;

 for item in select * from public.order_items where order_id=o.id loop
  update public.ticket_types set quantity_reserved=quantity_reserved-item.quantity,
    quantity_sold=quantity_sold+item.quantity,updated_at=now()
  where id=item.ticket_type_id and quantity_reserved>=item.quantity;
  if not found then raise exception 'Reserved ticket inventory is inconsistent'; end if;
  for token_item in select * from jsonb_array_elements(ticket_tokens)
    where value->>'order_item_id'=item.id::text loop
   token_value:=token_item->>'token';
   if length(coalesce(token_value,''))<32 then raise exception 'Ticket token is invalid'; end if;
   insert into public.tickets(order_id,order_item_id,event_id,ticket_type_id,attendee_name,attendee_email,qr_token_hash)
   values(o.id,item.id,o.event_id,item.ticket_type_id,o.buyer_name,o.buyer_email,encode(digest(token_value,'sha256'),'hex'))
   returning public_id into public_ticket_id;
   generated:=generated||jsonb_build_array(jsonb_build_object('public_id',public_ticket_id,'token',token_value));
  end loop;
 end loop;

 if jsonb_array_length(generated)<>coalesce((select sum(quantity)::integer from public.order_items where order_id=o.id),0) then
  raise exception 'Ticket token count does not match purchased quantity';
 end if;

 update public.orders set status='paid',paid_at=now(),updated_at=now() where id=o.id;
 update public.payment_transactions set status='success',provider_transaction_id=provider_id,verified_at=now(),updated_at=now()
 where id=p.id;
 insert into public.commission_entries(order_id,rule_id,gross_amount,commission_amount,gateway_fee,organizer_net,currency,calculation_snapshot)
 values(o.id,o.commission_rule_id,o.subtotal,o.platform_fee,o.gateway_fee,o.organizer_net,o.currency,
  jsonb_build_object('commission_rule_id',o.commission_rule_id,'gross_amount',o.subtotal,'platform_fee',o.platform_fee,'gateway_fee',o.gateway_fee,'organizer_net',o.organizer_net,'fee_bearer',case when o.total_amount>o.subtotal then 'buyer' else 'organizer' end))
 on conflict(order_id) do nothing;
 select e.organizer_id into organizer_id from public.events e where e.id=o.event_id;
 insert into public.organizer_balances(organizer_id,currency,pending_amount,lifetime_earnings)
 values(organizer_id,o.currency,o.organizer_net,o.organizer_net)
 on conflict(organizer_id) do update set pending_amount=public.organizer_balances.pending_amount+excluded.pending_amount,
  lifetime_earnings=public.organizer_balances.lifetime_earnings+excluded.lifetime_earnings,updated_at=now();
 insert into public.notifications(user_id,type,title,body,action_url)
 select owner_id,'ticket_sale','New ticket sale','A customer purchased tickets for your event.','/organiser'
 from public.organizers where id=organizer_id;
 return jsonb_build_object('status','processed','order_id',o.id,'order_number',o.order_number,'buyer_name',o.buyer_name,'buyer_email',o.buyer_email,'event_id',o.event_id,'tickets',generated);
end; $$;
revoke all on function public.complete_paid_order(text,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.complete_paid_order(text,text,bigint,jsonb) to service_role;
