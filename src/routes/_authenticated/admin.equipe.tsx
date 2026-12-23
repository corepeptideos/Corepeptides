import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Check, Copy, Link2, Loader2, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AdminShell, EmptyState, Panel } from "@/components/admin/admin-shell";
import { NativeSelect } from "@/components/admin/native-select";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SELLER_RATE } from "@/lib/commission";
import { fetchProfiles, queryKeys, type Profile } from "@/lib/admin-data";
import { errorMessage, formatDate, formatPercent } from "@/lib/format";
import { deleteTeamMember, inviteTeamMember, regenerateTeamLink } from "@/lib/team.functions";
import type { StaffProfile } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/_authenticated/admin/equipe")({
  head: () => ({
    meta: [
      { title: "Equipe — Core Peptides" },
      { name: "description", content: "Convites, permissões e comissões da equipe." },
      { property: "og:title", content: "Equipe — Core Peptides" },
      { property: "og:description", content: "Convites, permissões e comissões da equipe." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: TeamPage,
});

function TeamPage() {
  const [inviteOpen, setInviteOpen] = useState(false);
  return (
    <AdminShell
      adminOnly
      title="Equipe"
      description="Convide funcionários, ajuste comissões e ative ou desative acessos."
      actions={<Button variant="brand" onClick={() => setInviteOpen(true)}><UserPlus /> Convidar funcionário</Button>}
    >
      {(me) => <TeamList me={me} inviteOpen={inviteOpen} setInviteOpen={setInviteOpen} />}
    </AdminShell>
  );
}

function TeamList({ me, inviteOpen, setInviteOpen }: { me: StaffProfile; inviteOpen: boolean; setInviteOpen: (v: boolean) => void }) {
  const profiles = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles });
  // A equipe aqui são só os vendedores. O dono (admin) não aparece:
  // ele não recebe comissão e não é funcionário.
  const sellers = (profiles.data ?? []).filter((p) => p.role !== "admin");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [shared, setShared] = useState<ShareableLink | null>(null);
  const regenerate = useServerFn(regenerateTeamLink);
  const regen = useMutation({
    mutationFn: (id: string) => regenerate({ data: { id } }),
    onSuccess: (res) => setShared({ link: res.link, name: res.fullName, email: res.email, kind: res.kind }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <>
      <Panel>
        {profiles.isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Carregando…</p>
        ) : sellers.length === 0 ? (
          <EmptyState>Nenhum vendedor ainda. Convide o primeiro funcionário.</EmptyState>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead className="text-right">Comissão</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Desde</TableHead>
                  <TableHead className="pr-5" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sellers.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5 font-medium">{p.full_name ?? "—"}{p.id === me.id && <span className="text-muted-foreground"> (você)</span>}</TableCell>
                    <TableCell className="text-muted-foreground">{p.email ?? "—"}</TableCell>
                    <TableCell>{p.role === "admin" ? <Badge variant="solidSuccess">Admin</Badge> : <Badge variant="muted">Vendedor</Badge>}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPercent(p.commission_rate)}</TableCell>
                    <TableCell>{p.status === "active" ? <Badge variant="success">Ativo</Badge> : <Badge variant="danger">Inativo</Badge>}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(p.created_at)}</TableCell>
                    <TableCell className="pr-5 text-right whitespace-nowrap">
                      {p.id !== me.id && (
                        <Button size="sm" variant="ghost" disabled={regen.isPending} onClick={() => regen.mutate(p.id)}>
                          {regen.isPending && regen.variables === p.id ? <Loader2 className="animate-spin" /> : <Link2 />} Gerar link
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Editar</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>
      <p className="mt-4 text-xs text-muted-foreground">
        O dono (administrador) não aparece nesta lista porque não é funcionário nem recebe comissão.
      </p>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>{inviteOpen && <InviteForm onClose={() => setInviteOpen(false)} />}</DialogContent>
      </Dialog>
      <Dialog open={!!shared} onOpenChange={(o) => !o && setShared(null)}>
        <DialogContent>{shared && <ShareLink data={shared} onClose={() => setShared(null)} />}</DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>{editing && <EditMemberForm key={editing.id} member={editing} isSelf={editing.id === me.id} onClose={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </>
  );
}

function InviteForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const invite = useServerFn(inviteTeamMember);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [rate, setRate] = useState(String(DEFAULT_SELLER_RATE));
  // O convite é sempre para vendedor. O dono (admin) já existe e não
  // aparece na lista da equipe, porque não recebe comissão.
  const role = "staff" as const;
  const [created, setCreated] = useState<ShareableLink | null>(null);
  const m = useMutation({
    mutationFn: () => invite({ data: { email, fullName, commissionRate: Number(rate.replace(",", ".")), role } }),
    onSuccess: (res) => {
      toast.success(`${res.fullName} cadastrado(a). Copie o link e envie pelo WhatsApp.`);
      queryClient.invalidateQueries({ queryKey: queryKeys.profiles });
      setCreated({ link: res.link, name: res.fullName, email: res.email, kind: "invite" });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const r = Number(rate.replace(",", "."));
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return void toast.error("Informe um e-mail válido.");
    if (fullName.trim().length < 2) return void toast.error("Informe o nome.");
    if (!(r >= 0 && r <= 100)) return void toast.error("A comissão deve ficar entre 0 e 100%.");
    m.mutate();
  }
  if (created) return <ShareLink data={created} onClose={onClose} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Convidar funcionário</DialogTitle>
        <DialogDescription>Nenhum e-mail é enviado. Você recebe um link para mandar pelo WhatsApp.</DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5"><Label>Nome</Label><Input value={fullName} maxLength={120} onChange={(e) => setFullName(e.target.value)} /></div>
      <div className="space-y-1.5"><Label>E-mail</Label><Input type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="space-y-1.5"><Label>Comissão (%)</Label><Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="brand" disabled={m.isPending}>{m.isPending && <Loader2 className="animate-spin" />}Gerar convite</Button>
      </div>
    </form>
  );
}

type ShareableLink = { link: string; name: string; email: string; kind: "invite" | "recovery" };

/** The link is a credential: it only lives in this component's state and disappears when the dialog closes. */
function ShareLink({ data, onClose }: { data: ShareableLink; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const isRecovery = data.kind === "recovery";
  const message = isRecovery
    ? `Olá, ${data.name}! Use este link para criar uma nova senha de acesso ao sistema Core Peptides: ${data.link}`
    : `Olá, ${data.name}! Seu acesso ao sistema Core Peptides foi criado. Abra este link para definir sua senha: ${data.link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.link);
    } catch {
      const el = document.getElementById("invite-link") as HTMLInputElement | null;
      el?.select();
      if (!document.execCommand("copy")) return void toast.error("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
    setCopied(true);
    toast.success("Link copiado.");
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>{isRecovery ? "Link para nova senha" : "Link do convite"}</DialogTitle>
        <DialogDescription>
          Envie para <strong>{data.name}</strong> ({data.email}) pelo WhatsApp.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5">
        <Label htmlFor="invite-link">Link de acesso</Label>
        <Input id="invite-link" readOnly value={data.link} onFocus={(e) => e.currentTarget.select()} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="brand" className="flex-1" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copiado" : "Copiar link do convite"}
        </Button>
        <Button asChild type="button" variant="outline" className="flex-1">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="size-4" /> Abrir WhatsApp
          </a>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Este link dá acesso à conta: envie só para a pessoa certa. Funciona uma única vez e expira em pouco tempo. Se vencer,
        use “Gerar link” na lista da equipe. Não abra o link no seu próprio navegador, para não trocar a sua sessão.
      </p>
      <div className="flex justify-end">
        <Button type="button" variant="ghost" onClick={onClose}>Fechar</Button>
      </div>
    </div>
  );
}

function EditMemberForm({ member, isSelf, onClose }: { member: Profile; isSelf: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(member.full_name ?? "");
  const [rate, setRate] = useState(String(member.commission_rate));
  const [role, setRole] = useState(member.role);
  const [active, setActive] = useState(member.status === "active");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const removeFn = useServerFn(deleteTeamMember);
  const remove = useMutation({
    mutationFn: () => removeFn({ data: { id: member.id } }),
    onSuccess: () => {
      toast.success("Funcionário excluído.");
      queryClient.invalidateQueries({ queryKey: queryKeys.profiles });
      queryClient.invalidateQueries({ queryKey: ["seller-report"] });
      onClose();
    },
    onError: (e) => {
      setConfirmDelete(false);
      toast.error(errorMessage(e));
    },
  });
  const m = useMutation({
    mutationFn: async () => {
      const patch: { full_name: string; commission_rate: number; role?: string; status?: string } = {
        full_name: fullName.trim(),
        commission_rate: Number(rate.replace(",", ".")),
      };
      if (!isSelf) {
        patch.role = role;
        patch.status = active ? "active" : "inactive";
      }
      const { error } = await supabase.from("profiles").update(patch).eq("id", member.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Funcionário atualizado.");
      queryClient.invalidateQueries({ queryKey: queryKeys.profiles });
      queryClient.invalidateQueries({ queryKey: ["seller-report"] });
      queryClient.invalidateQueries({ queryKey: ["staff-session"] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const r = Number(rate.replace(",", "."));
    if (fullName.trim().length < 2) return void toast.error("Informe o nome.");
    if (!(r >= 0 && r <= 100)) return void toast.error("A comissão deve ficar entre 0 e 100%.");
    m.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Editar funcionário</DialogTitle>
        <DialogDescription>{member.email}</DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5"><Label>Nome</Label><Input value={fullName} maxLength={120} onChange={(e) => setFullName(e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Comissão (%)</Label>
          <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Função</Label>
          <NativeSelect value={role} disabled={isSelf} onChange={(e) => setRole(e.target.value)}>
            <option value="staff">Vendedor</option>
            <option value="admin">Administrador</option>
          </NativeSelect>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">O novo percentual vale para vendas futuras. Vendas já registradas mantêm o percentual da época.</p>
      <label className="flex items-center gap-3 text-sm">
        <Switch checked={active} disabled={isSelf} onCheckedChange={setActive} />
        Acesso ativo {isSelf && <span className="text-muted-foreground">(você não pode desativar a si mesmo)</span>}
      </label>
      <div className="flex items-center justify-between gap-2">
        {!isSelf ? (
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
        title={`Excluir ${member.full_name ?? "funcionário"}?`}
        description={<p>Remove o acesso e o cadastro de {member.email}. Só funciona para quem nunca registrou vendas ou pagamentos; se houver histórico, desative o acesso (o histórico e as comissões ficam preservados).</p>}
        confirmLabel="Excluir funcionário"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </form>
  );
}
