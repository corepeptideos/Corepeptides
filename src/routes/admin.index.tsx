import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { staffSessionKey } from "@/hooks/use-staff-session";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Acesso administrativo — Core Peptides" },
      { name: "description", content: "Área restrita à equipe da Core Peptides." },
      { property: "og:title", content: "Acesso administrativo — Core Peptides" },
      { property: "og:description", content: "Área restrita à equipe da Core Peptides." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/admin/painel", replace: true });
    });
  }, [navigate]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Informe e-mail e senha.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      toast.error(/confirm/i.test(error.message) ? "Confirme seu e-mail pelo link do convite." : "E-mail ou senha incorretos.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: staffSessionKey });
    navigate({ to: "/admin/painel", replace: true });
  }

  async function handleForgot(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) {
      toast.error("Informe seu e-mail.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/definir-senha`,
    });
    setBusy(false);
    if (error) {
      toast.error("Não foi possível enviar agora. Tente novamente em alguns minutos.");
      return;
    }
    toast.success("Se o e-mail tiver acesso, você receberá um link para criar uma nova senha.");
    setMode("login");
  }

  return (
    <main className="admin-sidebar flex min-h-screen items-center justify-center px-4 py-16">
      <section className="w-full max-w-md rounded-2xl border bg-card p-8 text-card-foreground shadow-lift">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gold/15 text-brand">
          <LockKeyhole className="size-7" />
        </div>
        <h1 className="mt-5 text-center text-2xl font-extrabold text-primary">Área administrativa</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
          {mode === "login"
            ? "Acesso restrito a usuários convidados pela administração da Core Peptides."
            : "Enviaremos um link para você criar uma nova senha."}
        </p>

        <form onSubmit={mode === "login" ? handleLogin : handleForgot} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
            />
          </div>
          {mode === "login" && (
            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {mode === "login" ? "Entrar" : "Enviar link"}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "forgot" : "login")}
          className="mt-4 block w-full text-center text-sm font-semibold text-brand hover:underline"
        >
          {mode === "login" ? "Esqueci minha senha" : "Voltar para o login"}
        </button>
        <Link to="/" className="mt-3 block text-center text-sm text-muted-foreground hover:text-primary">
          Voltar para a loja
        </Link>
      </section>
    </main>
  );
}
