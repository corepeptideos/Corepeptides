import { PaymentBadge } from "@/components/admin/payment-badge";
import { EmptyState } from "@/components/admin/admin-shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { profileName, type Profile, type Sale } from "@/lib/admin-data";
import { formatBRL, formatDate } from "@/lib/format";

export function SalesTable({
  sales,
  showSeller,
  profiles,
  onSelect,
}: {
  sales: Sale[];
  showSeller: boolean;
  profiles?: Profile[] | undefined;
  onSelect: (id: string) => void;
}) {
  if (sales.length === 0) return <EmptyState>Nenhuma venda encontrada.</EmptyState>;
  return (
    <div className="-mx-5 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">#</TableHead>
            <TableHead>Data</TableHead>
            <TableHead>Cliente</TableHead>
            {showSeller && <TableHead>Vendedor</TableHead>}
            <TableHead>Influenciador</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Recebido</TableHead>
            <TableHead className="pr-5">Situação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sales.map((s) => (
            <TableRow key={s.id} className="cursor-pointer" onClick={() => onSelect(s.id)}>
              <TableCell className="pl-5 font-mono text-xs text-muted-foreground">{s.code}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(s.sale_date)}</TableCell>
              <TableCell className="font-medium">{s.customer_name}</TableCell>
              {showSeller && <TableCell>{profileName(profiles, s.seller_id)}</TableCell>}
              <TableCell className="text-muted-foreground">{s.influencer_name ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{formatBRL(s.total_amount)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatBRL(s.received_amount)}</TableCell>
              <TableCell className="pr-5"><PaymentBadge status={s.payment_status} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
