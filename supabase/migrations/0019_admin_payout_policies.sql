create policy "payouts admin manage" on public.payouts
for all using(public.is_admin()) with check(public.is_admin());
