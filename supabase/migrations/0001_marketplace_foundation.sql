create extension if not exists pgcrypto;
create type public.app_role as enum ('customer','organiser','admin');
create type public.organiser_status as enum ('pending','under_review','verified','rejected','suspended');
create type public.event_status as enum ('draft','pending_review','published','rejected','cancelled','completed','suspended');
create type public.event_format as enum ('physical','virtual','hybrid');
create type public.ticket_status as enum ('valid','checked_in','refunded','void');
create type public.order_status as enum ('pending','paid','failed','expired','partially_refunded','refunded');
create type public.payment_status as enum ('initialized','pending','success','failed','abandoned','reversed');
create type public.payout_status as enum ('requested','under_review','processing','paid','rejected','failed');
create type public.refund_status as enum ('requested','processing','completed','rejected','failed');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, full_name text, avatar_url text, phone text,
 role public.app_role not null default 'customer', email_verified_at timestamptz,
 notification_preferences jsonb not null default '{"email":true,"in_app":true}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.organizers (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references public.profiles(id),
 display_name text not null, slug text not null unique, description text, contact_email text not null, phone text,
 logo_url text, country text not null default 'Nigeria', location text,
 verification_status public.organiser_status not null default 'pending', payout_recipient_code text,
 payout_bank_name text, payout_account_last4 text, verified_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.event_categories (
 id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique,
 description text, is_active boolean not null default true, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table public.events (
 id uuid primary key default gen_random_uuid(), organizer_id uuid not null references public.organizers(id),
 category_id uuid references public.event_categories(id), title text not null, slug text not null unique,
 summary text, description text, format public.event_format not null default 'physical',
 status public.event_status not null default 'draft', starts_at timestamptz not null, ends_at timestamptz not null,
 timezone text not null default 'Africa/Lagos', venue_name text, address text, city text,
 country text not null default 'Nigeria', online_url text, banner_url text, cover_url text, brand_color text,
 ticket_design text not null default 'minimal-premium', ticket_design_auto boolean not null default false,
 entry_instructions text, contact_email text, visibility text not null default 'public' check (visibility in ('public','unlisted')),
 featured boolean not null default false, sales_open_at timestamptz, sales_close_at timestamptz, published_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint event_dates_valid check (ends_at > starts_at)
);
create table public.event_images (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
 image_url text not null, alt_text text, sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table public.ticket_types (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
 name text not null, description text, currency char(3) not null default 'NGN',
 unit_amount bigint not null default 0 check (unit_amount >= 0), quantity_total integer not null check (quantity_total >= 0),
 quantity_sold integer not null default 0 check (quantity_sold >= 0),
 quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
 min_per_order integer not null default 1 check (min_per_order > 0),
 max_per_order integer not null default 5 check (max_per_order >= min_per_order),
 sales_start_at timestamptz, sales_end_at timestamptz, is_visible boolean not null default true,
 sort_order integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint ticket_inventory_valid check (quantity_sold + quantity_reserved <= quantity_total)
);
create table public.promo_codes (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
 code text not null, discount_type text not null check (discount_type in ('percentage','fixed')),
 discount_value bigint not null check (discount_value > 0), max_redemptions integer, redemption_count integer not null default 0,
 starts_at timestamptz, expires_at timestamptz, is_active boolean not null default true,
 created_at timestamptz not null default now(), unique(event_id,code)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), order_number text not null unique default ('BHS-' || upper(encode(gen_random_bytes(6),'hex'))),
 buyer_id uuid references public.profiles(id), buyer_name text not null, buyer_email text not null, buyer_phone text,
 event_id uuid not null references public.events(id), currency char(3) not null default 'NGN',
 subtotal bigint not null check (subtotal >= 0), discount_amount bigint not null default 0 check (discount_amount >= 0),
 platform_fee bigint not null default 0 check (platform_fee >= 0), gateway_fee bigint not null default 0 check (gateway_fee >= 0),
 total_amount bigint not null check (total_amount >= 0), organizer_net bigint not null default 0 check (organizer_net >= 0),
 status public.order_status not null default 'pending', promo_code_id uuid references public.promo_codes(id),
 reservation_expires_at timestamptz, paid_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 ticket_type_id uuid not null references public.ticket_types(id), ticket_name_snapshot text not null,
 quantity integer not null check (quantity > 0), unit_amount bigint not null check (unit_amount >= 0),
 line_total bigint not null check (line_total >= 0), created_at timestamptz not null default now()
);
create table public.payment_transactions (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
 provider text not null default 'paystack', provider_reference text not null unique, provider_transaction_id text unique,
 amount bigint not null check (amount >= 0), currency char(3) not null default 'NGN',
 status public.payment_status not null default 'initialized', authorization_url text, gateway_response jsonb,
 verified_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.commission_rules (
 id uuid primary key default gen_random_uuid(), name text not null, organizer_id uuid references public.organizers(id),
 event_id uuid references public.events(id), percentage_bps integer not null check (percentage_bps between 0 and 10000),
 fixed_fee bigint not null default 0 check (fixed_fee >= 0), min_fee bigint, max_fee bigint,
 fee_bearer text not null default 'organizer' check (fee_bearer in ('organizer','buyer')),
 priority integer not null default 0, is_active boolean not null default true,
 created_by uuid references public.profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.commission_entries (
 id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders(id),
 rule_id uuid references public.commission_rules(id), gross_amount bigint not null, commission_amount bigint not null,
 gateway_fee bigint not null default 0, organizer_net bigint not null, currency char(3) not null default 'NGN',
 calculation_snapshot jsonb not null, created_at timestamptz not null default now()
);
create table public.organizer_balances (
 organizer_id uuid primary key references public.organizers(id), currency char(3) not null default 'NGN',
 available_amount bigint not null default 0, pending_amount bigint not null default 0,
 lifetime_earnings bigint not null default 0, updated_at timestamptz not null default now()
);
create table public.payouts (
 id uuid primary key default gen_random_uuid(), organizer_id uuid not null references public.organizers(id),
 amount bigint not null check (amount > 0), currency char(3) not null default 'NGN',
 status public.payout_status not null default 'requested',
 reference text not null unique default ('PYO-' || upper(encode(gen_random_bytes(8),'hex'))),
 provider_reference text, admin_note text, requested_at timestamptz not null default now(),
 processed_at timestamptz, processed_by uuid references public.profiles(id)
);
create table public.refunds (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
 payment_transaction_id uuid references public.payment_transactions(id), amount bigint not null check (amount > 0),
 reason text, status public.refund_status not null default 'requested',
 provider_reference text, requested_by uuid references public.profiles(id), processed_by uuid references public.profiles(id),
 created_at timestamptz not null default now(), processed_at timestamptz
);
create table public.tickets (
 id uuid primary key default gen_random_uuid(), public_id text not null unique default ('TKT-' || upper(encode(gen_random_bytes(8),'hex'))),
 order_id uuid not null references public.orders(id), order_item_id uuid not null references public.order_items(id),
 event_id uuid not null references public.events(id), ticket_type_id uuid not null references public.ticket_types(id),
 attendee_name text not null, attendee_email text not null, qr_token_hash text not null unique,
 status public.ticket_status not null default 'valid', issued_at timestamptz not null default now(),
 checked_in_at timestamptz, checked_in_by uuid references public.profiles(id), refunded_at timestamptz
);
create table public.check_ins (
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null references public.tickets(id),
 event_id uuid not null references public.events(id), scanned_by uuid not null references public.profiles(id),
 result text not null check (result in ('accepted','already_used','invalid','reversed')),
 device_label text, created_at timestamptz not null default now()
);
create table public.promo_redemptions (
 id uuid primary key default gen_random_uuid(), promo_code_id uuid not null references public.promo_codes(id),
 order_id uuid not null unique references public.orders(id), redeemed_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 type text not null, title text not null, body text not null, action_url text, read_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.email_logs (
 id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id), recipient text not null,
 template_key text not null, provider text not null default 'resend', provider_id text,
 status text not null default 'queued', attempt_count integer not null default 0, last_error text,
 sent_at timestamptz, created_at timestamptz not null default now()
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references public.profiles(id),
 action text not null, entity_type text not null, entity_id uuid, before_data jsonb, after_data jsonb,
 ip_address inet, created_at timestamptz not null default now()
);
create table public.platform_settings (
 key text primary key, value jsonb not null, updated_by uuid references public.profiles(id), updated_at timestamptz not null default now()
);

create index events_public_discovery_idx on public.events(status,visibility,starts_at) where status='published';
create index events_category_idx on public.events(category_id,starts_at);
create index events_organizer_idx on public.events(organizer_id,created_at desc);
create index tickets_event_status_idx on public.tickets(event_id,status);
create index tickets_order_idx on public.tickets(order_id);
create index orders_buyer_idx on public.orders(buyer_id,created_at desc);
create index orders_event_idx on public.orders(event_id,created_at desc);
create index payments_order_idx on public.payment_transactions(order_id,created_at desc);
create index notifications_user_unread_idx on public.notifications(user_id,created_at desc) where read_at is null;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;
create or replace function public.owns_organizer(target_organizer uuid) returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organizers where id=target_organizer and owner_id=auth.uid()) $$;
create or replace function public.owns_event(target_event uuid) returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.events e join public.organizers o on o.id=e.organizer_id where e.id=target_event and o.owner_id=auth.uid()) $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public
as $$ begin
 insert into public.profiles(id,full_name,avatar_url)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),new.raw_user_meta_data->>'avatar_url')
 on conflict(id) do nothing;
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Trusted server-only atomic inventory reservation.
create or replace function public.reserve_ticket_inventory(target_ticket_type uuid,requested_quantity integer)
returns boolean language plpgsql security definer set search_path=public
as $$ declare changed integer; begin
 if requested_quantity<1 then raise exception 'Quantity must be positive'; end if;
 update public.ticket_types set quantity_reserved=quantity_reserved+requested_quantity,updated_at=now()
 where id=target_ticket_type and is_visible=true
 and quantity_sold+quantity_reserved+requested_quantity<=quantity_total
 and (sales_start_at is null or sales_start_at<=now()) and (sales_end_at is null or sales_end_at>now());
 get diagnostics changed=row_count; return changed=1;
end; $$;
revoke all on function public.reserve_ticket_inventory(uuid,integer) from public,anon,authenticated;
grant execute on function public.reserve_ticket_inventory(uuid,integer) to service_role;

do $$ declare t text; begin
 foreach t in array array['profiles','organizers','event_categories','events','event_images','ticket_types','promo_codes','orders','order_items','payment_transactions','commission_rules','commission_entries','organizer_balances','payouts','refunds','tickets','check_ins','promo_redemptions','notifications','email_logs','audit_logs','platform_settings']
 loop execute format('alter table public.%I enable row level security',t); end loop;
end $$;

create policy "profiles read own or admin" on public.profiles for select using(id=auth.uid() or public.is_admin());
create policy "profiles update own or admin" on public.profiles for update using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());
create policy "organizers public verified or owner" on public.organizers for select using(verification_status='verified' or owner_id=auth.uid() or public.is_admin());
create policy "organizers owner create" on public.organizers for insert with check(owner_id=auth.uid());
create policy "organizers owner update" on public.organizers for update using(owner_id=auth.uid() or public.is_admin()) with check(owner_id=auth.uid() or public.is_admin());
create policy "categories active public" on public.event_categories for select using(is_active or public.is_admin());
create policy "categories admin manage" on public.event_categories for all using(public.is_admin()) with check(public.is_admin());
create policy "published events public read" on public.events for select using((status='published' and visibility='public') or public.owns_event(id) or public.is_admin());
create policy "organizer events insert" on public.events for insert with check(public.owns_organizer(organizer_id));
create policy "organizer events update" on public.events for update using(public.owns_event(id) or public.is_admin()) with check(public.owns_event(id) or public.is_admin());
create policy "event images public or owner read" on public.event_images for select using(exists(select 1 from public.events e where e.id=event_id and ((e.status='published' and e.visibility='public') or public.owns_event(e.id) or public.is_admin())));
create policy "event images owner manage" on public.event_images for all using(public.owns_event(event_id) or public.is_admin()) with check(public.owns_event(event_id) or public.is_admin());
create policy "ticket types public or owner read" on public.ticket_types for select using(exists(select 1 from public.events e where e.id=event_id and ((e.status='published' and e.visibility='public') or public.owns_event(e.id) or public.is_admin())));
create policy "ticket types owner manage" on public.ticket_types for all using(public.owns_event(event_id) or public.is_admin()) with check(public.owns_event(event_id) or public.is_admin());
create policy "promo codes owner manage" on public.promo_codes for all using(public.owns_event(event_id) or public.is_admin()) with check(public.owns_event(event_id) or public.is_admin());
create policy "orders related read" on public.orders for select using(buyer_id=auth.uid() or exists(select 1 from public.events e where e.id=event_id and public.owns_event(e.id)) or public.is_admin());
create policy "orders buyer insert" on public.orders for insert with check(buyer_id=auth.uid() or buyer_id is null);
create policy "order items related read" on public.order_items for select using(exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.events e where e.id=o.event_id and public.owns_event(e.id)) or public.is_admin())));
create policy "payments related read" on public.payment_transactions for select using(exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.events e where e.id=o.event_id and public.owns_event(e.id)) or public.is_admin())));
create policy "commission rules admin read" on public.commission_rules for select using(public.is_admin());
create policy "commission entries admin or owner read" on public.commission_entries for select using(public.is_admin() or exists(select 1 from public.orders o join public.events e on e.id=o.event_id where o.id=order_id and public.owns_event(e.id)));
create policy "balances owner read" on public.organizer_balances for select using(public.owns_organizer(organizer_id) or public.is_admin());
create policy "payouts owner read" on public.payouts for select using(public.owns_organizer(organizer_id) or public.is_admin());
create policy "refunds related read" on public.refunds for select using(public.is_admin() or exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.events e where e.id=o.event_id and public.owns_event(e.id)))));
create policy "tickets attendee or owner read" on public.tickets for select using(attendee_email=(select email from auth.users where id=auth.uid()) or exists(select 1 from public.events e where e.id=event_id and public.owns_event(e.id)) or public.is_admin());
create policy "checkins owner read" on public.check_ins for select using(public.owns_event(event_id) or public.is_admin());
create policy "promo redemptions owner read" on public.promo_redemptions for select using(public.is_admin() or exists(select 1 from public.orders o join public.events e on e.id=o.event_id where o.id=order_id and public.owns_event(e.id)));
create policy "notifications own read" on public.notifications for select using(user_id=auth.uid() or public.is_admin());
create policy "notifications own update" on public.notifications for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "email logs admin read" on public.email_logs for select using(public.is_admin());
create policy "audit logs admin read" on public.audit_logs for select using(public.is_admin());
create policy "settings public safe read" on public.platform_settings for select using(key in ('brand','public_contact','legal_links') or public.is_admin());
create policy "settings admin manage" on public.platform_settings for all using(public.is_admin()) with check(public.is_admin());

insert into public.event_categories(name,slug,sort_order) values
('Concerts & Live Music','concerts-live-music',1),('Conferences & Summits','conferences-summits',2),
('Business & Networking','business-networking',3),('Religious Events','religious-events',4),
('Weddings & Celebrations','weddings-celebrations',5),('Education & Workshops','education-workshops',6),
('Sports & Fitness','sports-fitness',7),('Entertainment','entertainment',8),('Festivals','festivals',9),
('Exhibitions','exhibitions',10),('Fashion & Lifestyle','fashion-lifestyle',11),
('Community Events','community-events',12),('Other','other',13) on conflict(slug) do nothing;
insert into public.platform_settings(key,value) values
('default_currency','"NGN"'::jsonb),('default_timezone','"Africa/Lagos"'::jsonb),
('commission_policy','{"note":"No commission rate is activated until configured by an administrator."}'::jsonb)
on conflict(key) do nothing;
