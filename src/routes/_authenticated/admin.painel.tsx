import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { AdminShell, EmptyState, Panel, StatCard } from "@/components/admin/admin-shell";
import { SaleDetailDialog } from "@/components/admin/sale-detail-dialog";
import { SalesTable } from "@/components/admin/sales-table";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { fetchMySummary, queryKeys, type Sale } from "@/lib/admin-data";
import { formatBRL, formatDate, formatPercent, monthRange } from "@/lib/format";
import type { StaffProfile } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/_authenticated/admin/painel")({
  head: () => ({
    meta: [
      { title: "Meu painel — Core Peptides" },
      { name: "description", content: "Painel individual de vendas e comissões." },
      { property: "og:title", content: "Meu painel — Core Peptides" },
      { property: "og:description", content: "Painel individual de vendas e comissões." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffDashboardPage,
});

function StaffDashboardPage() {
  return (
    <AdminShell
      title="Meu painel"
      description="Suas vendas e comissões. Somente você vê estes números."
      actions={
        <Button asChild variant="brand">
          <Link to="/admin/nova-venda"><Plus /> Nova venda</Link>
        </Button>
      }
    >
      {(profile) => <StaffDashboard profile={profile} />}
    </AdminShell>
  );
}

function StaffDashboard({ profile }: { profile: StaffProfile }) {
  const [selected, setSelected] = useState<string | null>(null);
  const month = monthRange();
  const monthLabel = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  // Always scoped to the signed-in user, even for admins (their own sales).
  const monthSales = useQuery({
    queryKey: ["sales", { mine: profile.id, ...month }],
    queryFn: async (): Promise<Sale[]> => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .eq("seller_id", profile.id)
        .gte("sale_date", month.from)
        .lte("sale_date", month.to)
        .order("sale_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const recent = useQuery({
    queryKey: ["sales", { mine: profile.id, recent: true }],
    queryFn: async (): Promise<Sale[]> => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .eq("seller_id", profile.id)
        .order("sale_date", { ascending: false })
        .order("code", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });
  const summary = useQuery({ queryKey: queryKeys.mySummary, queryFn: fetchMySummary });
  const payouts = useQuery({
    queryKey: ["payouts", "mine", profile.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_payouts")
        .select("*")
        .eq("seller_id", profile.id)
        .order("paid_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  const active = (monthSales.data ?? []).filter((s) => s.payment_status !== "cancelled");
  const monthTotal = active.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const s = summary.data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard tone="ink" label={`Vendido em ${monthLabel}`} value={formatBRL(monthTotal)} hint={`${active.length} venda(s) no mês`} />
        <StatCard tone="gold" label="Comissão disponível" value={formatBRL(s?.available)} hint="Já recebida do cliente, aguardando pagamento" />
        <StatCard label="Sua comissão" value={formatPercent(profile.commission_rate)} hint="Definida pelo administrador" />
        <StatCard label="Comissão acumulada" value={formatBRL(s?.accumulated)} hint="Total gerado sobre valores recebidos" />
        <StatCard label="Comissão pendente" value={formatBRL(s?.pending)} hint="Liberada quando o cliente pagar" />
        <StatCard label="Comissão já paga" value={formatBRL(s?.paid)} />
      </div>

      <Panel
        title="Vendas recentes"
        actions={<Link to="/admin/vendas" className="text-sm font-semibold text-brand hover:underline">Ver todas</Link>}
      >
        {recent.isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Carregando…</p>
        ) : (
          <SalesTable sales={recent.data ?? []} showSeller={false} onSelect={setSelected} />
        )}
      </Panel>

      <Panel title="Pagamentos de comissão recebidos">
        {(payouts.data ?? []).length === 0 ? (
          <EmptyState>Nenhum pagamento de comissão ainda.</EmptyState>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Data</TableHead>
                  <TableHead>Forma</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead className="pr-5 text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.data?.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5">{formatDate(p.paid_at)}</TableCell>
                    <TableCell>{p.method ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{p.note ?? "—"}</TableCell>
                    <TableCell className="pr-5 text-right font-semibold tabular-nums">{formatBRL(p.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <SaleDetailDialog saleId={selected} onClose={() => setSelected(null)} isAdmin={false} currentUserId={profile.id} profiles={undefined} />
    </div>
  );
}
