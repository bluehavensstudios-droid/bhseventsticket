create or replace function public.record_gateway_fee(target_reference text,gateway_fee_amount bigint)
returns boolean language plpgsql security definer set search_path=public
as $$ declare target_order_id uuid; begin
 if gateway_fee_amount<0 then raise exception 'Gateway fee cannot be negative'; end if;
 select order_id into target_order_id from public.payment_transactions where provider_reference=target_reference and status='success';
 if not found then return false; end if;
 update public.orders set gateway_fee=gateway_fee_amount,updated_at=now() where id=target_order_id;
 update public.commission_entries set gateway_fee=gateway_fee_amount,
  calculation_snapshot=calculation_snapshot||jsonb_build_object('gateway_fee',gateway_fee_amount)
 where order_id=target_order_id;
 return true;
end; $$;
revoke all on function public.record_gateway_fee(text,bigint) from public,anon,authenticated;
grant execute on function public.record_gateway_fee(text,bigint) to service_role;
