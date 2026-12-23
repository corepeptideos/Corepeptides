import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBRL, formatPercent } from "@/lib/format";

export function InfluencerReportTable({
  rows,
  onEdit,
}: {
  rows: {
    influencer_id: string;
    name: string;
    instagram: string | null;
    status: string;
    commission_rate: number;
    sales_count: number;
    total_sold: number;
    commission_accumulated: number;
    commission_available: number;
    commission_paid: number;
    commission_pending: number;
  }[];
  onEdit?: (id: string) => void;
}) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Influenciador</TableHead>
            <TableHead className="text-right">Vendas indicadas</TableHead>
            <TableHead className="text-right">Faturamento</TableHead>
            <TableHead className="text-right">Comissão acumulada</TableHead>
            <TableHead className="text-right">A pagar</TableHead>
            <TableHead className="text-right">Paga</TableHead>
            <TableHead className="pr-5 text-right">Pendente</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.influencer_id} className={onEdit ? "cursor-pointer" : ""} onClick={() => onEdit?.(r.influencer_id)}>
              <TableCell className="pl-5">
                <p className="font-medium">{r.name}</p>
                <p className="text-xs text-muted-foreground">
                  {r.instagram ?? "—"} · {formatPercent(r.commission_rate)} {r.status !== "active" && <Badge variant="muted">Inativo</Badge>}
                </p>
              </TableCell>
              <TableCell className="text-right tabular-nums">{r.sales_count}</TableCell>
              <TableCell className="text-right tabular-nums">{formatBRL(r.total_sold)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatBRL(r.commission_accumulated)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatBRL(r.commission_available)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatBRL(r.commission_paid)}</TableCell>
              <TableCell className="pr-5 text-right tabular-nums text-muted-foreground">{formatBRL(r.commission_pending)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
