import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Clock, History, MessageCircle, Package, PackageCheck, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/store/page-header";
import { STORE, trackingUrl } from "@/config/store";
import { formatBRL, formatDate } from "@/lib/format";
import {
  fetchOrdersByWhatsapp,
  fetchOrderStatus,
  normalizeOrderCode,
  type WhatsappOrderRow,
} from "@/lib/orders";

/**
 * Acompanhar pedido: o cliente digita o código do pedido (PED-0002)
 * e os últimos 4 dígitos do WhatsApp usado no pedido, e vê o status —
 * registrado, pagamento confirmado, embalado, enviado. Sem login: a
 * consulta usa a função pública get_order_status, que só devolve o
 * status (sem nome, WhatsApp ou endereço do cliente) e só responde
 * quando o sufixo confere — o código sozinho não basta mais.
 *
 * Quem não lembra o código pode buscar os pedidos pelo WhatsApp
 * (get_orders_by_whatsapp, que só devolve código, status, total e
 * data) ou ver os pedidos feitos neste aparelho, salvos no
 * localStorage na tela de confirmação do checkout.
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

/** Códigos salvos neste aparelho na tela de confirmação do checkout. */
const SAVED_ORDERS_KEY = "corepeptides:meus-pedidos";
const MAX_SAVED_ORDERS = 10;

function paymentLabel(paymentStatus: string): string {
  return paymentStatus === "pago" ? "Pagamento confirmado" : "Aguardando pagamento";
}

function fulfillmentLabel(fulfillmentStatus: string): string {
  if (fulfillmentStatus === "enviado") return "Enviado";
  if (fulfillmentStatus === "embalado") return "Embalado";
  return "A embalar";
}

function OrderTrackingPage() {
  const { codigo } = Route.useSearch();
  const [code, setCode] = useState(codigo);
  const [suffix, setSuffix] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [savedCodes, setSavedCodes] = useState<string[]>([]);
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappBusy, setWhatsappBusy] = useState(false);
  const [whatsappOrders, setWhatsappOrders] = useState<WhatsappOrderRow[]>([]);
  const [whatsappSearched, setWhatsappSearched] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const suffixRef = useRef<HTMLInputElement>(null);

  // Pedidos feitos neste aparelho (salvos no localStorage na tela de
  // confirmação do checkout). Se não houver nada salvo, a seção nem aparece.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_ORDERS_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const codes = parsed
        .filter((item): item is string => typeof item === "string")
        .map((item) => normalizeOrderCode(item))
        .filter((item, index, arr) => item !== "" && arr.indexOf(item) === index)
        .slice(0, MAX_SAVED_ORDERS);
      setSavedCodes(codes);
    } catch {
      // Chave corrompida ou indisponível: só não mostra a seção.
    }
  }, []);

  // Abrir com ?codigo=PED-0002 (link da tela de confirmação) só preenche
  // o código — o sufixo do WhatsApp precisa ser digitado pelo cliente
  // antes de consultar (nunca inventar o sufixo).
  // O código já vem preenchido no useState(codigo) acima.

  async function lookup(rawCode: string, rawSuffix: string) {
    const normalized = normalizeOrderCode(rawCode);
    if (!normalized) return void toast.error("Digite o número do pedido.");
    const cleanSuffix = rawSuffix.replace(/\D/g, "").slice(0, 4);
    if (cleanSuffix.length !== 4) {
      return void toast.error("Digite os últimos 4 dígitos do WhatsApp usado no pedido.");
    }
    setBusy(true);
    setNotFound(false);
    try {
      const result = await fetchOrderStatus(normalized, cleanSuffix);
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
    void lookup(code, suffix);
  }

  /** Preenche o código vindo de uma lista e pede o sufixo do WhatsApp. */
  function pickCode(codeToConsult: string) {
    setCode(codeToConsult);
    setStatus(null);
    setNotFound(false);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    suffixRef.current?.focus();
  }

  async function searchByWhatsapp() {
    const digits = whatsapp.replace(/\D/g, "");
    if (digits.length < 8) return void toast.error("Digite o WhatsApp usado no pedido, com DDD.");
    setWhatsappBusy(true);
    setWhatsappSearched(false);
    setWhatsappOrders([]);
    try {
      const rows = await fetchOrdersByWhatsapp(digits);
      setWhatsappOrders(rows);
      setWhatsappSearched(true);
    } catch {
      toast.error("Não foi possível buscar agora. Tente novamente.");
    } finally {
      setWhatsappBusy(false);
    }
  }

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
          <div ref={formRef} className="mx-auto max-w-lg scroll-mt-24 rounded-2xl border bg-card p-6 shadow-card sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="order-code">Número do pedido</Label>
                <div className="flex gap-2">
                  <Input
                    id="order-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="PED-0002"
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono uppercase"
                  />
                  <Button type="submit" variant="brand" disabled={busy}>
                    <Search /> Consultar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">É o número que apareceu na tela de confirmação do pedido.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="order-whatsapp-suffix">Últimos 4 dígitos do WhatsApp</Label>
                <Input
                  ref={suffixRef}
                  id="order-whatsapp-suffix"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="1234"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Os 4 últimos dígitos do número de WhatsApp usado no pedido. É a confirmação de que o pedido é seu.
                </p>
              </div>
            </form>

            {notFound && (
              <p className="mt-6 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-destructive">
                Não encontramos nenhum pedido com esse número e esses dígitos. Confira o código e o WhatsApp e tente de novo.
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

          {savedCodes.length > 0 && !codigo && (
            <div className="mx-auto mt-6 max-w-lg rounded-2xl border bg-card p-6 shadow-card sm:p-8">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-primary">
                <History className="size-5" /> Seus pedidos neste aparelho
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Pedidos feitos neste aparelho. Toque num pedido e digite os últimos 4 dígitos do WhatsApp para ver o status.
              </p>
              <ul className="mt-4 space-y-2">
                {savedCodes.map((saved) => (
                  <li key={saved}>
                    <button
                      type="button"
                      onClick={() => pickCode(saved)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border bg-surface px-4 py-3 text-left transition hover:border-brand hover:bg-brand-soft"
                    >
                      <span className="font-mono text-sm font-bold text-primary">{saved}</span>
                      <span className="text-xs font-semibold text-brand">Consultar</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mx-auto mt-6 max-w-lg rounded-2xl border bg-card p-6 shadow-card sm:p-8">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-primary">
              <MessageCircle className="size-5" /> Não lembra o número? Digite seu WhatsApp
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              A gente lista os pedidos feitos com esse WhatsApp. Toque num pedido e digite os últimos 4 dígitos para ver o status.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void searchByWhatsapp();
              }}
              className="mt-4 space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="order-whatsapp">WhatsApp usado no pedido</Label>
                <div className="flex gap-2">
                  <Input
                    id="order-whatsapp"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                  <Button type="submit" variant="brand" disabled={whatsappBusy}>
                    <Search /> Buscar
                  </Button>
                </div>
              </div>
            </form>

            {whatsappSearched && whatsappOrders.length === 0 && (
              <p className="mt-4 rounded-xl border p-4 text-sm text-muted-foreground">
                Nenhum pedido encontrado para esse WhatsApp.
              </p>
            )}

            {whatsappOrders.length > 0 && (
              <ul className="mt-4 space-y-2">
                {whatsappOrders.map((order) => (
                  <li key={order.code}>
                    <button
                      type="button"
                      onClick={() => pickCode(order.code)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border bg-surface px-4 py-3 text-left transition hover:border-brand hover:bg-brand-soft"
                    >
                      <span>
                        <span className="block font-mono text-sm font-bold text-primary">{order.code}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatDate(order.created_at.slice(0, 10))} · {paymentLabel(order.payment_status)} ·{" "}
                          {fulfillmentLabel(order.fulfillment_status)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-primary">{formatBRL(order.total_amount)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="mx-auto mt-6 max-w-lg text-center text-xs text-muted-foreground">
            Não achou por aqui? Fale com a gente no WhatsApp informando seu nome.{" "}
            <Link to="/" search={{ q: "", categoria: "", pagina: 1 }} className="font-semibold text-brand hover:underline">
              Voltar ao catálogo
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
