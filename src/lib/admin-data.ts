import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Sale = Tables<"sales">;
export type SaleItem = Tables<"sale_items">;
export type SalePayment = Tables<"sale_payments">;
export type CommissionEntry = Tables<"commission_entries">;
export type CommissionPayout = Tables<"commission_payouts">;
export type Influencer = Tables<"influencers">;
export type Profile = Tables<"profiles">;

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pendente",
  partial: "Parcial",
  paid: "Pago",
  cancelled: "Cancelada",
  aguardando_pagamento: "Aguardando Pix",
  pago: "Pago",
};

export const PAYMENT_STATUS_VARIANT: Record<string, "muted" | "info" | "success" | "danger"> = {
  pending: "muted",
  partial: "info",
  paid: "success",
  cancelled: "danger",
  aguardando_pagamento: "muted",
  pago: "success",
};

export const queryKeys = {
  sales: (filters: object) => ["sales", filters] as const,
  sale: (id: string) => ["sale", id] as const,
  mySummary: ["my-commission-summary"] as const,
  profiles: ["profiles"] as const,
  influencers: ["influencers-active"] as const,
  sellerReport: (from: string | null, to: string | null) => ["seller-report", from, to] as const,
  influencerReport: (from: string | null, to: string | null) => ["influencer-report", from, to] as const,
  payouts: ["payouts"] as const,
  audit: ["audit"] as const,
};

export type SalesFilters = { from?: string; to?: string; status?: string; search?: string };

export async function fetchSales(filters: SalesFilters): Promise<Sale[]> {
  let query = supabase.from("sales").select("*").order("sale_date", { ascending: false }).order("code", { ascending: false }).limit(500);
  if (filters.from) query = query.gte("sale_date", filters.from);
  if (filters.to) query = query.lte("sale_date", filters.to);
  if (filters.status) query = query.eq("payment_status", filters.status);
  if (filters.search) query = query.ilike("customer_name", `%${filters.search.replace(/[%_]/g, "")}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Lista de pedidos para a tela de Embalagem. Usa a função
 * `list_packing_sales` (migração 20261223_embalagem_acesso.sql), que
 * devolve as vendas para qualquer membro ativo da equipe — inclusive
 * quem não é o vendedor daquela venda. A leitura direta da tabela
 * `sales` só mostra as próprias vendas de cada vendedor, então a
 * embalagem abriria vazia sem esta função.
 */
export async function fetchPackingSales(): Promise<Sale[]> {
  const { data, error } = await supabase.rpc("list_packing_sales");
  if (error) throw error;
  return (data ?? []) as Sale[];
}

export async function fetchSaleDetail(id: string) {
  const [sale, items, payments, entries] = await Promise.all([
    supabase.from("sales").select("*").eq("id", id).single(),
    supabase.from("sale_items").select("*").eq("sale_id", id).order("created_at"),
    supabase.from("sale_payments").select("*").eq("sale_id", id).order("created_at"),
    supabase.from("commission_entries").select("*").eq("sale_id", id).order("created_at"),
  ]);
  if (sale.error) throw sale.error;
  return { sale: sale.data, items: items.data ?? [], payments: payments.data ?? [], entries: entries.data ?? [] };
}

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from("profiles").select("*").order("full_name");
  if (error) throw error;
  return data;
}

export async function fetchActiveInfluencers(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.rpc("list_active_influencers");
  if (error) throw error;
  return data ?? [];
}

export type MySummary = { accumulated: number; available: number; paid: number; pending: number };

export async function fetchMySummary(): Promise<MySummary> {
  const { data, error } = await supabase.rpc("my_commission_summary");
  if (error) throw error;
  const raw = (data ?? {}) as Record<string, unknown>;
  return {
    accumulated: Number(raw["accumulated"] ?? 0),
    available: Number(raw["available"] ?? 0),
    paid: Number(raw["paid"] ?? 0),
    pending: Number(raw["pending"] ?? 0),
  };
}

export function profileName(profiles: Profile[] | undefined, id: string | null | undefined): string {
  if (!id) return "—";
  const p = profiles?.find((x) => x.id === id);
  return p?.full_name || p?.email || "—";
}
