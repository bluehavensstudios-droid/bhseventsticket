create or replace function public.guard_ticket_inventory_fields()
returns trigger language plpgsql set search_path=public
as $$ begin
 if current_user not in ('postgres','service_role','supabase_admin') and not public.is_admin() then
  if tg_op='INSERT' then
   new.quantity_sold:=0;
   new.quantity_reserved:=0;
  elsif new.quantity_sold is distinct from old.quantity_sold or new.quantity_reserved is distinct from old.quantity_reserved then
   raise exception 'Sold and reserved inventory can only be changed by trusted checkout operations';
  end if;
 end if;
 if new.quantity_total < new.quantity_sold + new.quantity_reserved then
  raise exception 'Ticket capacity cannot be lower than sold plus reserved inventory';
 end if;
 return new;
end; $$;
create trigger guard_ticket_inventory_before_write before insert or update of quantity_sold,quantity_reserved,quantity_total
on public.ticket_types for each row execute procedure public.guard_ticket_inventory_fields();
