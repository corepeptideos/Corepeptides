import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, Panel } from "@/components/admin/admin-shell";
import { NativeSelect } from "@/components/admin/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getAllProducts } from "@/lib/catalog";
import { commissionForReceipt, pendingCommission, paymentStatusFor, saleTotal } from "@/lib/commission";
import { fetchActiveInfluencers, fetchProfiles, queryKeys } from "@/lib/admin-data";
import { errorMessage, formatBRL, formatPercent, todayISO } from "@/lib/format";
import type { StaffProfile } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/_authenticated/admin/nova-venda")({
  head: () => ({
    meta: [
      { title: "Nova venda — Core Peptides" },
      { name: "description", content: "Registro de vendas da equipe Core Peptides." },
      { property: "og:title", content: "Nova venda — Core Peptides" },
      { property: "og:description", content: "Registro de vendas da equipe Core Peptides." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: NewSalePage,
});

function NewSalePage() {
  return (
    <AdminShell title="Nova venda" description="Registre o pedido, os produtos e quanto o cliente já pagou.">
      {(profile) => <NewSaleForm profile={profile} />}
    </AdminShell>
  );
}

type Line = { key: number; productId: string; quantity: string; unitPrice: string };

const products = getAllProducts();
const productLabel = (id: string) => {
  const p = products.find((x) => x.id === id);
  return p ? `${p.name} ${p.amount}` : "";
};

function NewSaleForm({ profile }: { profile: StaffProfile }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = profile.role === "admin";

  const influencers = useQuery({ queryKey: queryKeys.influencers, queryFn: fetchActiveInfluencers });
  const sellers = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles, enabled: isAdmin });

  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [saleDate, setSaleDate] = useState(todayISO());
  const [influencerId, setInfluencerId] = useState("");
  const [sellerId, setSellerId] = useState(profile.id);
  const [received, setReceived] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: "1", unitPrice: "" }]);

  const sellerRate = isAdmin
    ? Number(sellers.data?.find((s) => s.id === sellerId)?.commission_rate ?? profile.commission_rate)
    : Number(profile.commission_rate);

  const total = useMemo(
    () => saleTotal(lines.map((l) => ({ quantity: Number(l.quantity) || 0, unitPrice: Number(l.unitPrice) || 0 }))),
    [lines],
  );
  const receivedNum = Number(received.replace(",", ".")) || 0;
  const status = paymentStatusFor(total, receivedNum);

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        if (patch.productId !== undefined) {
          const p = products.find((x) => x.id === patch.productId);
          next.unitPrice = p ? String(p.price) : "";
        }
        return next;
      }),
    );
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const items = lines
        .filter((l) => l.productId)
        .map((l) => ({
          product_id: l.productId,
          product_name: productLabel(l.productId),
          quantity: Number(l.quantity),
          unit_price: Number(String(l.unitPrice).replace(",", ".")),
        }));
      const { data, error } = await supabase.rpc("create_sale", {
        p_sale: {
          customer_name: customerName,
          customer_whatsapp: customerWhatsapp,
          sale_date: saleDate,
          influencer_id: influencerId || null,
          seller_id: isAdmin ? sellerId : null,
          received_amount: receivedNum,
          notes,
          items,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Venda registrada.");
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.mySummary });
      navigate({ to: "/admin/vendas" });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (customerName.trim().length < 2) return void toast.error("Informe o nome do cliente.");
    const valid = lines.filter((l) => l.productId);
    if (valid.length === 0) return void toast.error("Adicione pelo menos um produto.");
    if (valid.some((l) => !(Number(l.quantity) >= 1))) return void toast.error("Quantidade inválida.");
    if (valid.some((l) => !(Number(String(l.unitPrice).replace(",", ".")) >= 0) || l.unitPrice === ""))
      return void toast.error("Informe o preço de cada produto.");
    if (receivedNum < 0 || receivedNum > total) return void toast.error("O valor recebido deve ficar entre zero e o total.");
    mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <Panel title="Cliente">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="customer">Nome do cliente</Label>
              <Input id="customer" value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input id="whatsapp" inputMode="tel" placeholder="(37) 99999-0000" value={customerWhatsapp} onChange={(e) => setCustomerWhatsapp(e.target.value)} maxLength={30} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date">Data da venda</Label>
              <Input id="date" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="influencer">Indicação de influenciador</Label>
              <NativeSelect id="influencer" value={influencerId} onChange={(e) => setInfluencerId(e.target.value)}>
                <option value="">Sem indicação</option>
                {influencers.data?.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </NativeSelect>
            </div>
            {isAdmin && (
              <div className="space-y-1.5">
                <Label htmlFor="seller">Vendedor responsável</Label>
                <NativeSelect id="seller" value={sellerId} onChange={(e) => setSellerId(e.target.value)}>
                  {sellers.data?.filter((s) => s.status === "active").map((s) => (
                    <option key={s.id} value={s.id}>{s.full_name || s.email}</option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </div>
        </Panel>

        <Panel
          title="Produtos"
          actions={
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={() => setLines((prev) => [...prev, { key: Date.now(), productId: "", quantity: "1", unitPrice: "" }])}
            >
              <Plus /> Adicionar produto
            </Button>
          }
        >
          <div className="space-y-3">
            {lines.map((line) => {
              const subtotal = (Number(line.quantity) || 0) * (Number(String(line.unitPrice).replace(",", ".")) || 0);
              return (
                <div key={line.key} className="grid gap-2 rounded-xl border bg-surface p-3 sm:grid-cols-[1fr_5rem_7rem_6rem_auto] sm:items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Produto</Label>
                    <NativeSelect value={line.productId} onChange={(e) => updateLine(line.key, { productId: e.target.value })}>
                      <option value="">Selecione…</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} {p.amount} — {formatBRL(p.price)}</option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Qtd.</Label>
                    <Input type="number" min={1} max={1000} value={line.quantity} onChange={(e) => updateLine(line.key, { quantity: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Preço unit. (R$)</Label>
                    <Input inputMode="decimal" value={line.unitPrice} onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })} />
                  </div>
                  <div className="text-right text-sm font-semibold tabular-nums sm:pb-2">{formatBRL(subtotal)}</div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remover produto"
                    disabled={lines.length === 1}
                    onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Observações">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} rows={3} placeholder="Forma de pagamento, entrega, combinados…" />
        </Panel>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
        <div className="admin-stat" data-tone="ink">
          <p className="admin-stat-label">Total da venda</p>
          <p className="admin-stat-value">{formatBRL(total)}</p>
        </div>
        <Panel title="Pagamento">
          <div className="space-y-1.5">
            <Label htmlFor="received">Valor já recebido (R$)</Label>
            <div className="flex gap-2">
              <Input id="received" inputMode="decimal" placeholder="0,00" value={received} onChange={(e) => setReceived(e.target.value)} />
              <Button type="button" variant="outline" onClick={() => setReceived(String(total))}>Total</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Situação: <strong className="text-primary">{{ pending: "Pendente", partial: "Parcial", paid: "Pago", cancelled: "Cancelada" }[status]}</strong>
            </p>
          </div>
          <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Comissão ({formatPercent(sellerRate)})</dt><dd className="font-semibold tabular-nums">{formatBRL(commissionForReceipt(0, receivedNum, sellerRate))}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">A receber depois</dt><dd className="tabular-nums">{formatBRL(pendingCommission(total, receivedNum, sellerRate, status))}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">A comissão só é liberada sobre o valor efetivamente recebido.</p>
        </Panel>
        <Button type="submit" size="xl" variant="brand" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="animate-spin" />}
          Registrar venda
        </Button>
      </aside>
    </form>
  );
}
