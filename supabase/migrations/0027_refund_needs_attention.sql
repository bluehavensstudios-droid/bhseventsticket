alter type public.refund_status add value if not exists 'needs_attention';
alter table public.refunds add column if not exists retry_account_name text;
alter table public.refunds add column if not exists retry_account_last4 text;
alter table public.refunds add column if not exists retry_bank_name text;
