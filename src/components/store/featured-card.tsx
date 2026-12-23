import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { getCategory } from "@/data/categories";
import type { Product } from "@/data/products";
import { formatBRL } from "@/lib/cart";
import { productImage } from "./product-image";
import { StockBadge } from "./stock-badge";

export function FeaturedCard({ product }: { product: Product }) {
  const category = getCategory(product.categoryId);
  const ribbon = product.tags.includes("mais_vendido")
    ? "Mais vendido"
    : product.tags.includes("novo")
      ? "Novo"
      : null;
  return (
    <article className="group relative flex gap-4 overflow-hidden rounded-xl border bg-card p-4 shadow-card transition-all duration-300 hover:shadow-lift sm:p-5">
      {ribbon && (
        <span className="absolute -right-9 top-4 w-32 rotate-45 bg-gold py-1 text-center text-[10px] font-bold uppercase tracking-wider text-gold-foreground">
          {ribbon}
        </span>
      )}
      <Link
        to="/produto/$slug"
        params={{ slug: product.slug }}
        className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-lg border bg-card sm:size-32"
      >
        <img
          src={productImage(product)}
          alt={`${product.name} ${product.amount}`}
          loading="lazy"
          width={256}
          height={256}
          className="size-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-105"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-1.5 pr-8">
          {category && (
            <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
              {category.name}
            </span>
          )}
        </div>
        <h3 className="mt-2 text-base font-bold leading-snug text-primary sm:text-lg">
          {product.name} <span className="font-mono text-sm font-semibold text-muted-foreground">{product.amount}</span>
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{product.summary}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="space-y-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#B8860B]">Varejo</p>
            <p className="text-xl font-extrabold text-[#B8860B]">{formatBRL(product.price)}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Atacado</p>
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">min 10un</p>
            <p className="text-sm font-bold text-primary">{formatBRL(product.wholesalePrice)}</p>
          </div>
          <span className="hidden sm:block">
            <StockBadge status={product.stock} />
          </span>
        </div>
        <Link
          to="/produto/$slug"
          params={{ slug: product.slug }}
          className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-semibold text-primary-foreground transition-colors hover:bg-brand"
        >
          Ver detalhes <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
