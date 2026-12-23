import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, FlaskConical, Info, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/store/page-header";

export const Route = createFileRoute("/informacoes-farmacologicas")({
  head: () => ({
    meta: [
      { title: "Informações farmacológicas — Core Peptides" },
      {
        name: "description",
        content: "Conteúdo informativo sobre classes de substâncias hormonais e medicamentos relacionados.",
      },
    ],
  }),
  component: InformacoesFarmacologicasPage,
});

function InformacoesFarmacologicasPage() {
  return (
    <>
      <PageHeader
        crumb="Categorias"
        title="Anabolizantes e informações farmacológicas"
        description="Uma área informativa para diferenciar classes de substâncias e medicamentos relacionados."
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store mx-auto max-w-5xl space-y-6">
          <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-5 text-amber-950">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0" />
              <div>
                <h2 className="font-bold">Conteúdo exclusivamente informativo</h2>
                <p className="mt-1 text-sm leading-relaxed">
                  Esta seção não apresenta ofertas, preços, disponibilidade ou opções de compra.
                  Substâncias hormonais e medicamentos podem envolver riscos relevantes e exigem
                  avaliação de profissionais habilitados e observância das normas sanitárias aplicáveis.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-xl border bg-card p-5 shadow-card">
              <FlaskConical className="size-6 text-brand" />
              <h2 className="mt-3 font-bold text-primary">Formulações injetáveis</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Informações gerais sobre formas farmacêuticas injetáveis, requisitos de qualidade,
                esterilidade, armazenamento e controle sanitário.
              </p>
            </article>

            <article className="rounded-xl border bg-card p-5 shadow-card">
              <BookOpen className="size-6 text-brand" />
              <h2 className="mt-3 font-bold text-primary">Formulações orais</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Visão geral de formas orais e aspectos farmacêuticos, incluindo identificação,
                rotulagem, conservação e necessidade de orientação profissional.
              </p>
            </article>

            <article className="rounded-xl border bg-card p-5 shadow-card">
              <Info className="size-6 text-brand" />
              <h2 className="mt-3 font-bold text-primary">Outros medicamentos e moduladores</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Classe separada para medicamentos e moduladores hormonais que não devem ser
                confundidos com esteroides anabolizantes.
              </p>
            </article>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h2 className="font-bold text-primary">Orientação e conformidade</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A classificação de cada substância, seu enquadramento regulatório e as condições
              legais de fabricação, divulgação e dispensação devem ser confirmados em fontes
              oficiais e por profissionais responsáveis. Este conteúdo não substitui avaliação médica.
            </p>
          </div>

          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft /> Voltar ao início
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
