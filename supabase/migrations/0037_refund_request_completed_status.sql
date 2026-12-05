alter table public.refund_requests drop constraint if exists refund_requests_status_check;
alter table public.refund_requests add constraint refund_requests_status_check
 check(status in ('pending','approved','rejected','cancelled','failed','completed'));
