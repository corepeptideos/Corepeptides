import { Badge } from "@/components/ui/badge";
import { PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT } from "@/lib/admin-data";

export function PaymentBadge({ status }: { status: string }) {
  return <Badge variant={PAYMENT_STATUS_VARIANT[status] ?? "muted"}>{PAYMENT_STATUS_LABEL[status] ?? status}</Badge>;
}
