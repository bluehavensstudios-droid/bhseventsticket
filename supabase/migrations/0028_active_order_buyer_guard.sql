create or replace function public.guard_active_order_buyer()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.buyer_id is not null and not exists(
  select 1 from public.profiles p where p.id=new.buyer_id and p.account_status='active'
 ) then
  raise exception 'This account is not permitted to place orders';
 end if;
 return new;
end; $$;
create trigger guard_active_order_buyer_before_insert before insert on public.orders
for each row execute procedure public.guard_active_order_buyer();
