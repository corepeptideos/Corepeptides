import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  BarChart3,
  ClipboardList,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  PlusCircle,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import logoMarkAsset from "@/assets/logo-mark.png";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useStaffSession, type StaffProfile } from "@/hooks/use-staff-session";

const logoMark = logoMarkAsset;

type NavItem = {
  to:
    | "/admin/painel"
    | "/admin/nova-venda"
    | "/admin/vendas"
    | "/admin/embalagem"
    | "/admin/pedidos"
    | "/admin/geral"
    | "/admin/equipe"
    | "/admin/influenciadores"
    | "/admin/comissoes"
    | "/admin/auditoria";
  label: string;
  icon: typeof LayoutDashboard;
};

/**
 * Menu do vendedor convidado (staff): só as próprias vendas. O vendedor
 * registra as vendas, acompanha a comissão e os recebimentos — e, pelas
 * regras do banco, só enxerga as próprias vendas (nunca as de outro
 * vendedor). O dono (admin) não vê este menu.
 */
const sellerNav: NavItem[] = [
  { to: "/admin/painel", label: "Meu painel", icon: LayoutDashboard },
  { to: "/admin/nova-venda", label: "Nova venda", icon: PlusCircle },
  { to: "/admin/vendas", label: "Vendas", icon: ClipboardList },
];

/**
 * Embalagem: seção própria, separada da administração e das vendas, só
 * para o login do dono (a embalagem usa o mesmo acesso do admin).
 */
const packingNav: NavItem[] = [{ to: "/admin/embalagem", label: "Embalagem", icon: Package }];

const adminNav: NavItem[] = [
  { to: "/admin/geral", label: "Visão geral", icon: BarChart3 },
  { to: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/admin/equipe", label: "Equipe", icon: Users },
  { to: "/admin/influenciadores", label: "Influenciadores", icon: Sparkles },
  { to: "/admin/comissoes", label: "Comissões", icon: Wallet },
  { to: "/admin/auditoria", label: "Auditoria", icon: History },
];

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/admin", replace: true });
  };
}

function NavLinks({ items }: { items: NavItem[] }) {
  return (
    <>
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className="admin-nav-link"
          activeProps={{ "data-active": "true" }}
        >
          <item.icon className="size-4 shrink-0" />
          <span>{item.label}</span>
        </Link>
      ))}
    </>
  );
}

export function AdminShell({
  title,
  description,
  actions,
  adminOnly = false,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  adminOnly?: boolean;
  children: (profile: StaffProfile) => ReactNode;
}) {
  const { data: profile, isLoading } = useStaffSession();
  const signOut = useSignOut();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader2 className="size-6 animate-spin text-brand" />
      </div>
    );
  }

  if (!profile || profile.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-card">
          <ShieldAlert className="mx-auto size-10 text-brand" />
          <h1 className="mt-4 text-xl font-extrabold text-primary">Acesso desativado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Seu acesso ainda não foi liberado ou foi desativado. Fale com o administrador da Core Peptides.
          </p>
          <Button className="mt-6" onClick={signOut}>
            Sair
          </Button>
        </div>
      </div>
    );
  }

  const isAdmin = profile.role === "admin";

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="admin-sidebar hidden lg:flex lg:flex-col">
        <div className="flex items-center gap-2.5 px-5 py-6">
          <img src={logoMark} alt="" width={36} height={36} className="size-9 rounded-lg object-cover" />
          <div className="leading-tight">
            <p className="text-sm font-extrabold text-primary-foreground">
              Core<span className="text-gold">Peptides</span>
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-topbar-foreground/70">
              Gestão de vendas
            </p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {isAdmin ? (
            <>
              <p className="admin-nav-heading">Administração</p>
              <NavLinks items={adminNav} />
              <p className="admin-nav-heading mt-4">Embalagem</p>
              <NavLinks items={packingNav} />
            </>
          ) : (
            <>
              <p className="admin-nav-heading">Minhas vendas</p>
              <NavLinks items={sellerNav} />
            </>
          )}
        </nav>
        <div className="border-t border-topbar-foreground/10 p-4">
          <p className="truncate text-sm font-semibold text-primary-foreground">{profile.full_name}</p>
          <p className="truncate text-xs text-topbar-foreground/70">
            {isAdmin ? "Administrador" : "Vendedor"} · {profile.email}
          </p>
          <button type="button" onClick={signOut} className="admin-nav-link mt-3 w-full">
            <LogOut className="size-4" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="admin-sidebar sticky top-0 z-20 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <img src={logoMark} alt="" width={28} height={28} className="size-7 rounded-md object-cover" />
              <span className="text-sm font-extrabold text-primary-foreground">
                Core<span className="text-gold">Peptides</span>
              </span>
            </div>
            <button type="button" onClick={signOut} className="text-xs font-semibold text-gold">
              Sair
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
            <NavLinks items={isAdmin ? [...adminNav, ...packingNav] : sellerNav} />
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">{title}</h1>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions}
          </div>
          {adminOnly && !isAdmin ? (
            <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
              <ShieldAlert className="mx-auto size-8 text-brand" />
              <p className="mt-3 font-semibold text-primary">Área restrita ao administrador.</p>
            </div>
          ) : (
            children(profile)
          )}
        </main>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "gold" | "ink";
}) {
  return (
    <div className="admin-stat" data-tone={tone}>
      <p className="admin-stat-label">{label}</p>
      <p className="admin-stat-value">{value}</p>
      {hint && <p className="admin-stat-hint">{hint}</p>}
    </div>
  );
}

export function Panel({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card shadow-card">
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          {title && <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-primary">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}
