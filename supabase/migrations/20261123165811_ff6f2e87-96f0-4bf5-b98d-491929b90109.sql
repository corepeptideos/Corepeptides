-- =========================================================
-- 1. PROFILES: commission rate + email, locked-down self edit
-- =========================================================
alter table public.profiles
  add column if not exists commission_rate numeric(5,2) not null default 5.00,
  add column if not exists email text;

alter table public.profiles drop constraint if exists profiles_commission_rate_range;
alter table public.profiles add constraint profiles_commission_rate_range
  check (commission_rate >= 0 and commission_rate <= 100);

revoke update on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, role, status, commission_rate) on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Audit helper
create or replace function private.write_audit(p_action text, p_entity text, p_entity_id text, p_details jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_audit_logs (actor_id, action, entity, entity_id, details)
  values ((select auth.uid()), p_action, p_entity, p_entity_id, coalesce(p_details, '{}'::jsonb));
$$;
revoke all on function private.write_audit(text, text, text, jsonb) from public, anon, authenticated;

create or replace function private.guard_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return new; -- server / auth internals
  end if;
  if new.id is distinct from old.id or new.email is distinct from old.email
     or new.created_at is distinct from old.created_at then
    raise exception 'Campos protegidos não podem ser alterados' using errcode = '42501';
  end if;
  if not private.is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status
       or new.commission_rate is distinct from old.commission_rate then
      raise exception 'Somente o administrador pode alterar função, situação ou comissão' using errcode = '42501';
    end if;
  elsif new.id = v_uid and (new.role is distinct from old.role or new.status is distinct from old.status) then
    raise exception 'Você não pode alterar a própria função ou situação' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update before update on public.profiles
  for each row execute function private.guard_profile_update();

create or replace function private.audit_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role or new.status is distinct from old.status
     or new.commission_rate is distinct from old.commission_rate or new.full_name is distinct from old.full_name then
    perform private.write_audit('profile.updated', 'profiles', new.id::text, jsonb_build_object(
      'before', jsonb_build_object('full_name', old.full_name, 'role', old.role, 'status', old.status, 'commission_rate', old.commission_rate),
      'after',  jsonb_build_object('full_name', new.full_name, 'role', new.role, 'status', new.status, 'commission_rate', new.commission_rate)));
  end if;
  return null;
end $$;

drop trigger if exists profiles_audit_update on public.profiles;
create trigger profiles_audit_update after update on public.profiles
  for each row execute function private.audit_profile_update();

-- First-admin bootstrap (private, not reachable through the API)
create table if not exists private.admin_bootstrap_emails (email text primary key);
revoke all on private.admin_bootstrap_emails from public, anon, authenticated;
insert into private.admin_bootstrap_emails (email) values ('corepeptideos@gmail.com') on conflict do nothing;

-- New auth users: inactive staff until invited by an admin; bootstrap email becomes admin once confirmed
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_bootstrap boolean;
begin
  v_bootstrap := new.email_confirmed_at is not null and exists (
    select 1 from private.admin_bootstrap_emails b where lower(b.email) = lower(new.email));

  insert into public.profiles (id, full_name, role, status, email)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Usuário'
    ),
    case when v_bootstrap then 'admin' else 'staff' end,
    case when v_bootstrap then 'active' else 'inactive' end,
    new.email
  )
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.handle_auth_user_updated()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  if old.email_confirmed_at is null and new.email_confirmed_at is not null
     and exists (select 1 from private.admin_bootstrap_emails b where lower(b.email) = lower(new.email)) then
    update public.profiles set role = 'admin', status = 'active' where id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_updated_profile on auth.users;
create trigger on_auth_user_updated_profile after update on auth.users
  for each row execute function public.handle_auth_user_updated();

revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.handle_auth_user_updated() from public, anon, authenticated;

-- =========================================================
-- 2. INFLUENCERS
-- =========================================================
create table public.influencers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  instagram text check (instagram is null or length(instagram) <= 80),
  whatsapp text check (whatsapp is null or length(whatsapp) <= 30),
  commission_rate numeric(5,2) not null default 0 check (commission_rate >= 0 and commission_rate <= 100),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.influencers to authenticated;
grant all on public.influencers to service_role;
alter table public.influencers enable row level security;
create policy influencers_read_admin on public.influencers for select to authenticated using ((select private.is_admin()));
create policy influencers_insert_admin on public.influencers for insert to authenticated with check ((select private.is_admin()));
create policy influencers_update_admin on public.influencers for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger influencers_set_updated_at before update on public.influencers
  for each row execute function public.set_updated_at();

create or replace function private.audit_influencer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.write_audit(
    case when tg_op = 'INSERT' then 'influencer.created' else 'influencer.updated' end,
    'influencers', new.id::text,
    jsonb_build_object('after', to_jsonb(new), 'before', case when tg_op = 'UPDATE' then to_jsonb(old) else null end));
  return null;
end $$;
create trigger influencers_audit after insert or update on public.influencers
  for each row execute function private.audit_influencer();

-- =========================================================
-- 3. SALES, ITEMS, PAYMENTS, COMMISSIONS, PAYOUTS
-- =========================================================
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  code bigint generated always as identity unique,
  seller_id uuid not null references public.profiles(id),
  customer_name text not null check (length(trim(customer_name)) between 2 and 120),
  customer_whatsapp text check (customer_whatsapp is null or length(customer_whatsapp) <= 30),
  sale_date date not null default current_date,
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  received_amount numeric(12,2) not null default 0 check (received_amount >= 0),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'partial', 'paid', 'cancelled')),
  influencer_id uuid references public.influencers(id),
  influencer_name text,
  seller_rate numeric(5,2) not null default 0,
  influencer_rate numeric(5,2) not null default 0,
  notes text check (notes is null or length(notes) <= 2000),
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles(id),
  cancel_reason text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sales_seller_idx on public.sales (seller_id, sale_date desc);
create index sales_influencer_idx on public.sales (influencer_id);
create index sales_date_idx on public.sales (sale_date desc);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  product_id text not null check (length(product_id) <= 120),
  product_name text not null check (length(product_name) between 1 and 200),
  quantity integer not null check (quantity between 1 and 1000),
  unit_price numeric(12,2) not null check (unit_price >= 0 and unit_price <= 1000000),
  subtotal numeric(12,2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now()
);
create index sale_items_sale_idx on public.sale_items (sale_id);

create table public.sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  kind text not null check (kind in ('payment', 'refund')),
  amount numeric(12,2) not null,
  paid_at date not null default current_date,
  note text check (note is null or length(note) <= 500),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint sale_payments_sign check ((kind = 'payment' and amount > 0) or (kind = 'refund' and amount < 0))
);
create index sale_payments_sale_idx on public.sale_payments (sale_id);

create table public.commission_payouts (
  id uuid primary key default gen_random_uuid(),
  beneficiary_type text not null check (beneficiary_type in ('seller', 'influencer')),
  seller_id uuid references public.profiles(id),
  influencer_id uuid references public.influencers(id),
  amount numeric(12,2) not null check (amount > 0),
  paid_at date not null default current_date,
  method text check (method is null or length(method) <= 60),
  note text check (note is null or length(note) <= 500),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint commission_payouts_beneficiary check (
    (beneficiary_type = 'seller' and seller_id is not null and influencer_id is null) or
    (beneficiary_type = 'influencer' and influencer_id is not null and seller_id is null))
);
create index commission_payouts_seller_idx on public.commission_payouts (seller_id);
create index commission_payouts_influencer_idx on public.commission_payouts (influencer_id);

create table public.commission_entries (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  payment_id uuid not null references public.sale_payments(id),
  beneficiary_type text not null check (beneficiary_type in ('seller', 'influencer')),
  seller_id uuid references public.profiles(id),
  influencer_id uuid references public.influencers(id),
  base_amount numeric(12,2) not null,
  rate numeric(5,2) not null,
  amount numeric(12,2) not null,
  payout_id uuid references public.commission_payouts(id),
  created_at timestamptz not null default now(),
  constraint commission_entries_once_per_payment unique (payment_id, beneficiary_type),
  constraint commission_entries_beneficiary check (
    (beneficiary_type = 'seller' and seller_id is not null and influencer_id is null) or
    (beneficiary_type = 'influencer' and influencer_id is not null and seller_id is null))
);
create index commission_entries_sale_idx on public.commission_entries (sale_id);
create index commission_entries_seller_idx on public.commission_entries (seller_id) where seller_id is not null;
create index commission_entries_influencer_idx on public.commission_entries (influencer_id) where influencer_id is not null;
create index commission_entries_payout_idx on public.commission_entries (payout_id);

-- Grants: reads through RLS; writes only through the functions below (plus limited sale edits)
grant select on public.sales, public.sale_items, public.sale_payments,
  public.commission_entries, public.commission_payouts to authenticated;
grant update (customer_name, customer_whatsapp, notes) on public.sales to authenticated;
grant all on public.sales, public.sale_items, public.sale_payments,
  public.commission_entries, public.commission_payouts to service_role;

alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_payments enable row level security;
alter table public.commission_entries enable row level security;
alter table public.commission_payouts enable row level security;

create policy sales_read_own_or_admin on public.sales for select to authenticated using (
  (seller_id = (select auth.uid()) and (select private.is_active_staff())) or (select private.is_admin()));
create policy sales_update_own_or_admin on public.sales for update to authenticated
  using ((seller_id = (select auth.uid()) and (select private.is_active_staff()) and payment_status <> 'cancelled') or (select private.is_admin()))
  with check ((seller_id = (select auth.uid()) and (select private.is_active_staff())) or (select private.is_admin()));

create policy sale_items_read_own_or_admin on public.sale_items for select to authenticated using (
  (select private.is_admin()) or exists (
    select 1 from public.sales s where s.id = sale_items.sale_id and s.seller_id = (select auth.uid())));
create policy sale_payments_read_own_or_admin on public.sale_payments for select to authenticated using (
  (select private.is_admin()) or exists (
    select 1 from public.sales s where s.id = sale_payments.sale_id and s.seller_id = (select auth.uid())));
create policy commission_entries_read_own_or_admin on public.commission_entries for select to authenticated using (
  (select private.is_admin()) or
  (beneficiary_type = 'seller' and seller_id = (select auth.uid()) and (select private.is_active_staff())));
create policy commission_payouts_read_own_or_admin on public.commission_payouts for select to authenticated using (
  (select private.is_admin()) or
  (beneficiary_type = 'seller' and seller_id = (select auth.uid()) and (select private.is_active_staff())));

create trigger sales_set_updated_at before update on public.sales
  for each row execute function public.set_updated_at();

-- Recalculate received amount and payment status from the payment ledger
create or replace function private.recompute_sale(p_sale_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_received numeric(12,2); v_total numeric(12,2); v_status text;
begin
  select coalesce(sum(amount), 0) into v_received from public.sale_payments where sale_id = p_sale_id;
  select total_amount, payment_status into v_total, v_status from public.sales where id = p_sale_id;
  update public.sales set
    received_amount = greatest(v_received, 0),
    payment_status = case
      when v_status = 'cancelled' then 'cancelled'
      when v_received <= 0 then 'pending'
      when v_received >= v_total then 'paid'
      else 'partial' end
  where id = p_sale_id;
end $$;

-- Each payment/refund creates exactly one commission entry per beneficiary.
-- Amount = round(cumulative after) - round(cumulative before), so partial payments never drift by cents.
create or replace function private.on_sale_payment_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.sales%rowtype;
  v_before numeric(12,2);
  v_after numeric(12,2);
begin
  select * into s from public.sales where id = new.sale_id for update;
  select coalesce(sum(amount), 0) into v_before from public.sale_payments
    where sale_id = new.sale_id and id <> new.id;
  v_after := v_before + new.amount;

  if s.seller_rate > 0 then
    insert into public.commission_entries (sale_id, payment_id, beneficiary_type, seller_id, base_amount, rate, amount)
    values (s.id, new.id, 'seller', s.seller_id, new.amount, s.seller_rate,
            round(v_after * s.seller_rate / 100, 2) - round(v_before * s.seller_rate / 100, 2))
    on conflict (payment_id, beneficiary_type) do nothing;
  end if;
  if s.influencer_id is not null and s.influencer_rate > 0 then
    insert into public.commission_entries (sale_id, payment_id, beneficiary_type, influencer_id, base_amount, rate, amount)
    values (s.id, new.id, 'influencer', s.influencer_id, new.amount, s.influencer_rate,
            round(v_after * s.influencer_rate / 100, 2) - round(v_before * s.influencer_rate / 100, 2))
    on conflict (payment_id, beneficiary_type) do nothing;
  end if;

  perform private.recompute_sale(s.id);
  return null;
end $$;

create trigger sale_payments_after_insert after insert on public.sale_payments
  for each row execute function private.on_sale_payment_insert();

-- =========================================================
-- 4. FUNCTIONS CALLED BY THE APP
-- =========================================================
create or replace function public.create_sale(p_sale jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_seller uuid;
  v_seller_rate numeric(5,2);
  v_inf_id uuid;
  v_inf_name text;
  v_inf_rate numeric(5,2) := 0;
  v_items jsonb := p_sale -> 'items';
  v_item jsonb;
  v_qty integer;
  v_price numeric(12,2);
  v_total numeric(12,2) := 0;
  v_received numeric(12,2);
  v_date date;
  v_sale uuid;
  v_customer text := trim(coalesce(p_sale ->> 'customer_name', ''));
begin
  if v_uid is null or not private.is_active_staff() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  v_seller := v_uid;
  if private.is_admin() and nullif(p_sale ->> 'seller_id', '') is not null then
    v_seller := (p_sale ->> 'seller_id')::uuid;
  end if;
  select commission_rate into v_seller_rate from public.profiles where id = v_seller and status = 'active';
  if not found then raise exception 'Vendedor inválido ou inativo'; end if;

  if length(v_customer) < 2 or length(v_customer) > 120 then
    raise exception 'Informe o nome do cliente';
  end if;

  if nullif(p_sale ->> 'influencer_id', '') is not null then
    select id, name, commission_rate into v_inf_id, v_inf_name, v_inf_rate
      from public.influencers where id = (p_sale ->> 'influencer_id')::uuid and status = 'active';
    if not found then raise exception 'Influenciador inválido ou inativo'; end if;
  end if;

  if coalesce(jsonb_typeof(v_items), '') <> 'array' or jsonb_array_length(v_items) = 0 or jsonb_array_length(v_items) > 50 then
    raise exception 'Adicione de 1 a 50 produtos';
  end if;

  v_date := coalesce(nullif(p_sale ->> 'sale_date', '')::date, current_date);

  insert into public.sales (seller_id, customer_name, customer_whatsapp, sale_date, influencer_id, influencer_name,
                            seller_rate, influencer_rate, notes, created_by)
  values (v_seller, v_customer, nullif(trim(coalesce(p_sale ->> 'customer_whatsapp', '')), ''), v_date,
          v_inf_id, v_inf_name, v_seller_rate, coalesce(v_inf_rate, 0),
          nullif(trim(coalesce(p_sale ->> 'notes', '')), ''), v_uid)
  returning id into v_sale;

  for v_item in select value from jsonb_array_elements(v_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    v_price := round((v_item ->> 'unit_price')::numeric, 2);
    if v_qty is null or v_qty < 1 or v_qty > 1000 then raise exception 'Quantidade inválida'; end if;
    if v_price is null or v_price < 0 or v_price > 1000000 then raise exception 'Preço inválido'; end if;
    insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price)
    values (v_sale, coalesce(v_item ->> 'product_id', 'avulso'), coalesce(nullif(trim(v_item ->> 'product_name'), ''), 'Produto'), v_qty, v_price);
    v_total := v_total + v_qty * v_price;
  end loop;

  update public.sales set total_amount = v_total where id = v_sale;

  v_received := round(coalesce(nullif(p_sale ->> 'received_amount', '')::numeric, 0), 2);
  if v_received < 0 or v_received > v_total then
    raise exception 'O valor recebido deve ficar entre 0 e o total da venda';
  end if;
  if v_received > 0 then
    insert into public.sale_payments (sale_id, kind, amount, paid_at, note, recorded_by)
    values (v_sale, 'payment', v_received, v_date, 'Recebimento inicial', v_uid);
  end if;

  perform private.write_audit('sale.created', 'sales', v_sale::text, jsonb_build_object(
    'seller_id', v_seller, 'total', v_total, 'received', v_received,
    'seller_rate', v_seller_rate, 'influencer_id', v_inf_id, 'influencer_rate', coalesce(v_inf_rate, 0)));
  return v_sale;
end $$;

create or replace function public.add_sale_payment(p_sale_id uuid, p_amount numeric, p_paid_at date default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); s public.sales%rowtype; v_amount numeric(12,2) := round(p_amount, 2); v_id uuid;
begin
  if v_uid is null or not private.is_active_staff() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  select * into s from public.sales where id = p_sale_id for update;
  if not found or (s.seller_id <> v_uid and not private.is_admin()) then
    raise exception 'Venda não encontrada' using errcode = '42501';
  end if;
  if s.payment_status = 'cancelled' then raise exception 'Venda cancelada'; end if;
  if v_amount is null or v_amount <= 0 then raise exception 'Informe um valor maior que zero'; end if;
  if s.received_amount + v_amount > s.total_amount then
    raise exception 'O recebimento ultrapassa o valor em aberto (R$ %)', s.total_amount - s.received_amount;
  end if;
  insert into public.sale_payments (sale_id, kind, amount, paid_at, note, recorded_by)
  values (s.id, 'payment', v_amount, coalesce(p_paid_at, current_date), nullif(trim(coalesce(p_note, '')), ''), v_uid)
  returning id into v_id;
  perform private.write_audit('payment.recorded', 'sale_payments', v_id::text,
    jsonb_build_object('sale_id', s.id, 'amount', v_amount));
  return v_id;
end $$;

create or replace function public.refund_sale_payment(p_sale_id uuid, p_amount numeric, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); s public.sales%rowtype; v_amount numeric(12,2) := round(p_amount, 2); v_id uuid;
begin
  if v_uid is null or not private.is_admin() then raise exception 'Somente o administrador pode estornar' using errcode = '42501'; end if;
  select * into s from public.sales where id = p_sale_id for update;
  if not found then raise exception 'Venda não encontrada'; end if;
  if v_amount is null or v_amount <= 0 or v_amount > s.received_amount then
    raise exception 'O estorno deve ficar entre 0 e o valor recebido (R$ %)', s.received_amount;
  end if;
  insert into public.sale_payments (sale_id, kind, amount, paid_at, note, recorded_by)
  values (s.id, 'refund', -v_amount, current_date, coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Estorno'), v_uid)
  returning id into v_id;
  perform private.write_audit('payment.refunded', 'sale_payments', v_id::text,
    jsonb_build_object('sale_id', s.id, 'amount', -v_amount, 'note', p_note));
  return v_id;
end $$;

create or replace function public.cancel_sale(p_sale_id uuid, p_reason text, p_refund boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); s public.sales%rowtype;
begin
  if v_uid is null or not private.is_admin() then raise exception 'Somente o administrador pode cancelar' using errcode = '42501'; end if;
  select * into s from public.sales where id = p_sale_id for update;
  if not found then raise exception 'Venda não encontrada'; end if;
  if s.payment_status = 'cancelled' then raise exception 'Venda já cancelada'; end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Informe o motivo do cancelamento'; end if;
  if p_refund and s.received_amount > 0 then
    insert into public.sale_payments (sale_id, kind, amount, paid_at, note, recorded_by)
    values (s.id, 'refund', -s.received_amount, current_date, 'Estorno por cancelamento', v_uid);
  end if;
  update public.sales set payment_status = 'cancelled', cancelled_at = now(), cancelled_by = v_uid,
    cancel_reason = trim(p_reason) where id = s.id;
  perform private.write_audit('sale.cancelled', 'sales', s.id::text,
    jsonb_build_object('reason', trim(p_reason), 'refunded', p_refund and s.received_amount > 0, 'received_before', s.received_amount));
end $$;

create or replace function public.create_commission_payout(p_type text, p_beneficiary uuid, p_paid_at date default null,
  p_method text default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_amount numeric(12,2); v_id uuid;
begin
  if v_uid is null or not private.is_admin() then raise exception 'Somente o administrador registra pagamentos' using errcode = '42501'; end if;
  if p_type not in ('seller', 'influencer') then raise exception 'Tipo inválido'; end if;

  perform 1 from public.commission_entries e
    where e.payout_id is null and e.beneficiary_type = p_type
      and ((p_type = 'seller' and e.seller_id = p_beneficiary) or (p_type = 'influencer' and e.influencer_id = p_beneficiary))
    for update;
  select coalesce(sum(amount), 0) into v_amount from public.commission_entries e
    where e.payout_id is null and e.beneficiary_type = p_type
      and ((p_type = 'seller' and e.seller_id = p_beneficiary) or (p_type = 'influencer' and e.influencer_id = p_beneficiary));
  if v_amount <= 0 then raise exception 'Não há comissão disponível para pagamento'; end if;

  insert into public.commission_payouts (beneficiary_type, seller_id, influencer_id, amount, paid_at, method, note, recorded_by)
  values (p_type, case when p_type = 'seller' then p_beneficiary end, case when p_type = 'influencer' then p_beneficiary end,
          v_amount, coalesce(p_paid_at, current_date), nullif(trim(coalesce(p_method, '')), ''), nullif(trim(coalesce(p_note, '')), ''), v_uid)
  returning id into v_id;

  update public.commission_entries e set payout_id = v_id
    where e.payout_id is null and e.beneficiary_type = p_type
      and ((p_type = 'seller' and e.seller_id = p_beneficiary) or (p_type = 'influencer' and e.influencer_id = p_beneficiary));

  perform private.write_audit('commission.paid', 'commission_payouts', v_id::text,
    jsonb_build_object('beneficiary_type', p_type, 'beneficiary_id', p_beneficiary, 'amount', v_amount));
  return v_id;
end $$;

create or replace function public.list_active_influencers()
returns table (id uuid, name text) language sql stable security definer set search_path = '' as $$
  select i.id, i.name from public.influencers i
  where i.status = 'active' and private.is_active_staff()
  order by i.name;
$$;

create or replace function public.my_commission_summary()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'accumulated', coalesce((select sum(amount) from public.commission_entries where beneficiary_type = 'seller' and seller_id = (select auth.uid())), 0),
    'available',   coalesce((select sum(amount) from public.commission_entries where beneficiary_type = 'seller' and seller_id = (select auth.uid()) and payout_id is null), 0),
    'paid',        coalesce((select sum(amount) from public.commission_entries where beneficiary_type = 'seller' and seller_id = (select auth.uid()) and payout_id is not null), 0),
    'pending',     coalesce((select sum(round((total_amount - received_amount) * seller_rate / 100, 2)) from public.sales
                              where seller_id = (select auth.uid()) and payment_status <> 'cancelled'), 0)
  ) where private.is_active_staff();
$$;

create or replace function public.admin_seller_report(p_from date default null, p_to date default null)
returns table (seller_id uuid, full_name text, email text, role text, status text, commission_rate numeric,
  sales_count bigint, total_sold numeric, total_received numeric,
  commission_accumulated numeric, commission_available numeric, commission_paid numeric, commission_pending numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query
  select p.id, p.full_name, p.email, p.role, p.status, p.commission_rate,
    (select count(*) from public.sales s where s.seller_id = p.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)),
    coalesce((select sum(s.total_amount) from public.sales s where s.seller_id = p.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)), 0),
    coalesce((select sum(s.received_amount) from public.sales s where s.seller_id = p.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'seller' and e.seller_id = p.id), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'seller' and e.seller_id = p.id and e.payout_id is null), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'seller' and e.seller_id = p.id and e.payout_id is not null), 0),
    coalesce((select sum(round((s.total_amount - s.received_amount) * s.seller_rate / 100, 2)) from public.sales s
       where s.seller_id = p.id and s.payment_status <> 'cancelled'), 0)
  from public.profiles p
  order by p.full_name;
end $$;

create or replace function public.admin_influencer_report(p_from date default null, p_to date default null)
returns table (influencer_id uuid, name text, instagram text, whatsapp text, status text, commission_rate numeric,
  sales_count bigint, total_sold numeric, total_received numeric,
  commission_accumulated numeric, commission_available numeric, commission_paid numeric, commission_pending numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Acesso negado' using errcode = '42501'; end if;
  return query
  select i.id, i.name, i.instagram, i.whatsapp, i.status, i.commission_rate,
    (select count(*) from public.sales s where s.influencer_id = i.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)),
    coalesce((select sum(s.total_amount) from public.sales s where s.influencer_id = i.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)), 0),
    coalesce((select sum(s.received_amount) from public.sales s where s.influencer_id = i.id and s.payment_status <> 'cancelled'
       and (p_from is null or s.sale_date >= p_from) and (p_to is null or s.sale_date <= p_to)), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'influencer' and e.influencer_id = i.id), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'influencer' and e.influencer_id = i.id and e.payout_id is null), 0),
    coalesce((select sum(e.amount) from public.commission_entries e where e.beneficiary_type = 'influencer' and e.influencer_id = i.id and e.payout_id is not null), 0),
    coalesce((select sum(round((s.total_amount - s.received_amount) * s.influencer_rate / 100, 2)) from public.sales s
       where s.influencer_id = i.id and s.payment_status <> 'cancelled'), 0)
  from public.influencers i
  order by i.name;
end $$;

revoke all on function public.create_sale(jsonb) from public, anon;
revoke all on function public.add_sale_payment(uuid, numeric, date, text) from public, anon;
revoke all on function public.refund_sale_payment(uuid, numeric, text) from public, anon;
revoke all on function public.cancel_sale(uuid, text, boolean) from public, anon;
revoke all on function public.create_commission_payout(text, uuid, date, text, text) from public, anon;
revoke all on function public.list_active_influencers() from public, anon;
revoke all on function public.my_commission_summary() from public, anon;
revoke all on function public.admin_seller_report(date, date) from public, anon;
revoke all on function public.admin_influencer_report(date, date) from public, anon;
grant execute on function public.create_sale(jsonb) to authenticated;
grant execute on function public.add_sale_payment(uuid, numeric, date, text) to authenticated;
grant execute on function public.refund_sale_payment(uuid, numeric, text) to authenticated;
grant execute on function public.cancel_sale(uuid, text, boolean) to authenticated;
grant execute on function public.create_commission_payout(text, uuid, date, text, text) to authenticated;
grant execute on function public.list_active_influencers() to authenticated;
grant execute on function public.my_commission_summary() to authenticated;
grant execute on function public.admin_seller_report(date, date) to authenticated;
grant execute on function public.admin_influencer_report(date, date) to authenticated;

revoke all on function private.recompute_sale(uuid) from public, anon, authenticated;
revoke all on function private.on_sale_payment_insert() from public, anon, authenticated;
revoke all on function private.guard_profile_update() from public, anon, authenticated;
revoke all on function private.audit_profile_update() from public, anon, authenticated;
revoke all on function private.audit_influencer() from public, anon, authenticated;