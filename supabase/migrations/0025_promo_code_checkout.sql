alter table public.promo_codes add column if not exists reserved_count integer not null default 0 check(reserved_count>=0);

create or replace function public.create_checkout_order_with_promo(
 target_event_slug text,
 buyer_full_name text,
 buyer_email_address text,
 buyer_phone_number text,
 requested_items jsonb,
 promo_code_input text default null
) returns jsonb language plpgsql security definer set search_path=public
as $$
declare
 result jsonb;
 created_order_id uuid;
 o public.orders%rowtype;
 promo public.promo_codes%rowtype;
 net_subtotal bigint;
 discount bigint:=0;
 commission bigint:=0;
 rate integer:=0;
 fixed bigint:=0;
 minimum bigint;
 maximum bigint;
 fee_bearer text:='organizer';
 total bigint;
 net_to_organizer bigint;
begin
 result:=public.create_checkout_order(target_event_slug,buyer_full_name,buyer_email_address,buyer_phone_number,requested_items);
 created_order_id:=(result->>'order_id')::uuid;
 if nullif(trim(coalesce(promo_code_input,'')),'') is null then return result; end if;

 select * into o from public.orders where id=created_order_id for update;
 select * into promo from public.promo_codes
 where event_id=o.event_id and upper(code)=upper(trim(promo_code_input))
 for update;
 if not found or not promo.is_active then raise exception 'Promo code is invalid or inactive'; end if;
 if promo.starts_at is not null and promo.starts_at>now() then raise exception 'Promo code is not active yet'; end if;
 if promo.expires_at is not null and promo.expires_at<=now() then raise exception 'Promo code has expired'; end if;
 if promo.max_redemptions is not null and promo.redemption_count+promo.reserved_count>=promo.max_redemptions then raise exception 'Promo code has reached its redemption limit'; end if;

 if promo.discount_type='percentage' then
  if promo.discount_value>100 then raise exception 'Promo percentage cannot exceed 100'; end if;
  discount:=floor(o.subtotal::numeric*promo.discount_value/100)::bigint;
 else
  discount:=promo.discount_value;
 end if;
 discount:=least(greatest(discount,0),o.subtotal);
 net_subtotal:=o.subtotal-discount;

 if o.commission_rule_id is not null then
  select percentage_bps,fixed_fee,min_fee,max_fee,fee_bearer into rate,fixed,minimum,maximum,fee_bearer
  from public.commission_rules where id=o.commission_rule_id;
 end if;
 commission:=floor(net_subtotal::numeric*coalesce(rate,0)/10000)::bigint+coalesce(fixed,0);
 if minimum is not null then commission:=greatest(commission,minimum); end if;
 if maximum is not null then commission:=least(commission,maximum); end if;
 commission:=least(greatest(commission,0),net_subtotal);
 total:=net_subtotal+case when fee_bearer='buyer' then commission else 0 end;
 net_to_organizer:=net_subtotal-case when fee_bearer='organizer' then commission else 0 end;

 update public.orders set promo_code_id=promo.id,discount_amount=discount,platform_fee=commission,
  total_amount=total,organizer_net=net_to_organizer,updated_at=now() where id=created_order_id;
 update public.payment_transactions pt set amount=total,updated_at=now() where pt.order_id=created_order_id;
 update public.promo_codes set reserved_count=reserved_count+1 where id=promo.id;
 return result||jsonb_build_object('amount',total,'subtotal',o.subtotal,'discount',discount,'platform_fee',case when fee_bearer='buyer' then commission else 0 end,'currency',o.currency);
end; $$;
revoke all on function public.create_checkout_order_with_promo(text,text,text,text,jsonb,text) from public;
grant execute on function public.create_checkout_order_with_promo(text,text,text,text,jsonb,text) to anon,authenticated;

create or replace function public.handle_promo_order_paid()
returns trigger language plpgsql security definer set search_path=public
as $$ declare inserted_id uuid; begin
 if new.status='paid' and old.status is distinct from 'paid' and new.promo_code_id is not null then
  insert into public.promo_redemptions(promo_code_id,order_id) values(new.promo_code_id,new.id)
  on conflict(order_id) do nothing returning id into inserted_id;
  if inserted_id is not null then
   update public.promo_codes set reserved_count=greatest(0,reserved_count-1),redemption_count=redemption_count+1 where id=new.promo_code_id;
  end if;
 end if;
 return new;
end; $$;
create trigger handle_promo_order_paid_after_update after update of status on public.orders
for each row execute procedure public.handle_promo_order_paid();

create or replace function public.handle_promo_order_failed()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.status in ('failed','expired') and old.status='pending' and new.promo_code_id is not null then
  update public.promo_codes set reserved_count=greatest(0,reserved_count-1) where id=new.promo_code_id;
 end if;
 return new;
end; $$;
create trigger handle_promo_order_failed_after_update after update of status on public.orders
for each row execute procedure public.handle_promo_order_failed();
