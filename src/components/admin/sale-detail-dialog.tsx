import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { NativeSelect } from "@/components/admin/native-select";
import { PaymentBadge } from "@/components/admin/payment-badge";
import { SaleLinesEditor, linesTotal, newLine, parseMoney, productLabel, type SaleLine } from "@/components/admin/sale-lines-editor";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { fetchActiveInfluencers, fetchSaleDetail, profileName, queryKeys, type Profile, type Sale, type SaleItem, type SalePayment } from "@/lib/admin-data";
import { errorMessage, formatBRL, formatDate, formatDateTime, formatPercent, todayISO } from "@/lib/format";

type Mode = "view" | "payment" | "refund" | "cancel" | "edit" | "editPayment";
type Confirm = { kind: "sale" } | { kind: "payment"; id: string } | { kind: "reopen" } | null;

export function SaleDetailDialog({
  saleId,
  onClose,
  isAdmin,
  currentUserId,
  profiles,
}: {
  saleId: string | null;
  onClose: () => void;
  isAdmin: boolean;
  currentUserId: string;
  profiles: Profile[] | undefined;
}) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("view");
  const [editingPayment, setEditingPayment] = useState<SalePayment | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const detail = useQuery({
    queryKey: queryKeys.sale(saleId ?? ""),
    queryFn: () => fetchSaleDetail(saleId!),
    enabled: !!saleId,
  });

  const refreshLists = () => {
    queryClient.invalidateQueries({ queryKey: ["sales"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.mySummary });
    queryClient.invalidateQueries({ queryKey: ["seller-report"] });
    queryClient.invalidateQueries({ queryKey: ["influencer-report"] });
    queryClient.invalidateQueries({ queryKey: ["payouts"] });
  };
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.sale(saleId ?? "") });
    refreshLists();
    setMode("view");
  };

  const deleteSale = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("delete_sale", { p_sale_id: saleId! });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Venda excluída.");
      queryClient.removeQueries({ queryKey: queryKeys.sale(saleId ?? "") });
      setConfirm(null);
      refreshLists();
      setMode("view");
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const deletePayment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("delete_sale_payment", { p_payment_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lançamento excluído. As comissões foram recalculadas.");
      setConfirm(null);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const reopenSale = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("reopen_sale", { p_sale_id: saleId! });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Venda reaberta.");
      setConfirm(null);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const data = detail.data;
  const sale = data?.sale;
  const open = sale ? Math.max(Number(sale.total_amount) - Number(sale.received_amount), 0) : 0;
  const isOwner = sale?.seller_id === currentUserId;
  const cancelled = sale?.payment_status === "cancelled";
  const canManage = isOwner || isAdmin;
  const paidLocked = !!data?.entries.some((e) => e.payout_id);
  const canEditPayment = (p: SalePayment) => !cancelled && (isAdmin || (isOwner && p.kind === "payment"));

  return (
    <Dialog
      open={!!saleId}
      onOpenChange={(o) => {
        if (!o) {
          setMode("view");
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {!sale || !data ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-brand" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                Venda #{sale.code} <PaymentBadge status={sale.payment_status} />
              </DialogTitle>
              <DialogDescription>
                {formatDate(sale.sale_date)} · {sale.customer_name}
                {sale.customer_whatsapp ? ` · ${sale.customer_whatsapp}` : ""}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted-foreground">Total</p><p className="font-bold tabular-nums">{formatBRL(sale.total_amount)}</p></div>
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted-foreground">Recebido</p><p className="font-bold tabular-nums">{formatBRL(sale.received_amount)}</p></div>
              <div className="rounded-xl bg-surface p-3"><p className="text-xs text-muted-foreground">Em aberto</p><p className="font-bold tabular-nums">{formatBRL(cancelled ? 0 : open)}</p></div>
            </div>

            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div className="flex justify-between"><dt className="text-muted-foreground">Vendedor</dt><dd>{isAdmin ? profileName(profiles, sale.seller_id) : "Você"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Comissão vendedor</dt><dd>{formatPercent(sale.seller_rate)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Influenciador</dt><dd>{sale.influencer_name ?? "—"}</dd></div>
              {isAdmin && sale.influencer_id && (
                <div className="flex justify-between"><dt className="text-muted-foreground">Comissão influenciador</dt><dd>{formatPercent(sale.influencer_rate)}</dd></div>
              )}
            </dl>
            {sale.notes && <p className="rounded-xl border bg-surface p-3 text-sm">{sale.notes}</p>}
            {cancelled && (
              <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">
                Cancelada em {formatDateTime(sale.cancelled_at)} — {sale.cancel_reason}
              </p>
            )}

            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">Produtos</h3>
              <ul className="divide-y rounded-xl border text-sm">
                {data.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3 px-3 py-2">
                    <span>{i.quantity}× {i.product_name} <span className="text-muted-foreground">({formatBRL(i.unit_price)})</span></span>
                    <span className="font-semibold tabular-nums">{formatBRL(i.subtotal)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">Recebimentos</h3>
              {data.payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum recebimento registrado.</p>
              ) : (
                <ul className="divide-y rounded-xl border text-sm">
                  {data.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span>
                        {formatDate(p.paid_at)} · {p.kind === "refund" ? "Estorno" : "Recebimento"}
                        {p.note ? <span className="text-muted-foreground"> — {p.note}</span> : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        <span className={`font-semibold tabular-nums ${Number(p.amount) < 0 ? "text-destructive" : ""}`}>{formatBRL(p.amount)}</span>
                        {canEditPayment(p) && (
                          <>
                            <Button type="button" size="icon" variant="ghost" className="size-8" aria-label="Editar lançamento" onClick={() => { setEditingPayment(p); setMode("editPayment"); }}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" className="size-8 text-destructive" aria-label="Excluir lançamento" onClick={() => setConfirm({ kind: "payment", id: p.id })}>
                              <Trash2 className="size-4" />
                            </Button>
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {data.entries.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-primary">Comissões geradas</h3>
                <ul className="divide-y rounded-xl border text-sm">
                  {data.entries.map((e) => (
                    <li key={e.id} className="flex justify-between gap-3 px-3 py-2">
                      <span>
                        {e.beneficiary_type === "seller" ? "Vendedor" : `Influenciador (${sale.influencer_name ?? ""})`} · {formatPercent(e.rate)} de {formatBRL(e.base_amount)}
                        <span className="text-muted-foreground"> · {e.payout_id ? "paga" : "disponível"}</span>
                      </span>
                      <span className={`font-semibold tabular-nums ${Number(e.amount) < 0 ? "text-destructive" : ""}`}>{formatBRL(e.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {paidLocked && !cancelled && (
              <p className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-muted-foreground">
                Já existe comissão paga nesta venda. Para alterar produtos, valores ou recebimentos, o administrador precisa desfazer o pagamento da comissão na aba Comissões.
              </p>
            )}

            {mode === "view" && !cancelled && (
              <div className="flex flex-wrap gap-2 border-t pt-4">
                {canManage && open > 0 && (
                  <Button variant="brand" onClick={() => setMode("payment")}>Registrar recebimento</Button>
                )}
                {canManage && <Button variant="outline" onClick={() => setMode("edit")}><Pencil /> Editar venda</Button>}
                {isAdmin && Number(sale.received_amount) > 0 && (
                  <Button variant="outline" onClick={() => setMode("refund")}>Estornar valor</Button>
                )}
                {isAdmin && <Button variant="ghost" className="text-destructive" onClick={() => setMode("cancel")}>Cancelar venda</Button>}
                {canManage && <Button variant="ghost" className="text-destructive" onClick={() => setConfirm({ kind: "sale" })}><Trash2 /> Excluir venda</Button>}
              </div>
            )}
            {mode === "view" && cancelled && isAdmin && (
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => setConfirm({ kind: "reopen" })}>Reabrir venda</Button>
                <Button variant="ghost" className="text-destructive" onClick={() => setConfirm({ kind: "sale" })}><Trash2 /> Excluir venda</Button>
              </div>
            )}

            {mode === "payment" && <PaymentForm saleId={sale.id} max={open} onDone={refresh} onCancel={() => setMode("view")} />}
            {mode === "refund" && <RefundForm saleId={sale.id} max={Number(sale.received_amount)} onDone={refresh} onCancel={() => setMode("view")} />}
            {mode === "cancel" && <CancelForm saleId={sale.id} received={Number(sale.received_amount)} onDone={refresh} onCancel={() => setMode("view")} />}
            {mode === "edit" && (
              <EditSaleForm
                sale={sale}
                items={data.items}
                isAdmin={isAdmin}
                profiles={profiles}
                valuesLocked={paidLocked}
                onDone={refresh}
                onCancel={() => setMode("view")}
              />
            )}
            {mode === "editPayment" && editingPayment && (
              <EditPaymentForm
                payment={editingPayment}
                lockedAmount={paidLocked}
                onDone={refresh}
                onCancel={() => setMode("view")}
              />
            )}
          </>
        )}
      </DialogContent>

      <ConfirmDialog
        open={confirm?.kind === "sale"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Excluir a venda #${sale?.code ?? ""}?`}
        description={
          <p>
            Apaga a venda, os produtos, os recebimentos e as comissões geradas. Não dá para desfazer (fica só o registro na auditoria).
            Para manter o histórico, prefira <strong>Cancelar venda</strong>.
          </p>
        }
        confirmLabel="Excluir venda"
        pending={deleteSale.isPending}
        onConfirm={() => deleteSale.mutate()}
      />
      <ConfirmDialog
        open={confirm?.kind === "payment"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Excluir este lançamento?"
        description={<p>O valor sai do total recebido e as comissões da venda são recalculadas.</p>}
        confirmLabel="Excluir lançamento"
        pending={deletePayment.isPending}
        onConfirm={() => confirm?.kind === "payment" && deletePayment.mutate(confirm.id)}
      />
      <ConfirmDialog
        open={confirm?.kind === "reopen"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Reabrir esta venda?"
        description={<p>A venda volta a valer e a situação é recalculada pelos recebimentos. Estornos feitos no cancelamento continuam registrados.</p>}
        confirmLabel="Reabrir venda"
        pending={reopenSale.isPending}
        onConfirm={() => reopenSale.mutate()}
      />
    </Dialog>
  );
}

function FormFooter({ pending, onCancel, label }: { pending: boolean; onCancel: () => void; label: string }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" onClick={onCancel}>Voltar</Button>
      <Button type="submit" variant="brand" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {label}
      </Button>
    </div>
  );
}

function PaymentForm({ saleId, max, onDone, onCancel }: { saleId: string; max: number; onDone: () => void; onCancel: () => void }) {
  const [amount, setAmount] = useState(String(max));
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("add_sale_payment", { p_sale_id: saleId, p_amount: parseMoney(amount), p_paid_at: date, p_note: note });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Recebimento registrado."); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const v = parseMoney(amount);
    if (v <= 0 || v > max) return void toast.error(`Informe um valor entre R$ 0,01 e ${formatBRL(max)}.`);
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-surface p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label>Valor (R$)</Label><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="space-y-1"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div className="space-y-1"><Label>Observação</Label><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="PIX, cartão…" /></div>
      <FormFooter pending={m.isPending} onCancel={onCancel} label="Salvar recebimento" />
    </form>
  );
}

function RefundForm({ saleId, max, onDone, onCancel }: { saleId: string; max: number; onDone: () => void; onCancel: () => void }) {
  const [amount, setAmount] = useState(String(max));
  const [note, setNote] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("refund_sale_payment", { p_sale_id: saleId, p_amount: parseMoney(amount), p_note: note });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Estorno registrado. A comissão foi ajustada."); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const v = parseMoney(amount);
    if (v <= 0 || v > max) return void toast.error(`O estorno deve ficar entre R$ 0,01 e ${formatBRL(max)}.`);
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-surface p-4">
      <p className="text-sm text-muted-foreground">O estorno não apaga nada: cria um lançamento negativo e ajusta as comissões.</p>
      <div className="space-y-1"><Label>Valor do estorno (R$)</Label><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      <div className="space-y-1"><Label>Motivo</Label><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></div>
      <FormFooter pending={m.isPending} onCancel={onCancel} label="Confirmar estorno" />
    </form>
  );
}

function CancelForm({ saleId, received, onDone, onCancel }: { saleId: string; received: number; onDone: () => void; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  const [refund, setRefund] = useState(true);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_sale", { p_sale_id: saleId, p_reason: reason, p_refund: refund });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Venda cancelada."); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) return void toast.error("Informe o motivo do cancelamento.");
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-surface p-4">
      <div className="space-y-1"><Label>Motivo do cancelamento</Label><Textarea rows={2} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} /></div>
      {received > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={refund} onCheckedChange={(v) => setRefund(v === true)} />
          Estornar os {formatBRL(received)} recebidos (ajusta as comissões)
        </label>
      )}
      <FormFooter pending={m.isPending} onCancel={onCancel} label="Cancelar venda" />
    </form>
  );
}

function EditSaleForm({
  sale,
  items,
  isAdmin,
  profiles,
  valuesLocked,
  onDone,
  onCancel,
}: {
  sale: Sale;
  items: SaleItem[];
  isAdmin: boolean;
  profiles: Profile[] | undefined;
  valuesLocked: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const influencers = useQuery({ queryKey: queryKeys.influencers, queryFn: fetchActiveInfluencers });
  const [name, setName] = useState(sale.customer_name);
  const [whatsapp, setWhatsapp] = useState(sale.customer_whatsapp ?? "");
  const [date, setDate] = useState(sale.sale_date);
  const [notes, setNotes] = useState(sale.notes ?? "");
  const [influencerId, setInfluencerId] = useState(sale.influencer_id ?? "");
  const [sellerId, setSellerId] = useState(sale.seller_id);
  const [lines, setLines] = useState<SaleLine[]>(() =>
    items.length
      ? items.map((i) => ({ key: Math.random(), productId: i.product_id, productName: i.product_name, quantity: String(i.quantity), unitPrice: String(i.unit_price) }))
      : [newLine()],
  );
  const total = linesTotal(lines);
  const received = Number(sale.received_amount);

  const m = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        customer_name: name,
        customer_whatsapp: whatsapp,
        notes,
        sale_date: date,
      };
      if (!valuesLocked) {
        payload["influencer_id"] = influencerId || null;
        payload["items"] = lines
          .filter((l) => l.productId)
          .map((l) => ({
            product_id: l.productId,
            product_name: productLabel(l.productId, l.productName),
            quantity: Number(l.quantity),
            unit_price: parseMoney(l.unitPrice),
          }));
        if (isAdmin) payload["seller_id"] = sellerId;
      }
      const { error } = await supabase.rpc("update_sale", { p_sale_id: sale.id, p_sale: payload as Json });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Venda atualizada. Comissões recalculadas."); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return void toast.error("Informe o nome do cliente.");
    if (!valuesLocked) {
      const valid = lines.filter((l) => l.productId);
      if (valid.length === 0) return void toast.error("Adicione pelo menos um produto.");
      if (valid.some((l) => !(Number(l.quantity) >= 1))) return void toast.error("Quantidade inválida.");
      if (valid.some((l) => l.unitPrice === "" || !(parseMoney(l.unitPrice) >= 0))) return void toast.error("Informe o preço de cada produto.");
      if (total < received) return void toast.error(`O novo total é menor que o já recebido (${formatBRL(received)}). Ajuste os recebimentos antes.`);
    }
    m.mutate();
  }

  const currentInfluencerMissing = sale.influencer_id && !influencers.data?.some((i) => i.id === sale.influencer_id);

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-surface p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label>Cliente</Label><Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></div>
        <div className="space-y-1"><Label>WhatsApp</Label><Input value={whatsapp} maxLength={30} onChange={(e) => setWhatsapp(e.target.value)} /></div>
        <div className="space-y-1"><Label>Data da venda</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1">
          <Label>Influenciador</Label>
          <NativeSelect disabled={valuesLocked} value={influencerId} onChange={(e) => setInfluencerId(e.target.value)}>
            <option value="">Sem indicação</option>
            {currentInfluencerMissing && <option value={sale.influencer_id!}>{sale.influencer_name} (inativo)</option>}
            {influencers.data?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </NativeSelect>
        </div>
        {isAdmin && (
          <div className="space-y-1 sm:col-span-2">
            <Label>Vendedor responsável</Label>
            <NativeSelect disabled={valuesLocked} value={sellerId} onChange={(e) => setSellerId(e.target.value)}>
              {profiles?.filter((p) => p.status === "active" || p.id === sale.seller_id).map((p) => (
                <option key={p.id} value={p.id}>{p.full_name || p.email}</option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">Ao trocar o vendedor, vale o percentual atual dele; as comissões desta venda são recalculadas.</p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Produtos</Label>
          <span className="text-sm font-semibold tabular-nums">Total: {formatBRL(total)}</span>
        </div>
        <SaleLinesEditor lines={lines} onChange={setLines} disabled={valuesLocked} />
        {!valuesLocked && total < received && (
          <p className="text-xs text-destructive">O total não pode ficar abaixo do já recebido ({formatBRL(received)}).</p>
        )}
      </div>

      <div className="space-y-1"><Label>Observações</Label><Textarea rows={2} value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} /></div>
      <FormFooter pending={m.isPending} onCancel={onCancel} label="Salvar alterações" />
    </form>
  );
}

function EditPaymentForm({
  payment,
  lockedAmount,
  onDone,
  onCancel,
}: {
  payment: SalePayment;
  lockedAmount: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const isRefund = payment.kind === "refund";
  const [amount, setAmount] = useState(String(Math.abs(Number(payment.amount))));
  const [date, setDate] = useState(payment.paid_at);
  const [note, setNote] = useState(payment.note ?? "");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("update_sale_payment", {
        p_payment_id: payment.id,
        p_amount: parseMoney(amount),
        p_paid_at: date,
        p_note: note,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Lançamento atualizado. Comissões recalculadas."); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (parseMoney(amount) <= 0) return void toast.error("Informe um valor maior que zero.");
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-surface p-4">
      <p className="text-sm font-medium">{isRefund ? "Editar estorno" : "Editar recebimento"}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Valor (R$)</Label>
          <Input inputMode="decimal" value={amount} disabled={lockedAmount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="space-y-1"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      {lockedAmount && <p className="text-xs text-muted-foreground">O valor está travado porque há comissão paga nesta venda. Data e observação ainda podem ser alteradas.</p>}
      <div className="space-y-1"><Label>Observação</Label><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></div>
      <FormFooter pending={m.isPending} onCancel={onCancel} label="Salvar" />
    </form>
  );
}
