import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

/**
 * Pedidos feitos no site (checkout com Pix manual).
 *
 * O pedido nasce com payment_status 'aguardando_pagamento' e só entra
 * no fluxo de embalagem depois que o pagamento é confirmado — manual
 * por enquanto (o admin marca como pago na Embalagem); quando o Asaas
 * entrar, o webhook marca como pago sozinho.
 */

export type Order = Tables<"orders">;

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
  cep: string;
  endereco: string;
  cidade: string;
  estado: string;
  items: OrderItem[];
};

/** Cria o pedido no site. O total é recalculado no servidor. */
export async function createOrder(input: OrderInput): Promise<{ id: string; code: string; total: number }> {
  const { data, error } = await supabase.rpc("create_order", {
    p_order: {
      customer_name: input.customer_name,
      customer_whatsapp: input.customer_whatsapp,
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

/** Status público de um pedido, para o cliente acompanhar (sem login). */
export async function fetchOrderStatus(code: string): Promise<{
  code: string;
  payment_status: string;
  fulfillment_status: string;
  total_amount: number;
  created_at: string;
} | null> {
  const { data, error } = await supabase.rpc("get_order_status", { p_code: code });
  if (error) throw error;
  return (data as {
    code: string;
    payment_status: string;
    fulfillment_status: string;
    total_amount: number;
    created_at: string;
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

/** Marca o pagamento de um pedido do site como confirmado (manual). */
export async function confirmOrderPayment(orderId: string): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({ payment_status: "pago" })
    .eq("id", orderId);
  if (error) throw error;
}

/** Avança (ou volta) o status de embalagem de um pedido do site. */
export async function setOrderFulfillmentStatus(
  orderId: string,
  status: "a_embalar" | "embalado" | "enviado",
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({
      fulfillment_status: status,
      ...(status === "embalado" ? { packed_at: now } : {}),
      ...(status === "enviado" ? { shipped_at: now } : {}),
    })
    .eq("id", orderId);
  if (error) throw error;
}
