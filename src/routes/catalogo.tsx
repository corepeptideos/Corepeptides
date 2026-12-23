import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { CatalogBrowser } from "@/components/store/catalog-browser";
import { PageHeader } from "@/components/store/page-header";
import { getCategory } from "@/data/categories";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  categoria: fallback(z.string(), "").default(""),
  pagina: fallback(z.number().int(), 1).default(1),
});

export const Route = createFileRoute("/catalogo")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Catálogo de peptídeos e hormônios — Core Peptides" },
      {
        name: "description",
        content: "Todos os peptídeos e hormônios para pesquisa da Core Peptides, com busca por nome ou CAS e filtros por categoria.",
      },
      { property: "og:title", content: "Catálogo de peptídeos e hormônios — Core Peptides" },
      { property: "og:description", content: "Pesquise e filtre o catálogo completo de peptídeos para pesquisa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const { q, categoria, pagina } = Route.useSearch();
  const navigate = useNavigate({ from: "/catalogo" });
  const category = getCategory(categoria);

  return (
    <>
      <PageHeader
        crumb="Catálogo"
        title={category ? category.name : "Catálogo completo"}
        description={category ? category.description : "Peptídeos para pesquisa laboratorial."}
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store">
          <CatalogBrowser
            query={q}
            category={categoria}
            page={pagina}
            pageSize={12}
            onQueryChange={(value) => navigate({ search: (prev) => ({ ...prev, q: value, pagina: 1 }), replace: true })}
            onCategoryChange={(value) => navigate({ search: (prev) => ({ ...prev, categoria: value, pagina: 1 }) })}
            onPageChange={(value) => {
              navigate({ search: (prev) => ({ ...prev, pagina: value }) });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </section>
    </>
  );
}
