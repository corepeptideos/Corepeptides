-- A consulta do pedido aceitava só o código exato (PED-0002). No teclado
-- do celular o `_` (underline) fica junto do `-` (hífen) e os dois parecem
-- iguais na tela, então o cliente digitava "PED_0002" e caía em "não
-- encontramos nenhum pedido". A normalização também existe no site
-- (normalizeOrderCode, em src/lib/orders.ts); aqui é a segunda camada,
-- para qualquer chamada direta à função.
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
