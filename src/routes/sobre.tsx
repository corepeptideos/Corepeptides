import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Award, FlaskConical, Microscope, PackageCheck, ShieldCheck, Truck,Headset } from "lucide-react";
import vialImageAsset from "@/assets/KLOW.png";
import { QualityCards } from "@/components/store/quality-cards";
import { SectionHeading } from "@/components/store/section-heading";

const vialImage = vialImageAsset;
export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre nós — Core Peptides" },
      { name: "description", content: "Conheça a história, a proposta e os pilares da Core Peptides." },
      { property: "og:title", content: "Sobre nós — Core Peptides" },
      { property: "og:description", content: "Conheça a Core Peptides e sua proposta." },
    ],
  }),
  component: AboutPage,
});

const numbers = [
  { value: "+18 anos", label: "de experiência em importação" },
  { value: "+5 anos", label: "de atuação no mercado nacional" },
  { value: "+5.000", label: "envios realizados" },
  { value: "+1.500", label: "avaliações 5 estrelas" },
];

const pillars = [

  {
    icon: Truck,
    title: "Logística e acompanhamento",
    text: "A proposta da Core Peptides é oferecer envio organizado e acompanhamento do pedido, com informações de transporte compartilhadas no atendimento.",
  },
  {
    icon: ShieldCheck,
    title: "Transparência nas informações",
    text: "Informações técnicas e características dos produtos são apresentadas para facilitar a consulta e a conferência pelo cliente.",
  },
  {
    icon: Headset,
    title: "Canais Exclusivos",
    text: "Diferente de marketplaces genéricos, temos canais de suporte actives para tirar dúvidas sobre reconstituição e cuidados laboratoriais com especialistas.",
  },
];

function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b bg-ink text-primary-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(190,145,53,0.22),transparent_38%)]" />
        <div className="container-store relative grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
              <Award className="size-3.5" /> Conheça a empresa
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Líderes em Insumos Biológicos de <span className="text-gold">Alta Performance</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              A Core Peptides nasceu com o propósito de atender o mercado nacional com peptídeos sintéticos e informações técnicas claras. Acreditamos que precisão, documentação e transparência são essenciais para quem trabalha com pesquisa e desenvolvimento.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-3 rounded-2xl border border-gold/30" />
            <img src={vialImage} alt="Frasco apresentado pela Core Peptides" className="relative aspect-[4/3] w-full rounded-xl object-cover shadow-2xl" />
            <div className="absolute -bottom-4 left-4 right-4 rounded-lg border border-gold/30 bg-card p-4 text-primary shadow-xl sm:left-8 sm:right-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Core Peptides</p>
              <p className="mt-1 text-sm font-semibold">Informação, transparência e atendimento.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-store py-12 sm:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">Nossa trajetória</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">Uma história construída com experiência</h2>
          <p className="mt-5 text-sm leading-7 text-muted-foreground sm:text-base">
            Com atuação no mercado nacional e experiência em importação de insumos biológicos e químicos, a Core Peptides busca reunir em um só lugar um catálogo organizado, informações objetivas e atendimento direto. Nosso compromisso é tornar a consulta aos produtos mais clara e oferecer canais de suporte para dúvidas sobre pedidos e documentação.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {numbers.map((item) => (
            <article key={item.label} className="rounded-xl border bg-card p-5 text-center shadow-card sm:p-6">
              <p className="text-3xl font-extrabold tracking-tight text-brand sm:text-4xl">{item.value}</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground sm:text-sm">{item.label}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Informações dos produtos — conteúdo vindo de /qualidade, sem duplicar componentes: reutiliza QualityCards. */}
      <section className="container-store py-14 sm:py-16">
        <SectionHeading
          eyebrow="Informações"
          title="Informações dos produtos"
          description="Padrão de apresentação das informações essenciais do catálogo."
        />
        <div className="mt-10">
          <QualityCards />
        </div>
        <div className="mx-auto mt-8 grid max-w-4xl gap-4">
          {[
            { title: "O que mostramos em cada produto", text: "Cada produto apresenta somente a quantidade por frasco e a forma." },
            { title: "Armazenamento e envio", text: "Orientação geral para peptídeos liofilizados: manter entre −20 °C e 2–8 °C, protegido da luz e da umidade." },
            { title: "Suporte especializado", text: "Tem dúvidas sobre reconstituição, dosagens ou armazenamento? Nossos especialistas atendem você no WhatsApp." },
          ].map((s, i) => (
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
        </div>
        <p className="mt-8 text-center text-sm">
          <Link to="/informacoes-farmacologicas" className="font-semibold text-brand hover:underline">
            Ver informações farmacológicas
          </Link>
        </p>
      </section>

      <section className="border-y bg-surface py-14 sm:py-18">
        <div className="container-store grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">Qualidade premium</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-primary">A ciência nos guia</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              A empresa informa trabalhar com matérias-primas de fornecedores internacionais e processos de análise como HPLC e espectrometria de massa (MS). 
            </p>
        
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {pillars.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-xl border bg-card p-5 shadow-card">
                <span className="grid size-10 place-items-center rounded-lg bg-brand/10 text-brand"><Icon className="size-5" /></span>
                <h3 className="mt-4 text-sm font-bold text-primary">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container-store py-14 sm:py-16">
        <div className="rounded-2xl bg-ink px-6 py-10 text-center text-primary-foreground sm:px-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">Fique por dentro</span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Novidades e comunicados da Core Peptides</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/70">Acompanhe os canais oficiais para receber atualizações sobre o catálogo e comunicados da empresa.</p>
          <a href="https://chat.whatsapp.com/BKDx6AczJ56CBYn2Huwj7S" target="_blank" rel="noreferrer" className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 text-sm font-bold text-white transition hover:bg-[#1da851]">
            Conhecer canal de novidades <ArrowUpRight className="size-4" />
          </a>
        </div>
      </section>
    </>
  );
}
