import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import { AdminShell, Panel } from "@/components/admin/admin-shell";
import { NativeSelect } from "@/components/admin/native-select";
import { SaleDetailDialog } from "@/components/admin/sale-detail-dialog";
import { SalesTable } from "@/components/admin/sales-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchProfiles, fetchSales, queryKeys, type SalesFilters } from "@/lib/admin-data";
import { useStaffSession, type StaffProfile } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/_authenticated/admin/vendas")({
  head: () => ({
    meta: [
      { title: "Vendas — Core Peptides" },
      { name: "description", content: "Histórico de vendas da equipe Core Peptides." },
      { property: "og:title", content: "Vendas — Core Peptides" },
      { property: "og:description", content: "Histórico de vendas da equipe Core Peptides." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SalesPage,
});

function SalesPage() {
  const { data: profile } = useStaffSession();
  const isAdmin = profile?.role === "admin";
  return (
    <AdminShell
      title="Vendas"
      description="Clique numa venda para ver os detalhes, editar, registrar recebimentos ou excluir."
      actions={
        <div className="flex gap-2">
          {isAdmin && (
            <Button asChild variant="outline">
              <Link to="/admin/embalagem">Embalagem</Link>
            </Button>
          )}
          <Button asChild variant="brand">
            <Link to="/admin/nova-venda"><Plus /> Nova venda</Link>
          </Button>
        </div>
      }
    >
      {(profile) => <SalesList profile={profile} />}
    </AdminShell>
  );
}

function SalesList({ profile }: { profile: StaffProfile }) {
  const isAdmin = profile.role === "admin";
  const [filters, setFilters] = useState<SalesFilters>({});
  const [selected, setSelected] = useState<string | null>(null);
  const sales = useQuery({ queryKey: queryKeys.sales(filters), queryFn: () => fetchSales(filters) });
  const profiles = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles, enabled: isAdmin });

  return (
    <>
      <Panel
        actions={
          <div className="flex w-full flex-wrap gap-2">
            <Input
              className="w-full sm:w-56"
              placeholder="Buscar cliente…"
              value={filters.search ?? ""}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
            <NativeSelect className="w-40" value={filters.status ?? ""} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">Todas as situações</option>
              <option value="pending">Pendente</option>
              <option value="partial">Parcial</option>
              <option value="paid">Pago</option>
              <option value="cancelled">Cancelada</option>
            </NativeSelect>
            <Input className="w-40" type="date" aria-label="De" value={filters.from ?? ""} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} />
            <Input className="w-40" type="date" aria-label="Até" value={filters.to ?? ""} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} />
          </div>
        }
      >
        {sales.isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Carregando…</p>
        ) : (
          <SalesTable sales={sales.data ?? []} showSeller={isAdmin} profiles={profiles.data} onSelect={setSelected} />
        )}
      </Panel>
      <SaleDetailDialog
        saleId={selected}
        onClose={() => setSelected(null)}
        isAdmin={isAdmin}
        currentUserId={profile.id}
        profiles={profiles.data}
      />
    </>
  );
}
