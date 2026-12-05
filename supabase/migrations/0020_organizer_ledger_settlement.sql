create table public.organizer_ledger_entries (
 id uuid primary key default gen_random_uuid(),
 organizer_id uuid not null references public.organizers(id),
 order_id uuid references public.orders(id),
 payout_id uuid references public.payouts(id),
 entry_type text not null check(entry_type in ('sale','payout','refund','adjustment')),
 amount bigint not null check(amount<>0),
 currency char(3) not null default 'NGN',
 status text not null check(status in ('pending','available','paid','reversed')),
 available_at timestamptz,
 description text,
 created_at timestamptz not null default now(),
 constraint organizer_ledger_reference_check check(order_id is not null or payout_id is not null or entry_type='adjustment')
);
create unique index organizer_ledger_sale_order_unique on public.organizer_ledger_entries(order_id) where entry_type='sale';
create unique index organizer_ledger_payout_unique on public.organizer_ledger_entries(payout_id) where entry_type='payout';
create index organizer_ledger_release_idx on public.organizer_ledger_entries(status,available_at) where status='pending';
alter table public.organizer_ledger_entries enable row level security;
create policy "organizer ledger owner or admin read" on public.organizer_ledger_entries for select using(public.owns_organizer(organizer_id) or public.is_admin());

create or replace function public.record_organizer_sale_ledger()
returns trigger language plpgsql security definer set search_path=public
as $$ declare org_id uuid; release_at timestamptz; begin
 if new.status='paid' and old.status is distinct from 'paid' and new.organizer_net>0 then
  select e.organizer_id,e.ends_at+interval '24 hours' into org_id,release_at from public.events e where e.id=new.event_id;
  insert into public.organizer_ledger_entries(organizer_id,order_id,entry_type,amount,currency,status,available_at,description)
  values(org_id,new.id,'sale',new.organizer_net,new.currency,'pending',release_at,'Net proceeds from order '||new.order_number)
  on conflict do nothing;
 end if;
 return new;
end; $$;
create trigger record_organizer_sale_ledger_after_paid after update of status on public.orders
for each row execute procedure public.record_organizer_sale_ledger();

create or replace function public.release_matured_organizer_balances()
returns integer language plpgsql security definer set search_path=public
as $$ declare entry record; moved integer:=0; begin
 for entry in select * from public.organizer_ledger_entries where status='pending' and available_at is not null and available_at<=now() for update skip locked loop
  update public.organizer_balances set pending_amount=greatest(0,pending_amount-entry.amount),
   available_amount=available_amount+entry.amount,updated_at=now() where organizer_id=entry.organizer_id;
  update public.organizer_ledger_entries set status='available' where id=entry.id;
  moved:=moved+1;
 end loop;
 return moved;
end; $$;
revoke all on function public.release_matured_organizer_balances() from public,anon,authenticated;
grant execute on function public.release_matured_organizer_balances() to service_role;

create or replace function public.request_organizer_payout(requested_amount bigint)
returns uuid language plpgsql security definer set search_path=public
as $$ declare org public.organizers%rowtype; balance public.organizer_balances%rowtype; payout_id uuid; begin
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
 insert into public.organizer_ledger_entries(organizer_id,payout_id,entry_type,amount,currency,status,description)
 values(org.id,payout_id,'payout',-requested_amount,'NGN','pending','Payout request submitted');
 return payout_id;
end; $$;
revoke all on function public.request_organizer_payout(bigint) from public,anon;
grant execute on function public.request_organizer_payout(bigint) to authenticated;

create or replace function public.fail_organizer_payout(target_payout uuid,reason text default null)
returns boolean language plpgsql security definer set search_path=public
as $$ declare p public.payouts%rowtype; begin
 select * into p from public.payouts where id=target_payout for update;
 if not found or p.status in ('paid','rejected','failed') then return false; end if;
 update public.payouts set status='failed',admin_note=coalesce(reason,admin_note),processed_at=now() where id=p.id;
 update public.organizer_balances set available_amount=available_amount+p.amount,updated_at=now() where organizer_id=p.organizer_id;
 update public.organizer_ledger_entries set status='reversed',description=coalesce(reason,'Payout failed; funds returned') where payout_id=p.id and entry_type='payout';
 return true;
end; $$;
revoke all on function public.fail_organizer_payout(uuid,text) from public,anon,authenticated;
grant execute on function public.fail_organizer_payout(uuid,text) to service_role;

create or replace function public.complete_organizer_payout(target_payout uuid,transfer_code text)
returns boolean language plpgsql security definer set search_path=public
as $$ declare p public.payouts%rowtype; begin
 select * into p from public.payouts where id=target_payout for update;
 if not found or p.status='paid' then return false; end if;
 update public.payouts set status='paid',provider_reference=transfer_code,processed_at=now() where id=p.id;
 update public.organizer_ledger_entries set status='paid',description='Paystack transfer completed' where payout_id=p.id and entry_type='payout';
 return true;
end; $$;
revoke all on function public.complete_organizer_payout(uuid,text) from public,anon,authenticated;
grant execute on function public.complete_organizer_payout(uuid,text) to service_role;
