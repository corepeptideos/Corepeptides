import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { PackageCheck, Send, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, EmptyState, Panel, StatCard } from "@/components/admin/admin-shell";
import { PaymentBadge } from "@/components/admin/payment-badge";
import { TrackingCodeField } from "@/components/admin/tracking-code-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchPackingSales, queryKeys } from "@/lib/admin-data";
import { formatBRL, formatDate, formatDateTime } from "@/lib/format";
import {
  confirmOrderPayment,
  fetchPackingOrders,
  setOrderFulfillmentStatus,
  setOrderTrackingCode,
  type OrderItem,
} from "@/lib/orders";
import {
  FULFILLMENT_LABEL,
  FULFILLMENT_VARIANT,
  fetchFulfillmentMap,
  fetchPackingItems,
  fulfillmentStatusOf,
  nextFulfillmentStatus,
  setFulfillmentStatus,
  type FulfillmentStatus,
} from "@/lib/fulfillment";
import type { StaffProfile } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/_authenticated/admin/embalagem")({
  head: () => ({
    meta: [
      { title: "Embalagem — Core Peptides" },
      { name: "description", content: "Pedidos a embalar, embalados e enviados." },
      { property: "og:title", content: "Embalagem — Core Peptides" },
      { property: "og:description", content: "Pedidos a embalar, embalados e enviados." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PackingPage,
});

type Tab = "a_embalar" | "embalado" | "enviado" | "todos";

/** Um pedido na lista de embalagem: venda do admin ou pedido do site. */
type PackingRow = {
  kind: "sale" | "order";
  id: string;
  code: string | number;
  customer_name: string;
  customer_whatsapp: string | null;
  date: string;
  total_amount: number;
  payment_status: string;
  payment_method: string | null;
  status: FulfillmentStatus;
  packed_at: string | null;
  shipped_at: string | null;
  tracking_code: string | null;
  updated_by_name: string | null;
  updated_at: string | null;
  items: { product_name: string; quantity: number; unit_price: number }[];
  notes: string | null;
  cep: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
};

const TABS: { id: Tab; label: string }[] = [
  { id: "a_embalar", label: "A embalar" },
  { id: "embalado", label: "Embalados" },
  { id: "enviado", label: "Enviados" },
  { id: "todos", label: "Todos" },
];

function PackingPage() {
  return (
    <AdminShell
      adminOnly
      title="Embalagem"
      description="Pedidos a embalar, embalados e enviados. Marque cada pedido quando ele sair da bancada."
    >
      {(profile) => <PackingList profile={profile} />}
    </AdminShell>
  );
}

function PackingList({ profile }: { profile: StaffProfile }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("a_embalar");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sales = useQuery({
    queryKey: queryKeys.sales({ packing: true }),
    // Lista própria da embalagem (RPC): a leitura direta de vendas só
    // mostra as próprias vendas de cada vendedor, e a embalagem
    // precisa ver os pedidos de todo mundo.
    queryFn: () => fetchPackingSales(),
  });
  const orders = useQuery({
    queryKey: ["packing-orders"],
    queryFn: () => fetchPackingOrders(),
  });
  const fulfillment = useQuery({
    queryKey: ["fulfillment"],
    queryFn: fetchFulfillmentMap,
  });
  const saleIds = useMemo(
    () => (sales.data ?? []).map((s) => s.id),
    [sales.data],
  );
  const items = useQuery({
    queryKey: ["sale-items", saleIds.join(",")],
    queryFn: () => fetchPackingItems(saleIds),
    enabled: saleIds.length > 0,
  });

  // Vendas do admin + pedidos do site numa só lista. Pedidos do site
  // com pagamento ainda não confirmado NÃO entram no fluxo de
  // embalagem — aparecem só na aba "Todos", com o botão de confirmar
  // o pagamento (manual por enquanto; a Vizzo vai confirmar sozinho).
  const rows = useMemo<PackingRow[]>(() => {
    const saleRows: PackingRow[] = (sales.data ?? []).map((s) => {
      const f = fulfillment.data?.map.get(s.id);
      return {
        kind: "sale",
        id: s.id,
        code: s.code,
        customer_name: s.customer_name,
        customer_whatsapp: s.customer_whatsapp,
        date: s.sale_date,
        total_amount: Number(s.total_amount),
        payment_status: s.payment_status,
        payment_method: null,
        status: fulfillmentStatusOf(f),
        packed_at: f?.packed_at ?? null,
        shipped_at: f?.shipped_at ?? null,
        tracking_code: null,
        updated_by_name: null,
        updated_at: null,
        items: items.data?.get(s.id) ?? [],
        notes: s.notes,
        cep: null,
        endereco: null,
        cidade: null,
        estado: null,
      };
    });
    const orderRows: PackingRow[] = (orders.data ?? []).map((o) => ({
      kind: "order",
      id: o.id,
      code: o.code,
      customer_name: o.customer_name,
      customer_whatsapp: o.customer_whatsapp,
      date: o.created_at.slice(0, 10),
      total_amount: Number(o.total_amount),
      payment_status: o.payment_status,
      payment_method: o.payment_method ?? null,
      status: (o.fulfillment_status ?? "a_embalar") as FulfillmentStatus,
      packed_at: o.packed_at,
      shipped_at: o.shipped_at,
      tracking_code: o.tracking_code ?? null,
      updated_by_name: o.updated_by_name ?? null,
      updated_at: o.updated_at ?? null,
      items: (Array.isArray(o.items) ? (o.items as OrderItem[]) : []).map((i) => ({
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: Number(i.unit_price),
      })),
      notes: null,
      cep: o.cep,
      endereco: o.endereco,
      cidade: o.cidade,
      estado: o.estado,
    }));
    return [...saleRows, ...orderRows].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [sales.data, orders.data, fulfillment.data, items.data]);

  const mark = useMutation({
    mutationFn: ({ row, status }: { row: PackingRow; status: FulfillmentStatus }) =>
      row.kind === "sale"
        ? setFulfillmentStatus(row.id, status, profile.id)
        : setOrderFulfillmentStatus(row.id, status, {
            id: profile.id,
            name: profile.full_name ?? profile.email ?? "Equipe",
          }),
    onMutate: ({ row }) => setBusyId(row.id),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["fulfillment"] });
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: (_data, { status }) => {
      toast.success(
        status === "embalado"
          ? "Pedido marcado como embalado."
          : status === "enviado"
            ? "Pedido marcado como enviado."
            : "Pedido voltou para a embalar.",
      );
    },
    onError: (_e, { row }) => {
      toast.error(
        row.kind === "sale"
          ? "Não foi possível salvar. A tabela de embalagem ainda não foi criada no banco — peça ao administrador para rodar a migração supabase/migrations/20261222_sale_fulfillment.sql."
          : "Não foi possível salvar. Tente novamente.",
      );
    },
  });

  const confirmPayment = useMutation({
    mutationFn: (row: PackingRow) =>
      confirmOrderPayment(row.id, {
        id: profile.id,
        name: profile.full_name ?? profile.email ?? "Equipe",
      }),
    onMutate: (row) => setBusyId(row.id),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: () => toast.success("Pagamento confirmado. O pedido entrou na fila de embalagem."),
    onError: () => toast.error("Não foi possível confirmar o pagamento. Tente novamente."),
  });

  const saveTracking = useMutation({
    mutationFn: ({ row, code }: { row: PackingRow; code: string }) =>
      setOrderTrackingCode(row.id, code, {
        id: profile.id,
        name: profile.full_name ?? profile.email ?? "Equipe",
      }),
    onMutate: ({ row }) => setBusyId(row.id),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: () => toast.success("Código de rastreio salvo. O cliente já vê ele na consulta do pedido."),
    onError: () => toast.error("Não foi possível salvar o código. Tente novamente."),
  });

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (r.kind === "sale" && r.payment_status === "cancelled" && tab !== "todos") return false;
      // Pedido do site sem pagamento confirmado: só aparece na aba Todos.
      if (r.kind === "order" && r.payment_status !== "pago" && tab !== "todos") return false;
      if (tab !== "todos" && r.status !== tab) return false;
      if (!q) return true;
      return String(r.code).toLowerCase().includes(q) || r.customer_name.toLowerCase().includes(q);
    });
  }, [rows, tab, search]);

  const counts = useMemo(() => {
    const c = { a_embalar: 0, embalado: 0, enviado: 0 };
    for (const r of rows) {
      if (r.kind === "sale" && r.payment_status === "cancelled") continue;
      if (r.kind === "order" && r.payment_status !== "pago") continue;
      c[r.status]++;
    }
    return c;
  }, [rows]);

  if (sales.isLoading || orders.isLoading || fulfillment.isLoading) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Carregando pedidos…</p>;
  }
  if (sales.isError || orders.isError) {
    return <p className="py-8 text-center text-sm text-destructive">Não foi possível carregar os pedidos. Tente novamente.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard tone="gold" label="A embalar" value={String(counts.a_embalar)} hint="Pedidos aguardando embalagem" />
        <StatCard label="Embalados" value={String(counts.embalado)} hint="Prontos para envio" />
        <StatCard label="Enviados" value={String(counts.enviado)} hint="Já despachados" />
      </div>

      {fulfillment.data?.tableMissing && (
        <Panel title="Atenção — status de embalagem ainda não salvo">
          <p className="text-sm leading-relaxed text-muted-foreground">
            A tabela <code>sale_fulfillment</code> ainda não existe no banco, então os
            pedidos aparecem todos como “A embalar” e as marcações não serão salvas.
            Peça ao administrador para rodar a migração{" "}
            <code>supabase/migrations/20261222_sale_fulfillment.sql</code> no editor SQL
            do Supabase. A lista abaixo continua funcionando para consulta.
          </p>
        </Panel>
      )}

      <Panel
        actions={
          <div className="flex w-full flex-wrap gap-2">
            <Input
              className="w-full sm:w-64"
              placeholder="Buscar por nº do pedido ou cliente…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar por embalagem">
              {TABS.map((t) => (
                <Button
                  key={t.id}
                  type="button"
                  size="sm"
                  variant={tab === t.id ? "brand" : "outline"}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                  {t.id !== "todos" ? ` (${counts[t.id]})` : ""}
                </Button>
              ))}
            </div>
          </div>
        }
      >
        {list.length === 0 ? (
          <EmptyState>
            {tab === "a_embalar"
              ? "Nenhum pedido aguardando embalagem."
              : tab === "todos"
                ? "Nenhum pedido encontrado."
                : `Nenhum pedido ${tab === "embalado" ? "embalado" : "enviado"} ainda.`}
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {list.map((row) => (
              <PackingCard
                key={`${row.kind}-${row.id}`}
                row={row}
                expanded={expanded === row.id}
                onToggle={() => setExpanded(expanded === row.id ? null : row.id)}
                busy={busyId === row.id}
                onMark={(status) => mark.mutate({ row, status })}
                onConfirmPayment={() => confirmPayment.mutate(row)}
                onSaveTracking={(code) => saveTracking.mutate({ row, code })}
              />
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Os pedidos mostrados aqui são as vendas registradas no admin (pelo WhatsApp ou presencial) e os pedidos
        feitos no site com Pix. Pedidos do site só entram na fila de embalagem depois que o pagamento é confirmado
        — por enquanto você confirma aqui mesmo, na aba Todos; quando a Vizzo entrar, a confirmação será automática.
        As vendas do admin não trazem endereço de entrega: confirme o endereço com o cliente pelo WhatsApp antes de
        despachar. Os pedidos do site já trazem o endereço preenchido pelo cliente.
      </p>
    </div>
  );
}

function PackingCard({
  row,
  expanded,
  onToggle,
  busy,
  onMark,
  onConfirmPayment,
  onSaveTracking,
}: {
  row: PackingRow;
  expanded: boolean;
  onToggle: () => void;
  busy: boolean;
  onMark: (status: FulfillmentStatus) => void;
  onConfirmPayment: () => void;
  onSaveTracking: (code: string) => void;
}) {
  const { status, packed_at: packedAt, shipped_at: shippedAt, items } = {
    status: row.status,
    packed_at: row.packed_at,
    shipped_at: row.shipped_at,
    items: row.items,
  };
  const next = nextFulfillmentStatus(status);
  const totalQty = items.reduce((sum, i) => sum + Number(i.quantity), 0);
  const awaitingPayment = row.kind === "order" && row.payment_status !== "pago";
  return (
    <li className="rounded-xl border bg-card">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-left"
        aria-expanded={expanded}
      >
        <span className="font-mono text-xs text-muted-foreground">#{row.code}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-primary">{row.customer_name}</span>
          <span className="block text-xs text-muted-foreground">
            {formatDate(row.date)} · {totalQty > 0 ? `${totalQty} un.` : "itens…"} · {formatBRL(row.total_amount)}
          </span>
        </span>
        {row.kind === "order" && <Badge variant="info">Pedido do site</Badge>}
        <PaymentBadge status={row.payment_status} method={row.payment_method} />
        <Badge variant={FULFILLMENT_VARIANT[status]}>{FULFILLMENT_LABEL[status]}</Badge>
        <span className="text-xs font-semibold text-brand">{expanded ? "Ocultar itens" : "Ver itens"}</span>
      </button>

      {expanded && (
        <div className="border-t px-4 py-3">
          {items.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">Sem itens registrados neste pedido.</p>
          ) : (
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <strong>{item.quantity}×</strong> {item.product_name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">{formatBRL(item.unit_price)} un.</span>
                </li>
              ))}
            </ul>
          )}
          <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
            {row.customer_whatsapp && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">WhatsApp:</dt><dd>{row.customer_whatsapp}</dd></div>
            )}
            {row.endereco && (
              <div className="flex gap-2">
                <dt className="font-semibold text-primary">Entrega:</dt>
                <dd>
                  {row.endereco}
                  {row.cidade ? ` — ${row.cidade}${row.estado ? `/${row.estado}` : ""}` : ""}
                  {row.cep ? ` · CEP ${row.cep}` : ""}
                </dd>
              </div>
            )}
            {row.notes && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Obs.:</dt><dd>{row.notes}</dd></div>
            )}
            {packedAt && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Embalado em:</dt><dd>{formatDateTime(packedAt)}{row.updated_by_name ? ` por ${row.updated_by_name}` : ""}</dd></div>
            )}
            {shippedAt && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Enviado em:</dt><dd>{formatDateTime(shippedAt)}{row.updated_by_name ? ` por ${row.updated_by_name}` : ""}</dd></div>
            )}
            {row.updated_at && !packedAt && !shippedAt && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Última atualização:</dt><dd>{formatDateTime(row.updated_at)}{row.updated_by_name ? ` por ${row.updated_by_name}` : ""}</dd></div>
            )}
          </dl>

          {row.kind === "order" && !awaitingPayment && (
            <div className="mt-4">
              <TrackingCodeField code={row.tracking_code} busy={busy} onSave={onSaveTracking} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {awaitingPayment && (
              <Button type="button" variant="brand" size="sm" disabled={busy} onClick={onConfirmPayment}>
                Confirmar pagamento (Pix recebido)
              </Button>
            )}
            {!awaitingPayment && next && (
              <Button
                type="button"
                variant="brand"
                size="sm"
                disabled={busy}
                onClick={() => onMark(next)}
              >
                {next === "embalado" ? <PackageCheck /> : <Send />}
                {next === "embalado" ? "Marcar como embalado" : "Marcar como enviado"}
              </Button>
            )}
            {!awaitingPayment && status !== "a_embalar" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => onMark("a_embalar")}
              >
                <Undo2 /> Voltar para a embalar
              </Button>
            )}
            {row.kind === "sale" && row.payment_status === "cancelled" && (
              <Badge variant="danger">Venda cancelada — não embalar</Badge>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
