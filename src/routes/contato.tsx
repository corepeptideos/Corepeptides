import { createFileRoute } from "@tanstack/react-router";
import { Clock, CreditCard, ShoppingBag, Truck } from "lucide-react";
import { PageHeader } from "@/components/store/page-header";
import { PRIMARY_SELLER } from "@/config/store";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato — Core Peptides" },
      { name: "description", content: "Entre em contato pelo WhatsApp para tirar dúvidas e fazer pedidos." },
      { property: "og:title", content: "Contato — Core Peptides" },
      { property: "og:description", content: "Atendimento pelo WhatsApp para dúvidas e pedidos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  // Altere o horário exibido no último cartão aqui.
  const hours = "Segunda a domingo — aberta 24 horas";

  // Cartões de informações que aparecem abaixo do atendimento direto.
  const facts = [
    {
      icon: ShoppingBag,
      title: "Pedido pelo site",
      text: "Finalize a compra no site e pague com Pix.",
    },
    {
      icon: Truck,
      title: "Envio nacional",
      text: "Frete fixo de R$ 50,00 por pedido. O prazo de entrega é informado no atendimento.",
    },
    {
      icon: CreditCard,
      title: "Pagamento",
      text: "Pix direto no checkout do site.",
    },
    {
      icon: Clock,
      title: "Horário",
      text: hours,
    },
  ];

  return (
    <>
      {/* CABEÇALHO SUPERIOR ORIGINAL: mantém a faixa bege, breadcrumb e título */}
      <PageHeader
        crumb="Contato"
        title="Atendimento especializado"
        description="Atendimento humano para pedidos, frete e documentação."
      />

      <section className="container-store max-w-5xl space-y-4 py-12 sm:py-16">
        {/* CARTÃO PRINCIPAL DE ATENDIMENTO */}
        <div className="rounded-xl border bg-card p-6 shadow-card">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-success">
            Atendimento direto
          </span>

          <h2 className="mt-2 text-lg font-bold text-primary">
            Fale com um atendente
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Tire dúvidas e faça seus pedidos
          </p>

          <a
            href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-semibold text-whatsapp-foreground transition-colors hover:bg-whatsapp/90"
          >
            <WhatsAppIcon className="size-4" />
            Falar pelo WhatsApp
          </a>
        </div>

        {/* QUATRO CARTÕES: pedido, envio, pagamento e horário */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {facts.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-card p-4 shadow-card">
              <Icon className="size-4 text-brand" />
              <p className="mt-2 text-sm font-bold text-primary">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
