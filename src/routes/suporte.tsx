import { Calculator, MessageCircle, PackageSearch, Users } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DoseCalculator } from "@/components/store/dose-calculator";
import { FaqList } from "@/components/store/faq-list";
import { PageHeader } from "@/components/store/page-header";
import { ResearchNotice } from "@/components/store/research-notice";
import { SectionHeading } from "@/components/store/section-heading";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { normalizeOrderCode } from "@/lib/orders";

const GROUP_VIP_URL = "https://chat.whatsapp.com/BKDx6AczJ56CBYn2Huwj7S";

// Página de suporte: o atendimento agora leva para o Grupo VIP
// (seção em verde suave no topo, com botão para o grupo), a
// calculadora de UI fica no meio e as perguntas frequentes de
// /faq (FaqList) ficam abaixo, sem duplicar componentes. As rotas
// antigas /contato e /faq continuam funcionando como estavam.
export const Route = createFileRoute("/suporte")({
  head: () => ({
    meta: [
      { title: "Suporte — Core Peptides" },
      {
        name: "description",
        content: "Entre no Grupo VIP para novidades e ofertas, e tire suas dúvidas nas perguntas frequentes.",
      },
      { property: "og:title", content: "Suporte — Core Peptides" },
      {
        property: "og:description",
        content: "Entre no Grupo VIP e tire suas dúvidas antes de pedir.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  return (
    <>
      <PageHeader
        crumb="Suporte"
        title="Suporte"
        description="Entre no Grupo VIP para novidades e ofertas, e tire suas dúvidas nas perguntas mais frequentes."
      />

      {/* Menu interno da página: barra centralizada em formato de
          card, grudada logo abaixo do cabeçalho fixo ao rolar. Os
          ícones seguem a identidade do site (verde só no grupo,
          dourado nos demais) e o hover é dourado/preto. */}
      <div className="sticky top-16 z-30 border-b bg-[#faf5ec]/95 py-3 backdrop-blur">
        <div className="container-store flex justify-center">
          <nav
            aria-label="Navegação da página de Suporte"
            className="flex w-full max-w-3xl items-center gap-1 overflow-x-auto rounded-full border bg-card p-1.5 shadow-md [scrollbar-width:none] sm:justify-center [&::-webkit-scrollbar]:hidden"
          >
            <a
              href="#grupo"
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 text-[#1da851] sm:size-8">
                <Users className="size-4" />
              </span>
              Grupo
            </a>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <a
              href="#calculo-dose"
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8">
                <Calculator className="size-4" />
              </span>
              Cálculo de dose
            </a>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <a
              href="#consultar-pedido"
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8">
                <PackageSearch className="size-4" />
              </span>
              Consultar pedido
            </a>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <a
              href="#duvidas"
              className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8">
                <MessageCircle className="size-4" />
              </span>
              Dúvidas
            </a>
          </nav>
        </div>
      </div>

      <section id="grupo" className="scroll-mt-36 border-y border-[#25D366]/25 bg-[#eaf7ef] py-12 sm:py-16">
        <div className="container-store max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full bg-[#25D366]/15 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#1da851]">
            Grupo VIP
          </span>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-primary sm:text-5xl">
            Entre no Grupo VIP da Core Peptides
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Novidades, ofertas exclusivas e aviso de reposição de estoque em
            primeira mão — direto no seu WhatsApp.
          </p>

          <a
            href={GROUP_VIP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-8 inline-flex h-14 items-center gap-3 rounded-full bg-[#25D366] px-8 text-base font-bold text-white shadow-lg transition hover:bg-[#1da851]"
          >
            <WhatsAppIcon className="size-6" /> Entre no nosso grupo
          </a>

          <p className="mt-4 text-sm font-semibold text-muted-foreground">
            É grátis — toque no botão e entre direto.
          </p>
        </div>
      </section>

      <DoseCalculator />

      <OrderLookupSection />

      <section id="duvidas" className="container-store max-w-3xl scroll-mt-36 space-y-6 pb-12 pt-4 sm:pb-16 sm:pt-6">
        <SectionHeading eyebrow="Dúvidas" title="Perguntas frequentes" />
        <FaqList />
        <ResearchNotice />
      </section>
    </>
  );
}

/** Aba "Consultar pedido": digita o código e os últimos 4 dígitos do
    WhatsApp e abre a página de consulta que já existe (/pedido). O
    sufixo é confirmado lá, na tela de acompanhamento — não vai na URL. */
function OrderLookupSection() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [suffix, setSuffix] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const normalized = normalizeOrderCode(code);
    if (!normalized) return void toast.error("Digite o número do pedido.");
    if (suffix.replace(/\D/g, "").length !== 4) {
      return void toast.error("Digite os últimos 4 dígitos do WhatsApp usado no pedido.");
    }
    void navigate({ to: "/pedido", search: { codigo: normalized } });
  }

  return (
    <section id="consultar-pedido" className="container-store max-w-3xl scroll-mt-36 space-y-6 py-12 sm:py-16">
      <SectionHeading eyebrow="Seu pedido" title="Consultar pedido" />
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Digite o número do pedido (é o que apareceu na tela de confirmação) e os últimos 4 dígitos do
          WhatsApp usado no pedido, e veja se o pagamento foi confirmado, se já foi embalado e, quando for
          enviado, o código de rastreio.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="support-order-code">Número do pedido</Label>
            <div className="flex gap-2">
              <Input
                id="support-order-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="PED-0002"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                className="font-mono uppercase"
              />
              <Button type="submit" variant="brand">
                <PackageSearch /> Consultar
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="support-whatsapp-suffix">Últimos 4 dígitos do WhatsApp</Label>
            <Input
              id="support-whatsapp-suffix"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="1234"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">
              Você confirma esses dígitos na tela de acompanhamento, para provar que o pedido é seu.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
