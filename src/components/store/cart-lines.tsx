import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { formatBRL, isWholesaleQuantity, unitPrice } from "@/lib/cart";
import { Badge } from "@/components/ui/badge";
import { productImage } from "./product-image";
import { QuantityStepper } from "./quantity-stepper";

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { items, itemCount, update, remove } = useCart();
  return (
    <ul className="divide-y">
      {items.map(({ product, quantity }) => {
        // Atacado vale pelo total do carrinho (somando produtos
        // diferentes), não pela quantidade deste produto.
        const price = unitPrice(product, itemCount);
        const wholesale = isWholesaleQuantity(itemCount) && price !== product.price;
        return (
        <li key={product.id} className="flex gap-3 py-4">
          <Link
            to="/produto/$slug"
            params={{ slug: product.slug }}
            onClick={onNavigate}
            className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border bg-card"
          >
            <img src={productImage(product)} alt="" className="size-full object-contain p-1" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to="/produto/$slug"
                  params={{ slug: product.slug }}
                  onClick={onNavigate}
                  className="line-clamp-1 text-sm font-bold text-primary hover:text-brand"
                >
                  {product.name}
                </Link>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {product.amount} ·{" "}
                  {wholesale ? (
                    <>
                      <s>{formatBRL(product.price)}</s> {formatBRL(price)} un. · atacado
                    </>
                  ) : (
                    <>{formatBRL(price)} un.</>
                  )}
                </p>
                {wholesale && (
                  <Badge variant="success" className="mt-1">Atacado aplicado</Badge>
                )}
              </div>
              <button
                type="button"
                onClick={() => remove(product.id)}
                className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                aria-label={`Remover ${product.name}`}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <QuantityStepper
                value={quantity}
                onChange={(q) => update(product.id, q)}
                label={`Quantidade de ${product.name}`}
              />
              <span className="text-sm font-extrabold text-primary">{formatBRL(price * quantity)}</span>
            </div>
          </div>
        </li>
        );
      })}
    </ul>
  );
}
