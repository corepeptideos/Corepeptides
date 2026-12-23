import { Plus, Trash2 } from "lucide-react";
import { NativeSelect } from "@/components/admin/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAllProducts } from "@/lib/catalog";
import { formatBRL } from "@/lib/format";

export type SaleLine = { key: number; productId: string; productName: string; quantity: string; unitPrice: string };

const products = getAllProducts();

export const productLabel = (id: string, fallback = "") => {
  const p = products.find((x) => x.id === id);
  return p ? `${p.name} ${p.amount}` : fallback;
};

export const parseMoney = (value: string) => Number(String(value).replace(",", ".")) || 0;

export const linesTotal = (lines: SaleLine[]) =>
  lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * parseMoney(l.unitPrice), 0);

let nextKey = Date.now();
export const newLine = (): SaleLine => ({ key: nextKey++, productId: "", productName: "", quantity: "1", unitPrice: "" });

/** Product rows for editing an existing sale. Items that are no longer in the catalog keep their stored name. */
export function SaleLinesEditor({
  lines,
  onChange,
  disabled,
}: {
  lines: SaleLine[];
  onChange: (lines: SaleLine[]) => void;
  disabled?: boolean;
}) {
  function update(key: number, patch: Partial<SaleLine>) {
    onChange(
      lines.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        if (patch.productId !== undefined) {
          const p = products.find((x) => x.id === patch.productId);
          next.productName = p ? `${p.name} ${p.amount}` : "";
          next.unitPrice = p ? String(p.price) : "";
        }
        return next;
      }),
    );
  }

  return (
    <div className="space-y-3">
      {lines.map((line) => {
        const inCatalog = products.some((p) => p.id === line.productId);
        const subtotal = (Number(line.quantity) || 0) * parseMoney(line.unitPrice);
        return (
          <div key={line.key} className="grid gap-2 rounded-xl border bg-background p-3 sm:grid-cols-[1fr_4.5rem_6.5rem_5.5rem_auto] sm:items-end">
            <div className="space-y-1">
              <Label className="text-xs">Produto</Label>
              <NativeSelect disabled={disabled} value={line.productId} onChange={(e) => update(line.key, { productId: e.target.value })}>
                <option value="">Selecione…</option>
                {line.productId && !inCatalog && <option value={line.productId}>{line.productName || line.productId} (fora do catálogo)</option>}
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} {p.amount} — {formatBRL(p.price)}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Qtd.</Label>
              <Input disabled={disabled} type="number" min={1} max={1000} value={line.quantity} onChange={(e) => update(line.key, { quantity: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Preço (R$)</Label>
              <Input disabled={disabled} inputMode="decimal" value={line.unitPrice} onChange={(e) => update(line.key, { unitPrice: e.target.value })} />
            </div>
            <div className="text-right text-sm font-semibold tabular-nums sm:pb-2">{formatBRL(subtotal)}</div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remover produto"
              disabled={disabled || lines.length === 1}
              onClick={() => onChange(lines.filter((l) => l.key !== line.key))}
            >
              <Trash2 />
            </Button>
          </div>
        );
      })}
      <Button type="button" variant="soft" size="sm" disabled={disabled} onClick={() => onChange([...lines, newLine()])}>
        <Plus /> Adicionar produto
      </Button>
    </div>
  );
}
