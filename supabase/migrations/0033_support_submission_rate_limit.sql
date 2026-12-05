create or replace function public.submit_support_message(
 target_user_id uuid,
 target_name text,
 target_email text,
 target_subject text,
 target_message text
) returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
 normalized_email text:=lower(trim(target_email));
 recent_count integer;
 created_id uuid;
begin
 if length(trim(target_name))<2 or length(trim(target_name))>100
  or length(normalized_email)>254 or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  or length(trim(target_subject))<4 or length(trim(target_subject))>140
  or length(trim(target_message))<20 or length(trim(target_message))>5000 then
  raise exception 'Please check the support form details';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(normalized_email,0));
 select count(*) into recent_count from public.support_messages
 where lower(email)=normalized_email and created_at>now()-interval '1 hour';
 if recent_count>=5 then raise exception 'Support message limit reached. Please try again later'; end if;
 insert into public.support_messages(user_id,name,email,subject,message)
 values(target_user_id,trim(target_name),normalized_email,trim(target_subject),trim(target_message))
 returning id into created_id;
 return created_id;
end;
$$;
revoke all on function public.submit_support_message(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_support_message(uuid,text,text,text,text) to service_role;
