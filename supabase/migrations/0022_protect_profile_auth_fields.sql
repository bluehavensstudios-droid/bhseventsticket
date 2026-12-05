create or replace function public.protect_profile_auth_fields()
returns trigger language plpgsql set search_path=public
as $$ begin
 if current_user not in ('postgres','service_role','supabase_admin') then
  if new.email is distinct from old.email or new.email_verified_at is distinct from old.email_verified_at then
   raise exception 'Email and verification status are managed by the authentication provider';
  end if;
 end if;
 return new;
end; $$;
create trigger protect_profile_auth_fields_before_update
before update of email,email_verified_at on public.profiles
for each row execute procedure public.protect_profile_auth_fields();
