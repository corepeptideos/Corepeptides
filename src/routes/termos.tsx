import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/store/page-header";
import { PRIMARY_SELLER, STORE } from "@/config/store";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { formatBRL } from "@/lib/cart";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso — Core Peptides" },
      { name: "description", content: "Termos de uso da loja Core Peptides: pedidos, pagamento, frete e acompanhamento." },
      { property: "og:title", content: "Termos de Uso — Core Peptides" },
      { property: "og:description", content: "Termos de uso da loja Core Peptides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <>
      <PageHeader
        crumb="Termos de Uso"
        title="Termos de Uso"
        description="As regras para comprar na Core Peptides."
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store max-w-3xl space-y-4">
          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Como comprar</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Adicione os produtos ao carrinho, confira as quantidades e finalize a compra no site.
              O pagamento é por Pix, direto no checkout: faça o Pix para a chave mostrada na tela e
              confirme o pedido. Nossa equipe confirma o pagamento e separa seu pedido para envio.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Frete e prazo de entrega</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              O frete é fixo de {formatBRL(STORE.freightFixed)} por pedido e já vem somado ao total
              no checkout. O prazo de entrega é informado no atendimento, de acordo com o CEP de destino.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Acompanhamento do pedido</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Ao confirmar o pedido, você recebe um número de pedido. Com ele, acompanhe o pagamento
              e a entrega em{" "}
              <Link to="/pedido" className="font-semibold text-brand hover:underline">
                Acompanhar pedido
              </Link>
              . Quando o pedido é enviado, o código de rastreio aparece na mesma página. Guarde o
              número do pedido: ele é a sua referência para qualquer atendimento.
            </p>
          </article>

          <article className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="font-bold text-primary">Atendimento</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Dúvidas sobre produtos, pedidos e entregas são atendidas pelo WhatsApp. Fale com a
              gente informando o número do pedido, quando houver.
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

          <p className="text-xs leading-relaxed text-muted-foreground">
            Condições não descritas aqui — como prazos e detalhes de cada pedido — são informadas
            no atendimento. Para trocas e devoluções, veja a{" "}
            <Link to="/troca" className="font-semibold text-brand hover:underline">
              Política de Troca e Devolução
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
