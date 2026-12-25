-- Correção da falha crítica B1 (auditoria de lançamento 2026-12-25):
-- o preço do pedido vinha do navegador e o servidor confiava nele, sem
-- conferir com o catálogo — dava para registrar um produto de R$ 500 por
-- centavos, bastando mandar unit_price: 0.01. Agora os preços vivem
-- nesta tabela e a create_order busca o preço por product_id, ignorando
-- o unit_price enviado pelo cliente. Produto inexistente é rejeitado.
--
-- Preços copiados de src/data/products.ts (fonte do catálogo). Quando um
-- preço mudar no products.ts, rode o INSERT abaixo de novo (ele atualiza
-- por ON CONFLICT) ou atualize a linha na tabela.
--
-- Atacado: igual a src/lib/cart.ts — quando o TOTAL de unidades do
-- carrinho é >= 10, o preço unitário de todos os itens passa a ser o de
-- atacado (só quando o atacado é menor que o varejo).
create table if not exists public.product_prices (
  product_id text primary key,
  product_name text not null,
  retail_price numeric(12, 2) not null check (retail_price >= 0),
  wholesale_price numeric(12, 2) not null check (wholesale_price >= 0)
);

alter table public.product_prices enable row level security;
-- Sem políticas para anon/authenticated: ninguém lê a tabela direto.
-- Só funções SECURITY DEFINER (como a create_order) a consultam.

insert into public.product_prices (product_id, product_name, retail_price, wholesale_price) values
  ('tirzepatida-30mg', 'Tirzepatida / Mounjaro', 399.99, 179.99),
  ('retatrutida-30mg', 'Retatrutida', 399.99, 179.99),
  ('fragmento-hgh-176-191-5mg', 'Fragmento de HGH 176-191', 179.99, 99.99),
  ('aod-9604-5mg', 'AOD-9604', 179.99, 99.99),
  ('aicar-50mg', 'AICAR', 179.99, 99.99),
  ('slu-pp-332-injetavel-10mg', 'SLU-PP-332 injetável', 179.99, 99.99),
  ('slu-pp-332-comprimidos', 'SLU-PP-332 em comprimidos', 179.99, 99.99),
  ('slu-pp-332-sublingual', 'SLU-PP-332 sublingual', 179.99, 99.99),
  ('5-amino-1mq-50mg', '5-Amino-1MQ', 179.99, 99.99),
  ('mots-c-10mg', 'MOTS-C', 179.99, 99.99),
  ('cbl-514-10mg', 'CBL-514', 179.99, 99.99),
  ('bpc-157-5mg', 'BPC-157', 179.99, 99.99),
  ('tb-500-5mg', 'TB-500', 179.99, 99.99),
  ('bpc-157-tb-500', 'BPC-157 + TB-500', 299.99, 159.99),
  ('glow-70mg', 'GLOW', 299.99, 159.99),
  ('klow-80mg', 'KLOW', 299.99, 159.99),
  ('gh-somatropina-100ui', 'GH / Somatropina', 599.99, 399.99),
  ('ipamorelin-5mg', 'Ipamorelin', 179.99, 99.99),
  ('cjc-1295-sem-dac-5mg', 'CJC-1295 sem DAC', 179.99, 99.99),
  ('tesamorelin-5mg', 'Tesamorelin', 179.99, 99.99),
  ('ghrp-2-5mg', 'GHRP-2', 179.99, 99.99),
  ('ghrp-6-5mg', 'GHRP-6', 179.99, 99.99),
  ('cjc-1295-ipamorelina', 'CJC-1295 + Ipamorelina', 299.99, 159.99),
  ('ghrp-2-ghrp-6', 'GHRP-2 + GHRP-6', 299.99, 159.99),
  ('igf-1-lr3-5mg', 'IGF-1 LR3', 299.99, 199.99),
  ('ace-031-5mg', 'ACE-031', 179.99, 99.99),
  ('selank-10mg', 'Selank', 179.99, 99.99),
  ('semax-10mg', 'Semax', 179.99, 99.99),
  ('epitalon-25mg', 'Epitalon', 179.99, 99.99),
  ('ss-31-elamipretida-10mg', 'SS-31 / Elamipretida', 179.99, 99.99),
  ('nad-1000mg', 'NAD+', 179.99, 99.99),
  ('ghk-cu-50mg', 'GHK-Cu', 179.99, 99.99),
  ('ghk-cu-serum', 'GHK-Cu sérum', 179.99, 99.99),
  ('ahk-cu-50mg', 'AHK-Cu', 179.99, 99.99),
  ('pt-141-10mg', 'PT-141 / Bremelanotida', 179.99, 99.99),
  ('kisspeptina-10mg', 'Kisspeptina', 179.99, 99.99),
  ('Durateston/Sustanon-250mg', 'Durateston / Sustanon', 175.00, 100.00),
  ('Enantato-de-Testosterona-250mg', 'Enantato de Testosterona', 175.00, 100.00),
  ('Cipíonato-de-Testosterona-250mg', 'Cipíonato de Testosterona', 175.00, 100.00),
  ('Propionato-de-Testosterona-100mg', 'Propionato de Testosterona', 145.00, 100.00),
  ('Masteron-100mg', 'Masteron', 185.00, 100.00),
  ('Trembolona Enantato-100mg', 'Trembolona Enantato', 185.00, 100.00),
  ('Trembolona Acetato-100mg', 'Trembolona Acetato', 185.00, 100.00),
  ('NPP (Deca Fenyl)-200mg', 'NPP (Deca Fenyl)', 175.00, 100.00),
  ('Nandrona Decanoato-200mg', 'Nandrona Decanoato', 175.00, 100.00),
  ('Boldenona-200mg', 'Boldenona', 175.00, 100.00),
  ('Primabolan-100mg', 'Primabolan', 300.00, 120.00),
  ('Dihidro-Boldenona (DHB)-100mg', 'Dihidro-Boldenona (DHB)', 185.00, 100.00),
  ('Hemogenin-50mg', 'Hemogenin', 145.00, 70.00),
  ('Hemogenin-10mg', 'Hemogenin', 145.00, 70.00),
  ('Stanazolol-10mg', 'Stanazolol', 145.00, 70.00),
  ('Dianabol-10mg', 'Dianabol', 145.00, 70.00),
  ('Oxadrolona-10mg', 'Oxadrolona', 145.00, 70.00),
  ('Oxadrolona-5mg', 'Oxadrolona', 145.00, 70.00),
  ('Oxadrolona-20mg', 'Oxadrolona', 300.00, 70.00),
  ('Primabolan-10mg', 'Primabolan', 300.00, 120.00),
  ('Testo Oral-20mg', 'Testo Oral', 175.00, 70.00),
  ('MK677-12,5mg', 'MK677', 220.00, 70.00),
  ('Anastrozol-1mg', 'Anastrozol', 110.00, 70.00),
  ('Tamoxifeno-20mg', 'Tamoxifeno', 100.00, 70.00),
  ('T3 T4-35mcg', 'T3 T4', 150.00, 70.00),
  ('Ritalina-10mg', 'Ritalina', 140.00, 70.00),
  ('Roacutan-20mg', 'Roacutan', 230.00, 70.00),
  ('Carbegolina-0,5mg', 'Carbegolina', 200.00, 70.00),
  ('Clembuterol Liquido-40mcg', 'Clembuterol Liquido', 130.00, 70.00),
  ('Clembuterol Comprimido-40mcg', 'Clembuterol Comprimido', 170.00, 70.00)
on conflict (product_id) do update set product_name = excluded.product_name, retail_price = excluded.retail_price, wholesale_price = excluded.wholesale_price;

-- create_order com o preço conferido no servidor: o unit_price enviado
-- pelo navegador é ignorado; o preço vem da tabela product_prices, por
-- product_id. O nome do produto gravado no pedido também é o da tabela.
create or replace function private.create_order(p_order jsonb)
  returns jsonb
  language plpgsql
  security definer
  set search_path to ''
as $$
declare
  v_name text := trim(coalesce(p_order ->> 'customer_name', ''));
  v_whatsapp text := regexp_replace(coalesce(p_order ->> 'customer_whatsapp', ''), '\D', '', 'g');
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
  v_clean_items jsonb := '[]'::jsonb;
  v_id uuid;
  v_code text;
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Informe o nome completo';
  end if;
  if length(v_whatsapp) < 8 or length(v_whatsapp) > 20 then
    raise exception 'Informe um WhatsApp válido';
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
  -- unit_price enviado pelo navegador é ignorado.
  for v_item in select value from jsonb_array_elements(v_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    v_product_id := v_item ->> 'product_id';
    if v_product_id is null or length(trim(v_product_id)) = 0 then
      raise exception 'Produto inválido';
    end if;
    select pp.product_name, pp.retail_price, pp.wholesale_price
      into v_product_name, v_retail, v_wholesale
      from public.product_prices pp
      where pp.product_id = v_product_id;
    if not found then
      raise exception 'Produto inválido';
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

  -- Chave Pix do checkout manual. Manter igual à chave em
  -- src/config/store.ts (STORE.pixKey).
  insert into public.orders (customer_name, customer_whatsapp, cep, endereco, cidade, estado, items, total_amount, payment_method, pix_key)
  values (v_name, v_whatsapp, v_cep, v_endereco, v_cidade, v_estado, v_clean_items, v_total, 'pix', '37984100596')
  returning id, code into v_id, v_code;

  return jsonb_build_object('id', v_id, 'code', v_code, 'total', v_total);
end;
$$;

create or replace function public.create_order(p_order jsonb)
  returns jsonb
  language sql
  security definer
  set search_path to ''
as $$
  select private.create_order(p_order);
$$;
