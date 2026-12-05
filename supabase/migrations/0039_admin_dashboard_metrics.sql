create or replace function public.get_admin_dashboard_metrics()
returns table(
 total_users bigint,
 total_organizers bigint,
 total_events bigint,
 published_events bigint,
 pending_events bigint,
 total_orders bigint,
 paid_order_value numeric,
 platform_commission numeric,
 pending_payouts bigint
)
language plpgsql security definer set search_path=public
as $$
begin
 if not public.is_admin() then raise exception 'Admin access required'; end if;
 return query select
  (select count(*) from public.profiles),
  (select count(*) from public.organizers),
  (select count(*) from public.events),
  (select count(*) from public.events where status='published'),
  (select count(*) from public.events where status='pending_review'),
  (select count(*) from public.orders),
  (select coalesce(sum(total_amount),0) from public.orders where status='paid'),
  (select coalesce(sum(commission_amount-reversed_commission),0) from public.commission_entries),
  (select count(*) from public.payouts where status in ('requested','under_review','processing'));
end; $$;
revoke all on function public.get_admin_dashboard_metrics() from public,anon;
grant execute on function public.get_admin_dashboard_metrics() to authenticated;
