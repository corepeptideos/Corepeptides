import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { Check, Copy, CreditCard, QrCode, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/store/page-header";
import { STORE } from "@/config/store";
import { useCart } from "@/hooks/use-cart";
import { formatBRL, unitPrice } from "@/lib/cart";
import { errorMessage } from "@/lib/format";
import { createOrder, type OrderItem } from "@/lib/orders";
import { createVizzoCharge, getVizzoStatus } from "@/lib/vizzo.functions";
import { whatsappSuffix, type VizzoPaymentMethod } from "@/lib/vizzo";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra — Core Peptides" },
      { name: "description", content: "Confirme seus dados e pague com Pix para finalizar o pedido." },
      { property: "og:title", content: "Finalizar compra — Core Peptides" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** CPF: 11 dígitos com os dois dígitos verificadores conferidos. */
function isValidCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;
  const check = (upto: number, factor: number): number => {
    let sum = 0;
    for (let i = 0; i < upto; i++) sum += Number(digits[i]) * (factor - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return check(9, 10) === Number(digits[9]) && check(10, 11) === Number(digits[10]);
}

const MY_ORDERS_KEY = "corepeptides:meus-pedidos";

/** Guarda o código do pedido no aparelho, para o cliente não perder
 * o acompanhamento se fechar a aba. Lista dos últimos 10, sem duplicar. */
function saveOrderCode(code: string) {
  try {
    const raw = localStorage.getItem(MY_ORDERS_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [code, ...list.filter((c) => c !== code)].slice(0, 10);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Sem armazenamento local: o código continua na tela de confirmação.
  }
}

function CheckoutPage() {
  const { items, itemCount, subtotal, clear } = useCart();
  const createCharge = useServerFn(createVizzoCharge);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [cep, setCep] = useState("");
  const [cepStatus, setCepStatus] = useState<"idle" | "loading" | "not-found">("idle");
  const cepRequestId = useRef(0);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  /** Vizzo configurada no servidor? Sem ela, o checkout é o Pix manual de sempre. */
  const [vizzoAvailable, setVizzoAvailable] = useState(false);
  /** Pix ou cartão — a escolha só aparece quando a Vizzo está configurada. */
  const [method, setMethod] = useState<VizzoPaymentMethod>("pix");
  const [done, setDone] = useState<{
    code: string;
    total: number;
    vizzoPix?: { copyPaste: string; qrDataUrl: string | null; expiresAt: string | null };
  } | null>(null);

  useEffect(() => {
    let alive = true;
    getVizzoStatus()
      .then((status) => {
        if (alive) setVizzoAvailable(status.configured);
      })
      .catch(() => {
        // Sem resposta do servidor, o checkout segue no Pix manual.
      });
    return () => {
      alive = false;
    };
  }, []);

  /** Busca o endereço na ViaCEP quando o CEP completa 8 dígitos.
   * Se o CEP não existir ou a consulta falhar, não apaga nada do que
   * o cliente digitou — só avisa. Nunca bloqueia o envio do pedido. */
  async function lookupCep(digits: string) {
    const requestId = ++cepRequestId.current;
    setCepStatus("loading");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      if (!res.ok) throw new Error("ViaCEP indisponível");
      const data = (await res.json()) as {
        erro?: boolean;
        logradouro?: string;
        localidade?: string;
        uf?: string;
      };
      if (requestId !== cepRequestId.current) return;
      if (data?.erro) {
        setCepStatus("not-found");
        return;
      }
      if (data?.logradouro) setAddress(data.logradouro);
      if (data?.localidade) setCity(data.localidade);
      if (data?.uf) setState(String(data.uf).toUpperCase());
      setCepStatus("idle");
    } catch {
      if (requestId !== cepRequestId.current) return;
      setCepStatus("not-found");
    }
  }

  function handleCepChange(value: string) {
    setCep(value);
    const digits = value.replace(/\D/g, "");
    if (digits.length === 8) void lookupCep(digits);
    else if (cepStatus !== "idle") setCepStatus("idle");
  }

  async function copyText(text: string, okMessage: string, fallbackId?: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = fallbackId
        ? (document.getElementById(fallbackId) as HTMLInputElement | null)
        : null;
      el?.select();
      if (!el || !document.execCommand("copy")) {
        toast.error("Não foi possível copiar. Selecione o código e copie manualmente.");
        return;
      }
    }
    setCopied(true);
    toast.success(okMessage);
    setTimeout(() => setCopied(false), 2500);
  }

  async function copyPixKey() {
    await copyText(STORE.pixKey, "Chave Pix copiada.", "pix-key");
  }

  async function copyCopyPaste(text: string) {
    await copyText(text, "Pix copia e cola copiado.", "pix-copy-paste");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return void toast.error("Informe seu nome completo.");
    if (whatsapp.replace(/\D/g, "").length < 8) return void toast.error("Informe um WhatsApp válido.");
    if (!isValidEmail(email.trim())) return void toast.error("Informe um e-mail válido.");
    if (!isValidCpf(cpf)) return void toast.error("Informe um CPF válido.");
    if (cep.replace(/\D/g, "").length !== 8) return void toast.error("Informe um CEP válido.");
    if (address.trim().length < 5) return void toast.error("Informe o endereço de entrega (rua e número).");
    if (city.trim().length < 2) return void toast.error("Informe a cidade.");
    if (state.trim().length !== 2) return void toast.error("Informe o estado (UF, 2 letras).");
    if (items.length === 0) return void toast.error("Seu carrinho está vazio.");

    const snapshot: OrderItem[] = items.map(({ product, quantity }) => ({
      product_id: product.id,
      product_name: `${product.name} ${product.amount}`,
      quantity,
      unit_price: unitPrice(product, itemCount),
    }));

    setBusy(true);
    try {
      const order = await createOrder({
        customer_name: name.trim(),
        customer_whatsapp: whatsapp.trim(),
        customer_email: email.trim(),
        customer_cpf: cpf.replace(/\D/g, ""),
        cep: cep.trim(),
        endereco: address.trim(),
        cidade: city.trim(),
        estado: state.trim().toUpperCase(),
        items: snapshot,
      });
      saveOrderCode(order.code);

      if (vizzoAvailable) {
        try {
          const charge = await createCharge({
            data: {
              orderCode: order.code,
              method,
              whatsappSuffix: whatsappSuffix(whatsapp.trim()),
            },
          });
          if (charge.method === "card") {
            // O pedido já existe; o cliente paga na página segura da
            // Vizzo e volta pelo botão "Voltar à loja". A confirmação
            // chega pelo postback, não pela volta do cliente.
            clear();
            window.location.href = charge.checkoutUrl;
            return;
          }
          let qrDataUrl: string | null = null;
          try {
            qrDataUrl = await QRCode.toDataURL(charge.copyPaste, { margin: 1, width: 240 });
          } catch {
            // Sem a imagem, o copia e cola continua valendo.
            qrDataUrl = null;
          }
          clear();
          setDone({
            code: order.code,
            total: order.total,
            vizzoPix: { copyPaste: charge.copyPaste, qrDataUrl, expiresAt: charge.expiresAt },
          });
          return;
        } catch (e) {
          // A Vizzo falhou, mas o pedido existe: cai no Pix manual
          // com a chave fixa, como antes.
          toast.error(errorMessage(e));
        }
      }

      clear();
      setDone({ code: order.code, total: order.total });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const vizzoPix = done.vizzoPix;
    return (
      <>
        <PageHeader crumb="Checkout" title="Pedido registrado!" />
        <section className="bg-surface py-10 sm:py-14">
          <div className="container-store">
            <div className="mx-auto max-w-lg rounded-2xl border bg-card p-8 text-center shadow-card">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
                <Check className="size-7" />
              </span>
              <p className="mt-4 text-xl font-extrabold text-primary">Pedido {done.code} registrado!</p>
              {vizzoPix ? (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Pague <strong className="text-primary">{formatBRL(done.total)}</strong> com o QR Code ou o Pix
                    copia e cola abaixo. Assim que o pagamento cair, a equipe separa e embala seu pedido.
                  </p>
                  <div className="mt-5 rounded-xl border bg-surface p-4">
                    {vizzoPix.qrDataUrl ? (
                      <img src={vizzoPix.qrDataUrl} alt="QR Code do Pix" className="mx-auto size-60" />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Copie o código abaixo e pague no aplicativo do seu banco.
                      </p>
                    )}
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Pix copia e cola
                    </p>
                    <p className="mt-1 break-all text-left font-mono text-xs leading-relaxed text-primary">
                      {vizzoPix.copyPaste}
                    </p>
                    <input id="pix-copy-paste" readOnly value={vizzoPix.copyPaste} className="sr-only" aria-hidden tabIndex={-1} />
                    <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void copyCopyPaste(vizzoPix.copyPaste)}>
                      {copied ? <Check /> : <Copy />} {copied ? "Copiado" : "Copiar código Pix"}
                    </Button>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {vizzoPix.expiresAt
                        ? `QR Code válido até ${new Date(vizzoPix.expiresAt).toLocaleString("pt-BR", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}.`
                        : "O QR Code vale por 24 horas."}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Agora faça o Pix de <strong className="text-primary">{formatBRL(done.total)}</strong> para a chave abaixo.
                    Assim que o pagamento cair, a equipe separa e embala seu pedido.
                  </p>
                  <div className="mt-5 rounded-xl border bg-surface p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Chave Pix (telefone)</p>
                    <p className="mt-1 text-2xl font-extrabold tracking-wide text-primary">{STORE.pixKeyDisplay}</p>
                    <Button type="button" variant="outline" size="sm" className="mt-3" onClick={copyPixKey}>
                      {copied ? <Check /> : <Copy />} {copied ? "Copiada" : "Copiar chave Pix"}
                    </Button>
                  </div>
                </>
              )}
              <p className="mt-4 text-xs text-muted-foreground">
                Guarde o número do pedido ({done.code}) — com ele você acompanha o pagamento e a entrega aqui no site.
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button asChild variant="brand">
                  <Link to="/pedido" search={{ codigo: done.code }}>Acompanhar meu pedido</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/" search={{ q: "", categoria: "", pagina: 1 }}>Voltar ao catálogo</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader crumb="Checkout" title="Finalizar compra" />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store">
          {items.length === 0 ? (
            <div className="mx-auto max-w-md rounded-2xl border bg-card p-10 text-center shadow-card">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
                <ShoppingBag className="size-6" />
              </span>
              <p className="mt-4 font-bold text-primary">Seu carrinho está vazio</p>
              <p className="mt-1 text-sm text-muted-foreground">Explore o catálogo e adicione produtos.</p>
              <Button asChild className="mt-6">
                <Link to="/" search={{ q: "", categoria: "", pagina: 1 }}>Ver catálogo</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="space-y-6">
                <div className="rounded-2xl border bg-card p-5 shadow-card">
                  <h2 className="font-bold text-primary">Seus dados</h2>
                  <div className="mt-4 space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-name">Nome completo</Label>
                      <Input id="checkout-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-whatsapp">WhatsApp</Label>
                      <Input id="checkout-whatsapp" inputMode="tel" value={whatsapp} maxLength={30} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(37) 99999-0000" />
                      <p className="text-xs text-muted-foreground">É por ele que a gente confirma o pedido e combina a entrega.</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-email">E-mail</Label>
                      <Input id="checkout-email" type="email" inputMode="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
                      <p className="text-xs text-muted-foreground">Para receber a confirmação e acompanhar o pedido.</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-cpf">CPF</Label>
                      <Input id="checkout-cpf" inputMode="numeric" value={cpf} maxLength={14} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border bg-card p-5 shadow-card">
                  <h2 className="font-bold text-primary">Entrega</h2>
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
                      <div className="space-y-1.5">
                        <Label htmlFor="checkout-cep">CEP</Label>
                        <Input id="checkout-cep" inputMode="numeric" value={cep} maxLength={9} onChange={(e) => handleCepChange(e.target.value)} placeholder="00000-000" />
                        {cepStatus === "loading" && (
                          <p className="text-xs text-muted-foreground">Buscando endereço…</p>
                        )}
                        {cepStatus === "not-found" && (
                          <p className="text-xs text-muted-foreground">
                            CEP não encontrado — confira o número ou digite o endereço manualmente.
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="checkout-state">Estado (UF)</Label>
                        <Input id="checkout-state" value={state} maxLength={2} onChange={(e) => setState(e.target.value.toUpperCase())} placeholder="MG" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-address">Endereço (rua, número e complemento)</Label>
                      <Input id="checkout-address" value={address} maxLength={200} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número, apartamento..." />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkout-city">Cidade</Label>
                      <Input id="checkout-city" value={city} maxLength={100} onChange={(e) => setCity(e.target.value)} placeholder="Sua cidade" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border bg-card p-5 shadow-card">
                  <h2 className="font-bold text-primary">Seu pedido</h2>
                  <ul className="mt-3 space-y-2">
                    {items.map(({ product, quantity }) => (
                      <li key={product.id} className="flex items-center justify-between gap-3 text-sm">
                        <span>
                          <strong>{quantity}×</strong> {product.name} {product.amount}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {formatBRL(unitPrice(product, itemCount) * quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Produtos</span>
                      <span className="tabular-nums">{formatBRL(subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Frete</span>
                      <span className="tabular-nums">{formatBRL(STORE.freightFixed)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-semibold text-primary">Total</span>
                      <span className="text-2xl font-extrabold text-primary">{formatBRL(subtotal + STORE.freightFixed)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <aside className="h-fit space-y-4 rounded-2xl border bg-card p-5 shadow-card lg:sticky lg:top-24">
                <h2 className="font-bold text-primary">{vizzoAvailable ? "Pagamento" : "Pagamento com Pix"}</h2>
                {vizzoAvailable ? (
                  <>
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Forma de pagamento">
                      <Button type="button" variant={method === "pix" ? "brand" : "outline"} onClick={() => setMethod("pix")}>
                        <QrCode /> Pix
                      </Button>
                      <Button type="button" variant={method === "card" ? "brand" : "outline"} onClick={() => setMethod("card")}>
                        <CreditCard /> Cartão
                      </Button>
                    </div>
                    {method === "pix" ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        Ao confirmar o pedido, você recebe o QR Code e o Pix copia e cola para pagar. O pagamento é
                        confirmado automaticamente e o pedido entra na fila de embalagem.
                      </p>
                    ) : (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        Ao confirmar o pedido, você é levado para a página segura da Vizzo para pagar com cartão. O
                        pedido só é liberado após a confirmação do pagamento.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Faça o Pix para a chave abaixo e clique em confirmar pedido. O pagamento é confirmado pela equipe
                      e o pedido entra na fila de embalagem.
                    </p>
                    <div className="rounded-xl border border-whatsapp/40 bg-[#eaf7ef] p-4 text-center">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Chave Pix (telefone)</p>
                      <p className="mt-1 text-2xl font-extrabold tracking-wide text-primary">{STORE.pixKeyDisplay}</p>
                      <input id="pix-key" readOnly value={STORE.pixKey} className="sr-only" aria-hidden tabIndex={-1} />
                      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={copyPixKey}>
                        {copied ? <Check /> : <Copy />} {copied ? "Copiada" : "Copiar chave Pix"}
                      </Button>
                    </div>
                  </>
                )}
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Itens</dt>
                    <dd className="font-semibold">{itemCount}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Produtos</dt>
                    <dd className="font-semibold tabular-nums">{formatBRL(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Frete</dt>
                    <dd className="font-semibold tabular-nums">{formatBRL(STORE.freightFixed)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t pt-3">
                    <dt className="font-semibold text-primary">Total a pagar</dt>
                    <dd className="text-2xl font-extrabold text-primary">{formatBRL(subtotal + STORE.freightFixed)}</dd>
                  </div>
                </dl>
                <Button type="submit" size="xl" variant="brand" className="w-full" disabled={busy}>
                  Confirmar pedido
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  <Link to="/carrinho" className="font-semibold text-brand hover:underline">
                    Voltar ao carrinho
                  </Link>
                </p>
              </aside>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
