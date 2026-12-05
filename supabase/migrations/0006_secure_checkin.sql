create or replace function public.check_in_ticket(target_event_id uuid,token_hash text,device_name text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare t public.tickets%rowtype; ev public.events%rowtype; result_status text;
begin
 if auth.uid() is null or not public.owns_event(target_event_id) then raise exception 'You are not authorised to check in tickets for this event'; end if;
 select * into ev from public.events where id=target_event_id;
 select * into t from public.tickets where event_id=target_event_id and qr_token_hash=token_hash for update;
 if not found then return jsonb_build_object('result','invalid','message','This ticket is not valid for this event'); end if;
 if t.status='valid' then
  update public.tickets set status='checked_in',checked_in_at=now(),checked_in_by=auth.uid() where id=t.id;
  result_status:='accepted';
 else
  result_status:=case when t.status='checked_in' then 'already_used' else 'invalid' end;
 end if;
 insert into public.check_ins(ticket_id,event_id,scanned_by,result,device_label)
 values(t.id,target_event_id,auth.uid(),result_status,device_name);
 return jsonb_build_object('result',result_status,'message',case when result_status='accepted' then 'Ticket accepted. Welcome!' when result_status='already_used' then 'This ticket has already been used.' else 'This ticket is no longer valid.' end,'ticket_id',t.public_id,'attendee_name',t.attendee_name,'ticket_status',case when result_status='accepted' then 'checked_in' else t.status::text end,'event_name',ev.title);
end; $$;
revoke all on function public.check_in_ticket(uuid,text,text) from public,anon;
grant execute on function public.check_in_ticket(uuid,text,text) to authenticated;
