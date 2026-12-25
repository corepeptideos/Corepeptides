import { Clock, CreditCard, ShoppingBag, Truck } from "lucide-react";
import { PRIMARY_SELLER, STORE } from "@/config/store";
import { WhatsAppIcon } from "./whatsapp-icon";

export function CommercialInfo() {
  const facts = [
    { icon: ShoppingBag, title: "Pedido pelo site", text: "Finalize a compra no site e pague com Pix." },
    { icon: Truck, title: "Envio nacional", text: "Frete fixo de R$ 50,00 por pedido. O prazo de entrega é informado no atendimento." },
    { icon: CreditCard, title: "Pagamento", text: "Pix direto no checkout do site." },
    { icon: Clock, title: "Horário", text: STORE.hours },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        <div className="rounded-xl border bg-card p-6 shadow-card">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-success">
            Atendimento direto
          </span>

          <h3 className="mt-2 text-lg font-bold text-primary">
            Fale com um atendente
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Tire dúvidas sobre produtos e pedidos
          </p>

          <a
            href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-semibold text-whatsapp-foreground transition-colors hover:bg-whatsapp/90"
          >
            <WhatsAppIcon className="size-4" /> Falar pelo WhatsApp
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-xl border bg-card p-4 shadow-card">
            <Icon className="size-4 text-brand" />
            <p className="mt-2 text-sm font-bold text-primary">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
