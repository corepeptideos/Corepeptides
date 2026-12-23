import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/store/page-header";
import { SectionHeading } from "@/components/store/section-heading";
import { feedbackGroups, feedbacks } from "@/data/feedbacks";

export const Route = createFileRoute("/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback dos clientes — Core Peptides" },
      {
        name: "description",
        content: "Depoimentos reais de clientes sobre qualidade, atendimento e entrega.",
      },
      { property: "og:title", content: "Feedback dos clientes — Core Peptides" },
      {
        property: "og:description",
        content: "O que os clientes dizem sobre a qualidade, o atendimento e a entrega.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedbackPage,
});

function FeedbackPage() {
  return (
    <>
      <PageHeader
        crumb="Feedback dos clientes"
        title="Feedback dos clientes"
        description="Depoimentos reais recebidos pelo WhatsApp."
      />
      <section className="bg-surface py-10 sm:py-12">
        <div className="container-store">
          {/* Divisores de grupo no estilo do print da Gabriela:
              pílula dourada/bege "DEPOIMENTOS", título grande em
              negrito e subtítulo cinza — é o SectionHeading já
              existente no site (mesma pílula, mesmo título e mesmo
              subtítulo), alinhado à esquerda, com margem compacta
              (mb-4) para não voltar os espaços enormes. Cada grupo
              continua sendo um mural em colunas (masonry), porque os
              prints têm alturas bem diferentes e uma grade com linhas
              de altura igual deixava buracos enormes embaixo dos
              prints curtos. */}
          {feedbackGroups.map((group, groupIndex) => {
            const items = feedbacks.filter((item) => item.group === group.id);
            if (items.length === 0) return null;
            return (
              <div key={group.id} className={groupIndex === 0 ? "" : "mt-6"}>
                <SectionHeading
                  align="left"
                  eyebrow="Depoimentos"
                  title={group.title}
                  description={group.description}
                  className="mb-4"
                />
                <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
                  {items.map((item) => (
                    <figure
                      key={item.id}
                      className="mb-4 break-inside-avoid overflow-hidden rounded-xl border bg-card shadow-card"
                    >
                      <img
                        src={item.image}
                        alt="Print de conversa no WhatsApp com o depoimento de um cliente"
                        loading="lazy"
                        className="block h-auto w-full"
                      />
                    </figure>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
