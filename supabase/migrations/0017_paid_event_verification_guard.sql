create or replace function public.guard_event_publication()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.status is distinct from old.status and not public.is_admin() then
  if new.status not in ('draft','pending_review') then
   raise exception 'Only administrators can publish, reject, cancel or suspend an event';
  end if;
 end if;
 if new.status='published'
  and exists(select 1 from public.ticket_types t where t.event_id=new.id and t.unit_amount>0)
  and not exists(select 1 from public.organizers o where o.id=new.organizer_id and o.verification_status='verified') then
  raise exception 'Paid events require a verified organiser before publication';
 end if;
 return new;
end; $$;
