import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/lib/cart";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  size = "sm",
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  size?: "sm" | "lg";
  label: string;
}) {
  const btn = cn(
    "grid place-items-center text-primary transition-colors hover:bg-secondary disabled:opacity-40",
    size === "lg" ? "size-11" : "size-8",
  );
  return (
    <div className="inline-flex items-center rounded-lg border bg-card" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} aria-label="Diminuir quantidade">
        <Minus className="size-3.5" />
      </button>
      <span className={cn("min-w-8 text-center font-mono font-semibold tabular-nums", size === "lg" ? "text-base" : "text-sm")} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QUANTITY}
        aria-label="Aumentar quantidade"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
