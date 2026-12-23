import { ClipboardList, Microscope, Thermometer } from "lucide-react";

const cards = [
  {
    icon: Microscope,
    title: "Dados dos produtos",
    text: "Cada produto apresenta somente a quantidade por frasco e sua forma.",
  },
  {
    icon: ClipboardList,
    title: "Máxima Pureza (>99%)",
    text: "Nossos lotes são cientificamente liofilizados, produzidos sob padrão CGMP e atestados por laudo de pureza HPLC.",
  },
  {
    icon: Thermometer,
    title: "Orientação de armazenamento",
    text: "Orientação geral para peptídeos liofilizados: manter entre −20 °C e 2–8 °C, protegido da luz e da umidade.",
  },
];

export function QualityCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(({ icon: Icon, title, text }) => (
        <div key={title} className="rounded-xl border bg-card p-6 text-center shadow-card">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
            <Icon className="size-5" />
          </span>
          <h3 className="mt-4 text-base font-bold text-primary">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </div>
      ))}
    </div>
  );
}
