-- Pedidos do site (checkout com Pix manual).
--
-- O cliente finaliza a compra no site e o pedido é salvo aqui, com
-- payment_status 'aguardando_pagamento'. O pedido só entra no fluxo de
-- embalagem depois que o pagamento é confirmado:
--   - por enquanto, a confirmação é MANUAL (o admin marca como pago na
--     tela de Embalagem);
--   - quando o Asaas entrar, o webhook marca como pago sozinho e o
--     pedido cai na embalagem automaticamente.
-- Pedidos com pagamento não confirmado NÃO aparecem nas abas de
-- embalagem — só na aba "Todos", com o botão de confirmar pagamento.

create sequence public.orders_code_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('PED-' || lpad(nextval('public.orders_code_seq')::text, 4, '0')),
  customer_name text not null,
  customer_whatsapp text not null,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric(12,2) not null check (total_amount > 0),
  payment_method text not null default 'pix',
  pix_key text not null default '',
  payment_status text not null default 'aguardando_pagamento' check (payment_status in ('aguardando_pagamento', 'pago')),
  fulfillment_status text not null default 'a_embalar' check (fulfillment_status in ('a_embalar', 'embalado', 'enviado')),
  packed_at timestamptz,
  shipped_at timestamptz,
  created_at timestamptz not null default now()
);

create index orders_created_at_idx on public.orders (created_at desc);

alter table public.orders enable row level security;

-- A loja é aberta (sem login): o pedido só entra pela função
-- create_order, que valida os dados e recalcula o total no servidor.
-- Não há política de insert direto.
create policy "Equipe ativa lê pedidos"
  on public.orders for select to authenticated
  using (private.is_active_staff());

create policy "Equipe ativa atualiza pedidos"
  on public.orders for update to authenticated
  using (private.is_active_staff())
  with check (private.is_active_staff());

grant select, update on table public.orders to authenticated;

-- Cria um pedido do site. Recalcula o total a partir dos itens (o total
-- enviado pelo navegador é ignorado) e devolve id, código e total.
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

  -- Chave Pix do checkout manual. Manter igual à chave em
  -- src/config/store.ts (STORE.pixKey).
  insert into public.orders (customer_name, customer_whatsapp, items, total_amount, payment_method, pix_key)
  values (v_name, v_whatsapp, v_items, v_total, 'pix', '37984100596')
  returning id, code into v_id, v_code;

  return jsonb_build_object('id', v_id, 'code', v_code, 'total', v_total);
end;
$$;

-- SECURITY DEFINER é obrigatório aqui: a função pública é chamada pelo
-- visitante sem login (anon), que não tem acesso ao schema private.
-- Sem ele, o pedido do cliente falha com "permission denied for schema
-- private" e o pedido não é registrado — o cliente pagaria sem o pedido
-- existir no sistema.
create or replace function public.create_order(p_order jsonb)
  returns jsonb
  language sql
  security definer
  set search_path to ''
as $$
  select private.create_order(p_order);
$$;

grant execute on function public.create_order(jsonb) to anon, authenticated;
