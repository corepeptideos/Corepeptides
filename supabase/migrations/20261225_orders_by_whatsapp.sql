-- Item B6c (auditoria de lançamento 2026-12-25, sugestão 9):
-- o cliente que perde o código do pedido não tem como recuperar
-- sozinho — a única saída hoje é falar com a equipe no WhatsApp.
-- Esta função pública lista os pedidos de um WhatsApp, do mais
-- recente ao mais antigo, devolvendo só código, status do pagamento,
-- status da embalagem, total e data.
--
-- NUNCA devolve endereço, nome ou o WhatsApp completo — só os 5
-- campos abaixo. O WhatsApp recebido é normalizado (só dígitos) e
-- comparado com o WhatsApp gravado, que o create_order já grava
-- normalizado. É consulta pública (grant para anon e authenticated),
-- como get_order_status.
--
-- Limite conhecido: quem souber o WhatsApp de outra pessoa lista os
-- pedidos dela (só código/status/total/data, sem endereço). É o
-- mesmo nível de exposição que o B2 aceitava para o código; se isso
-- for um problema, o próximo passo é pedir também o código do pedido
-- ou os últimos 4 dígitos de outro dado. Por enquanto resolve o
-- "perdi o código" sem depender do atendimento.

create or replace function public.get_orders_by_whatsapp(p_whatsapp text)
  returns table (
    code text,
    payment_status text,
    fulfillment_status text,
    total_amount numeric,
    created_at timestamptz
  )
  language sql
  security definer
  set search_path to ''
as $$
  select o.code, o.payment_status, o.fulfillment_status, o.total_amount, o.created_at
  from public.orders o
  where o.customer_whatsapp = regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g')
  order by o.created_at desc;
$$;

grant execute on function public.get_orders_by_whatsapp(text) to anon, authenticated;
