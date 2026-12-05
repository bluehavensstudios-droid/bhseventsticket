create or replace function public.force_organizer_pending()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if not public.is_admin() then
  new.verification_status:='pending';new.verified_at:=null;
  new.payout_recipient_code:=null;new.payout_bank_name:=null;new.payout_bank_code:=null;
  new.payout_account_name:=null;new.payout_account_last4:=null;
 end if;
 return new;
end; $$;

create or replace function public.protect_organizer_payout_details()
returns trigger language plpgsql set search_path=public
as $$ begin
 if current_user not in ('postgres','service_role','supabase_admin') and not public.is_admin() then
  if new.payout_recipient_code is distinct from old.payout_recipient_code
   or new.payout_bank_name is distinct from old.payout_bank_name
   or new.payout_bank_code is distinct from old.payout_bank_code
   or new.payout_account_name is distinct from old.payout_account_name
   or new.payout_account_last4 is distinct from old.payout_account_last4 then
   raise exception 'Payout details can only be changed through verified bank setup';
  end if;
 end if;
 return new;
end; $$;
create trigger protect_organizer_payout_details_before_update
before update of payout_recipient_code,payout_bank_name,payout_bank_code,payout_account_name,payout_account_last4
on public.organizers for each row execute procedure public.protect_organizer_payout_details();
