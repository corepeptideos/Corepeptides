-- Integração Vizzo Payments (2026-12-25):
-- a tabela public.orders foi criada sem GRANT para service_role, então
-- as funções de servidor (postback da Vizzo, cobrança) falhavam com
-- "permission denied for table orders" (42501) ao ler o pedido.
-- Mesmo problema já visto na sale_fulfillment em 2026-12-22.
-- Rodado no SQL Editor em 2026-12-25; guardado aqui para registro.
grant select, insert, update, delete on table public.orders to service_role;
