create table public.email_outbox (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id),
 recipient text not null,
 template_key text not null,
 payload_ciphertext text not null,
 payload_iv text not null,
 payload_tag text not null,
 status text not null default 'pending' check(status in ('pending','processing','failed','sent')),
 attempt_count integer not null default 0,
 max_attempts integer not null default 5,
 next_attempt_at timestamptz not null default now(),
 last_attempt_at timestamptz,
 last_error text,
 provider_id text,
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(order_id,template_key)
);
create index email_outbox_retry_idx on public.email_outbox(status,next_attempt_at,created_at);
alter table public.email_outbox enable row level security;
create policy "email outbox admin read" on public.email_outbox for select using(public.is_admin());

create or replace function public.claim_email_outbox_batch(batch_size integer default 10)
returns setof public.email_outbox language plpgsql security definer set search_path=public
as $$
begin
 return query
 with candidates as (
  select id from public.email_outbox
  where (
   status in ('pending','failed') and next_attempt_at<=now() and attempt_count<max_attempts
  ) or (
   status='processing' and last_attempt_at<now()-interval '15 minutes' and attempt_count<max_attempts
  )
  order by created_at
  for update skip locked
  limit greatest(1,least(coalesce(batch_size,10),50))
 )
 update public.email_outbox e set status='processing',attempt_count=e.attempt_count+1,last_attempt_at=now()
 from candidates c where e.id=c.id
 returning e.*;
end; $$;
revoke all on function public.claim_email_outbox_batch(integer) from public,anon,authenticated;
grant execute on function public.claim_email_outbox_batch(integer) to service_role;
