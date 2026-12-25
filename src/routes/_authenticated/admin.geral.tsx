import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell, EmptyState, Panel, StatCard } from "@/components/admin/admin-shell";
import { PeriodSelect, periodRange, rangeArgs, type Period } from "@/components/admin/period-select";
import { Badge } from "@/components/ui/badge";
import { InfluencerReportTable } from "@/components/admin/influencer-report-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys } from "@/lib/admin-data";
import { formatBRL, formatPercent } from "@/lib/format";
import { fetchPackingOrders } from "@/lib/orders";

export const Route = createFileRoute("/_authenticated/admin/geral")({
  head: () => ({
    meta: [
      { title: "Visão geral — Core Peptides" },
      { name: "description", content: "Faturamento, desempenho e comissões da equipe." },
      { property: "og:title", content: "Visão geral — Core Peptides" },
      { property: "og:description", content: "Faturamento, desempenho e comissões da equipe." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const [period, setPeriod] = useState<Period>("month");
  return (
    <AdminShell
      adminOnly
      title="Visão geral"
      description="Vendas e pedidos online do período escolhido. Saldos de comissão consideram todo o histórico."
      actions={<PeriodSelect value={period} onChange={setPeriod} />}
    >
      {() => <Overview period={period} />}
    </AdminShell>
  );
}

const sum = <T,>(rows: T[] | null | undefined, pick: (r: T) => number) => (rows ?? []).reduce((a, r) => a + pick(r), 0);

function Overview({ period }: { period: Period }) {
  const { from, to } = periodRange(period);
  const sellers = useQuery({
    queryKey: queryKeys.sellerReport(from, to),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_seller_report", rangeArgs(from, to));
      if (error) throw error;
      return data;
    },
  });
  const influencers = useQuery({
    queryKey: queryKeys.influencerReport(from, to),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_influencer_report", rangeArgs(from, to));
      if (error) throw error;
      return data;
    },
  });
  // Pedidos feitos no site (checkout). Não entram no faturamento de
  // vendas acima: são outra tabela (orders, não sales), então somar
  // os dois não conta nenhum pedido duas vezes.
  const onlineOrders = useQuery({
    queryKey: ["packing-orders"],
    queryFn: () => fetchPackingOrders(),
  });

  const s = sellers.data ?? [];
  const inf = influencers.data ?? [];
  const onlineInPeriod = (onlineOrders.data ?? []).filter((o) => {
    const day = o.created_at.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });
  const onlinePaid = onlineInPeriod.filter((o) => o.payment_status === "pago");
  const onlineRevenue = sum(onlinePaid, (o) => Number(o.total_amount));
  const onlineCounts = {
    a_embalar: onlinePaid.filter((o) => (o.fulfillment_status ?? "a_embalar") === "a_embalar").length,
    embalado: onlinePaid.filter((o) => o.fulfillment_status === "embalado").length,
    enviado: onlinePaid.filter((o) => o.fulfillment_status === "enviado").length,
    pendente: onlineInPeriod.filter((o) => o.payment_status !== "pago").length,
  };
  // O dono (admin) não recebe comissão e não aparece como funcionário:
  // as vendas dele entram no faturamento, mas a tabela de desempenho
  // mostra só os vendedores.
  const staff = s.filter((r) => r.role !== "admin");
  const totalSold = sum(s, (r) => Number(r.total_sold));
  const totalReceived = sum(s, (r) => Number(r.total_received));
  const salesCount = sum(s, (r) => Number(r.sales_count));
  const toPay = sum(s, (r) => Number(r.commission_available)) + sum(inf, (r) => Number(r.commission_available));
  const paid = sum(s, (r) => Number(r.commission_paid)) + sum(inf, (r) => Number(r.commission_paid));
  const pending = sum(s, (r) => Number(r.commission_pending)) + sum(inf, (r) => Number(r.commission_pending));
  const maxSold = Math.max(...staff.map((r) => Number(r.total_sold)), 1);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard tone="ink" label="Faturamento" value={formatBRL(totalSold)} hint={`${salesCount} venda(s)`} />
        <StatCard tone="gold" label="Recebido" value={formatBRL(totalReceived)} hint={`${formatBRL(totalSold - totalReceived)} em aberto`} />
        <StatCard label="Ticket médio" value={formatBRL(salesCount ? totalSold / salesCount : 0)} />
        <StatCard label="Comissões a pagar" value={formatBRL(toPay)} hint="Disponíveis (já recebidas)" />
        <StatCard label="Comissões pagas" value={formatBRL(paid)} />
        <StatCard label="Comissões pendentes" value={formatBRL(pending)} hint="Dependem de pagamento do cliente" />
      </div>

      <Panel title="Pedidos online">
        {onlineOrders.isError ? (
          <EmptyState>Não foi possível carregar os pedidos do site.</EmptyState>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard tone="gold" label="Pedidos pagos" value={String(onlinePaid.length)} hint={`${formatBRL(onlineRevenue)} em pedidos do site`} />
              <StatCard label="A embalar" value={String(onlineCounts.a_embalar)} hint="Pagos, aguardando embalagem" />
              <StatCard label="Embalados" value={String(onlineCounts.embalado)} hint="Prontos para envio" />
              <StatCard label="Enviados" value={String(onlineCounts.enviado)} hint="Já despachados" />
              <StatCard label="Aguardando pagamento" value={String(onlineCounts.pendente)} hint="Pedidos não pagos no período" />
              <StatCard tone="ink" label="Faturamento total" value={formatBRL(totalSold + onlineRevenue)} hint="Vendas + pedidos online pagos" />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Os pedidos do site vivem numa tabela separada das vendas do admin, então o total acima soma os dois
              sem contar nenhum pedido duas vezes. O detalhamento de cada pedido está na aba Pedidos.
            </p>
          </>
        )}
      </Panel>

      <Panel title="Desempenho por funcionário">
        {staff.length === 0 ? (
          <EmptyState>Nenhum vendedor cadastrado.</EmptyState>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Funcionário</TableHead>
                  <TableHead className="text-right">Vendas</TableHead>
                  <TableHead className="min-w-48">Vendido</TableHead>
                  <TableHead className="text-right">Recebido</TableHead>
                  <TableHead className="text-right">Comissão</TableHead>
                  <TableHead className="text-right">A pagar</TableHead>
                  <TableHead className="text-right">Paga</TableHead>
                  <TableHead className="pr-5 text-right">Pendente</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((r) => (
                  <TableRow key={r.seller_id}>
                    <TableCell className="pl-5">
                      <p className="font-medium">{r.full_name || r.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPercent(r.commission_rate)} {r.status !== "active" && <Badge variant="muted">Inativo</Badge>}
                      </p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.sales_count}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-gold" style={{ width: `${(Number(r.total_sold) / maxSold) * 100}%` }} />
                        </div>
                        <span className="w-24 text-right text-sm tabular-nums">{formatBRL(r.total_sold)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatBRL(r.total_received)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatBRL(r.commission_accumulated)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatBRL(r.commission_available)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatBRL(r.commission_paid)}</TableCell>
                    <TableCell className="pr-5 text-right tabular-nums text-muted-foreground">{formatBRL(r.commission_pending)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <Panel title="Influenciadores">
        {inf.length === 0 ? (
          <EmptyState>Nenhum influenciador cadastrado.</EmptyState>
        ) : (
          <InfluencerReportTable rows={inf} />
        )}
      </Panel>
    </div>
  );
}
