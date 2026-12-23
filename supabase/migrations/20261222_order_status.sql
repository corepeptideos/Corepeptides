-- Acompanhamento do pedido pelo cliente.
--
-- O cliente não tem login, então não pode ler a tabela orders direto
-- (o RLS só deixa a equipe ativa ler). Esta função devolve só o que o
-- cliente precisa para acompanhar o pedido: código, status do
-- pagamento, status da embalagem, total e data. Nome, WhatsApp e
-- endereço NÃO são devolvidos — qualquer pessoa que saiba o código
-- (PED-0001, PED-0002...) conseguiria consultar, então o retorno é
-- só o status.
--
-- SECURITY DEFINER é obrigatório: a função é chamada pelo visitante
-- sem login (anon).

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
    'created_at', o.created_at
  )
  from public.orders o
  where o.code = upper(trim(p_code))
  limit 1;
$$;

grant execute on function public.get_order_status(text) to anon, authenticated;
