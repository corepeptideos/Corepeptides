revoke all on public.sales, public.sale_items, public.sale_payments,
  public.commission_entries, public.commission_payouts, public.influencers from anon, authenticated;

grant select on public.sales, public.sale_items, public.sale_payments,
  public.commission_entries, public.commission_payouts to authenticated;
grant update (customer_name, customer_whatsapp, notes) on public.sales to authenticated;
grant select, insert, update on public.influencers to authenticated;
grant all on public.sales, public.sale_items, public.sale_payments,
  public.commission_entries, public.commission_payouts, public.influencers to service_role;