create or replace function public.normalize_commission_after_discount()
returns trigger language plpgsql security definer set search_path=public
as $$ declare net_sales bigint; begin
 select subtotal-discount_amount into net_sales from public.orders where id=new.order_id;
 update public.commission_entries set gross_amount=net_sales,
  calculation_snapshot=calculation_snapshot||jsonb_build_object('gross_after_discount',net_sales)
 where id=new.id;
 return new;
end; $$;
create trigger normalize_commission_after_discount_after_insert after insert on public.commission_entries
for each row execute procedure public.normalize_commission_after_discount();
