alter table public.organizers add column if not exists payout_account_name text;
alter table public.organizers add column if not exists payout_bank_code text;

create or replace function public.request_organizer_payout(requested_amount bigint)
returns uuid language plpgsql security definer set search_path=public
as $$
declare org public.organizers%rowtype; balance public.organizer_balances%rowtype; payout_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in to request a payout'; end if;
 if requested_amount<50000 then raise exception 'Minimum payout is ₦500'; end if;
 select * into org from public.organizers where owner_id=auth.uid() for update;
 if not found then raise exception 'Organiser profile not found'; end if;
 if org.verification_status<>'verified' then raise exception 'Organiser verification is required before payouts'; end if;
 if org.payout_recipient_code is null then raise exception 'Add and verify a bank account before requesting a payout'; end if;
 select * into balance from public.organizer_balances where organizer_id=org.id for update;
 if not found or balance.available_amount<requested_amount then raise exception 'Insufficient available balance'; end if;
 update public.organizer_balances set available_amount=available_amount-requested_amount,updated_at=now() where organizer_id=org.id;
 insert into public.payouts(organizer_id,amount,currency,status) values(org.id,requested_amount,'NGN','requested') returning id into payout_id;
 return payout_id;
end; $$;
revoke all on function public.request_organizer_payout(bigint) from public,anon;
grant execute on function public.request_organizer_payout(bigint) to authenticated;

create or replace function public.fail_organizer_payout(target_payout uuid,reason text default null)
returns boolean language plpgsql security definer set search_path=public
as $$
declare p public.payouts%rowtype;
begin
 if not public.is_admin() and current_user not in ('postgres','service_role','supabase_admin') then raise exception 'Administrator access required'; end if;
 select * into p from public.payouts where id=target_payout for update;
 if not found or p.status in ('paid','rejected','failed') then return false; end if;
 update public.payouts set status='failed',admin_note=coalesce(reason,admin_note),processed_at=now() where id=p.id;
 update public.organizer_balances set available_amount=available_amount+p.amount,updated_at=now() where organizer_id=p.organizer_id;
 return true;
end; $$;
revoke all on function public.fail_organizer_payout(uuid,text) from public,anon,authenticated;
grant execute on function public.fail_organizer_payout(uuid,text) to service_role;
