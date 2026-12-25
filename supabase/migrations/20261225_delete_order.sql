-- Correção do item B8 (auditoria de lançamento 2026-12-25):
-- não havia como apagar pedidos de teste (PED-0002 e PED-0003) —
-- nem no admin, nem por função. Esta função permite a exclusão,
-- mas só para usuário logado e ativo na equipe
-- (private.is_active_staff()). Qualquer outro usuário recebe
-- 'Acesso negado' (erro 42501).
--
-- A função é SECURITY DEFINER para furar o RLS de public.orders
-- (que não tem política de delete): a checagem de equipe é feita
-- dentro da função, antes do delete. O RLS de orders continua sem
-- política de delete — ninguém apaga pedido por insert/update/delete
-- direto na tabela.
--
-- DEPENDÊNCIA: esta função usa private.is_active_staff(). O corpo
-- dela foi conferido no backup do banco
-- (~/workspace/user/files/db_cluster-30-11-2026_15-51-28.backup,
-- linhas 1506-1521) e é o correto (profiles com id = auth.uid(),
-- status = 'active', role em ('admin', 'staff')). Se a versão ao
-- vivo for fraca ou não existir, corrigi-la antes de rodar esta
-- migração — senão o delete_order pode liberar (ou bloquear)
-- errado. Ver o teste 0 no relatório de verificação.
--
-- Depois de rodar: apagar os pedidos de teste com
--   select public.delete_order(id) from public.orders
--   where code in ('PED-0002', 'PED-0003');
-- (fazer isso numa chamada separada, com o usuário da equipe
-- logado — não nesta migração.)

create or replace function public.delete_order(p_order_id uuid)
  returns boolean
  language plpgsql
  security definer
  set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_active_staff() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  delete from public.orders where id = p_order_id;
  return found;
end;
$$;

grant execute on function public.delete_order(uuid) to authenticated;
