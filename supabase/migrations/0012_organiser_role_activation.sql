create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and account_status='active') $$;

create or replace function public.owns_organizer(target_organizer uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organizers o join public.profiles p on p.id=o.owner_id where o.id=target_organizer and o.owner_id=auth.uid() and p.account_status='active') $$;

create or replace function public.owns_event(target_event uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.events e join public.organizers o on o.id=e.organizer_id join public.profiles p on p.id=o.owner_id where e.id=target_event and o.owner_id=auth.uid() and p.account_status='active') $$;

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.role is distinct from old.role and not public.is_admin()
   and current_setting('app.allow_organiser_role_change',true) is distinct from 'true' then
  raise exception 'Only a platform administrator can change account roles';
 end if;
 return new;
end; $$;

create or replace function public.activate_organizer_profile()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 perform set_config('app.allow_organiser_role_change','true',true);
 update public.profiles set role='organiser',updated_at=now() where id=new.owner_id and role='customer';
 return new;
end; $$;
create trigger activate_organizer_profile_after_insert after insert on public.organizers
for each row execute procedure public.activate_organizer_profile();
