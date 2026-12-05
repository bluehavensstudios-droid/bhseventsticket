-- BHSEventsTicket PostgreSQL foundation
-- Apply only after creating a dedicated database and reviewing deployment settings.
-- Payment, ticket issuance and balance mutations must run in server-side transactions.

create extension if not exists pgcrypto;

create type app_role as enum ('customer', 'organiser', 'admin');
create type organiser_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type event_status as enum ('draft', 'pending_review', 'published', 'rejected', 'cancelled', 'suspended');
create type event_format as enum ('physical', 'virtual', 'hybrid');
create type ticket_sales_status as enum ('active', 'paused', 'ended');
create type order_status as enum ('pending', 'paid', 'failed', 'expired', 'partially_refunded', 'refunded');
create type payment_status as enum ('initialized', 'pending', 'successful', 'failed', 'reversed', 'refunded');
create type ticket_status as enum ('valid', 'checked_in', 'refunded', 'cancelled', 'void');
create type payout_status as enum ('requested', 'processing', 'paid', 'failed', 'cancelled');

create table profiles (
  id uuid primary key,
  email text not null unique,
  full_name text not null,
  phone text,
  avatar_url text,
  role app_role not null default 'customer',
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table organisers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references profiles(id),
  display_name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  contact_email text not null,
  phone text,
  country text not null default 'Nigeria',
  location text,
  status organiser_status not null default 'pending',
  payout_account_reference text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table organiser_verification (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id),
  document_type text not null,
  storage_key text not null,
  review_status text not null default 'pending',
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table event_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id),
  category_id uuid references event_categories(id),
  title text not null,
  slug text not null unique,
  summary text,
  description text not null,
  format event_format not null default 'physical',
  status event_status not null default 'draft',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'Africa/Lagos',
  venue_name text,
  address text,
  city text,
  country text not null default 'Nigeria',
  online_url text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  banner_url text,
  cover_url text,
  brand_primary text,
  ticket_design_key text not null default 'minimal-premium',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_dates_valid check (ends_at > starts_at),
  constraint event_format_location check (
    (format = 'virtual' and online_url is not null) or
    (format in ('physical','hybrid'))
  )
);
create index events_public_discovery_idx on events(status, starts_at, city, category_id);

create table event_images (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  storage_key text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id),
  name text not null,
  description text,
  price_minor bigint not null default 0 check (price_minor >= 0),
  currency char(3) not null default 'NGN',
  quantity_total integer not null check (quantity_total >= 0),
  quantity_sold integer not null default 0 check (quantity_sold >= 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  min_per_order integer not null default 1 check (min_per_order > 0),
  max_per_order integer not null default 10 check (max_per_order >= min_per_order),
  sales_start_at timestamptz,
  sales_end_at timestamptz,
  status ticket_sales_status not null default 'active',
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ticket_inventory_valid check (quantity_sold + quantity_reserved <= quantity_total)
);
create index ticket_types_event_idx on ticket_types(event_id, status);

create table ticket_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,
  name text not null,
  description text,
  preview_url text,
  is_active boolean not null default true
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique,
  buyer_user_id uuid references profiles(id),
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text,
  status order_status not null default 'pending',
  currency char(3) not null default 'NGN',
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  buyer_fee_minor bigint not null default 0 check (buyer_fee_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  reservation_expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_buyer_idx on orders(buyer_user_id, created_at desc);
create index orders_email_idx on orders(buyer_email, created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  ticket_type_id uuid not null references ticket_types(id),
  event_id uuid not null references events(id),
  ticket_name_snapshot text not null,
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  quantity integer not null check (quantity > 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  created_at timestamptz not null default now()
);

create table payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  provider text not null default 'paystack',
  provider_reference text not null unique,
  provider_transaction_id text unique,
  status payment_status not null default 'initialized',
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null default 'NGN',
  gateway_fee_minor bigint not null default 0 check (gateway_fee_minor >= 0),
  verified_at timestamptz,
  raw_event_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_transactions_order_idx on payment_transactions(order_id);

create table commission_rules (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('platform','organiser','event')),
  organiser_id uuid references organisers(id),
  event_id uuid references events(id),
  percentage_bps integer not null check (percentage_bps between 0 and 10000),
  fixed_fee_minor bigint not null default 0 check (fixed_fee_minor >= 0),
  min_fee_minor bigint,
  max_fee_minor bigint,
  fee_payer text not null default 'organiser' check (fee_payer in ('organiser','buyer')),
  active_from timestamptz not null default now(),
  active_until timestamptz,
  changed_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  constraint commission_scope_target check (
    (scope = 'platform' and organiser_id is null and event_id is null) or
    (scope = 'organiser' and organiser_id is not null and event_id is null) or
    (scope = 'event' and event_id is not null)
  )
);

create table financial_ledger (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  payment_transaction_id uuid references payment_transactions(id),
  organiser_id uuid references organisers(id),
  event_id uuid references events(id),
  entry_type text not null check (entry_type in ('gross_sale','platform_commission','gateway_fee','organiser_earning','refund','payout','adjustment')),
  amount_minor bigint not null,
  currency char(3) not null default 'NGN',
  description text,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index financial_ledger_organiser_idx on financial_ledger(organiser_id, created_at desc);

create table tickets (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  qr_token_hash text not null unique,
  order_item_id uuid not null references order_items(id),
  event_id uuid not null references events(id),
  ticket_type_id uuid not null references ticket_types(id),
  attendee_name text not null,
  attendee_email text,
  template_key text references ticket_templates(template_key),
  status ticket_status not null default 'valid',
  issued_at timestamptz not null default now(),
  checked_in_at timestamptz
);
create index tickets_event_status_idx on tickets(event_id, status);

create table check_ins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets(id),
  event_id uuid not null references events(id),
  scanned_by uuid not null references profiles(id),
  result text not null check (result in ('accepted','already_used','invalid','reversed')),
  scanned_at timestamptz not null default now(),
  reversed_by uuid references profiles(id),
  reversed_at timestamptz,
  reversal_reason text
);

create table payouts (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id),
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null default 'NGN',
  status payout_status not null default 'requested',
  provider_reference text unique,
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  failure_reason text
);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  payment_transaction_id uuid not null references payment_transactions(id),
  amount_minor bigint not null check (amount_minor > 0),
  reason text,
  provider_reference text unique,
  status text not null default 'requested',
  requested_by uuid references profiles(id),
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table promo_codes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id),
  code text not null,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value bigint not null check (discount_value > 0),
  usage_limit integer,
  usage_count integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  unique(event_id, code)
);

create table promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references promo_codes(id),
  order_id uuid not null references orders(id),
  discount_minor bigint not null check (discount_minor >= 0),
  created_at timestamptz not null default now(),
  unique(promo_code_id, order_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id),
  title text not null,
  body text not null,
  notification_type text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, created_at desc);

create table email_logs (
  id uuid primary key default gen_random_uuid(),
  recipient text not null,
  template_key text not null,
  related_order_id uuid references orders(id),
  provider_message_id text,
  status text not null default 'queued',
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_state jsonb,
  after_state jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on audit_logs(entity_type, entity_id, created_at desc);

create table platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now()
);

-- Important implementation notes:
-- 1. Profiles.id should be linked to the chosen authentication provider's user UUID.
-- 2. Store all money as integer minor units; format NGN values only at the presentation layer.
-- 3. Use row-level security / server-side authorisation for every private table.
-- 4. Reserve ticket inventory atomically inside a database transaction with an expiry.
-- 5. Verify Paystack signatures and transaction status on the server before marking an order paid.
-- 6. Issue tickets and write ledger entries idempotently in the same transaction as payment finalisation.
-- 7. Never store raw QR tokens; store only a cryptographic hash and reveal a signed token to the ticket holder.
-- 8. Snapshot commission terms and gateway fees into immutable ledger entries at payment finalisation.
