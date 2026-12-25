import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { useEffect, useState, type FormEvent } from "react";
import { Check, Clock, Package, PackageCheck, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/store/page-header";
import { STORE, trackingUrl } from "@/config/store";
import { formatBRL, formatDate } from "@/lib/format";
import { fetchOrderStatus } from "@/lib/orders";

/**
 * Acompanhar pedido: o cliente digita o código do pedido (PED-0002)
 * e vê o status — registrado, pagamento confirmado, embalado, enviado.
 * Sem login: a consulta usa a função pública get_order_status, que só
 * devolve o status (sem nome, WhatsApp ou endereço do cliente).
 */

const searchSchema = z.object({
  codigo: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/pedido")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Acompanhar pedido — Core Peptides" },
      { name: "description", content: "Digite o número do pedido e veja se o pagamento foi confirmado e onde ele está." },
      { property: "og:title", content: "Acompanhar pedido — Core Peptides" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderTrackingPage,
});

type OrderStatus = {
  code: string;
  payment_status: string;
  fulfillment_status: string;
  total_amount: number;
  created_at: string;
  tracking_code: string | null;
};

function normalizeCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (cleaned === "") return "";
  if (/^\d+$/.test(cleaned)) return `PED-${cleaned.padStart(4, "0")}`;
  return cleaned;
}

function OrderTrackingPage() {
  const { codigo } = Route.useSearch();
  const [code, setCode] = useState(codigo);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [notFound, setNotFound] = useState(false);

  async function lookup(raw: string) {
    const normalized = normalizeCode(raw);
    if (!normalized) return void toast.error("Digite o número do pedido.");
    setBusy(true);
    setNotFound(false);
    try {
      const result = await fetchOrderStatus(normalized);
      if (!result) {
        setStatus(null);
        setNotFound(true);
      } else {
        setStatus(result);
      }
    } catch {
      toast.error("Não foi possível consultar agora. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void lookup(code);
  }

  // Abrir com ?codigo=PED-0002 (link da tela de confirmação) já consulta.
  useEffect(() => {
    if (codigo) void lookup(codigo);
    // Só na abertura da página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const paid = status?.payment_status === "pago";
  const packed = status?.fulfillment_status === "embalado" || status?.fulfillment_status === "enviado";
  const shipped = status?.fulfillment_status === "enviado";

  const steps = [
    { label: "Pedido registrado", done: true, icon: Check },
    { label: "Pagamento confirmado", done: paid, icon: paid ? Check : Clock },
    { label: "Embalado", done: packed, icon: packed ? PackageCheck : Package },
    { label: "Enviado", done: shipped, icon: Send },
  ];

  return (
    <>
      <PageHeader crumb="Pedido" title="Acompanhar pedido" />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store">
          <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 shadow-card sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="order-code">Número do pedido</Label>
                <div className="flex gap-2">
                  <Input
                    id="order-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="PED-0002"
                    className="font-mono uppercase"
                  />
                  <Button type="submit" variant="brand" disabled={busy}>
                    <Search /> Consultar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">É o número que apareceu na tela de confirmação do pedido.</p>
              </div>
            </form>

            {notFound && (
              <p className="mt-6 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-destructive">
                Não encontramos nenhum pedido com esse número. Confira o código e tente de novo.
              </p>
            )}

            {status && (
              <div className="mt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-lg font-extrabold text-primary">Pedido {status.code}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(status.created_at.slice(0, 10))} · {formatBRL(status.total_amount)}
                  </p>
                </div>

                <ol className="mt-5 space-y-0">
                  {steps.map((step, i) => (
                    <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
                      {i < steps.length - 1 && (
                        <span
                          aria-hidden
                          className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${step.done ? "bg-success" : "bg-border"}`}
                        />
                      )}
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-full ${
                          step.done ? "bg-success text-white" : "bg-brand-soft text-muted-foreground"
                        }`}
                      >
                        <step.icon className="size-4" />
                      </span>
                      <span className="pt-1.5">
                        <span className={`block text-sm font-semibold ${step.done ? "text-primary" : "text-muted-foreground"}`}>
                          {step.label}
                        </span>
                        {step.label === "Pagamento confirmado" && !paid && (
                          <span className="block text-xs text-muted-foreground">
                            Faça o Pix de {formatBRL(status.total_amount)} para a chave {STORE.pixKeyDisplay} e aguarde a confirmação.
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>

                <p className="mt-5 rounded-xl bg-surface p-4 text-sm leading-relaxed text-muted-foreground">
                  {shipped
                    ? "Pedido enviado! Qualquer dúvida sobre a entrega, fale com a gente no WhatsApp."
                    : packed
                      ? "Pedido embalado, pronto para envio."
                      : paid
                        ? "Pagamento confirmado! Seu pedido entrou na fila de embalagem."
                        : "Aguardando o pagamento. Assim que o Pix cair e a equipe confirmar, o status muda aqui."}
                </p>

                {shipped && status.tracking_code && (
                  <div className="mt-4 rounded-xl border bg-surface p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Código de rastreio</p>
                    <p className="mt-1 font-mono text-lg font-extrabold tracking-wide text-primary">{status.tracking_code}</p>
                    <Button asChild variant="outline" size="sm" className="mt-3">
                      <a href={trackingUrl(status.tracking_code)} target="_blank" rel="noreferrer">
                        <Send /> Acompanhar entrega
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="mx-auto mt-6 max-w-lg text-center text-xs text-muted-foreground">
            Não lembra o número do pedido? Fale com a gente no WhatsApp informando seu nome.{" "}
            <Link to="/" search={{ q: "", categoria: "", pagina: 1 }} className="font-semibold text-brand hover:underline">
              Voltar ao catálogo
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
