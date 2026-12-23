import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AdminShell, EmptyState, Panel } from "@/components/admin/admin-shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfiles, profileName, queryKeys } from "@/lib/admin-data";
import { formatBRL, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/auditoria")({
  head: () => ({
    meta: [
      { title: "Auditoria — Core Peptides" },
      { name: "description", content: "Registro de alterações e pagamentos." },
      { property: "og:title", content: "Auditoria — Core Peptides" },
      { property: "og:description", content: "Registro de alterações e pagamentos." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuditPage,
});

const ACTION_LABEL: Record<string, string> = {
  "sale.created": "Venda registrada",
  "sale.cancelled": "Venda cancelada",
  "payment.recorded": "Recebimento registrado",
  "payment.refunded": "Estorno registrado",
  "commission.paid": "Comissão paga",
  "profile.updated": "Funcionário alterado",
  "team.invited": "Funcionário convidado",
  "influencer.created": "Influenciador cadastrado",
  "influencer.updated": "Influenciador alterado",
  "influencer.deleted": "Influenciador excluído",
  "sale.updated": "Venda alterada",
  "sale.deleted": "Venda excluída",
  "sale.reopened": "Venda reaberta",
  "payment.updated": "Recebimento alterado",
  "payment.deleted": "Recebimento excluído",
  "commission.payout_updated": "Pagamento de comissão alterado",
  "commission.payout_deleted": "Pagamento de comissão desfeito",
  "team.link_generated": "Link de acesso gerado",
  "team.deleted": "Funcionário excluído",
};

function summarize(action: string, details: unknown): string {
  const d = (details ?? {}) as Record<string, unknown>;
  switch (action) {
    case "sale.created":
      return `Total ${formatBRL(Number(d["total"]))} · recebido ${formatBRL(Number(d["received"]))} · comissão ${d["seller_rate"]}%`;
    case "payment.recorded":
    case "payment.refunded":
    case "commission.paid":
      return formatBRL(Number(d["amount"]));
    case "sale.cancelled":
      return String(d["reason"] ?? "");
    case "sale.updated": {
      const b = (d["before"] ?? {}) as Record<string, unknown>;
      const a = (d["after"] ?? {}) as Record<string, unknown>;
      return `Venda #${d["code"]} · total ${formatBRL(Number(b["total"]))} → ${formatBRL(Number(a["total"]))}${d["values_changed"] ? " · valores alterados" : ""}`;
    }
    case "sale.deleted":
      return `Venda #${d["code"]} · ${d["customer_name"]} · total ${formatBRL(Number(d["total"]))} · recebido ${formatBRL(Number(d["received"]))}`;
    case "sale.reopened":
      return `Venda #${d["code"]} (cancelada por: ${d["previous_reason"] ?? "—"})`;
    case "payment.updated": {
      const b = (d["before"] ?? {}) as Record<string, unknown>;
      const a = (d["after"] ?? {}) as Record<string, unknown>;
      return `Venda #${d["sale_code"]} · ${formatBRL(Number(b["amount"]))} → ${formatBRL(Number(a["amount"]))}`;
    }
    case "payment.deleted":
      return `Venda #${d["sale_code"]} · ${formatBRL(Number(d["amount"]))}`;
    case "commission.payout_updated":
    case "commission.payout_deleted":
      return formatBRL(Number(d["amount"]));
    case "influencer.deleted":
      return String(d["name"] ?? "");
    case "team.deleted":
    case "team.link_generated":
      return `${d["email"] ?? ""}`;
    case "team.invited":
      return `${d["email"]} · ${d["role"] === "admin" ? "admin" : "vendedor"} · ${d["commission_rate"]}%`;
    case "profile.updated": {
      const b = (d["before"] ?? {}) as Record<string, unknown>;
      const a = (d["after"] ?? {}) as Record<string, unknown>;
      const changes = ["full_name", "role", "status", "commission_rate"]
        .filter((k) => String(b[k]) !== String(a[k]))
        .map((k) => `${{ full_name: "nome", role: "função", status: "situação", commission_rate: "comissão" }[k]}: ${b[k] ?? "—"} → ${a[k] ?? "—"}`);
      return changes.join(" · ");
    }
    case "influencer.created":
    case "influencer.updated": {
      const a = (d["after"] ?? {}) as Record<string, unknown>;
      return `${a["name"] ?? ""} · ${a["commission_rate"] ?? ""}% · ${a["status"] === "active" ? "ativo" : "inativo"}`;
    }
    default:
      return "";
  }
}

function AuditPage() {
  return (
    <AdminShell adminOnly title="Auditoria" description="Últimos 300 registros. Nada aqui pode ser editado ou apagado.">
      {() => <AuditList />}
    </AdminShell>
  );
}

function AuditList() {
  const profiles = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles });
  const logs = useQuery({
    queryKey: queryKeys.audit,
    queryFn: async () => {
      const { data, error } = await supabase.from("admin_audit_logs").select("*").order("id", { ascending: false }).limit(300);
      if (error) throw error;
      return data;
    },
  });
  return (
    <Panel>
      {(logs.data ?? []).length === 0 ? (
        <EmptyState>{logs.isLoading ? "Carregando…" : "Nenhum registro ainda."}</EmptyState>
      ) : (
        <div className="-mx-5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Quando</TableHead>
                <TableHead>Quem</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead className="pr-5">Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.data?.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap pl-5">{formatDateTime(l.created_at)}</TableCell>
                  <TableCell>{l.actor_id ? profileName(profiles.data, l.actor_id) : "Sistema"}</TableCell>
                  <TableCell className="font-medium">{ACTION_LABEL[l.action] ?? l.action}</TableCell>
                  <TableCell className="pr-5 text-sm text-muted-foreground">{summarize(l.action, l.details)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Panel>
  );
}
