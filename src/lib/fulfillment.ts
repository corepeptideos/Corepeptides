import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import type { Sale, SaleItem } from "@/lib/admin-data";

/**
 * Embalagem / expedição de pedidos.
 *
 * Hoje os pedidos são as vendas registradas no admin (tabela `sales`).
 * A tabela `sales` não tem nenhum campo de embalagem/envio — por isso o
 * status de embalagem vive na tabela separada `sale_fulfillment`
 * (um registro por venda), criada pela migração
 * `supabase/migrations/20261222_sale_fulfillment.sql`.
 *
 * Sem a linha correspondente, a venda é considerada "a_embalar".
 * Quando o checkout do site entrar, os pedidos do site (`orders`,
 * ver `~/workspace/site-reorg/checkout-no-site.md`) devem cair nesta
 * mesma lista — seja convertendo o pedido pago em `sales` (fluxo que
 * o admin já tem), seja lendo `orders` aqui junto com `sales`.
 */

export type FulfillmentStatus = "a_embalar" | "embalado" | "enviado";

export type SaleFulfillment = Tables<"sale_fulfillment">;

export const FULFILLMENT_LABEL: Record<FulfillmentStatus, string> = {
  a_embalar: "A embalar",
  embalado: "Embalado",
  enviado: "Enviado",
};

export const FULFILLMENT_VARIANT: Record<
  FulfillmentStatus,
  "muted" | "info" | "success"
> = {
  a_embalar: "muted",
  embalado: "info",
  enviado: "success",
};

export function fulfillmentStatusOf(
  row: SaleFulfillment | undefined,
): FulfillmentStatus {
  if (!row) return "a_embalar";
  if (row.status === "embalado" || row.status === "enviado") return row.status;
  return "a_embalar";
}

export function nextFulfillmentStatus(
  current: FulfillmentStatus,
): FulfillmentStatus | null {
  if (current === "a_embalar") return "embalado";
  if (current === "embalado") return "enviado";
  return null;
}

/**
 * Lê o mapa venda -> registro de embalagem. Se a tabela ainda não
 * existir no banco (migração não rodada), retorna um mapa vazio e
 * `tableMissing: true` — a tela continua funcionando em modo leitura,
 * sem quebrar, e avisa a equipe.
 */
export async function fetchFulfillmentMap(): Promise<{
  map: Map<string, SaleFulfillment>;
  tableMissing: boolean;
}> {
  const { data, error } = await supabase
    .from("sale_fulfillment")
    .select("*");
  if (error) {
    // Tabela inexistente ou sem permissão: não quebrar a tela.
    console.warn("[embalagem] sale_fulfillment indisponível:", error.message);
    return { map: new Map(), tableMissing: true };
  }
  return {
    map: new Map((data ?? []).map((row) => [row.sale_id, row])),
    tableMissing: false,
  };
}

/** Itens de todas as vendas listadas, numa só consulta. */
export async function fetchItemsForSales(
  saleIds: string[],
): Promise<Map<string, SaleItem[]>> {
  const map = new Map<string, SaleItem[]>();
  if (saleIds.length === 0) return map;
  const { data, error } = await supabase
    .from("sale_items")
    .select("*")
    .in("sale_id", saleIds)
    .order("created_at");
  if (error) throw error;
  for (const item of data ?? []) {
    const list = map.get(item.sale_id) ?? [];
    list.push(item);
    map.set(item.sale_id, list);
  }
  return map;
}

/**
 * Itens dos pedidos para a tela de Embalagem. Usa a função
 * `list_packing_items` (migração 20261223_embalagem_acesso.sql), pelo
 * mesmo motivo de `fetchPackingSales`: a leitura direta de `sale_items`
 * só mostra os itens das próprias vendas de cada vendedor.
 */
export async function fetchPackingItems(
  saleIds: string[],
): Promise<Map<string, SaleItem[]>> {
  const map = new Map<string, SaleItem[]>();
  if (saleIds.length === 0) return map;
  const { data, error } = await supabase.rpc("list_packing_items", {
    p_sale_ids: saleIds,
  });
  if (error) throw error;
  for (const item of (data ?? []) as SaleItem[]) {
    const list = map.get(item.sale_id) ?? [];
    list.push(item);
    map.set(item.sale_id, list);
  }
  return map;
}

export async function setFulfillmentStatus(
  saleId: string,
  status: FulfillmentStatus,
  userId: string,
): Promise<void> {
  const now = new Date().toISOString();
  const patch: TablesInsert<"sale_fulfillment"> = {
    sale_id: saleId,
    status,
    updated_by: userId,
    updated_at: now,
    ...(status === "embalado" ? { packed_at: now } : {}),
    ...(status === "enviado" ? { shipped_at: now } : {}),
  };
  const { error } = await supabase
    .from("sale_fulfillment")
    .upsert(patch, { onConflict: "sale_id" });
  if (error) throw error;
}

export type SaleWithItems = Sale & { items: SaleItem[] };
