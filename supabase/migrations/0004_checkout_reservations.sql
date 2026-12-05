alter table public.orders add column if not exists commission_rule_id uuid references public.commission_rules(id);

create or replace function public.create_checkout_order(
 target_event_slug text,
 buyer_full_name text,
 buyer_email_address text,
 buyer_phone_number text,
 requested_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
 ev public.events%rowtype;
 item jsonb;
 ticket public.ticket_types%rowtype;
 order_id uuid;
 payment_ref text;
 qty integer;
 subtotal_amount bigint := 0;
 commission_amount bigint := 0;
 buyer_total bigint := 0;
 organizer_amount bigint := 0;
 rate_bps integer := 0;
 fixed_amount bigint := 0;
 minimum_amount bigint;
 maximum_amount bigint;
 fee_bearer text := 'organizer';
 selected_rule uuid;
 line jsonb;
 lines jsonb := '[]'::jsonb;
begin
 if length(trim(coalesce(buyer_full_name,''))) < 2 then raise exception 'Enter the buyer name'; end if;
 if buyer_email_address !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Enter a valid buyer email'; end if;
 if jsonb_typeof(requested_items) <> 'array' or jsonb_array_length(requested_items) < 1 or jsonb_array_length(requested_items) > 12 then
  raise exception 'Select between one and twelve ticket categories';
 end if;
 select * into ev from public.events where slug=target_event_slug and status='published' and visibility='public' for update;
 if not found then raise exception 'Event is not available for sale'; end if;
 if ev.starts_at <= now() or (ev.sales_open_at is not null and ev.sales_open_at > now()) or (ev.sales_close_at is not null and ev.sales_close_at <= now()) then
  raise exception 'Ticket sales are not open';
 end if;

 for item in select * from jsonb_array_elements(requested_items) loop
  qty := (item->>'quantity')::integer;
  if qty < 1 or qty > 10 then raise exception 'Ticket quantity must be between 1 and 10'; end if;
  update public.ticket_types
    set quantity_reserved=quantity_reserved+qty, updated_at=now()
    where id=(item->>'ticket_type_id')::uuid and event_id=ev.id and is_visible=true
      and quantity_sold+quantity_reserved+qty<=quantity_total
      and (sales_start_at is null or sales_start_at<=now())
      and (sales_end_at is null or sales_end_at>now())
    returning * into ticket;
  if not found then raise exception 'One or more ticket categories are unavailable'; end if;
  if qty < ticket.min_per_order or qty > ticket.max_per_order then raise exception 'Ticket quantity is outside the permitted order range'; end if;
  subtotal_amount := subtotal_amount + ticket.unit_amount*qty;
  line := jsonb_build_object('ticket_type_id',ticket.id,'ticket_name',ticket.name,'quantity',qty,'unit_amount',ticket.unit_amount,'line_total',ticket.unit_amount*qty);
  lines := lines || jsonb_build_array(line);
 end loop;

 select id,percentage_bps,fixed_fee,min_fee,max_fee,fee_bearer
 into selected_rule,rate_bps,fixed_amount,minimum_amount,maximum_amount,fee_bearer
 from public.commission_rules
 where is_active and (event_id=ev.id or organizer_id=ev.organizer_id or (event_id is null and organizer_id is null))
 order by case when event_id=ev.id then 3 when organizer_id=ev.organizer_id then 2 else 1 end desc, priority desc, created_at desc
 limit 1;

 commission_amount := floor(subtotal_amount::numeric*coalesce(rate_bps,0)/10000)::bigint + coalesce(fixed_amount,0);
 if minimum_amount is not null then commission_amount := greatest(commission_amount,minimum_amount); end if;
 if maximum_amount is not null then commission_amount := least(commission_amount,maximum_amount); end if;
 commission_amount := least(greatest(commission_amount,0),subtotal_amount);
 buyer_total := subtotal_amount + case when fee_bearer='buyer' then commission_amount else 0 end;
 organizer_amount := subtotal_amount - case when fee_bearer='organizer' then commission_amount else 0 end;

 insert into public.orders(
  buyer_id,buyer_name,buyer_email,buyer_phone,event_id,currency,subtotal,platform_fee,total_amount,
  organizer_net,status,commission_rule_id,reservation_expires_at
 ) values (
  auth.uid(),trim(buyer_full_name),lower(trim(buyer_email_address)),nullif(trim(coalesce(buyer_phone_number,'')),''),
  ev.id,'NGN',subtotal_amount,commission_amount,buyer_total,organizer_amount,'pending',selected_rule,now()+interval '15 minutes'
 ) returning id into order_id;

 for line in select * from jsonb_array_elements(lines) loop
  insert into public.order_items(order_id,ticket_type_id,ticket_name_snapshot,quantity,unit_amount,line_total)
  values(order_id,(line->>'ticket_type_id')::uuid,line->>'ticket_name',(line->>'quantity')::integer,
   (line->>'unit_amount')::bigint,(line->>'line_total')::bigint);
 end loop;

 payment_ref := 'BHS-' || upper(encode(gen_random_bytes(10),'hex'));
 insert into public.payment_transactions(order_id,provider,provider_reference,amount,currency,status)
 values(order_id,'paystack',payment_ref,buyer_total,'NGN','initialized');

 return jsonb_build_object('order_id',order_id,'reference',payment_ref,'amount',buyer_total,'currency','NGN','expires_at',now()+interval '15 minutes');
end;
$$;
revoke all on function public.create_checkout_order(text,text,text,text,jsonb) from public;
grant execute on function public.create_checkout_order(text,text,text,text,jsonb) to anon,authenticated;
