alter table public.profiles add column if not exists email text;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 insert into public.profiles(id,email,full_name,avatar_url)
 values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),new.raw_user_meta_data->>'avatar_url')
 on conflict(id) do update set email=excluded.email,updated_at=now();
 return new;
end; $$;
create or replace function public.sync_auth_user_email()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 if new.email is distinct from old.email then
  update public.profiles set email=new.email,updated_at=now() where id=new.id;
 end if;
 return new;
end; $$;
create trigger sync_auth_user_email_after_update after update of email on auth.users
for each row execute procedure public.sync_auth_user_email();
