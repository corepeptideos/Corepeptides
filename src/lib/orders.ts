import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

/**
 * Pedidos feitos no site (checkout com Pix manual).
 *
 * O pedido nasce com payment_status 'aguardando_pagamento' e só entra
 * no fluxo de embalagem depois que o pagamento é confirmado — manual
 * por enquanto (o admin marca como pago na Embalagem); quando a Vizzo
 * entrar, o webhook marca como pago sozinho.
 *
 * O total do pedido já inclui o frete fixo (STORE.freightFixed), somado
 * no servidor pela função create_order. Quem confirma o pagamento,
 * marca o pedido como embalado/enviado ou salva o código de rastreio
 * fica registrado (updated_by / updated_by_name / updated_at).
 */

export type Order = Tables<"orders">;

/** Quem fez a atualização no pedido (a funcionária logada). */
export type UpdatedBy = { id: string; name: string };

export type OrderItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
};

export type OrderPaymentStatus = "aguardando_pagamento" | "pago";

export type OrderInput = {
  customer_name: string;
  customer_whatsapp: string;
  customer_email: string;
  customer_cpf: string;
  cep: string;
  endereco: string;
  cidade: string;
  estado: string;
  items: OrderItem[];
};

/**
 * Normaliza o código do pedido digitado pelo cliente.
 *
 * No teclado do celular o `_` (underline) fica junto do `-` (hífen) e
 * os dois parecem iguais na tela — mas para o banco são caracteres
 * diferentes, então "PED_0002" não achava o pedido "PED-0002".
 * Aqui todo underline e todo traço parecido (travessão, sinal de menos)
 * vira hífen, e qualquer outro caractere estranho é descartado. Só
 * dígitos viram "PED-0000", como antes.
 */
export function normalizeOrderCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[_\u2010-\u2015\u2212]/g, "-")
    .replace(/[^A-Z0-9-]/g, "");
  if (cleaned === "") return "";
  if (/^\d+$/.test(cleaned)) return `PED-${cleaned.padStart(4, "0")}`;
  return cleaned;
}

/** Cria o pedido no site. O total é recalculado no servidor. */
export async function createOrder(input: OrderInput): Promise<{ id: string; code: string; total: number }> {
  const { data, error } = await supabase.rpc("create_order", {
    p_order: {
      customer_name: input.customer_name,
      customer_whatsapp: input.customer_whatsapp,
      customer_email: input.customer_email,
      customer_cpf: input.customer_cpf,
      cep: input.cep,
      endereco: input.endereco,
      cidade: input.cidade,
      estado: input.estado,
      items: input.items,
    },
  });
  if (error) throw error;
  const result = data as { id: string; code: string; total: number } | null;
  if (!result?.id || !result?.code) throw new Error("Não foi possível registrar o pedido.");
  return result;
}

/** Status público de um pedido, para o cliente acompanhar (sem login).
 * Além do código, exige os últimos 4 dígitos do WhatsApp do cliente
 * (p_whatsapp_suffix), para o código sozinho não bastar para ver o
 * valor e o rastreio de qualquer pedido. */
export async function fetchOrderStatus(code: string, whatsappSuffix?: string): Promise<{
  code: string;
  payment_status: string;
  fulfillment_status: string;
  total_amount: number;
  created_at: string;
  tracking_code: string | null;
} | null> {
  const { data, error } = await supabase.rpc("get_order_status", {
    p_code: code,
    p_whatsapp_suffix: whatsappSuffix ?? "",
  });
  if (error) throw error;
  return (data as {
    code: string;
    payment_status: string;
    fulfillment_status: string;
    total_amount: number;
    created_at: string;
    tracking_code: string | null;
  } | null) ?? null;
}

/** Pedidos do site para a tela de Embalagem (só a equipe ativa lê). */
export async function fetchPackingOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data ?? [];
}

/** Pedido listado na busca por WhatsApp: só código, status, total e data. */
export type WhatsappOrderRow = {
  code: string;
  payment_status: string;
  fulfillment_status: string;
  total_amount: number;
  created_at: string;
};

/** Lista os pedidos de um WhatsApp (só código, status, total e data). */
export async function fetchOrdersByWhatsapp(whatsapp: string): Promise<WhatsappOrderRow[]> {
  const { data, error } = await supabase.rpc("get_orders_by_whatsapp", {
    p_whatsapp: whatsapp,
  });
  if (error) throw error;
  return (data as WhatsappOrderRow[] | null) ?? [];
}

/** Marca o pagamento de um pedido do site como confirmado (manual).
 * Registra quem confirmou, com data e hora, e grava uma linha de
 * auditoria (RPC audit_order_payment). Se a auditoria falhar, a
 * confirmação não é bloqueada — só registra o aviso no console. */
export async function confirmOrderPayment(orderId: string, by?: UpdatedBy): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: "pago",
      ...(by ? { updated_by: by.id, updated_by_name: by.name, updated_at: now } : {}),
    })
    .eq("id", orderId);
  if (error) throw error;
  try {
    const { error: auditError } = await supabase.rpc("audit_order_payment", {
      p_order_id: orderId,
      p_action: "payment_confirmed",
    });
    if (auditError) throw auditError;
  } catch (e) {
    console.warn("Não foi possível registrar a auditoria da confirmação de pagamento:", e);
  }
}

/** Exclui um pedido do site (RPC delete_order, só para a equipe ativa). */
export async function deleteOrder(orderId: string): Promise<void> {
  const { error } = await supabase.rpc("delete_order", { p_order_id: orderId });
  if (error) throw error;
}

/** Avança (ou volta) o status de embalagem de um pedido do site. Registra quem marcou, com data e hora. */
export async function setOrderFulfillmentStatus(
  orderId: string,
  status: "a_embalar" | "embalado" | "enviado",
  by: UpdatedBy,
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({
      fulfillment_status: status,
      updated_by: by.id,
      updated_by_name: by.name,
      updated_at: now,
      ...(status === "embalado" ? { packed_at: now } : {}),
      ...(status === "enviado" ? { shipped_at: now } : {}),
    })
    .eq("id", orderId);
  if (error) throw error;
}

/** Salva o código de rastreio de um pedido do site (código vazio limpa o campo). Registra quem salvou, com data e hora. */
export async function setOrderTrackingCode(
  orderId: string,
  code: string,
  by: UpdatedBy,
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({
      tracking_code: code.trim() === "" ? null : code.trim().toUpperCase(),
      updated_by: by.id,
      updated_by_name: by.name,
      updated_at: now,
    })
    .eq("id", orderId);
  if (error) throw error;
}
