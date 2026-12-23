import { Badge } from "@/components/ui/badge";
import type { StockStatus } from "@/data/products";

const labels: Record<StockStatus, { text: string; variant: "success" | "info" | "danger" }> = {
  in_stock: { text: "Em estoque", variant: "success" },
  low_stock: { text: "Últimas unidades", variant: "info" },
  out_of_stock: { text: "Esgotado", variant: "danger" },
};

export function StockBadge({ status }: { status: StockStatus }) {
  const l = labels[status];
  return (
    <Badge variant={l.variant}>
      <span className="size-1.5 rounded-full bg-current" />
      {l.text}
    </Badge>
  );
}
