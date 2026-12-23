import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Loader2, Pencil, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, EmptyState, Panel, StatCard } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfiles, profileName, queryKeys, type CommissionPayout } from "@/lib/admin-data";
import { errorMessage, formatBRL, formatDate, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/comissoes")({
  head: () => ({
    meta: [
      { title: "Comissões — Core Peptides" },
      { name: "description", content: "Saldos e pagamentos de comissões." },
      { property: "og:title", content: "Comissões — Core Peptides" },
      { property: "og:description", content: "Saldos e pagamentos de comissões." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CommissionsPage,
});

type Beneficiary = { type: "seller" | "influencer"; id: string; name: string; available: number };

function CommissionsPage() {
  return (
    <AdminShell adminOnly title="Comissões" description="O pagamento quita todo o saldo disponível do beneficiário e fica registrado no histórico.">
      {() => <Commissions />}
    </AdminShell>
  );
}

function Commissions() {
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState<Beneficiary | null>(null);
  const [editingPayout, setEditingPayout] = useState<CommissionPayout | null>(null);
  const [undoing, setUndoing] = useState<(CommissionPayout & { label: string }) | null>(null);
  const undo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("delete_commission_payout", { p_payout_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pagamento desfeito. O valor voltou para o saldo disponível.");
      queryClient.invalidateQueries({ queryKey: ["seller-report"] });
      queryClient.invalidateQueries({ queryKey: ["influencer-report"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.payouts });
      queryClient.invalidateQueries({ queryKey: queryKeys.mySummary });
      queryClient.invalidateQueries({ queryKey: ["sale"] });
      setUndoing(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const sellers = useQuery({
    queryKey: queryKeys.sellerReport(null, null),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_seller_report", {});
      if (error) throw error;
      return data;
    },
  });
  const influencers = useQuery({
    queryKey: queryKeys.influencerReport(null, null),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_influencer_report", {});
      if (error) throw error;
      return data;
    },
  });
  const profiles = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles });
  const payouts = useQuery({
    queryKey: queryKeys.payouts,
    queryFn: async () => {
      const { data, error } = await supabase.from("commission_payouts").select("*, influencers(name)").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });

  const s = (sellers.data ?? []).filter((r) => r.role !== "admin");
  const inf = influencers.data ?? [];
  const toPay = [...s, ...inf].reduce((a, r) => a + Number(r.commission_available), 0);
  const paid = [...s, ...inf].reduce((a, r) => a + Number(r.commission_paid), 0);
  const pending = [...s, ...inf].reduce((a, r) => a + Number(r.commission_pending), 0);

  const balanceRow = (b: Beneficiary, accumulated: number, paidValue: number, pendingValue: number) => (
    <TableRow key={b.id}>
      <TableCell className="pl-5 font-medium">{b.name}</TableCell>
      <TableCell className="text-right tabular-nums">{formatBRL(accumulated)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatBRL(paidValue)}</TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">{formatBRL(pendingValue)}</TableCell>
      <TableCell className={`text-right font-bold tabular-nums ${b.available < 0 ? "text-destructive" : ""}`}>{formatBRL(b.available)}</TableCell>
      <TableCell className="pr-5 text-right">
        <Button size="sm" variant="brand" disabled={b.available <= 0} onClick={() => setPaying(b)}>Registrar pagamento</Button>
      </TableCell>
    </TableRow>
  );

  const head = (
    <TableHeader>
      <TableRow>
        <TableHead className="pl-5">Beneficiário</TableHead>
        <TableHead className="text-right">Acumulada</TableHead>
        <TableHead className="text-right">Paga</TableHead>
        <TableHead className="text-right">Pendente</TableHead>
        <TableHead className="text-right">Disponível</TableHead>
        <TableHead className="pr-5" />
      </TableRow>
    </TableHeader>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard tone="gold" label="A pagar agora" value={formatBRL(toPay)} />
        <StatCard tone="ink" label="Total já pago" value={formatBRL(paid)} />
        <StatCard label="Pendente (aguardando cliente)" value={formatBRL(pending)} />
      </div>

      <Tabs defaultValue="sellers">
        <TabsList>
          <TabsTrigger value="sellers">Funcionários</TabsTrigger>
          <TabsTrigger value="influencers">Influenciadores</TabsTrigger>
        </TabsList>
        <TabsContent value="sellers">
          <Panel>
            {s.length === 0 ? <EmptyState>Sem funcionários.</EmptyState> : (
              <div className="-mx-5 overflow-x-auto"><Table>{head}<TableBody>
                {s.map((r) => balanceRow({ type: "seller", id: r.seller_id, name: r.full_name || r.email || "—", available: Number(r.commission_available) }, Number(r.commission_accumulated), Number(r.commission_paid), Number(r.commission_pending)))}
              </TableBody></Table></div>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="influencers">
          <Panel>
            {inf.length === 0 ? <EmptyState>Sem influenciadores.</EmptyState> : (
              <div className="-mx-5 overflow-x-auto"><Table>{head}<TableBody>
                {inf.map((r) => balanceRow({ type: "influencer", id: r.influencer_id, name: r.name, available: Number(r.commission_available) }, Number(r.commission_accumulated), Number(r.commission_paid), Number(r.commission_pending)))}
              </TableBody></Table></div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <Panel title="Histórico de pagamentos">
        {(payouts.data ?? []).length === 0 ? <EmptyState>Nenhum pagamento registrado.</EmptyState> : (
          <div className="-mx-5 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Data</TableHead>
                  <TableHead>Beneficiário</TableHead>
                  <TableHead>Forma</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead>Registrado por</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="pr-5" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.data?.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5">{formatDate(p.paid_at)}</TableCell>
                    <TableCell>{p.beneficiary_type === "seller" ? profileName(profiles.data, p.seller_id) : `${p.influencers?.name ?? "—"} (influenciador)`}</TableCell>
                    <TableCell>{p.method ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{p.note ?? "—"}</TableCell>
                    <TableCell>{profileName(profiles.data, p.recorded_by)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatBRL(p.amount)}</TableCell>
                    <TableCell className="whitespace-nowrap pr-5 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setEditingPayout(p)}><Pencil /> Editar</Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => setUndoing({ ...p, label: p.beneficiary_type === "seller" ? profileName(profiles.data, p.seller_id) : (p.influencers?.name ?? "influenciador") })}
                      >
                        <Undo2 /> Desfazer
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <Dialog open={!!editingPayout} onOpenChange={(o) => !o && setEditingPayout(null)}>
        <DialogContent>{editingPayout && <EditPayoutForm key={editingPayout.id} payout={editingPayout} onClose={() => setEditingPayout(null)} />}</DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!undoing}
        onOpenChange={(o) => !o && setUndoing(null)}
        title="Desfazer este pagamento?"
        description={
          <p>
            O pagamento de {undoing ? formatBRL(undoing.amount) : ""} para {undoing?.label} é removido do histórico e o valor volta a aparecer como
            saldo disponível. Use isto para corrigir um registro errado.
          </p>
        }
        confirmLabel="Desfazer pagamento"
        pending={undo.isPending}
        onConfirm={() => undoing && undo.mutate(undoing.id)}
      />
      <Dialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)}>
        <DialogContent>{paying && <PayoutForm beneficiary={paying} onClose={() => setPaying(null)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

function EditPayoutForm({ payout, onClose }: { payout: CommissionPayout; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(payout.paid_at);
  const [method, setMethod] = useState(payout.method ?? "");
  const [note, setNote] = useState(payout.note ?? "");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("update_commission_payout", {
        p_payout_id: payout.id,
        p_paid_at: date,
        p_method: method,
        p_note: note,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pagamento atualizado.");
      queryClient.invalidateQueries({ queryKey: queryKeys.payouts });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Editar pagamento</DialogTitle>
        <DialogDescription>
          Valor de {formatBRL(payout.amount)}. O valor não muda; para corrigi-lo, desfaça o pagamento e registre de novo.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Forma</Label><Input value={method} maxLength={60} onChange={(e) => setMethod(e.target.value)} /></div>
      </div>
      <div className="space-y-1.5"><Label>Observação</Label><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="brand" disabled={m.isPending}>{m.isPending && <Loader2 className="animate-spin" />}Salvar</Button>
      </div>
    </form>
  );
}

function PayoutForm({ beneficiary, onClose }: { beneficiary: Beneficiary; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState("PIX");
  const [note, setNote] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_commission_payout", {
        p_type: beneficiary.type,
        p_beneficiary: beneficiary.id,
        p_paid_at: date,
        p_method: method,
        p_note: note,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pagamento registrado.");
      queryClient.invalidateQueries({ queryKey: ["seller-report"] });
      queryClient.invalidateQueries({ queryKey: ["influencer-report"] });
      queryClient.invalidateQueries({ queryKey: ["payouts"] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Registrar pagamento</DialogTitle>
        <DialogDescription>
          {beneficiary.name} — {formatBRL(beneficiary.available)} disponível. O valor pago será o saldo disponível no momento do registro.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Forma</Label><Input value={method} maxLength={60} onChange={(e) => setMethod(e.target.value)} /></div>
      </div>
      <div className="space-y-1.5"><Label>Observação</Label><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="brand" disabled={m.isPending}>{m.isPending && <Loader2 className="animate-spin" />}Confirmar pagamento</Button>
      </div>
    </form>
  );
}
