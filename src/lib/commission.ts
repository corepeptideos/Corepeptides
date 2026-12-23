// Commission rules shared by the admin panel previews. The database applies the same rules
// authoritatively (private.on_sale_payment_insert / private.create_sale); keep them in sync.

export const DEFAULT_SELLER_RATE = 5;

export type PaymentStatus = "pending" | "partial" | "paid" | "cancelled";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Commission for one receipt, computed on cumulative received amounts so partial payments never drift by cents. */
export function commissionForReceipt(receivedBefore: number, receiptAmount: number, ratePercent: number): number {
  if (ratePercent <= 0) return 0;
  const before = round2((receivedBefore * ratePercent) / 100);
  const after = round2(((receivedBefore + receiptAmount) * ratePercent) / 100);
  return round2(after - before);
}

/** Commission still waiting for the customer to pay. Cancelled sales have none. */
export function pendingCommission(total: number, received: number, ratePercent: number, status: PaymentStatus): number {
  if (status === "cancelled") return 0;
  return round2((Math.max(total - received, 0) * ratePercent) / 100);
}

export function paymentStatusFor(total: number, received: number, cancelled = false): PaymentStatus {
  if (cancelled) return "cancelled";
  if (received <= 0) return "pending";
  if (received >= total) return "paid";
  return "partial";
}

export function saleTotal(items: { quantity: number; unitPrice: number }[]): number {
  return round2(items.reduce((sum, i) => sum + i.quantity * round2(i.unitPrice), 0));
}
