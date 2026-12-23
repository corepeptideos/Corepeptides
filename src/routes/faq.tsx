import { createFileRoute } from "@tanstack/react-router";
import { FaqList } from "@/components/store/faq-list";
import { PageHeader } from "@/components/store/page-header";
import { ResearchNotice } from "@/components/store/research-notice";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Perguntas frequentes — Core Peptides" },
      { name: "description", content: "Respostas sobre pedidos, informações dos produtos, armazenamento e envio." },
      { property: "og:title", content: "Perguntas frequentes — Core Peptides" },
      { property: "og:description", content: "Pedidos, informações dos produtos, armazenamento e envio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <>
      <PageHeader crumb="Dúvidas" title="Perguntas frequentes" description="Tudo o que você precisa saber antes de fazer seu pedido." />
      <section className="container-store max-w-3xl space-y-6 py-12 sm:py-16">
        <FaqList />
        <ResearchNotice />
      </section>
    </>
  );
}
