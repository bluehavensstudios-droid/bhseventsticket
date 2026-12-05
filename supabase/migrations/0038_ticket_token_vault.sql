alter table public.tickets add column if not exists qr_token_ciphertext text;
alter table public.tickets add column if not exists qr_token_iv text;
alter table public.tickets add column if not exists qr_token_tag text;
