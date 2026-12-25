import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PackageCheck, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, EmptyState, Panel, StatCard } from "@/components/admin/admin-shell";
import { PaymentBadge } from "@/components/admin/payment-badge";
import { TrackingCodeField } from "@/components/admin/tracking-code-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBRL, formatDate, formatDateTime } from "@/lib/format";
import {
  confirmOrderPayment,
  deleteOrder,
  fetchPackingOrders,
  setOrderFulfillmentStatus,
  setOrderTrackingCode,
  type Order,
  type OrderItem,
} from "@/lib/orders";
import { FULFILLMENT_LABEL, FULFILLMENT_VARIANT, type FulfillmentStatus } from "@/lib/fulfillment";
import type { StaffProfile } from "@/hooks/use-staff-session";

/**
 * Pedidos do site: todos os pedidos feitos no checkout, com os dados
 * do cliente e o status do pagamento e da entrega.
 *
 * Regra de segurança: só pedidos com pagamento confirmado entram na
 * embalagem. Um pedido "Aguardando Pix" nunca é embalado nem enviado —
 * é por isso que o botão de confirmar pagamento fica aqui (e na
 * Embalagem): antes de marcar como pago, confira o pagamento no extrato.
 * Quando a Vizzo entrar, a confirmação passa a ser automática.
 */

export const Route = createFileRoute("/_authenticated/admin/pedidos")({
  head: () => ({
    meta: [{ title: "Pedidos do site — Core Peptides" }, { name: "robots", content: "noindex" }],
  }),
  component: OrdersPage,
});

type Tab = "todos" | "pendente" | "pago" | "concluido";

const TABS: { id: Tab; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "pendente", label: "Pendente" },
  { id: "pago", label: "Pago" },
  { id: "concluido", label: "Concluído" },
];

/** Pendente = aguardando Pix · Pago = pago, em embalagem · Concluído = enviado. */
function orderStatusOf(o: Order): "pendente" | "pago" | "concluido" {
  if (o.fulfillment_status === "enviado") return "concluido";
  if (o.payment_status === "pago") return "pago";
  return "pendente";
}

function OrdersPage() {
  return (
    <AdminShell
      adminOnly
      title="Pedidos do site"
      description="Pedidos feitos no checkout com Pix ou cartão, com os dados do cliente e o status do pagamento e da entrega."
    >
      {(profile) => <OrdersList profile={profile} />}
    </AdminShell>
  );
}

/** Nome de quem está logada, para registrar quem atualizou o pedido. */
function staffName(profile: StaffProfile): { id: string; name: string } {
  return { id: profile.id, name: profile.full_name ?? profile.email ?? "Equipe" };
}

function OrdersList({ profile }: { profile: StaffProfile }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("todos");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = useQuery({
    queryKey: ["packing-orders"],
    queryFn: () => fetchPackingOrders(),
  });

  const mark = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: FulfillmentStatus }) =>
      setOrderFulfillmentStatus(orderId, status, staffName(profile)),
    onMutate: ({ orderId }) => setBusyId(orderId),
    onSettled: () => {
      setBusyId(null);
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
    onError: () => toast.error("Não foi possível salvar. Tente novamente."),
  });

  const confirmPayment = useMutation({
    mutationFn: (orderId: string) => confirmOrderPayment(orderId, staffName(profile)),
    onMutate: (orderId) => setBusyId(orderId),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: () => toast.success("Pagamento confirmado. O pedido entrou na fila de embalagem."),
    onError: () => toast.error("Não foi possível confirmar o pagamento. Tente novamente."),
  });

  const removeOrder = useMutation({
    mutationFn: (orderId: string) => deleteOrder(orderId),
    onMutate: (orderId) => setBusyId(orderId),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: () => toast.success("Pedido excluído."),
    onError: () => toast.error("Não foi possível excluir o pedido. Tente novamente."),
  });

  const saveTracking = useMutation({
    mutationFn: ({ orderId, code }: { orderId: string; code: string }) =>
      setOrderTrackingCode(orderId, code, staffName(profile)),
    onMutate: ({ orderId }) => setBusyId(orderId),
    onSettled: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ["packing-orders"] });
    },
    onSuccess: () => toast.success("Código de rastreio salvo. O cliente já vê ele na consulta do pedido."),
    onError: () => toast.error("Não foi possível salvar o código. Tente novamente."),
  });

  const counts = useMemo(() => {
    const c = { pendente: 0, pago: 0, concluido: 0 };
    for (const o of orders.data ?? []) c[orderStatusOf(o)]++;
    return c;
  }, [orders.data]);

  const tabCounts: Record<Tab, number> = {
    todos: orders.data?.length ?? 0,
    pendente: counts.pendente,
    pago: counts.pago,
    concluido: counts.concluido,
  };

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders.data ?? []).filter((o) => {
      if (tab !== "todos" && orderStatusOf(o) !== tab) return false;
      if (!q) return true;
      return (
        o.code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_whatsapp.includes(q) ||
        (o.cidade ?? "").toLowerCase().includes(q)
      );
    });
  }, [orders.data, tab, search]);

  if (orders.isLoading) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Carregando pedidos…</p>;
  }
  if (orders.isError) {
    return <p className="py-8 text-center text-sm text-destructive">Não foi possível carregar os pedidos. Tente novamente.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard tone="gold" label="Pendente" value={String(counts.pendente)} hint="Aguardando confirmação do pagamento" />
        <StatCard label="Pago" value={String(counts.pago)} hint="Pagamento confirmado, em embalagem" />
        <StatCard label="Concluído" value={String(counts.concluido)} hint="Pedido enviado" />
      </div>

      <Panel
        actions={
          <div className="flex w-full flex-wrap gap-2">
            <Input
              className="w-full sm:w-64"
              placeholder="Buscar por nº do pedido, cliente ou cidade…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar por status">
              {TABS.map((t) => (
                <Button
                  key={t.id}
                  type="button"
                  size="sm"
                  variant={tab === t.id ? "brand" : "outline"}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                  {t.id !== "todos" ? ` (${tabCounts[t.id]})` : ""}
                </Button>
              ))}
            </div>
          </div>
        }
      >
        {list.length === 0 ? (
          <EmptyState>
            {tab === "todos"
              ? "Nenhum pedido do site ainda. Os pedidos feitos no checkout aparecem aqui."
              : `Nenhum pedido ${tab === "pendente" ? "pendente" : tab === "pago" ? "pago" : "concluído"} ainda.`}
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {list.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                expanded={expanded === order.id}
                onToggle={() => setExpanded(expanded === order.id ? null : order.id)}
                busy={busyId === order.id}
                onMark={(status) => mark.mutate({ orderId: order.id, status })}
                onConfirmPayment={() => confirmPayment.mutate(order.id)}
                onSaveTracking={(code) => saveTracking.mutate({ orderId: order.id, code })}
                onDelete={() => removeOrder.mutate(order.id)}
              />
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Antes de marcar um pedido como pago, confira o pagamento no extrato da conta — só pedidos pagos entram na
        embalagem. Pedidos pendentes não são embalados nem enviados. Quando a Vizzo entrar, o pagamento será
        confirmado automaticamente e o pedido cairá na embalagem sozinho.
      </p>
    </div>
  );
}

function OrderCard({
  order,
  expanded,
  onToggle,
  busy,
  onMark,
  onConfirmPayment,
  onSaveTracking,
  onDelete,
}: {
  order: Order;
  expanded: boolean;
  onToggle: () => void;
  busy: boolean;
  onMark: (status: FulfillmentStatus) => void;
  onConfirmPayment: () => void;
  onSaveTracking: (code: string) => void;
  onDelete: () => void;
}) {
  const status = (order.fulfillment_status ?? "a_embalar") as FulfillmentStatus;
  const items = (Array.isArray(order.items) ? (order.items as OrderItem[]) : []).map((i) => ({
    product_name: i.product_name,
    quantity: i.quantity,
    unit_price: Number(i.unit_price),
  }));
  const totalQty = items.reduce((sum, i) => sum + Number(i.quantity), 0);
  const awaitingPayment = order.payment_status !== "pago";
  const next = status === "a_embalar" ? "embalado" : status === "embalado" ? "enviado" : null;
  const statusTab = orderStatusOf(order);

  return (
    <li className="rounded-xl border bg-card">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-left"
        aria-expanded={expanded}
      >
        <span className="font-mono text-xs text-muted-foreground">#{order.code}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-primary">{order.customer_name}</span>
          <span className="block text-xs text-muted-foreground">
            {formatDate(order.created_at.slice(0, 10))} · {totalQty > 0 ? `${totalQty} un.` : "itens…"} · {formatBRL(order.total_amount)}
            {order.cidade ? ` · ${order.cidade}${order.estado ? `/${order.estado}` : ""}` : ""}
          </span>
        </span>
        <Badge variant={statusTab === "pendente" ? "muted" : statusTab === "pago" ? "info" : "success"}>
          {statusTab === "pendente" ? "Pendente" : statusTab === "pago" ? "Pago" : "Concluído"}
        </Badge>
        <PaymentBadge status={order.payment_status} method={order.payment_method} />
        <Badge variant={FULFILLMENT_VARIANT[status]}>{FULFILLMENT_LABEL[status]}</Badge>
        <span className="text-xs font-semibold text-brand">{expanded ? "Ocultar detalhes" : "Ver detalhes"}</span>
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
            {order.customer_whatsapp && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">WhatsApp:</dt><dd>{order.customer_whatsapp}</dd></div>
            )}
            {order.endereco && (
              <div className="flex gap-2">
                <dt className="font-semibold text-primary">Entrega:</dt>
                <dd>
                  {order.endereco}
                  {order.cidade ? ` — ${order.cidade}${order.estado ? `/${order.estado}` : ""}` : ""}
                  {order.cep ? ` · CEP ${order.cep}` : ""}
                </dd>
              </div>
            )}
            {order.packed_at && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Embalado em:</dt><dd>{formatDateTime(order.packed_at)}{order.updated_by_name ? ` por ${order.updated_by_name}` : ""}</dd></div>
            )}
            {order.shipped_at && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Enviado em:</dt><dd>{formatDateTime(order.shipped_at)}{order.updated_by_name ? ` por ${order.updated_by_name}` : ""}</dd></div>
            )}
            {order.updated_at && !order.packed_at && !order.shipped_at && (
              <div className="flex gap-2"><dt className="font-semibold text-primary">Última atualização:</dt><dd>{formatDateTime(order.updated_at)}{order.updated_by_name ? ` por ${order.updated_by_name}` : ""}</dd></div>
            )}
          </dl>

          {!awaitingPayment && (
            <div className="mt-4">
              <TrackingCodeField code={order.tracking_code ?? null} busy={busy} onSave={onSaveTracking} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {awaitingPayment && (
              <Button type="button" variant="brand" size="sm" disabled={busy} onClick={onConfirmPayment}>
                Confirmar pagamento (Pix recebido)
              </Button>
            )}
            {!awaitingPayment && next && (
              <Button type="button" variant="brand" size="sm" disabled={busy} onClick={() => onMark(next)}>
                {next === "embalado" ? <PackageCheck /> : <Send />}
                {next === "embalado" ? "Marcar como embalado" : "Marcar como enviado"}
              </Button>
            )}
            {!awaitingPayment && status !== "a_embalar" && (
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => onMark("a_embalar")}>
                Voltar para a embalar
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Tem certeza? Essa ação não pode ser desfeita.")) onDelete();
              }}
            >
              <Trash2 /> Excluir
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
