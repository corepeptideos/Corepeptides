-- Pendências do site (2026-12-25): frete fixo, código de rastreio e
-- histórico de quem atualizou o pedido.
--
-- 1. Frete fixo de R$ 50,00 por pedido: somado ao total no servidor
--    (create_order), para o cliente não conseguir tirar o frete
--    adulterando o navegador. Manter igual ao valor em
--    src/config/store.ts (STORE.freightFixed). O valor ainda precisa
--    da confirmação do chefe se vale para todos os pedidos.
-- 2. Código de rastreio: a equipe digita no admin (Pedidos ou
--    Embalagem) e o cliente vê na página /pedido quando o pedido é
--    enviado. A função get_order_status passa a devolver o código.
-- 3. Histórico: quem marcou o pedido como embalado/enviado, com data
--    e hora (updated_by, updated_by_name, updated_at). A tabela de
--    vendas do admin já registra isso em sale_fulfillment.updated_by;
--    aqui o mesmo passa a valer para os pedidos do site.

alter table public.orders
  add column if not exists tracking_code text,
  add column if not exists updated_by uuid,
  add column if not exists updated_by_name text,
  add column if not exists updated_at timestamptz;

create or replace function private.create_order(p_order jsonb)
  returns jsonb
  language plpgsql
  security definer
  set search_path to ''
as $$
declare
  v_name text := trim(coalesce(p_order ->> 'customer_name', ''));
  v_whatsapp text := regexp_replace(coalesce(p_order ->> 'customer_whatsapp', ''), '\D', '', 'g');
  v_items jsonb := p_order -> 'items';
  v_cep text := regexp_replace(coalesce(p_order ->> 'cep', ''), '\D', '', 'g');
  v_endereco text := trim(coalesce(p_order ->> 'endereco', ''));
  v_cidade text := trim(coalesce(p_order ->> 'cidade', ''));
  v_estado text := upper(trim(coalesce(p_order ->> 'estado', '')));
  v_total numeric(12, 2) := 0;
  v_item jsonb;
  v_qty integer;
  v_price numeric(12, 2);
  v_id uuid;
  v_code text;
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Informe o nome completo';
  end if;
  if length(v_whatsapp) < 8 or length(v_whatsapp) > 20 then
    raise exception 'Informe um WhatsApp válido';
  end if;
  if length(v_cep) <> 8 then
    raise exception 'Informe um CEP válido';
  end if;
  if length(v_endereco) < 5 or length(v_endereco) > 200 then
    raise exception 'Informe o endereço de entrega';
  end if;
  if length(v_cidade) < 2 or length(v_cidade) > 100 then
    raise exception 'Informe a cidade';
  end if;
  if length(v_estado) <> 2 then
    raise exception 'Informe o estado (UF)';
  end if;
  if coalesce(jsonb_typeof(v_items), '') <> 'array'
    or jsonb_array_length(v_items) = 0
    or jsonb_array_length(v_items) > 50 then
    raise exception 'Carrinho vazio';
  end if;

  for v_item in select value from jsonb_array_elements(v_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    v_price := round((v_item ->> 'unit_price')::numeric, 2);
    if v_qty is null or v_qty < 1 or v_qty > 1000 then
      raise exception 'Quantidade inválida';
    end if;
    if v_price is null or v_price < 0 or v_price > 1000000 then
      raise exception 'Preço inválido';
    end if;
    v_total := v_total + v_qty * v_price;
  end loop;

  if v_total <= 0 then
    raise exception 'Total inválido';
  end if;

  -- Frete fixo de R$ 50,00 por pedido. Manter igual ao valor em
  -- src/config/store.ts (STORE.freightFixed).
  v_total := v_total + 50.00;

  -- Chave Pix do checkout manual. Manter igual à chave em
  -- src/config/store.ts (STORE.pixKey).
  insert into public.orders (customer_name, customer_whatsapp, cep, endereco, cidade, estado, items, total_amount, payment_method, pix_key)
  values (v_name, v_whatsapp, v_cep, v_endereco, v_cidade, v_estado, v_items, v_total, 'pix', '37984100596')
  returning id, code into v_id, v_code;

  return jsonb_build_object('id', v_id, 'code', v_code, 'total', v_total);
end;
$$;

create or replace function public.create_order(p_order jsonb)
  returns jsonb
  language sql
  security definer
  set search_path to ''
as $$
  select private.create_order(p_order);
$$;

-- Acompanhamento do pedido: passa a devolver também o código de
-- rastreio (só existe depois que a equipe marca o pedido como
-- enviado). Continua sem devolver nome, WhatsApp ou endereço.
create or replace function public.get_order_status(p_code text)
  returns jsonb
  language sql
  security definer
  set search_path to ''
as $$
  select jsonb_build_object(
    'code', o.code,
    'payment_status', o.payment_status,
    'fulfillment_status', o.fulfillment_status,
    'total_amount', o.total_amount,
    'created_at', o.created_at,
    'tracking_code', o.tracking_code
  )
  from public.orders o
  where o.code = replace(
    translate(
      upper(trim(p_code)),
      '_' || chr(8211) || chr(8212) || chr(8208) || chr(8722),
      '-----'
    ),
    ' ',
    ''
  )
  limit 1;
$$;
