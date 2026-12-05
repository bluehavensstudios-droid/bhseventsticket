create table public.support_messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references public.profiles(id) on delete set null,
 name text not null,
 email text not null,
 subject text not null,
 message text not null,
 status text not null default 'open' check(status in ('open','in_progress','closed')),
 admin_note text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index support_messages_status_created_idx on public.support_messages(status,created_at desc);
alter table public.support_messages enable row level security;
create policy "support messages admin read" on public.support_messages for select using(public.is_admin());
create policy "support messages admin update" on public.support_messages for update using(public.is_admin()) with check(public.is_admin());
