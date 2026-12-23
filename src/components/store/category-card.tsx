import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { Category } from "@/data/categories";
import { countByCategory } from "@/lib/catalog";
import { CategoryIcon } from "./category-icon";

export function CategoryCard({ category }: { category: Category }) {
  const count = countByCategory(category.id);
  const content = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-brand-foreground">
        <CategoryIcon icon={category.icon} className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-bold text-primary">{category.name}</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
          {category.description}
        </span>
        {!category.informational && (
          <span className="mt-2 block text-[11px] font-semibold text-success">
            {count} {count === 1 ? "produto" : "produtos"}
          </span>
        )}
        {category.informational && (
          <span className="mt-2 block text-[11px] font-semibold text-brand">Ver informações</span>
        )}
      </span>
    </>
  );

  const className = "group flex items-start gap-3 rounded-xl border bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift";

  if (category.informational) {
    return (
      <Link to="/informacoes-farmacologicas" className={className}>
        {content}
      </Link>
    );
  }

  return (
    <Link
      to="/"
      search={{ q: "", categoria: category.id, pagina: 1 }}
      className={className}
    >
      {content}
    </Link>
  );
}
