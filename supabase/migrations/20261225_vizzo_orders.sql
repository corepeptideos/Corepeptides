-- Integração Vizzo Payments (2026-12-25):
-- guarda o id da venda na Vizzo (insertId do POST /transactions) no
-- pedido, para conciliar e para simular o pagamento no sandbox
-- (POST /sandbox/transactions/{insertId}/simulate).
--
-- A coluna é só informativa: a cobrança é casada com o pedido pela
-- Idempotency-Key (= código do pedido, PED-xxxx), que volta no
-- `reference` do postback. O código grava o insertId em best-effort —
-- se esta migração ainda não tiver rodado, a cobrança continua
-- funcionando e só o insertId fica sem guardar.
--
-- Rodar no SQL Editor do projeto novo antes de testar no sandbox.

alter table public.orders
  add column if not exists vizzo_insert_id bigint;
