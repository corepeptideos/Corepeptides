-- Correção do item B2 (auditoria de lançamento 2026-12-25):
-- a consulta pública get_order_status aceitava só o código do pedido
-- (PED-0001, PED-0002...) e qualquer pessoa enumerava os pedidos,
-- vendo valor total, status e código de rastreio. Agora a consulta
-- exige também os últimos 4 dígitos do WhatsApp do cliente: sem
-- bater o sufixo, a função devolve null (igual a pedido inexistente),
-- sem revelar se o código existe ou não.
--
-- ATENÇÃO: o PostgreSQL permite sobrecarga de funções, então a versão
-- antiga de 1 argumento continuaria existindo (e vazando) se fosse
-- só criado um create or replace da versão nova. Por isso o drop
-- abaixo vem primeiro.
--
-- ATENÇÃO 2: depois de rodar esta migração, o site precisa passar o
-- sufixo do WhatsApp na chamada (src/lib/orders.ts / src/routes/pedido.tsx
-- hoje chamam get_order_status só com p_code). Até o front ser
-- atualizado, a consulta de pedido no site vai falhar — atualizar o
-- front junto com esta migração.
drop function if exists public.get_order_status(text);

create or replace function public.get_order_status(p_code text, p_whatsapp_suffix text)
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
  -- Normalização do sufixo: só dígitos; tem que ter exatamente 4.
  -- Sem sufixo válido, nenhum pedido casa e a função devolve null.
  and length(regexp_replace(coalesce(p_whatsapp_suffix, ''), '\D', '', 'g')) = 4
  and right(regexp_replace(o.customer_whatsapp, '\D', '', 'g'), 4)
    = regexp_replace(coalesce(p_whatsapp_suffix, ''), '\D', '', 'g')
  limit 1;
$$;

grant execute on function public.get_order_status(text, text) to anon, authenticated;
