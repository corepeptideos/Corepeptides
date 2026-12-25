import { createFileRoute } from "@tanstack/react-router";
import { normalizeOrderCode } from "@/lib/orders";
import { verifyVizzoSignature } from "@/lib/vizzo";

/**
 * Postback da Vizzo — POST /api/vizzo/postback (rota pública, sem login).
 *
 * A Vizzo avisa aqui quando o pagamento é confirmado. Só libera o pedido
 * com `event: "venda.paga"` E `status: "paid"` — e só depois de conferir
 * a assinatura (header `X-Vizzo-Signature`, HMAC-SHA256 do corpo cru).
 * Sem assinatura válida, responde 401 e não faz nada.
 *
 * O pedido é casado pelo `reference` do aviso, que é a Idempotency-Key
 * da cobrança = o código do pedido (PED-xxxx). Nunca pelo valor: no
 * cartão parcelado com juros o valor do aviso é maior que o do pedido.
 *
 * Idempotente: aviso repetido de um pedido já pago só devolve 200.
 * O botão manual "Confirmar pagamento" do admin continua existindo
 * como plano B; a regra continua a mesma — o pedido só entra na
 * embalagem depois do pagamento confirmado.
 */
export const Route = createFileRoute("/api/vizzo/postback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["VIZZO_POSTBACK_SECRET"]?.trim() ?? "";
        if (!secret) {
          // Sem segredo não dá para conferir nada: 500 para a Vizzo
          // tentar de novo depois que o segredo for configurado.
          console.error("[vizzo-postback] VIZZO_POSTBACK_SECRET não configurado");
          return Response.json({ ok: false, error: "postback não configurado" }, { status: 500 });
        }

        // O corpo cru, exatamente como chegou: a assinatura é calculada
        // sobre ele. Nunca converter para objeto e voltar para texto.
        const rawBody = await request.text();
        const signature = request.headers.get("X-Vizzo-Signature");
        const valid = await verifyVizzoSignature({
          rawBody,
          signatureHeader: signature,
          secret,
        });
        if (!valid) {
          console.warn("[vizzo-postback] assinatura inválida");
          return Response.json({ ok: false, error: "assinatura inválida" }, { status: 401 });
        }

        let payload: unknown;
        try {
          payload = JSON.parse(rawBody) as unknown;
        } catch {
          return Response.json({ ok: false, error: "corpo inválido" }, { status: 400 });
        }
        const body = payload as {
          id?: unknown;
          event?: unknown;
          status?: unknown;
          reference?: unknown;
          paymentMethod?: unknown;
        };

        // Só o pagamento confirmado libera o pedido. O `venda.criada`
        // (Pix, quando a cobrança é criada) e qualquer outro evento
        // só são confirmados e ignorados.
        if (body.event !== "venda.paga" || body.status !== "paid") {
          return Response.json({ ok: true, ignored: true });
        }

        const code = normalizeOrderCode(String(body.reference ?? ""));
        if (!code) {
          console.warn("[vizzo-postback] venda.paga sem reference");
          return Response.json({ ok: true, ignored: true });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Se o banco não responder, devolve 500 para a Vizzo tentar de
        // novo — sem travar a função esperando a rede.
        const withTimeout = <T,>(promise: PromiseLike<T>, ms: number): Promise<T> => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            return Promise.race([
              promise,
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error("timeout")), ms);
              }),
            ]);
          } finally {
            if (timer !== undefined) {
              const t = timer;
              void promise.then(
                () => clearTimeout(t),
                () => clearTimeout(t),
              );
            }
          }
        };

        let order: { id: string; code: string; payment_status: string } | null = null;
        try {
          const { data, error: orderError } = await withTimeout(
            supabaseAdmin
              .from("orders")
              .select("id, code, payment_status")
              .eq("code", code)
              .maybeSingle(),
            10000,
          );
          if (orderError) throw orderError;
          order = data;
        } catch (e) {
          console.error("[vizzo-postback] falha ao buscar pedido:", code, e instanceof Error ? e.message : e);
          return Response.json({ ok: false, error: "falha ao buscar pedido" }, { status: 500 });
        }
        if (!order) {
          console.warn("[vizzo-postback] pedido não encontrado:", code);
          return Response.json({ ok: true, ignored: true });
        }
        if (order.payment_status === "pago") {
          // Aviso repetido: a Vizzo reenvia até confirmar. Já pago.
          return Response.json({ ok: true, duplicate: true });
        }

        const now = new Date().toISOString();
        try {
          const { error: updateError } = await withTimeout(
            supabaseAdmin
              .from("orders")
              .update({
                payment_status: "pago",
                updated_by_name: "Vizzo (automático)",
                updated_at: now,
                ...(body.paymentMethod === "card" ? { payment_method: "card" } : {}),
              })
              .eq("id", order.id),
            10000,
          );
          if (updateError) throw updateError;
        } catch (e) {
          console.error("[vizzo-postback] falha ao marcar pago:", code, e instanceof Error ? e.message : e);
          return Response.json({ ok: false, error: "falha ao atualizar pedido" }, { status: 500 });
        }

        try {
          const { error: auditError } = await supabaseAdmin.rpc("audit_order_payment", {
            p_order_id: order.id,
            p_action: "payment_confirmed_vizzo",
          });
          if (auditError) throw auditError;
        } catch (e) {
          // A auditoria não bloqueia a confirmação — só registra o aviso.
          console.warn("[vizzo-postback] auditoria falhou:", e instanceof Error ? e.message : e);
        }

        return Response.json({ ok: true, code: order.code });
      },
    },
  },
});
