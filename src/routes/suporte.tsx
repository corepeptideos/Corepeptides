import { Calculator, MessageCircle, Users } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { DoseCalculator } from "@/components/store/dose-calculator";
import { FaqList } from "@/components/store/faq-list";
import { PageHeader } from "@/components/store/page-header";
import { ResearchNotice } from "@/components/store/research-notice";
import { SectionHeading } from "@/components/store/section-heading";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";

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
            className="flex w-full max-w-xl items-center gap-1 rounded-full border bg-card p-1.5 shadow-md"
          >
            <a
              href="#grupo"
              className="flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 text-[#1da851] sm:size-8">
                <Users className="size-4" />
              </span>
              Grupo
            </a>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <a
              href="#calculo-dose"
              className="flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8">
                <Calculator className="size-4" />
              </span>
              Cálculo de dose
            </a>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <a
              href="#duvidas"
              className="flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-bold text-primary transition hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-3 sm:text-sm"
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

      <section id="duvidas" className="container-store max-w-3xl scroll-mt-36 space-y-6 pb-12 pt-4 sm:pb-16 sm:pt-6">
        <SectionHeading eyebrow="Dúvidas" title="Perguntas frequentes" />
        <FaqList />
        <ResearchNotice />
      </section>
    </>
  );
}
