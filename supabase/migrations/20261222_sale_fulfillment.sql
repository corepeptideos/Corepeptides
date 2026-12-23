-- Embalagem / expedição de pedidos — Core Peptides
-- Rodar no editor SQL do Supabase (uma vez). Sem isso, a tela
-- /admin/embalagem funciona só em modo leitura: os pedidos aparecem
-- todos como "A embalar" e as marcações não são salvas (a tela avisa).
--
-- A tabela `sales` não tem campo de embalagem/envio, por isso o status
-- vive aqui, separado: um registro por venda (sale_id é a chave).
-- Quando o checkout do site entrar, os pedidos do site devem cair na
-- mesma lista — seja convertendo o pedido pago em `sales` (fluxo que o
-- admin já tem), seja lendo a futura tabela `orders` junto com `sales`
-- na tela de embalagem.

create table if not exists public.sale_fulfillment (
  sale_id uuid primary key references public.sales (id) on delete cascade,
  status text not null default 'a_embalar'
    check (status in ('a_embalar', 'embalado', 'enviado')),
  packed_at timestamptz,
  shipped_at timestamptz,
  updated_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sale_fulfillment_status_idx
  on public.sale_fulfillment (status);

alter table public.sale_fulfillment enable row level security;

-- Equipe logada (admin e vendedor) pode ver e atualizar o status de
-- embalagem. Revise as políticas se a equipe de embalagem passar a ter
-- um cargo próprio (hoje só existem os cargos "admin" e "staff").
drop policy if exists "Equipe vê embalagem" on public.sale_fulfillment;
create policy "Equipe vê embalagem" on public.sale_fulfillment
  for select to authenticated using (true);

drop policy if exists "Equipe atualiza embalagem" on public.sale_fulfillment;
create policy "Equipe atualiza embalagem" on public.sale_fulfillment
  for all to authenticated using (true) with check (true);
