create policy "commission rules admin manage" on public.commission_rules
for all using(public.is_admin()) with check(public.is_admin());
create policy "admin audit log insert" on public.audit_logs
for insert with check(public.is_admin());
create policy "admin email logs insert" on public.email_logs
for insert with check(public.is_admin());
