alter table public.tickets add column if not exists design_key text not null default 'minimal-premium';

create or replace function public.assign_ticket_designs(target_order_id uuid)
returns void language plpgsql security definer set search_path=public
as $$ begin
 update public.tickets t set design_key=case
  when e.ticket_design_auto then (array['minimal-premium','concert-style','corporate-event','festival-style','elegant-vip','modern-gradient','luxury-black-gold','colourful-celebration'])[floor(random()*8)::integer+1]
  else coalesce(e.ticket_design,'minimal-premium') end
 from public.events e where t.order_id=target_order_id and e.id=t.event_id;
end; $$;
revoke all on function public.assign_ticket_designs(uuid) from public,anon,authenticated;
grant execute on function public.assign_ticket_designs(uuid) to service_role;

-- The trusted payment completion routine assigns a ticket design after issuing all ticket rows.
