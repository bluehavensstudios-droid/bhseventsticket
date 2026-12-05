alter table public.payouts alter column reference set default ('pyo-'||lower(encode(gen_random_bytes(16),'hex')));
