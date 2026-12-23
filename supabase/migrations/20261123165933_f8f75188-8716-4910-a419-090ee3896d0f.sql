alter function public.create_sale(jsonb) set schema private;
alter function public.add_sale_payment(uuid, numeric, date, text) set schema private;
alter function public.refund_sale_payment(uuid, numeric, text) set schema private;
alter function public.cancel_sale(uuid, text, boolean) set schema private;
alter function public.create_commission_payout(text, uuid, date, text, text) set schema private;
alter function public.list_active_influencers() set schema private;
alter function public.my_commission_summary() set schema private;
alter function public.admin_seller_report(date, date) set schema private;
alter function public.admin_influencer_report(date, date) set schema private;

-- Thin SECURITY INVOKER entry points in the API schema; the private functions enforce all checks.
create function public.create_sale(p_sale jsonb) returns uuid
  language sql security invoker set search_path = '' as $$ select private.create_sale(p_sale) $$;
create function public.add_sale_payment(p_sale_id uuid, p_amount numeric, p_paid_at date default null, p_note text default null) returns uuid
  language sql security invoker set search_path = '' as $$ select private.add_sale_payment(p_sale_id, p_amount, p_paid_at, p_note) $$;
create function public.refund_sale_payment(p_sale_id uuid, p_amount numeric, p_note text default null) returns uuid
  language sql security invoker set search_path = '' as $$ select private.refund_sale_payment(p_sale_id, p_amount, p_note) $$;
create function public.cancel_sale(p_sale_id uuid, p_reason text, p_refund boolean default true) returns void
  language sql security invoker set search_path = '' as $$ select private.cancel_sale(p_sale_id, p_reason, p_refund) $$;
create function public.create_commission_payout(p_type text, p_beneficiary uuid, p_paid_at date default null, p_method text default null, p_note text default null) returns uuid
  language sql security invoker set search_path = '' as $$ select private.create_commission_payout(p_type, p_beneficiary, p_paid_at, p_method, p_note) $$;
create function public.list_active_influencers() returns table (id uuid, name text)
  language sql stable security invoker set search_path = '' as $$ select * from private.list_active_influencers() $$;
create function public.my_commission_summary() returns jsonb
  language sql stable security invoker set search_path = '' as $$ select private.my_commission_summary() $$;
create function public.admin_seller_report(p_from date default null, p_to date default null)
  returns table (seller_id uuid, full_name text, email text, role text, status text, commission_rate numeric,
    sales_count bigint, total_sold numeric, total_received numeric,
    commission_accumulated numeric, commission_available numeric, commission_paid numeric, commission_pending numeric)
  language sql stable security invoker set search_path = '' as $$ select * from private.admin_seller_report(p_from, p_to) $$;
create function public.admin_influencer_report(p_from date default null, p_to date default null)
  returns table (influencer_id uuid, name text, instagram text, whatsapp text, status text, commission_rate numeric,
    sales_count bigint, total_sold numeric, total_received numeric,
    commission_accumulated numeric, commission_available numeric, commission_paid numeric, commission_pending numeric)
  language sql stable security invoker set search_path = '' as $$ select * from private.admin_influencer_report(p_from, p_to) $$;

revoke all on function public.create_sale(jsonb) from public, anon;
revoke all on function public.add_sale_payment(uuid, numeric, date, text) from public, anon;
revoke all on function public.refund_sale_payment(uuid, numeric, text) from public, anon;
revoke all on function public.cancel_sale(uuid, text, boolean) from public, anon;
revoke all on function public.create_commission_payout(text, uuid, date, text, text) from public, anon;
revoke all on function public.list_active_influencers() from public, anon;
revoke all on function public.my_commission_summary() from public, anon;
revoke all on function public.admin_seller_report(date, date) from public, anon;
revoke all on function public.admin_influencer_report(date, date) from public, anon;
grant execute on function public.create_sale(jsonb) to authenticated;
grant execute on function public.add_sale_payment(uuid, numeric, date, text) to authenticated;
grant execute on function public.refund_sale_payment(uuid, numeric, text) to authenticated;
grant execute on function public.cancel_sale(uuid, text, boolean) to authenticated;
grant execute on function public.create_commission_payout(text, uuid, date, text, text) to authenticated;
grant execute on function public.list_active_influencers() to authenticated;
grant execute on function public.my_commission_summary() to authenticated;
grant execute on function public.admin_seller_report(date, date) to authenticated;
grant execute on function public.admin_influencer_report(date, date) to authenticated;

-- private implementations: callable by signed-in users only through the wrappers above
grant execute on function private.create_sale(jsonb) to authenticated;
grant execute on function private.add_sale_payment(uuid, numeric, date, text) to authenticated;
grant execute on function private.refund_sale_payment(uuid, numeric, text) to authenticated;
grant execute on function private.cancel_sale(uuid, text, boolean) to authenticated;
grant execute on function private.create_commission_payout(text, uuid, date, text, text) to authenticated;
grant execute on function private.list_active_influencers() to authenticated;
grant execute on function private.my_commission_summary() to authenticated;
grant execute on function private.admin_seller_report(date, date) to authenticated;
grant execute on function private.admin_influencer_report(date, date) to authenticated;

create index if not exists commission_payouts_recorded_by_idx on public.commission_payouts (recorded_by);
create index if not exists sale_payments_recorded_by_idx on public.sale_payments (recorded_by);
create index if not exists sales_cancelled_by_idx on public.sales (cancelled_by);
create index if not exists sales_created_by_idx on public.sales (created_by);