import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  buildVizzoTransactionBody,
  toCents,
  vizzoErrorMessage,
  whatsappSuffix,
  VIZZO_POSTBACK_URL,
  VIZZO_SITE_ORIGIN,
  type VizzoCharge,
  type VizzoTransactionItem,
} from "./vizzo";

/**
 * Vizzo Payments — funções de servidor (o token nunca sai daqui).
 *
 * Variáveis de ambiente no servidor (Netlify):
 * - VIZZO_API_TOKEN (obrigatória): `sk_test_...` no sandbox, `sk_...` na produção.
 * - VIZZO_API_BASE_URL (opcional): sem ela, usa o sandbox.
 * - VIZZO_POSTBACK_SECRET (só na rota /api/vizzo/postback): `whsec_...`.
 *
 * A cobrança é idempotente por construção: a Idempotency-Key é o código
 * do pedido e o corpo é montado a partir dos dados guardados no banco,
 * então repetir a chamada devolve a mesma cobrança (mesmo QR / mesmo
 * checkoutUrl) em vez de criar outra. O total vem do banco, nunca do
 * navegador — igual à correção do preço falsificável (B1).
 */

const VIZZO_SANDBOX_BASE_URL = "https://api-sandbox.vizzopayments.com";

function vizzoConfig(): { token: string; baseUrl: string } {
  const token = process.env["VIZZO_API_TOKEN"]?.trim() ?? "";
  const baseUrl = process.env["VIZZO_API_BASE_URL"]?.trim() || VIZZO_SANDBOX_BASE_URL;
  if (!token) throw new Error("Pagamento online indisponível no momento.");
  return { token, baseUrl: baseUrl.replace(/\/$/, "") };
}

/** Só diz se a Vizzo está configurada — nunca devolve o token. */
export const getVizzoStatus = createServerFn({ method: "GET" }).handler(async () => {
  const token = process.env["VIZZO_API_TOKEN"]?.trim() ?? "";
  return { configured: token.length > 0 };
});

const createChargeSchema = z.object({
  orderCode: z.string().trim().toUpperCase().max(20),
  method: z.enum(["pix", "card"]),
  /** Últimos 4 dígitos do WhatsApp digitado no checkout. */
  whatsappSuffix: z.string().trim().max(4),
});

type VizzoTransactionResponse = {
  message?: string;
  insertId?: number | null;
  transaction?: {
    id?: string | null;
    status?: string;
    amount?: number;
    paymentMethod?: string;
    pix?: { qrcode?: string | null; qrCodeUrl?: string | null } | null;
    postbackUrl?: string;
    expiresAt?: string | null;
    checkoutUrl?: string | null;
    reference?: string;
  } | null;
};

type VizzoErrorBody = { error?: string; code?: string };

/**
 * Cria a cobrança na Vizzo para um pedido já registrado.
 * Pix: devolve o QR Code (copia e cola) para mostrar na confirmação.
 * Cartão: devolve a URL do checkout hospedado (redirecionar o cliente).
 * Se a Vizzo falhar, o pedido continua existindo e o checkout cai no
 * fluxo manual do Pix com a chave fixa (o cliente ainda consegue pagar).
 */
export const createVizzoCharge = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createChargeSchema.parse(input))
  .handler(async ({ data }): Promise<VizzoCharge> => {
    const { token, baseUrl } = vizzoConfig();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, code, total_amount, payment_status, customer_name, customer_whatsapp, customer_email, customer_cpf, items, vizzo_insert_id")
      .eq("code", data.orderCode)
      .maybeSingle();
    if (orderError || !order) throw new Error("Pedido não encontrado.");
    if (order.payment_status === "pago") throw new Error("Este pedido já foi pago.");
    // O código sozinho não basta para criar uma cobrança no pedido:
    // quem chama é quem acabou de digitar o WhatsApp no checkout.
    if (whatsappSuffix(order.customer_whatsapp ?? "") !== data.whatsappSuffix) {
      throw new Error("Pedido não encontrado.");
    }

    const itemsJson = Array.isArray(order.items) ? order.items : [];
    const items: VizzoTransactionItem[] = itemsJson.map((raw) => {
      const item = raw as { product_name?: unknown; quantity?: unknown; unit_price?: unknown };
      return {
        title: String(item.product_name ?? "Produto"),
        quantity: Number(item.quantity ?? 1) || 1,
        unitPrice: toCents(Number(item.unit_price ?? 0) || 0),
      };
    });

    const body = buildVizzoTransactionBody({
      amountCents: toCents(order.total_amount),
      customer: {
        name: order.customer_name,
        cpf: order.customer_cpf ?? "",
        email: order.customer_email ?? "",
        whatsapp: order.customer_whatsapp,
      },
      items,
      method: data.method,
      postbackUrl: VIZZO_POSTBACK_URL,
      // Cartão: botão "Voltar à loja" leva ao acompanhamento do pedido.
      returnUrl: data.method === "card" ? `${VIZZO_SITE_ORIGIN}/pedido?codigo=${order.code}` : null,
    });

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/transactions`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`x:${token}`)}`,
          "Content-Type": "application/json",
          "Idempotency-Key": order.code,
        },
        body: JSON.stringify(body),
        // A resposta só sai depois de criar a cobrança no provedor
        // (a doc recomenda 30 s de timeout).
        signal: AbortSignal.timeout(30000),
      });
    } catch (e) {
      console.error("[vizzo] falha de rede ao criar cobrança", e instanceof Error ? e.message : e);
      throw new Error("Não foi possível criar a cobrança online. Tente novamente.");
    }

    const requestId = response.headers.get("X-Request-Id") ?? "";
    if (!response.ok) {
      const parsed = (await response.json().catch(() => null)) as VizzoErrorBody | null;
      console.error("[vizzo] criar cobrança falhou", response.status, parsed?.code ?? "", requestId);
      throw new Error(vizzoErrorMessage(parsed?.code ?? null, response.status));
    }

    const payload = (await response.json()) as VizzoTransactionResponse;
    const transaction = payload.transaction;
    if (!transaction) throw new Error("Não foi possível criar a cobrança online. Tente novamente.");

    if (data.method === "pix") {
      const copyPaste = transaction.pix?.qrcode ?? null;
      if (!copyPaste) {
        console.error("[vizzo] Pix sem QR na resposta", requestId);
        throw new Error("O provedor não devolveu o QR Code. Tente novamente.");
      }
      // Guarda o id da venda para o teste no sandbox e para conciliar.
      // Best-effort: a coluna só existe depois da migração
      // 20261225_vizzo_orders.sql; sem ela, a cobrança continua valendo.
      if (typeof payload.insertId === "number") {
        try {
          await supabaseAdmin
            .from("orders")
            .update({ vizzo_insert_id: payload.insertId })
            .eq("id", order.id);
        } catch (e) {
          console.warn("[vizzo] não foi possível guardar o insertId:", e instanceof Error ? e.message : e);
        }
      }
      return {
        method: "pix",
        orderCode: order.code,
        insertId: payload.insertId ?? null,
        copyPaste,
        qrCodeUrl: transaction.pix?.qrCodeUrl ?? null,
        expiresAt: transaction.expiresAt ?? null,
      };
    }

    const checkoutUrl = transaction.checkoutUrl ?? null;
    if (!checkoutUrl) {
      console.error("[vizzo] cartão sem checkoutUrl na resposta", requestId);
      throw new Error("Não foi possível abrir o pagamento com cartão. Pague com Pix.");
    }
    try {
      await supabaseAdmin.from("orders").update({ payment_method: "card" }).eq("id", order.id);
    } catch (e) {
      console.warn("[vizzo] não foi possível marcar o método cartão:", e instanceof Error ? e.message : e);
    }
    return {
      method: "card",
      orderCode: order.code,
      checkoutUrl,
      expiresAt: transaction.expiresAt ?? null,
    };
  });
