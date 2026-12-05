create or replace function public.create_event_with_tickets(event_input jsonb,ticket_input jsonb)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  event_id uuid;
  organizer_id uuid;
  ticket jsonb;
begin
  organizer_id := (event_input->>'organizer_id')::uuid;
  if auth.uid() is null or not public.owns_organizer(organizer_id) then
    raise exception 'You are not allowed to create events for this organiser';
  end if;
  if jsonb_typeof(ticket_input) <> 'array' or jsonb_array_length(ticket_input) < 1 then
    raise exception 'At least one ticket category is required';
  end if;
  if (event_input->>'ends_at')::timestamptz <= (event_input->>'starts_at')::timestamptz then
    raise exception 'Event end must be after event start';
  end if;

  insert into public.events(
    organizer_id,category_id,title,slug,summary,description,format,status,starts_at,ends_at,timezone,
    venue_name,address,city,country,online_url,contact_email,visibility
  ) values (
    organizer_id,
    nullif(event_input->>'category_id','')::uuid,
    event_input->>'title',
    event_input->>'slug',
    nullif(event_input->>'summary',''),
    event_input->>'description',
    coalesce((event_input->>'format')::public.event_format,'physical'),
    'draft',
    (event_input->>'starts_at')::timestamptz,
    (event_input->>'ends_at')::timestamptz,
    coalesce(nullif(event_input->>'timezone',''),'Africa/Lagos'),
    nullif(event_input->>'venue_name',''),
    nullif(event_input->>'address',''),
    nullif(event_input->>'city',''),
    coalesce(nullif(event_input->>'country',''),'Nigeria'),
    nullif(event_input->>'online_url',''),
    nullif(event_input->>'contact_email',''),
    'public'
  ) returning id into event_id;

  for ticket in select * from jsonb_array_elements(ticket_input) loop
    insert into public.ticket_types(
      event_id,name,description,unit_amount,quantity_total,min_per_order,max_per_order,is_visible
    ) values (
      event_id,
      ticket->>'name',
      nullif(ticket->>'description',''),
      (ticket->>'unit_amount')::bigint,
      (ticket->>'quantity_total')::integer,
      greatest(1,coalesce((ticket->>'min_per_order')::integer,1)),
      greatest(1,coalesce((ticket->>'max_per_order')::integer,5)),
      true
    );
  end loop;
  return event_id;
end;
$$;
revoke all on function public.create_event_with_tickets(jsonb,jsonb) from public,anon;
grant execute on function public.create_event_with_tickets(jsonb,jsonb) to authenticated;
