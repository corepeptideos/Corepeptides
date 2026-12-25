-- Função de auditoria do item B15 (auditoria de lançamento
-- 2026-12-25): a confirmação manual de pagamento não registrava
-- quem confirmou nem quando. Esta função SECURITY DEFINER insere
-- uma linha em public.admin_audit_logs para cada confirmação de
-- pagamento, e só pode ser chamada por usuário logado e ativo na
-- equipe (private.is_active_staff()).
--
-- Schema real de public.admin_audit_logs, conferido em duas fontes
-- que concordam (src/integrations/supabase/types.ts:17-44 e o backup
-- do banco ~/workspace/user/files/db_cluster-30-11-2026_15-51-28.backup,
-- linhas 6363-6371):
--   id bigint (identity), actor_id uuid (ref auth.users, anulável),
--   action text NOT NULL, entity text NOT NULL,
--   entity_id text (anulável), details jsonb NOT NULL default '{}',
--   created_at timestamptz NOT NULL default now().
-- O insert abaixo usa SÓ essas colunas. Não foi preciso palpite:
-- o schema foi confirmado.
--
-- Uso previsto (depois que o front chamar esta função ao confirmar
-- o pagamento, junto com a atualização de payment_status):
--   select public.audit_order_payment('<id do pedido>', 'order.payment_confirmed');
-- O p_action fica como está no log (action); entity é sempre
-- 'orders' e entity_id é o código do pedido (PED-0002 etc.), com o
-- id do pedido também em details para não haver ambiguidade.
-- Se o pedido não existir, a função levanta 'Pedido não encontrado'
-- em vez de registrar uma auditoria fantasma.
--
-- DEPENDÊNCIA: usa private.is_active_staff() — corpo conferido no
-- backup (linhas 1506-1521): profiles com id = auth.uid(),
-- status = 'active', role em ('admin', 'staff'). Se a versão ao
-- vivo for fraca ou não existir, corrigi-la antes de rodar esta
-- migração. Ver o teste 0 no relatório de verificação.
--
-- Nota: no backup existe também um helper private.write_audit
-- (text, text, text, jsonb) que insere na mesma tabela, mas ele não
-- está no repositório — o insert direto aqui não depende dele.

create or replace function public.audit_order_payment(p_order_id uuid, p_action text)
  returns void
  language plpgsql
  security definer
  set search_path to ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_action text := nullif(trim(coalesce(p_action, '')), '');
begin
  if v_uid is null or not private.is_active_staff() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  select o.code into v_code
    from public.orders o
    where o.id = p_order_id;
  if v_code is null then
    raise exception 'Pedido não encontrado';
  end if;
  insert into public.admin_audit_logs (actor_id, action, entity, entity_id, details)
  values (
    v_uid,
    coalesce(v_action, 'order.payment_confirmed'),
    'orders',
    v_code,
    jsonb_build_object(
      'order_id', p_order_id,
      'order_code', v_code,
      'action', coalesce(v_action, 'order.payment_confirmed')
    )
  );
end;
$$;

grant execute on function public.audit_order_payment(uuid, text) to authenticated;
