alter table public.profiles add column if not exists account_status text not null default 'active' check(account_status in ('active','suspended'));
alter table public.profiles add column if not exists suspended_at timestamptz;
create or replace function public.protect_profile_account_status()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.account_status is distinct from old.account_status and not public.is_admin() then
  raise exception 'Only an administrator can suspend or reactivate an account';
 end if;
 return new;
end; $$;
create trigger protect_profile_status_before_update before update of account_status on public.profiles
for each row execute procedure public.protect_profile_account_status();
