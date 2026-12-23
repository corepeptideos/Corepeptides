-- Acesso da embalagem + acesso geral da empresa — Core Peptides
-- Rodar no editor SQL do Supabase (uma vez), depois da migração
-- 20261222_sale_fulfillment.sql.
--
-- Por que existe este arquivo:
-- - O login admin.corepeptides@gmail.com é o acesso geral da empresa
--   (dono, vê tudo). Ele precisa estar na lista de e-mails que nascem
--   como admin, senão o perfil dele seria criado como vendedor inativo.
-- - O pessoal da embalagem entra com cargo "staff": o menu já mostra
--   só Embalagem para eles (o resto do admin é só para admin), mas a
--   regra de leitura de vendas só deixava cada vendedor ver as PRÓPRIAS
--   vendas — ou seja, a tela de embalagem abriria vazia para eles.
--   As duas funções abaixo resolvem isso sem abrir as vendas para todo
--   mundo: elas só devolvem a lista de pedidos para embalar (e os itens
--   desses pedidos) para quem está logado e ativo na equipe.
--   Vendas, comissões, visão geral e auditoria continuam só para admin.

-- 1) Acesso geral da empresa nasce como admin
insert into private.admin_bootstrap_emails (email)
values ('admin.corepeptides@gmail.com')
on conflict (email) do nothing;

-- 2) Lista de pedidos para embalar (qualquer membro ativo da equipe)
create or replace function public.list_packing_sales()
returns setof public.sales
language sql stable security definer
set search_path to ''
as $$
  select * from public.sales
  where private.is_active_staff()
  order by sale_date desc, code desc
  limit 500
$$;
alter function public.list_packing_sales() owner to postgres;
revoke all on function public.list_packing_sales() from public;
grant execute on function public.list_packing_sales() to authenticated;
grant execute on function public.list_packing_sales() to service_role;

-- 3) Itens dos pedidos para embalar (qualquer membro ativo da equipe)
create or replace function public.list_packing_items(p_sale_ids uuid[])
returns setof public.sale_items
language sql stable security definer
set search_path to ''
as $$
  select * from public.sale_items
  where private.is_active_staff()
    and sale_id = any (p_sale_ids)
  order by created_at
$$;
alter function public.list_packing_items(p_sale_ids uuid[]) owner to postgres;
revoke all on function public.list_packing_items(p_sale_ids uuid[]) from public;
grant execute on function public.list_packing_items(p_sale_ids uuid[]) to authenticated;
grant execute on function public.list_packing_items(p_sale_ids uuid[]) to service_role;
