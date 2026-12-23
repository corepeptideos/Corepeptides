import { createFileRoute } from "@tanstack/react-router";
import { CommercialInfo } from "@/components/store/commercial-info";
import { PageHeader } from "@/components/store/page-header";
import { QualityCards } from "@/components/store/quality-cards";
import { ResearchNotice } from "@/components/store/research-notice";

export const Route = createFileRoute("/qualidade")({
  head: () => ({
    meta: [
      { title: "Qualidade e documentação — Core Peptides" },
      {
        name: "description",
        content: "Como a Core Peptides padroniza as informações dos produtos e as orientações gerais de armazenamento.",
      },
      { property: "og:title", content: "Qualidade e documentação — Core Peptides" },
      { property: "og:description", content: "Informações essenciais dos produtos e orientação de armazenamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QualityPage,
});

const sections = [
  {
    title: "O que mostramos em cada produto",
    text: "Cada produto apresenta somente a quantidade por frasco e a forma.",
  },
  {
    title: "Armazenamento e envio",
    text: "Orientação geral para peptídeos liofilizados: manter entre −20 °C e 2–8 °C, protegido da luz e da umidade.",
  },
  
  {
    title: "Suporte Especializado",
    text: "Tem dúvidas sobre reconstituição, dosagens ou armazenamento? Nossos especialistas atende você no WhatsApp.",
  },
];

function QualityPage() {
  return (
    <>
      <PageHeader
        crumb="Informações"
        title="Informações dos produtos"
        description="Padrão de apresentação das informações essenciais do catálogo."
      />
      <section className="container-store py-12 sm:py-16">
        <QualityCards />
        <div className="mx-auto mt-12 grid max-w-4xl gap-4">
          {sections.map((s, i) => (
            <article key={s.title} className="flex gap-4 rounded-xl border bg-card p-6 shadow-card">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <h2 className="font-bold text-primary">{s.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </div>
            </article>
          ))}
          <ResearchNotice />
        </div>
      </section>
      <section className="border-t bg-surface py-12 sm:py-16">
        <div className="container-store max-w-5xl">
          <CommercialInfo />
        </div>
      </section>
    </>
  );
}
