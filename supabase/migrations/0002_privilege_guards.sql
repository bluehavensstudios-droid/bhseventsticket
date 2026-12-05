-- Prevent account owners from self-assigning privileged roles or organiser verification.
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.role is distinct from old.role and not public.is_admin() then
  raise exception 'Only a platform administrator can change account roles';
 end if;
 return new;
end; $$;
create trigger protect_profile_role_before_update before update of role on public.profiles
for each row execute procedure public.protect_profile_role();

create or replace function public.protect_organizer_verification()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.verification_status is distinct from old.verification_status and not public.is_admin() then
  raise exception 'Only a platform administrator can change organiser verification';
 end if;
 return new;
end; $$;
create trigger protect_organizer_verification_before_update before update of verification_status on public.organizers
for each row execute procedure public.protect_organizer_verification();

-- New organiser records always start pending, even if a browser submits a forged status.
create or replace function public.force_organizer_pending()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if not public.is_admin() then new.verification_status := 'pending'; new.verified_at := null; end if;
 return new;
end; $$;
create trigger force_organizer_pending_before_insert before insert on public.organizers
for each row execute procedure public.force_organizer_pending();

drop policy if exists "tickets attendee or owner read" on public.tickets;
create policy "tickets buyer organizer admin read" on public.tickets for select using(
 exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid())
 or exists(select 1 from public.events e where e.id=event_id and public.owns_event(e.id))
 or public.is_admin()
);

-- Orders, payment records, ticket issuance, balances, refunds, payouts, commission records,
-- and check-in writes deliberately have no browser INSERT/UPDATE policy. Trusted server
-- operations using the service role must perform these financial and admission mutations.
drop policy if exists "orders buyer insert" on public.orders;
