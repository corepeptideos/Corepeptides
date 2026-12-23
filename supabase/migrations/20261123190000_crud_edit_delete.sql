-- =========================================================
-- CRUD completo: editar / excluir vendas, recebimentos,
-- pagamentos de comissão e influenciadores.
--
-- Regras de integridade:
--  * Funcionário só mexe nas PRÓPRIAS vendas; administrador mexe em todas.
--  * Valores (itens, total, vendedor, influenciador, recebimentos) só mudam
--    enquanto NENHUMA comissão da venda foi paga. Para mexer depois, o admin
--    primeiro desfaz o pagamento da comissão (Comissões > Histórico).
--  * As comissões da venda são sempre recalculadas a partir dos recebimentos.
--  * Tudo fica registrado na auditoria (inclusive um retrato do que foi excluído).
-- =========================================================

-- ---------- helpers ----------
create or replace function private.sale_for_edit(p_sale_id uuid, p_admin_only boolean default false)
returns public.sales language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); s public.sales%rowtype;
begin
  if v_uid is null or not private.is_active_staff() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  select * into s from public.sales where id = p_sale_id for update;
  if not found then raise exception 'Venda não encontrada'; end if;
  if not private.is_admin() and (p_admin_only or s.seller_id <> v_uid) then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  return s;
end $$;

create or replace function private.sale_has_paid_commission(p_sale_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.commission_entries where sale_id = p_sale_id and payout_id is not null)
$$;

-- Recria as comissões da venda a partir do livro de recebimentos (mesma regra do trigger de inserção).
create or replace function private.rebuild_sale_commissions(p_sale_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.sales%rowtype;
  p record;
  v_before numeric(12,2) := 0;
  v_after numeric(12,2);
begin
  select * into s from public.sales where id = p_sale_id;
  if private.sale_has_paid_commission(p_sale_id) then
    raise exception 'Esta venda já tem comissão paga. Desfaça o pagamento da comissão (aba Comissões) antes de alterar valores.';
  end if;
  delete from public.commission_entries where sale_id = p_sale_id;
  for p in select id, amount from public.sale_payments where sale_id = p_sale_id order by created_at, id loop
    v_after := v_before + p.amount;
    if s.seller_rate > 0 then
      insert into public.commission_entries (sale_id, payment_id, beneficiary_type, seller_id, base_amount, rate, amount)
      values (s.id, p.id, 'seller', s.seller_id, p.amount, s.seller_rate,
              round(v_after * s.seller_rate / 100, 2) - round(v_before * s.seller_rate / 100, 2));
    end if;
    if s.influencer_id is not null and s.influencer_rate > 0 then
      insert into public.commission_entries (sale_id, payment_id, beneficiary_type, influencer_id, base_amount, rate, amount)
      values (s.id, p.id, 'influencer', s.influencer_id, p.amount, s.influencer_rate,
              round(v_after * s.influencer_rate / 100, 2) - round(v_before * s.influencer_rate / 100, 2));
    end if;
    v_before := v_after;
  end loop;
end $$;

-- O livro de recebimentos nunca pode ficar negativo nem passar do total da venda.
create or replace function private.assert_ledger_valid(p_sale_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_total numeric(12,2); v_min numeric; v_final numeric;
begin
  select total_amount into v_total from public.sales where id = p_sale_id;
  select coalesce(min(r), 0) into v_min from (
    select sum(amount) over (order by created_at, id) as r from public.sale_payments where sale_id = p_sale_id) t;
  select coalesce(sum(amount), 0) into v_final from public.sale_payments where sale_id = p_sale_id;
  if v_min < 0 then
    raise exception 'Essa alteração deixaria o valor recebido negativo. Ajuste ou remova o estorno primeiro.';
  end if;
  if v_final > v_total then
    raise exception 'O valor recebido (R$ %) não pode ultrapassar o total da venda (R$ %).', v_final, v_total;
  end if;
end $$;

-- ---------- editar venda ----------
create or replace function private.update_sale(p_sale_id uuid, p_sale jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.sales%rowtype;
  v_admin boolean := private.is_admin();
  v_customer text;
  v_whatsapp text;
  v_notes text;
  v_date date;
  v_seller uuid;
  v_seller_rate numeric(5,2);
  v_inf_id uuid;
  v_inf_name text;
  v_inf_rate numeric(5,2);
  v_items jsonb;
  v_item jsonb;
  v_qty integer;
  v_price numeric(12,2);
  v_total numeric(12,2);
  v_old_sig text;
  v_new_sig text;
  v_money boolean := false;
  v_before jsonb;
begin
  select * into s from private.sale_for_edit(p_sale_id);
  if s.payment_status = 'cancelled' then
    raise exception 'Venda cancelada não pode ser editada. Reabra a venda primeiro.';
  end if;

  v_before := jsonb_build_object('customer_name', s.customer_name, 'sale_date', s.sale_date, 'total', s.total_amount,
    'seller_id', s.seller_id, 'influencer_id', s.influencer_id, 'seller_rate', s.seller_rate);

  v_customer := s.customer_name; v_whatsapp := s.customer_whatsapp; v_notes := s.notes; v_date := s.sale_date;
  v_seller := s.seller_id; v_seller_rate := s.seller_rate;
  v_inf_id := s.influencer_id; v_inf_name := s.influencer_name; v_inf_rate := s.influencer_rate;
  v_total := s.total_amount;

  if p_sale ? 'customer_name' then
    v_customer := trim(coalesce(p_sale ->> 'customer_name', ''));
    if length(v_customer) < 2 or length(v_customer) > 120 then raise exception 'Informe o nome do cliente'; end if;
  end if;
  if p_sale ? 'customer_whatsapp' then v_whatsapp := nullif(trim(coalesce(p_sale ->> 'customer_whatsapp', '')), ''); end if;
  if p_sale ? 'notes' then v_notes := nullif(trim(coalesce(p_sale ->> 'notes', '')), ''); end if;
  if p_sale ? 'sale_date' and nullif(p_sale ->> 'sale_date', '') is not null then v_date := (p_sale ->> 'sale_date')::date; end if;

  -- vendedor (só admin)
  if p_sale ? 'seller_id' and nullif(p_sale ->> 'seller_id', '') is not null
     and (p_sale ->> 'seller_id')::uuid <> s.seller_id then
    if not v_admin then raise exception 'Somente o administrador troca o vendedor' using errcode = '42501'; end if;
    v_seller := (p_sale ->> 'seller_id')::uuid;
    select commission_rate into v_seller_rate from public.profiles where id = v_seller and status = 'active';
    if not found then raise exception 'Vendedor inválido ou inativo'; end if;
    v_money := true;
  end if;

  -- influenciador
  if p_sale ? 'influencer_id' then
    if nullif(p_sale ->> 'influencer_id', '') is null then
      if s.influencer_id is not null then
        v_inf_id := null; v_inf_name := null; v_inf_rate := 0; v_money := true;
      end if;
    elsif (p_sale ->> 'influencer_id')::uuid is distinct from s.influencer_id then
      select id, name, commission_rate into v_inf_id, v_inf_name, v_inf_rate
        from public.influencers where id = (p_sale ->> 'influencer_id')::uuid and status = 'active';
      if not found then raise exception 'Influenciador inválido ou inativo'; end if;
      v_money := true;
    end if;
  end if;

  -- itens
  if p_sale ? 'items' then
    v_items := p_sale -> 'items';
    if coalesce(jsonb_typeof(v_items), '') <> 'array' or jsonb_array_length(v_items) = 0 or jsonb_array_length(v_items) > 50 then
      raise exception 'Adicione de 1 a 50 produtos';
    end if;
    v_total := 0;
    for v_item in select value from jsonb_array_elements(v_items) loop
      v_qty := (v_item ->> 'quantity')::integer;
      v_price := round((v_item ->> 'unit_price')::numeric, 2);
      if v_qty is null or v_qty < 1 or v_qty > 1000 then raise exception 'Quantidade inválida'; end if;
      if v_price is null or v_price < 0 or v_price > 1000000 then raise exception 'Preço inválido'; end if;
      v_total := v_total + v_qty * v_price;
    end loop;

    select coalesce(string_agg(pid || ':' || q || ':' || pr, '|' order by pid, q, pr), '') into v_old_sig
      from (select product_id as pid, quantity as q, unit_price as pr from public.sale_items where sale_id = s.id) t;
    select coalesce(string_agg(pid || ':' || q || ':' || pr, '|' order by pid, q, pr), '') into v_new_sig
      from (select coalesce(nullif(i ->> 'product_id', ''), 'avulso') as pid,
                   (i ->> 'quantity')::integer as q,
                   round((i ->> 'unit_price')::numeric, 2) as pr
              from jsonb_array_elements(v_items) i) t;
    if v_old_sig is distinct from v_new_sig then v_money := true; end if;
  end if;

  if v_money then
    if private.sale_has_paid_commission(s.id) then
      raise exception 'Esta venda já tem comissão paga. Desfaça o pagamento da comissão (aba Comissões) antes de alterar produtos, valores, vendedor ou influenciador.';
    end if;
    if v_total < s.received_amount then
      raise exception 'O novo total (R$ %) é menor que o já recebido (R$ %). Ajuste os recebimentos antes.', v_total, s.received_amount;
    end if;
    if v_items is not null then
      delete from public.sale_items where sale_id = s.id;
      for v_item in select value from jsonb_array_elements(v_items) loop
        insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price)
        values (s.id, coalesce(nullif(v_item ->> 'product_id', ''), 'avulso'),
                coalesce(nullif(trim(v_item ->> 'product_name'), ''), 'Produto'),
                (v_item ->> 'quantity')::integer, round((v_item ->> 'unit_price')::numeric, 2));
      end loop;
    end if;
  end if;

  update public.sales set
    customer_name = v_customer, customer_whatsapp = v_whatsapp, notes = v_notes, sale_date = v_date,
    seller_id = v_seller, seller_rate = v_seller_rate,
    influencer_id = v_inf_id, influencer_name = v_inf_name, influencer_rate = coalesce(v_inf_rate, 0),
    total_amount = v_total
  where id = s.id;

  if v_money then
    perform private.rebuild_sale_commissions(s.id);
  end if;
  perform private.recompute_sale(s.id);

  perform private.write_audit('sale.updated', 'sales', s.id::text, jsonb_build_object(
    'code', s.code, 'values_changed', v_money, 'before', v_before,
    'after', jsonb_build_object('customer_name', v_customer, 'sale_date', v_date, 'total', v_total,
      'seller_id', v_seller, 'influencer_id', v_inf_id, 'seller_rate', v_seller_rate)));
end $$;

-- ---------- excluir venda ----------
create or replace function private.delete_sale(p_sale_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sales%rowtype; v_items jsonb;
begin
  select * into s from private.sale_for_edit(p_sale_id);
  if s.payment_status = 'cancelled' and not private.is_admin() then
    raise exception 'Somente o administrador exclui vendas canceladas' using errcode = '42501';
  end if;
  if private.sale_has_paid_commission(s.id) then
    raise exception 'Esta venda já tem comissão paga. Desfaça o pagamento da comissão (aba Comissões) antes de excluir.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('product', product_name, 'quantity', quantity, 'unit_price', unit_price)), '[]'::jsonb)
    into v_items from public.sale_items where sale_id = s.id;

  delete from public.commission_entries where sale_id = s.id;
  delete from public.sale_payments where sale_id = s.id;
  delete from public.sale_items where sale_id = s.id;
  delete from public.sales where id = s.id;

  perform private.write_audit('sale.deleted', 'sales', s.id::text, jsonb_build_object(
    'code', s.code, 'customer_name', s.customer_name, 'sale_date', s.sale_date, 'seller_id', s.seller_id,
    'total', s.total_amount, 'received', s.received_amount, 'status', s.payment_status, 'items', v_items));
end $$;

-- ---------- reabrir venda cancelada (admin) ----------
create or replace function private.reopen_sale(p_sale_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sales%rowtype;
begin
  select * into s from private.sale_for_edit(p_sale_id, true);
  if s.payment_status <> 'cancelled' then raise exception 'A venda não está cancelada'; end if;
  update public.sales set payment_status = 'pending', cancelled_at = null, cancelled_by = null, cancel_reason = null
    where id = s.id;
  perform private.recompute_sale(s.id);
  perform private.write_audit('sale.reopened', 'sales', s.id::text, jsonb_build_object('code', s.code, 'previous_reason', s.cancel_reason));
end $$;

-- ---------- editar recebimento ----------
create or replace function private.update_sale_payment(p_payment_id uuid, p_amount numeric, p_paid_at date default null, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare pay public.sale_payments%rowtype; s public.sales%rowtype; v_amount numeric(12,2);
begin
  select * into pay from public.sale_payments where id = p_payment_id;
  if not found then raise exception 'Lançamento não encontrado'; end if;
  select * into s from private.sale_for_edit(pay.sale_id, pay.kind = 'refund');
  if s.payment_status = 'cancelled' then raise exception 'Venda cancelada. Reabra a venda para alterar recebimentos.'; end if;

  v_amount := round(abs(coalesce(p_amount, 0)), 2);
  if v_amount <= 0 then raise exception 'Informe um valor maior que zero'; end if;
  if pay.kind = 'refund' then v_amount := -v_amount; end if;

  if v_amount <> pay.amount and private.sale_has_paid_commission(s.id) then
    raise exception 'Esta venda já tem comissão paga. Desfaça o pagamento da comissão (aba Comissões) antes de alterar o valor.';
  end if;

  update public.sale_payments set amount = v_amount, paid_at = coalesce(p_paid_at, paid_at),
    note = nullif(trim(coalesce(p_note, '')), '') where id = pay.id;

  if v_amount <> pay.amount then
    perform private.assert_ledger_valid(s.id);
    perform private.rebuild_sale_commissions(s.id);
    perform private.recompute_sale(s.id);
  end if;

  perform private.write_audit('payment.updated', 'sale_payments', pay.id::text, jsonb_build_object(
    'sale_id', s.id, 'sale_code', s.code, 'before', jsonb_build_object('amount', pay.amount, 'paid_at', pay.paid_at, 'note', pay.note),
    'after', jsonb_build_object('amount', v_amount, 'paid_at', coalesce(p_paid_at, pay.paid_at), 'note', nullif(trim(coalesce(p_note, '')), ''))));
end $$;

-- ---------- excluir recebimento ----------
create or replace function private.delete_sale_payment(p_payment_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare pay public.sale_payments%rowtype; s public.sales%rowtype;
begin
  select * into pay from public.sale_payments where id = p_payment_id;
  if not found then raise exception 'Lançamento não encontrado'; end if;
  select * into s from private.sale_for_edit(pay.sale_id, pay.kind = 'refund');
  if s.payment_status = 'cancelled' then raise exception 'Venda cancelada. Reabra a venda para alterar recebimentos.'; end if;
  if private.sale_has_paid_commission(s.id) then
    raise exception 'Esta venda já tem comissão paga. Desfaça o pagamento da comissão (aba Comissões) antes de excluir o recebimento.';
  end if;

  delete from public.commission_entries where payment_id = pay.id;
  delete from public.sale_payments where id = pay.id;
  perform private.assert_ledger_valid(s.id);
  perform private.rebuild_sale_commissions(s.id);
  perform private.recompute_sale(s.id);

  perform private.write_audit('payment.deleted', 'sale_payments', pay.id::text, jsonb_build_object(
    'sale_id', s.id, 'sale_code', s.code, 'kind', pay.kind, 'amount', pay.amount, 'paid_at', pay.paid_at, 'note', pay.note));
end $$;

-- ---------- pagamento de comissão: editar / desfazer (admin) ----------
create or replace function private.update_commission_payout(p_payout_id uuid, p_paid_at date default null, p_method text default null, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare po public.commission_payouts%rowtype;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Somente o administrador altera pagamentos' using errcode = '42501';
  end if;
  select * into po from public.commission_payouts where id = p_payout_id for update;
  if not found then raise exception 'Pagamento não encontrado'; end if;
  update public.commission_payouts set paid_at = coalesce(p_paid_at, paid_at),
    method = nullif(trim(coalesce(p_method, '')), ''), note = nullif(trim(coalesce(p_note, '')), '') where id = po.id;
  perform private.write_audit('commission.payout_updated', 'commission_payouts', po.id::text, jsonb_build_object(
    'amount', po.amount, 'before', jsonb_build_object('paid_at', po.paid_at, 'method', po.method, 'note', po.note),
    'after', jsonb_build_object('paid_at', coalesce(p_paid_at, po.paid_at), 'method', nullif(trim(coalesce(p_method, '')), ''), 'note', nullif(trim(coalesce(p_note, '')), ''))));
end $$;

create or replace function private.delete_commission_payout(p_payout_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare po public.commission_payouts%rowtype; v_entries integer;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Somente o administrador desfaz pagamentos' using errcode = '42501';
  end if;
  select * into po from public.commission_payouts where id = p_payout_id for update;
  if not found then raise exception 'Pagamento não encontrado'; end if;
  update public.commission_entries set payout_id = null where payout_id = po.id;
  get diagnostics v_entries = row_count;
  delete from public.commission_payouts where id = po.id;
  perform private.write_audit('commission.payout_deleted', 'commission_payouts', po.id::text, jsonb_build_object(
    'beneficiary_type', po.beneficiary_type, 'seller_id', po.seller_id, 'influencer_id', po.influencer_id,
    'amount', po.amount, 'paid_at', po.paid_at, 'method', po.method, 'note', po.note, 'entries_released', v_entries));
end $$;

-- ---------- excluir influenciador (admin) ----------
create or replace function private.delete_influencer(p_influencer_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.influencers%rowtype;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Somente o administrador exclui influenciadores' using errcode = '42501';
  end if;
  select * into i from public.influencers where id = p_influencer_id for update;
  if not found then raise exception 'Influenciador não encontrado'; end if;
  if exists (select 1 from public.sales where influencer_id = i.id)
     or exists (select 1 from public.commission_entries where influencer_id = i.id)
     or exists (select 1 from public.commission_payouts where influencer_id = i.id) then
    raise exception 'Este influenciador tem vendas ou pagamentos registrados e não pode ser excluído. Desative-o para tirá-lo do formulário de vendas.';
  end if;
  delete from public.influencers where id = i.id;
  perform private.write_audit('influencer.deleted', 'influencers', i.id::text, to_jsonb(i));
end $$;

-- =========================================================
-- Entradas da API (mesmo padrão das funções existentes)
-- =========================================================
create function public.update_sale(p_sale_id uuid, p_sale jsonb) returns void
  language sql security invoker set search_path = '' as $$ select private.update_sale(p_sale_id, p_sale) $$;
create function public.delete_sale(p_sale_id uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.delete_sale(p_sale_id) $$;
create function public.reopen_sale(p_sale_id uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.reopen_sale(p_sale_id) $$;
create function public.update_sale_payment(p_payment_id uuid, p_amount numeric, p_paid_at date default null, p_note text default null) returns void
  language sql security invoker set search_path = '' as $$ select private.update_sale_payment(p_payment_id, p_amount, p_paid_at, p_note) $$;
create function public.delete_sale_payment(p_payment_id uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.delete_sale_payment(p_payment_id) $$;
create function public.update_commission_payout(p_payout_id uuid, p_paid_at date default null, p_method text default null, p_note text default null) returns void
  language sql security invoker set search_path = '' as $$ select private.update_commission_payout(p_payout_id, p_paid_at, p_method, p_note) $$;
create function public.delete_commission_payout(p_payout_id uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.delete_commission_payout(p_payout_id) $$;
create function public.delete_influencer(p_influencer_id uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.delete_influencer(p_influencer_id) $$;

revoke all on function public.update_sale(uuid, jsonb) from public, anon;
revoke all on function public.delete_sale(uuid) from public, anon;
revoke all on function public.reopen_sale(uuid) from public, anon;
revoke all on function public.update_sale_payment(uuid, numeric, date, text) from public, anon;
revoke all on function public.delete_sale_payment(uuid) from public, anon;
revoke all on function public.update_commission_payout(uuid, date, text, text) from public, anon;
revoke all on function public.delete_commission_payout(uuid) from public, anon;
revoke all on function public.delete_influencer(uuid) from public, anon;
grant execute on function public.update_sale(uuid, jsonb) to authenticated;
grant execute on function public.delete_sale(uuid) to authenticated;
grant execute on function public.reopen_sale(uuid) to authenticated;
grant execute on function public.update_sale_payment(uuid, numeric, date, text) to authenticated;
grant execute on function public.delete_sale_payment(uuid) to authenticated;
grant execute on function public.update_commission_payout(uuid, date, text, text) to authenticated;
grant execute on function public.delete_commission_payout(uuid) to authenticated;
grant execute on function public.delete_influencer(uuid) to authenticated;

-- implementações privadas: só chamáveis pelas entradas acima
revoke all on function private.update_sale(uuid, jsonb) from public, anon;
revoke all on function private.delete_sale(uuid) from public, anon;
revoke all on function private.reopen_sale(uuid) from public, anon;
revoke all on function private.update_sale_payment(uuid, numeric, date, text) from public, anon;
revoke all on function private.delete_sale_payment(uuid) from public, anon;
revoke all on function private.update_commission_payout(uuid, date, text, text) from public, anon;
revoke all on function private.delete_commission_payout(uuid) from public, anon;
revoke all on function private.delete_influencer(uuid) from public, anon;
grant execute on function private.update_sale(uuid, jsonb) to authenticated;
grant execute on function private.delete_sale(uuid) to authenticated;
grant execute on function private.reopen_sale(uuid) to authenticated;
grant execute on function private.update_sale_payment(uuid, numeric, date, text) to authenticated;
grant execute on function private.delete_sale_payment(uuid) to authenticated;
grant execute on function private.update_commission_payout(uuid, date, text, text) to authenticated;
grant execute on function private.delete_commission_payout(uuid) to authenticated;
grant execute on function private.delete_influencer(uuid) to authenticated;

-- helpers internos: ninguém chama direto pela API
revoke all on function private.sale_for_edit(uuid, boolean) from public, anon, authenticated;
revoke all on function private.sale_has_paid_commission(uuid) from public, anon, authenticated;
revoke all on function private.rebuild_sale_commissions(uuid) from public, anon, authenticated;
revoke all on function private.assert_ledger_valid(uuid) from public, anon, authenticated;
