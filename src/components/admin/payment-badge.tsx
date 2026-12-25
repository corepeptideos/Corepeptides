import { Badge } from "@/components/ui/badge";
import { PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT } from "@/lib/admin-data";

/** Selo do pagamento. Nos pedidos do site mostra também como foi pago:
 * "Pago · Pix" ou "Pago · Cartão" (e "Aguardando cartão" enquanto o
 * cartão não confirma, em vez de "Aguardando Pix"). Nas vendas do admin
 * não há método — o selo continua só com o status. */
export function PaymentBadge({ status, method }: { status: string; method?: string | null }) {
  const isCard = method === "card";
  let label = PAYMENT_STATUS_LABEL[status] ?? status;
  if (status === "pago") {
    label = isCard ? "Pago · Cartão" : "Pago · Pix";
  } else if (status === "aguardando_pagamento" && isCard) {
    label = "Aguardando cartão";
  }
  return <Badge variant={PAYMENT_STATUS_VARIANT[status] ?? "muted"}>{label}</Badge>;
}
