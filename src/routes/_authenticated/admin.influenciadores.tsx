import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, EmptyState, Panel } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { InfluencerReportTable } from "@/components/admin/influencer-report-table";
import { PeriodSelect, periodRange, rangeArgs, type Period } from "@/components/admin/period-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { queryKeys, type Influencer } from "@/lib/admin-data";
import { errorMessage } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/influenciadores")({
  head: () => ({
    meta: [
      { title: "Influenciadores — Core Peptides" },
      { name: "description", content: "Cadastro e relatório de influenciadores parceiros." },
      { property: "og:title", content: "Influenciadores — Core Peptides" },
      { property: "og:description", content: "Cadastro e relatório de influenciadores parceiros." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: InfluencersPage,
});

function InfluencersPage() {
  const [period, setPeriod] = useState<Period>("all");
  const [editing, setEditing] = useState<Influencer | "new" | null>(null);
  return (
    <AdminShell
      adminOnly
      title="Influenciadores"
      description="Clique num influenciador para editar. A comissão é calculada sobre o valor recebido das vendas indicadas."
      actions={
        <div className="flex gap-2">
          <PeriodSelect value={period} onChange={setPeriod} />
          <Button variant="brand" onClick={() => setEditing("new")}><Plus /> Novo influenciador</Button>
        </div>
      }
    >
      {() => <InfluencerList period={period} editing={editing} setEditing={setEditing} />}
    </AdminShell>
  );
}

function InfluencerList({
  period,
  editing,
  setEditing,
}: {
  period: Period;
  editing: Influencer | "new" | null;
  setEditing: (v: Influencer | "new" | null) => void;
}) {
  const { from, to } = periodRange(period);
  const report = useQuery({
    queryKey: queryKeys.influencerReport(from, to),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_influencer_report", rangeArgs(from, to));
      if (error) throw error;
      return data;
    },
  });

  async function openEdit(id: string) {
    const { data, error } = await supabase.from("influencers").select("*").eq("id", id).single();
    if (error) return void toast.error(errorMessage(error));
    setEditing(data);
  }

  return (
    <>
      <Panel>
        {report.isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Carregando…</p>
        ) : (report.data ?? []).length === 0 ? (
          <EmptyState>Nenhum influenciador cadastrado ainda.</EmptyState>
        ) : (
          <InfluencerReportTable rows={report.data ?? []} onEdit={openEdit} />
        )}
      </Panel>
      <InfluencerDialog value={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function InfluencerDialog({ value, onClose }: { value: Influencer | "new" | null; onClose: () => void }) {
  return (
    <Dialog open={value !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {value !== null && <InfluencerForm key={value === "new" ? "new" : value.id} value={value} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function InfluencerForm({ value, onClose }: { value: Influencer | "new"; onClose: () => void }) {
  const queryClient = useQueryClient();
  const initial = value === "new" ? null : value;
  const [name, setName] = useState(initial?.name ?? "");
  const [instagram, setInstagram] = useState(initial?.instagram ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? "");
  const [rate, setRate] = useState(String(initial?.commission_rate ?? 10));
  const [active, setActive] = useState((initial?.status ?? "active") === "active");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("delete_influencer", { p_influencer_id: initial!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Influenciador excluído.");
      queryClient.invalidateQueries({ queryKey: ["influencer-report"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.influencers });
      onClose();
    },
    onError: (e) => {
      setConfirmDelete(false);
      toast.error(errorMessage(e));
    },
  });

  const m = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        instagram: instagram.trim() || null,
        whatsapp: whatsapp.trim() || null,
        commission_rate: Number(rate.replace(",", ".")),
        status: active ? "active" : "inactive",
      };
      const { error } = initial
        ? await supabase.from("influencers").update(payload).eq("id", initial.id)
        : await supabase.from("influencers").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(initial ? "Influenciador atualizado." : "Influenciador cadastrado.");
      queryClient.invalidateQueries({ queryKey: ["influencer-report"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.influencers });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = Number(rate.replace(",", "."));
    if (name.trim().length < 2) return void toast.error("Informe o nome.");
    if (!(r >= 0 && r <= 100)) return void toast.error("A comissão deve ficar entre 0 e 100%.");
    m.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{initial ? "Editar influenciador" : "Novo influenciador"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-1.5"><Label>Nome</Label><Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Instagram</Label><Input value={instagram} maxLength={80} placeholder="@perfil" onChange={(e) => setInstagram(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>WhatsApp</Label><Input value={whatsapp} maxLength={30} onChange={(e) => setWhatsapp(e.target.value)} /></div>
      </div>
      <div className="space-y-1.5">
        <Label>Comissão (%)</Label>
        <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        {initial && <p className="text-xs text-muted-foreground">Vale para novas vendas. Vendas anteriores mantêm o percentual da época.</p>}
      </div>
      <label className="flex items-center gap-3 text-sm"><Switch checked={active} onCheckedChange={setActive} /> Ativo (aparece no formulário de vendas)</label>
      <div className="flex items-center justify-between gap-2">
        {initial ? (
          <Button type="button" variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 /> Excluir</Button>
        ) : <span />}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="brand" disabled={m.isPending}>{m.isPending && <Loader2 className="animate-spin" />}Salvar</Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Excluir ${initial?.name ?? "influenciador"}?`}
        description={<p>Só é possível excluir quem nunca teve vendas ou pagamentos. Se já tiver histórico, desative-o: ele sai do formulário de vendas e o histórico fica preservado.</p>}
        confirmLabel="Excluir influenciador"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </form>
  );
}
