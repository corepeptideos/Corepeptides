import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { useState } from "react";
import { z } from "zod";
import { CatalogBrowser } from "@/components/store/catalog-browser";
import { PageHeader } from "@/components/store/page-header";
import { getCategory } from "@/data/categories";
import { getAllProducts } from "@/lib/catalog";

// Página inicial = catálogo direto. Os banners, hero, seções de
// apresentação e informações que ficavam antes do catálogo foram
// removidos daqui; esse conteúdo continua nas páginas próprias
// (/sobre, /qualidade, /suporte). Produtos, busca, filtros e
// paginação são os mesmos da antiga /catalogo, reutilizando
// CatalogBrowser sem nenhuma alteração de componente.
const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  categoria: fallback(z.string(), "").default(""),
  pagina: fallback(z.number().int(), 1).default(1),
});

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Catálogo de peptídeos e hormônios — Core Peptides" },
      {
        name: "description",
        content:
          "Catálogo com quantidade por frasco e forma dos produtos. Pesquise por nome ou CAS e filtre por categoria.",
      },
      { property: "og:title", content: "Catálogo de peptídeos e hormônios — Core Peptides" },
      {
        property: "og:description",
        content: "Catálogo completo de peptídeos para pesquisa com especificações verificáveis e pedido pelo site.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q, categoria, pagina } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const category = getCategory(categoria);
  const total = getAllProducts().length;
  // Estado local apenas para compatibilidade com a assinatura do
  // CatalogBrowser; a fonte da verdade é a URL (q/categoria/pagina).
  const [, setQuery] = useState("");
  const [, setCategory] = useState("");

  return (
    <>
      <PageHeader
        crumb="Catálogo"
        title={category ? category.name : "Catálogo completo"}
        description={
          category
            ? category.description
            : `Peptídeos para pesquisa laboratorial — ${total} produtos. Use a pesquisa ou os filtros por categoria.`
        }
      />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store">
          <CatalogBrowser
            query={q}
            category={categoria}
            page={pagina}
            pageSize={12}
            onQueryChange={(value) => {
              setQuery(value);
              navigate({ search: (prev) => ({ ...prev, q: value, pagina: 1 }), replace: true });
            }}
            onCategoryChange={(value) => {
              setCategory(value);
              navigate({ search: (prev) => ({ ...prev, categoria: value, pagina: 1 }) });
            }}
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
