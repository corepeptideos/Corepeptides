import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight, PackageOpen, ShoppingCart, Thermometer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { productImage } from "@/components/store/product-image";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { ResearchNotice } from "@/components/store/research-notice";
import { StockBadge } from "@/components/store/stock-badge";
import { WhatsAppIcon } from "@/components/store/whatsapp-icon";
import { getCategory } from "@/data/categories";
import { useCart } from "@/hooks/use-cart";
import { formatBRL } from "@/lib/cart";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { PRIMARY_SELLER, STORE } from "@/config/store";

export const Route = createFileRoute("/produto/$slug")({
  loader: ({ params }) => {
    const product = getProductBySlug(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const product = loaderData?.product;
    if (!product) {
      return { meta: [{ title: "Produto não encontrado — Core Peptides" }, { name: "robots", content: "noindex" }] };
    }
    const title = `${product.name} ${product.amount} — Core Peptides`;
    const description = `${product.summary} Quantidade por frasco: ${product.amount}. Forma: ${product.specs.form}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="container-store py-24 text-center">
      <h1 className="text-2xl font-extrabold text-primary">Produto não encontrado</h1>
      <p className="mt-2 text-sm text-muted-foreground">Ele pode ter sido removido do catálogo.</p>
      <Button asChild className="mt-6">
        <Link to="/" search={{ q: "", categoria: "", pagina: 1 }}>Voltar ao catálogo</Link>
      </Button>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData();
  const category = getCategory(product.categoryId);
  const related = getRelatedProducts(product);
  const components = (product.components ?? []).flatMap((slug: string) => {
  const c = getProductBySlug(slug);
  return c ? [c] : [];
});
  const { add, setOpen } = useCart();
  const [qty, setQty] = useState(1);
  const soldOut = product.stock === "out_of_stock";

  // ==========================================
// ESPECIFICAÇÕES TÉCNICAS
// ==========================================

const specs: { label: string; value: string }[] = [
  { label: "Quantidade por frasco", value: product.amount },
  { label: "Forma", value: product.specs.form },

  // PUREZA: aparece em todos os produtos
  {
    label: "Pureza",
    value: product.specs.purity || "Não informada",
  },
];

  const handleAdd = () => {
    add(product.id, qty);
    toast.success(`${qty}x ${product.name} ${product.amount} adicionado ao carrinho`, {
      action: { label: "Ver carrinho", onClick: () => setOpen(true) },
    });
  };

  return (
    <>
      <div className="border-b bg-surface">
        <nav aria-label="Trilha" className="container-store flex flex-wrap items-center gap-1 py-3 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-brand">Início</Link>
          <ChevronRight className="size-3" />
          <Link to="/" search={{ q: "", categoria: "", pagina: 1 }} className="hover:text-brand">Catálogo</Link>
          {category && (
            <>
              <ChevronRight className="size-3" />
              <Link to="/" search={{ q: "", categoria: category.id, pagina: 1 }} className="hover:text-brand">
                {category.name}
              </Link>
            </>
          )}
          <ChevronRight className="size-3" />
          <span className="text-foreground">{product.name}</span>
        </nav>
      </div>

      <section className="container-store grid gap-8 py-10 lg:grid-cols-2 lg:gap-12 lg:py-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative overflow-hidden rounded-2xl border bg-card shadow-card">
            <img
              src={productImage(product)}
              alt={`${product.name} ${product.amount}`}
              width={1254}
              height={1254}
              className="aspect-square w-full object-contain p-6"
            />
            <div className="absolute left-4 top-4 flex flex-col gap-1.5">
              <StockBadge status={product.stock} />
              {product.tags.includes("mais_vendido") && <Badge variant="solidSuccess">Mais vendido</Badge>}
              {product.tags.includes("novo") && <Badge variant="info">Novo</Badge>}
            </div>
          </div>
        </div>

        <div>
          {category && (
            <span className="rounded-md bg-brand-soft px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-brand">
              {category.name}
            </span>
          )}
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">{product.name}</h1>
          <p className="mt-1 font-mono text-sm font-semibold text-muted-foreground">
            {product.amount}
          </p>
          <div className="mt-5 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#B8860B]">Varejo</p>
            <p className="text-4xl font-extrabold leading-none text-[#B8860B]">{formatBRL(product.price)}</p>
            <p className="pt-1 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Atacado</p>
            <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground">min 10un</p>
            <p className="text-xl font-bold text-primary">{formatBRL(product.wholesalePrice)}</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Frete fixo de {formatBRL(STORE.freightFixed)} por pedido.</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={(v) => setQty(Math.max(1, v))} size="lg" label="Quantidade" />
            <Button size="xl" className="flex-1" onClick={handleAdd} disabled={soldOut}>
              <ShoppingCart /> {soldOut ? "Esgotado" : "Adicionar ao carrinho"}
            </Button>
          </div>
          {soldOut && (
            <Button asChild variant="outline" className="mt-3 w-full">
              <a
                href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}?text=${encodeURIComponent(`Olá! Quando o ${product.name} ${product.amount} volta ao estoque?`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon className="size-4 text-whatsapp" /> Avise-me quando chegar
              </a>
            </Button>
          )}

          <div className="mt-8">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Descrição</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          </div>

          {components.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Itens do kit</h2>
              <ul className="mt-2 space-y-2">
                {components.map((c: (typeof components)[number]) => (
                  <li key={c.id}>
                    <Link
                      to="/produto/$slug"
                      params={{ slug: c.slug }}
                      className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm hover:border-brand"
                    >
                      <span className="flex items-center gap-2 font-semibold text-primary">
                        <PackageOpen className="size-4 text-brand" /> {c.name} {c.amount}
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Especificações técnicas</h2>
            <dl className="mt-3 divide-y overflow-hidden rounded-xl border bg-card text-sm">
              {specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 px-4 py-2.5">
                  <dt className="text-muted-foreground">{s.label}</dt>
                  <dd className="break-words text-[13px] font-medium text-foreground">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 rounded-xl border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-primary">
              <Thermometer className="size-4 text-brand" /> Armazenamento
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{product.storage}</p>
          </div>

          <div className="mt-6">
            <ResearchNotice compact />
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t bg-surface py-12 sm:py-16">
          <div className="container-store">
            <h2 className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">Da mesma categoria</h2>
            <div className="mt-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
