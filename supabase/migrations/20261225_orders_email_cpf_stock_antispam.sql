-- Itens B6a + B10 + B11 (auditoria de lançamento 2026-12-25), todos
-- numa só migração porque os três mudam a mesma função
-- private.create_order (copiada da versão atual em
-- 20261225_product_prices.sql, mudando só o necessário):
--
-- (a) B11 — o checkout passa a gravar customer_email e customer_cpf
--     em public.orders (colunas novas, anuláveis: os pedidos antigos
--     não têm esses dados). A validação só dispara quando o dado é
--     enviado (o front ainda não manda os dois campos; torná-los
--     obrigatórios quebraria o checkout atual — ver o relatório).
-- (b) B10 — coluna stock_status em public.product_prices, populada
--     com o campo stock de src/data/products.ts. Conferido em
--     2026-12-25: nenhum dos 66 produtos define stock explicitamente
--     — todos usam o padrão "in_stock" da função p() (products.ts:56).
--     Os UPDATEs abaixo foram gerados a partir dos 66 slugs do
--     arquivo (mesma lista do seed de preços; conferido: os dois
--     conjuntos de slugs são idênticos). Se um produto passar a ter
--     stock diferente no products.ts, basta trocar o valor do UPDATE
--     dele aqui (ou atualizar a linha na tabela).
-- (c) B6a — antispam no create_order: no máximo 5 pedidos por
--     WhatsApp na última hora; acima disso o pedido é rejeitado.
--     Não é captcha (isso precisa de conta na Cloudflare, fora do
--     alcance desta migração), mas segura o abuso em massa.
--
-- Preços NÃO mudam aqui: a tabela product_prices e o products.ts
-- ficam como estão — só foi adicionada a coluna de estoque.

alter table public.orders
  add column if not exists customer_email text,
  add column if not exists customer_cpf text;

alter table public.product_prices
  add column if not exists stock_status text not null default 'in_stock'
    check (stock_status in ('in_stock', 'low_stock', 'out_of_stock'));

-- Estoque inicial: todos "in_stock" (padrão de src/data/products.ts).
update public.product_prices set stock_status = 'in_stock' where product_id = 'tirzepatida-30mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'retatrutida-30mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'fragmento-hgh-176-191-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'aod-9604-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'aicar-50mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'slu-pp-332-injetavel-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'slu-pp-332-comprimidos';
update public.product_prices set stock_status = 'in_stock' where product_id = 'slu-pp-332-sublingual';
update public.product_prices set stock_status = 'in_stock' where product_id = '5-amino-1mq-50mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'mots-c-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'cbl-514-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'bpc-157-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'tb-500-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'bpc-157-tb-500';
update public.product_prices set stock_status = 'in_stock' where product_id = 'glow-70mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'klow-80mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'gh-somatropina-100ui';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ipamorelin-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'cjc-1295-sem-dac-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'tesamorelin-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ghrp-2-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ghrp-6-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'cjc-1295-ipamorelina';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ghrp-2-ghrp-6';
update public.product_prices set stock_status = 'in_stock' where product_id = 'igf-1-lr3-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ace-031-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'selank-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'semax-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'epitalon-25mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ss-31-elamipretida-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'nad-1000mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ghk-cu-50mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ghk-cu-serum';
update public.product_prices set stock_status = 'in_stock' where product_id = 'ahk-cu-50mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'pt-141-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'kisspeptina-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Durateston/Sustanon-250mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Enantato-de-Testosterona-250mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Cipíonato-de-Testosterona-250mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Propionato-de-Testosterona-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Masteron-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Trembolona Enantato-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Trembolona Acetato-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'NPP (Deca Fenyl)-200mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Nandrona Decanoato-200mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Boldenona-200mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Primabolan-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Dihidro-Boldenona (DHB)-100mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Hemogenin-50mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Hemogenin-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Stanazolol-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Dianabol-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Oxadrolona-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Oxadrolona-5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Oxadrolona-20mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Primabolan-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Testo Oral-20mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'MK677-12,5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Anastrozol-1mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Tamoxifeno-20mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'T3 T4-35mcg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Ritalina-10mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Roacutan-20mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Carbegolina-0,5mg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Clembuterol Liquido-40mcg';
update public.product_prices set stock_status = 'in_stock' where product_id = 'Clembuterol Comprimido-40mcg';

-- create_order com e-mail/CPF, bloqueio de produto esgotado e
-- antispam por WhatsApp. Todo o resto é igual à versão de
-- 20261225_product_prices.sql: validações atuais, preço conferido na
-- tabela (unit_price do navegador ignorado), atacado pelo total do
-- carrinho >= 10, frete de R$ 50,00, chave Pix, itens limpos com o
-- nome verdadeiro do produto. O wrapper public.create_order não
-- muda (continua chamando private.create_order).
create or replace function private.create_order(p_order jsonb)
  returns jsonb
  language plpgsql
  security definer
  set search_path to ''
as $$
declare
  v_name text := trim(coalesce(p_order ->> 'customer_name', ''));
  v_whatsapp text := regexp_replace(coalesce(p_order ->> 'customer_whatsapp', ''), '\D', '', 'g');
  v_email text := lower(trim(coalesce(p_order ->> 'customer_email', '')));
  v_cpf text := regexp_replace(coalesce(p_order ->> 'customer_cpf', ''), '\D', '', 'g');
  v_items jsonb := p_order -> 'items';
  v_cep text := regexp_replace(coalesce(p_order ->> 'cep', ''), '\D', '', 'g');
  v_endereco text := trim(coalesce(p_order ->> 'endereco', ''));
  v_cidade text := trim(coalesce(p_order ->> 'cidade', ''));
  v_estado text := upper(trim(coalesce(p_order ->> 'estado', '')));
  v_total numeric(12, 2) := 0;
  v_total_qty integer := 0;
  v_item jsonb;
  v_qty integer;
  v_product_id text;
  v_product_name text;
  v_retail numeric(12, 2);
  v_wholesale numeric(12, 2);
  v_server_price numeric(12, 2);
  v_stock text;
  v_clean_items jsonb := '[]'::jsonb;
  v_id uuid;
  v_code text;
  v_attempts integer;
  v_sum integer;
  v_d1 integer;
  v_d2 integer;
  v_i integer;
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Informe o nome completo';
  end if;
  if length(v_whatsapp) < 8 or length(v_whatsapp) > 20 then
    raise exception 'Informe um WhatsApp válido';
  end if;
  -- E-mail: validado só quando enviado (o front ainda não manda o
  -- campo; torná-lo obrigatório quebraria o checkout atual).
  if v_email <> '' then
    if length(v_email) > 254
      or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
      raise exception 'Informe um e-mail válido';
    end if;
  end if;
  -- CPF: validado só quando enviado. Formato (11 dígitos) + dígitos
  -- verificadores; CPF com todos os dígitos iguais é rejeitado.
  if v_cpf <> '' then
    if length(v_cpf) <> 11
      or v_cpf = repeat(substring(v_cpf from 1 for 1), 11) then
      raise exception 'Informe um CPF válido';
    end if;
    v_sum := 0;
    for v_i in 1..9 loop
      v_sum := v_sum + substring(v_cpf from v_i for 1)::integer * (11 - v_i);
    end loop;
    v_d1 := (v_sum * 10) % 11;
    if v_d1 = 10 then v_d1 := 0; end if;
    if v_d1 <> substring(v_cpf from 10 for 1)::integer then
      raise exception 'Informe um CPF válido';
    end if;
    v_sum := 0;
    for v_i in 1..10 loop
      v_sum := v_sum + substring(v_cpf from v_i for 1)::integer * (12 - v_i);
    end loop;
    v_d2 := (v_sum * 10) % 11;
    if v_d2 = 10 then v_d2 := 0; end if;
    if v_d2 <> substring(v_cpf from 11 for 1)::integer then
      raise exception 'Informe um CPF válido';
    end if;
  end if;
  if length(v_cep) <> 8 then
    raise exception 'Informe um CEP válido';
  end if;
  if length(v_endereco) < 5 or length(v_endereco) > 200 then
    raise exception 'Informe o endereço de entrega';
  end if;
  if length(v_cidade) < 2 or length(v_cidade) > 100 then
    raise exception 'Informe a cidade';
  end if;
  if length(v_estado) <> 2 then
    raise exception 'Informe o estado (UF)';
  end if;
  if coalesce(jsonb_typeof(v_items), '') <> 'array'
    or jsonb_array_length(v_items) = 0
    or jsonb_array_length(v_items) > 50 then
    raise exception 'Carrinho vazio';
  end if;

  -- Primeira passada: valida as quantidades e soma o total de unidades
  -- do carrinho (a regra do atacado usa o total, não a quantidade do
  -- produto — igual a src/lib/cart.ts).
  for v_item in select value from jsonb_array_elements(v_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 1000 then
      raise exception 'Quantidade inválida';
    end if;
    v_total_qty := v_total_qty + v_qty;
  end loop;

  -- Segunda passada: preço conferido na tabela, por product_id. O
  -- unit_price enviado pelo navegador é ignorado. Produto esgotado
  -- (stock_status = 'out_of_stock') rejeita o pedido; low_stock
  -- continua vendendo.
  for v_item in select value from jsonb_array_elements(v_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    v_product_id := v_item ->> 'product_id';
    if v_product_id is null or length(trim(v_product_id)) = 0 then
      raise exception 'Produto inválido';
    end if;
    select pp.product_name, pp.retail_price, pp.wholesale_price, pp.stock_status
      into v_product_name, v_retail, v_wholesale, v_stock
      from public.product_prices pp
      where pp.product_id = v_product_id;
    if not found then
      raise exception 'Produto inválido';
    end if;
    if coalesce(v_stock, 'in_stock') = 'out_of_stock' then
      raise exception 'Produto esgotado';
    end if;
    if v_total_qty >= 10 and v_wholesale < v_retail then
      v_server_price := v_wholesale;
    else
      v_server_price := v_retail;
    end if;
    v_total := v_total + v_qty * v_server_price;
    v_clean_items := v_clean_items || jsonb_build_object(
      'product_id', v_product_id,
      'product_name', v_product_name,
      'quantity', v_qty,
      'unit_price', v_server_price
    );
  end loop;

  if v_total <= 0 then
    raise exception 'Total inválido';
  end if;

  -- Frete fixo de R$ 50,00 por pedido. Manter igual ao valor em
  -- src/config/store.ts (STORE.freightFixed).
  v_total := v_total + 50.00;

  -- Antispam: no máximo 5 pedidos por WhatsApp na última hora.
  select count(*) into v_attempts
    from public.orders o
    where o.customer_whatsapp = v_whatsapp
      and o.created_at >= now() - interval '1 hour';
  if v_attempts >= 5 then
    raise exception 'Muitas tentativas. Aguarde um pouco e tente novamente.';
  end if;

  -- Chave Pix do checkout manual. Manter igual à chave em
  -- src/config/store.ts (STORE.pixKey).
  insert into public.orders (customer_name, customer_whatsapp, customer_email, customer_cpf, cep, endereco, cidade, estado, items, total_amount, payment_method, pix_key)
  values (v_name, v_whatsapp, nullif(v_email, ''), nullif(v_cpf, ''), v_cep, v_endereco, v_cidade, v_estado, v_clean_items, v_total, 'pix', '37984100596')
  returning id, code into v_id, v_code;

  return jsonb_build_object('id', v_id, 'code', v_code, 'total', v_total);
end;
$$;
