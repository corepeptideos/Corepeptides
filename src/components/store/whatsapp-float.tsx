import { PRIMARY_SELLER } from "@/config/store";
import { WhatsAppIcon } from "./whatsapp-icon";

export function WhatsAppFloat() {
  return (
    <a
      href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-primary py-2 pl-4 pr-2 text-primary-foreground shadow-lift transition-transform hover:-translate-y-0.5"
      aria-label={`Falar com ${PRIMARY_SELLER.name} no WhatsApp`}
    >
      <span className="hidden flex-col text-left leading-tight sm:flex">
        <span className="text-[10px] text-topbar-foreground">Dúvidas?</span>
        <span className="text-xs font-semibold">Fale com nossa equipe</span>
      </span>
      <span className="grid size-10 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground">
        <WhatsAppIcon className="size-5" />
      </span>
    </a>
  );
}
