import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/store/page-header";
import { PRIMARY_SELLER } from "@/config/store";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Core Peptides" },
      { name: "description", content: "Como a Core Peptides usa os dados informados no checkout." },
      { property: "og:title", content: "Política de Privacidade — Core Peptides" },
      { property: "og:description", content: "Como a Core Peptides usa os dados informados no checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <>
      <PageHeader
        crumb="Política de Privacidade"
        title="Política de Privacidade"
        description="Como tratamos os dados que você informa ao comprar."
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store max-w-3xl space-y-4">
          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Quais dados coletamos</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              No checkout, pedimos nome completo, WhatsApp, CEP, endereço, cidade e estado. Esses
              são os únicos dados que a loja coleta para processar um pedido.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Para que usamos seus dados</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Seus dados são usados apenas para processar o pedido: confirmar o pagamento, organizar
              o envio para o endereço informado e acompanhar a entrega. O WhatsApp é o canal de
              contato da loja com você sobre o pedido.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Acompanhamento do pedido</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A consulta do pedido em{" "}
              <Link to="/pedido" className="font-semibold text-brand hover:underline">
                Acompanhar pedido
              </Link>{" "}
              mostra apenas o status, o valor total, a data e o código de rastreio. Nome, WhatsApp
              e endereço não aparecem nessa consulta.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Dúvidas sobre seus dados</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Para falar sobre os dados do seu pedido, entre em contato pelo WhatsApp informando o
              número do pedido.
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
        </div>
      </section>
    </>
  );
}
