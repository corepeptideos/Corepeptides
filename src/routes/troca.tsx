import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/store/page-header";
import { PRIMARY_SELLER } from "@/config/store";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";

export const Route = createFileRoute("/troca")({
  head: () => ({
    meta: [
      { title: "Política de Troca e Devolução — Core Peptides" },
      { name: "description", content: "Como funciona a troca e a devolução de pedidos na Core Peptides." },
      { property: "og:title", content: "Política de Troca e Devolução — Core Peptides" },
      { property: "og:description", content: "Como funciona a troca e a devolução de pedidos na Core Peptides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExchangePage,
});

function ExchangePage() {
  return (
    <>
      <PageHeader
        crumb="Troca e Devolução"
        title="Política de Troca e Devolução"
        description="Como pedir a troca ou a devolução de um pedido."
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store max-w-3xl space-y-4">
          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Como solicitar</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A troca e a devolução seguem o Código de Defesa do Consumidor. Para solicitar, fale
              com a nossa equipe no WhatsApp informando o número do pedido e o motivo. A equipe
              informa as condições e o prazo para cada caso no atendimento.
            </p>
            <a
              href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-semibold text-whatsapp-foreground transition-colors hover:bg-whatsapp/90"
            >
              <WhatsAppIcon className="size-4" /> Falar pelo WhatsApp
            </a>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Antes de pedir a troca</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Confira o status do pedido em{" "}
              <Link to="/pedido" className="font-semibold text-brand hover:underline">
                Acompanhar pedido
              </Link>{" "}
              — lá você vê se o pagamento foi confirmado, se o pedido já foi embalado e o código de
              rastreio, quando enviado.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Prazo e condições</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              O prazo e as condições da troca ou da devolução são informados no atendimento, conforme
              o caso. Tenha o número do pedido em mãos ao falar com a equipe.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
