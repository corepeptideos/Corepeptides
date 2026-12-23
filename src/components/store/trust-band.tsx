import { ClipboardList, PackageCheck, Snowflake } from "lucide-react";

const items = [
  { icon: ClipboardList, title: "Informações padronizadas", text: "Quantidade por frasco e forma apresentadas de maneira objetiva." },
  { icon: Snowflake, title: "Envio protegido", text: "Embalagem pensada para preservar os frascos liofilizados." },
  { icon: PackageCheck, title: "Catálogo organizado", text: "Informações essenciais apresentadas de forma clara em cada produto." },
];

export function TrustBand() {
  return (
    <section className="border-y bg-trust">
      <div className="container-store py-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
            Nosso compromisso
          </span>
          <p className="text-sm font-semibold text-primary">
            Transparência nas informações técnicas e atendimento direto com a equipe.
          </p>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {items.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-card text-success shadow-card">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-primary">{title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
