import { SELLERS } from "@/config/store";
import { useCart } from "@/hooks/use-cart";
import { cn } from "@/lib/utils";

/** Shows who receives the order; becomes a choice once more sellers are configured. */
export function SellerPicker() {
  const { seller, setSellerId } = useCart();
  if (SELLERS.length <= 1) {
    return (
      <p className="text-xs text-muted-foreground">
        <span> Seu pedido será enviado para um vendedor no Whatsapp</span>
      </p>
    );
  }
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold text-foreground">Enviar pedido para</legend>
      <div className="grid gap-2">
        {SELLERS.map((s) => (
          <label
            key={s.id}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
              s.id === seller.id ? "border-brand bg-brand-soft" : "hover:bg-secondary",
            )}
          >
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="seller"
                value={s.id}
                checked={s.id === seller.id}
                onChange={() => setSellerId(s.id)}
                className="accent-[var(--brand)]"
              />
              <span className="font-semibold text-primary">{s.name}</span>
              <span className="text-xs text-muted-foreground">{s.role}</span>
            </span>
            <span className="font-mono text-xs text-muted-foreground">{s.whatsappDisplay}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
