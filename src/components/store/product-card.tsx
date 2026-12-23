import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getCategory } from "@/data/categories";
import type { Product } from "@/data/products";
import { formatBRL } from "@/lib/cart";
import { productImage } from "./product-image";
import { StockBadge } from "./stock-badge";

export function ProductCard({ product }: { product: Product }) {
  const category = getCategory(product.categoryId);
  const soldOut = product.stock === "out_of_stock";
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <Link
        to="/produto/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-[4/3] overflow-hidden bg-card"
      >
        <img
          src={productImage(product)}
          alt={`${product.name} ${product.amount}`}
          loading="lazy"
          width={600}
          height={450}
          className={`size-full object-contain p-3 transition-transform duration-500 group-hover:scale-105 ${soldOut ? "opacity-60" : ""}`}
        />
        <div className="absolute left-2.5 top-2.5">
          <StockBadge status={product.stock} />
        </div>
        <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1">
          {product.tags.includes("mais_vendido") && <Badge variant="solidSuccess">Mais vendido</Badge>}
          {product.tags.includes("novo") && <Badge variant="info">Novo</Badge>}
          {product.tags.includes("kit") && <Badge variant="default">Blend</Badge>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col border-t p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
            {product.amount}
          </span>
          {category && (
            <span className="truncate text-[11px] font-semibold text-brand">{category.name}</span>
          )}
        </div>
        <h3 className="mt-2 line-clamp-1 text-[15px] font-bold text-primary">
          <Link to="/produto/$slug" params={{ slug: product.slug }} className="hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.summary}</p>

        <dl className="mt-3 border-t border-dashed pt-2.5 text-[11px]">
          <dt className="text-muted-foreground">Forma</dt>
          <dd className="line-clamp-2 font-medium text-foreground">{product.specs.form}</dd>
        </dl>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <div className="space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#B8860B]">Varejo</p>
              <p className="text-xl font-extrabold leading-none text-[#B8860B]">{formatBRL(product.price)}</p>
              <p className="pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Atacado</p>
              <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">min 10un</p>
              <p className="text-sm font-bold leading-none text-primary">{formatBRL(product.wholesalePrice)}</p>
            </div>
          </div>
          <Link
            to="/produto/$slug"
            params={{ slug: product.slug }}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-brand"
          >
            Ver <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
