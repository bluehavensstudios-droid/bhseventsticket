create or replace function public.guard_event_publication()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.status is distinct from old.status and not public.is_admin() then
  if new.status not in ('draft','pending_review') then
   raise exception 'Only administrators can publish, reject, cancel or suspend an event';
  end if;
 end if;
 return new;
end; $$;
create trigger guard_event_publication_before_update before update of status on public.events
for each row execute procedure public.guard_event_publication();
