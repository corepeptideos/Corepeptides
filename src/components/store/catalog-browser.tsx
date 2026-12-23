import { Search, X } from "lucide-react";
import { categories } from "@/data/categories";
import { searchProducts } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

export type CatalogBrowserProps = {
  query: string;
  category: string;
  onQueryChange: (q: string) => void;
  onCategoryChange: (c: string) => void;
  page?: number;
  pageSize?: number;
  onPageChange?: (p: number) => void;
};

export function CatalogBrowser({
  query,
  category,
  onQueryChange,
  onCategoryChange,
  page = 1,
  pageSize,
  onPageChange,
}: CatalogBrowserProps) {
  const results = searchProducts(query, category);
  const totalPages = pageSize ? Math.max(1, Math.ceil(results.length / pageSize)) : 1;
  const safePage = Math.min(Math.max(1, page), totalPages);
  const visible = pageSize ? results.slice((safePage - 1) * pageSize, safePage * pageSize) : results;

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
      active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-brand hover:text-brand",
    );

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <button type="button" className={chip(!category)} onClick={() => onCategoryChange("")}>
            Todos
          </button>
          {categories.filter((c) => !c.informational).map((c) => (
            <button key={c.id} type="button" className={chip(category === c.id)} onClick={() => onCategoryChange(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
        <label className="relative block w-full md:w-72">
          <span className="sr-only">Pesquisar no catálogo</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Pesquisar por nome ou CAS"
            className="h-10 w-full rounded-lg border bg-card pl-9 pr-9 text-sm outline-none focus:border-brand"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground"
              aria-label="Limpar pesquisa"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        {results.length} {results.length === 1 ? "produto encontrado" : "produtos encontrados"}
      </p>

      {visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed bg-card p-10 text-center">
          <p className="text-sm font-semibold text-primary">Nenhum produto encontrado</p>
          <p className="mt-1 text-xs text-muted-foreground">Tente outro termo ou limpe os filtros.</p>
          <button
            type="button"
            onClick={() => {
              onQueryChange("");
              onCategoryChange("");
            }}
            className="mt-4 text-xs font-semibold text-brand hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {pageSize && totalPages > 1 && onPageChange && (
        <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Páginas do catálogo">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="h-9 rounded-md border bg-card px-3 text-xs font-semibold text-primary disabled:opacity-40"
          >
            Anterior
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onPageChange(n)}
              aria-current={n === safePage ? "page" : undefined}
              className={cn(
                "size-9 rounded-md border text-xs font-semibold",
                n === safePage ? "border-primary bg-primary text-primary-foreground" : "bg-card text-primary hover:border-brand",
              )}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="h-9 rounded-md border bg-card px-3 text-xs font-semibold text-primary disabled:opacity-40"
          >
            Próxima
          </button>
        </nav>
      )}
    </div>
  );
}
