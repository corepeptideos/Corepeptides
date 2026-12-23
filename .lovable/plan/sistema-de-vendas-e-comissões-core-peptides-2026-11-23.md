# Sistema de vendas e comissões — Core Peptides

## O que encontrei no seu banco (somente leitura)

- Tabelas existentes: `profiles`, `site_settings` (2 configurações), `contact_messages` e `admin_audit_logs`. Nada será apagado ou recriado.
- Ainda não há nenhum usuário nem funcionário cadastrado.
- As regras de acesso já existentes (só admin ativo, ou só equipe ativa) serão reaproveitadas.
- **Falha de segurança atual:** a regra "editar o próprio nome" permite que um funcionário altere **qualquer campo do próprio cadastro**, inclusive virar admin. Vou corrigir para que ele só possa mudar o nome.

## Como vai funcionar

### Acesso
- O acesso discreto continua: 5 cliques no logo do rodapé abrem `/admin`.
- `/admin` passa a mostrar o login (e-mail e senha). Não há cadastro público.
- O admin convida funcionários por e-mail. O convidado abre o link, cria a senha e entra.
- O primeiro admin será o seu e-mail (pergunto abaixo).
- As páginas internas ficam sem o cabeçalho e o rodapé da loja e não aparecem no Google.

### Funcionário (`/admin/painel`)
- Cartões do mês: total vendido, quantidade de vendas, comissão acumulada, a receber (pendente), disponível e já paga.
- Histórico com as próprias vendas e o detalhe de cada uma.
- Formulário de nova venda: cliente, WhatsApp, data, produtos do catálogo da loja (com quantidade e preço), valor recebido, influenciador (opcional) e observações.
- Botão para registrar recebimentos posteriores de uma venda própria.

### Admin
- Visão geral: faturamento, total recebido, número de vendas, vendas por funcionário, comissões a pagar e pagas.
- Funcionários: convidar, editar nome, ativar ou desativar, definir a comissão individual e promover a admin.
- Influenciadores: cadastrar, editar, ativar ou desativar e ver o relatório (vendas indicadas, faturamento, comissão acumulada, paga e pendente).
- Vendas: todas, com filtros, recebimentos, cancelamento e estorno.
- Pagamentos de comissão: registrar pagamento a um funcionário ou influenciador, com histórico.
- Auditoria: lista de alterações e pagamentos.

## Regras financeiras

- Cada venda guarda o percentual do funcionário e o do influenciador **no momento da venda**. Mudar o percentual depois não muda o passado.
- O valor recebido é a soma dos recebimentos registrados. A comissão nasce **a cada recebimento**: recebimento × percentual.
- Pagamento parcial gera comissão proporcional. A parte não recebida aparece como "pendente" e não pode ser paga.
- Cada recebimento gera no máximo uma comissão por beneficiário (garantido pelo banco), então não há duplicação.
- Cancelamento e estorno nunca apagam: o estorno é um recebimento negativo, que gera um ajuste negativo de comissão.
- O pagamento de comissão consome o saldo disponível e fica registrado.

## Segurança

- O funcionário só vê e grava as próprias vendas, itens, recebimentos e comissões. O banco força o funcionário da venda como o usuário logado.
- O funcionário vê apenas o nome dos influenciadores ativos, para escolher na venda.
- Percentuais, pagamentos, cancelamentos, estornos, funcionários e influenciadores: somente o admin.
- Nenhuma exclusão de registros financeiros, para ninguém.
- Os convites rodam no servidor; a chave secreta nunca chega ao navegador.
- Funcionário desativado perde o acesso imediatamente.

## O que você precisará fazer no Supabase (eu te guio no final)

1. Desligar o cadastro público (Authentication → Sign In / Providers → "Allow new users to sign up").
2. Adicionar os endereços do site em Authentication → URL Configuration, para os links de convite funcionarem.
3. O envio de e-mails padrão do Supabase tem limite baixo por hora. Para vários convites, configure um SMTP próprio depois.

---

## Detalhes técnicos

**Migração (somente adições):**
- `profiles`: + `commission_rate numeric(5,2) default 5`, + `email text` (preenchido pelo trigger existente, atualizado para copiar o e-mail). Revogar `UPDATE` de `authenticated` e conceder apenas `UPDATE (full_name)`; trigger de proteção para `role`, `status` e `commission_rate` quando quem altera não é admin.
- `influencers` (name, instagram, whatsapp, commission_rate, status).
- `sales` (seller_id forçado por trigger = `auth.uid()` para não admin, customer_name, customer_whatsapp, sale_date, total_amount derivado dos itens, received_amount derivado dos recebimentos, payment_status derivado: pending/partial/paid/cancelled, influencer_id, seller_rate, influencer_rate congelados no insert, notes).
- `sale_items` (product_id/slug, product_name, quantity, unit_price, subtotal gerado).
- `sale_payments` (amount; negativo = estorno, só admin; recorded_by).
- `commission_entries` (beneficiary seller|influencer, sale_id, payment_id, base, rate, amount, payout_id). Gerada por trigger `AFTER INSERT` em `sale_payments`; `UNIQUE (payment_id, beneficiary_type)`.
- `commission_payouts` (beneficiário, amount ≤ saldo disponível validado por trigger, paid_at, method, note, recorded_by); vincula as entradas abertas.
- Triggers de auditoria → `admin_audit_logs` (vendas, recebimentos, pagamentos, percentuais, status).
- Função `list_active_influencer_names()` (security definer) para o formulário do funcionário.
- GRANTs explícitos, RLS em todas as tabelas novas, sem DELETE.
- Promoção do primeiro admin: trigger que define `role='admin'` apenas para o e-mail informado, quando esse usuário for criado pelo convite.

**App:**
- `/admin` (login, público), `/admin/definir-senha` (público, recebe convite e recuperação de senha), área protegida em `_authenticated/admin.*` com redirecionamento para `/admin`.
- Server functions com `requireSupabaseAuth`; convite via `supabaseAdmin.auth.admin.inviteUserByEmail` após checar `private.is_admin()` como o usuário.
- Cálculos de comissão em funções puras com testes (5% padrão, parcial proporcional, estorno negativo, sem pagar pendente).
