-- Correção do item B4 (auditoria de lançamento 2026-12-25):
-- as políticas "Equipe vê embalagem" e "Equipe atualiza embalagem"
-- em public.sale_fulfillment usavam using (true) — qualquer usuário
-- logado lia, alterava e apagava qualquer registro de embalagem.
-- Agora as políticas exigem private.is_active_staff().
--
-- Sobre private.is_active_staff(): o corpo NÃO está no repositório,
-- mas foi conferido no backup do banco
-- (~/workspace/user/files/db_cluster-30-11-2026_15-51-28.backup,
-- linhas 1506-1521) e ela é a versão correta — checa profiles com
-- id = auth.uid(), status = 'active' e role em ('admin', 'staff'):
--
--   create function private.is_active_staff() returns boolean
--     language sql stable security definer set search_path to '' as $$
--     select exists (
--       select 1 from public.profiles p
--       where p.id = (select auth.uid())
--         and p.status = 'active'
--         and p.role in ('admin', 'staff')
--     );
--   $$;
--
-- Por isso ela NÃO é redefinida aqui — só usada. Antes de rodar esta
-- migração no banco ao vivo, conferir o corpo da função lá (ver o
-- teste 0 no relatório de verificação): se a versão ao vivo for
-- diferente/fraca, redefinir a função antes de trocar as políticas.
--
-- Não há política de delete para a equipe: sem política de delete,
-- a exclusão de registros de embalagem fica bloqueada, que é o
-- desejado (apagar embalagem não faz parte do fluxo).

drop policy if exists "Equipe vê embalagem" on public.sale_fulfillment;
create policy "Equipe vê embalagem" on public.sale_fulfillment
  for select to authenticated using (private.is_active_staff());

drop policy if exists "Equipe atualiza embalagem" on public.sale_fulfillment;
create policy "Equipe insere embalagem" on public.sale_fulfillment
  for insert to authenticated with check (private.is_active_staff());

create policy "Equipe atualiza embalagem" on public.sale_fulfillment
  for update to authenticated
  using (private.is_active_staff())
  with check (private.is_active_staff());
