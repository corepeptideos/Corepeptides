import { createFileRoute, Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartLines } from "@/components/store/cart-lines";
import { PageHeader } from "@/components/store/page-header";
import { ResearchNotice } from "@/components/store/research-notice";
import { STORE } from "@/config/store";
import { useCart } from "@/hooks/use-cart";
import { formatBRL } from "@/lib/cart";

export const Route = createFileRoute("/carrinho")({
  head: () => ({
    meta: [
      { title: "Carrinho — Core Peptides" },
      { name: "description", content: "Revise os produtos e finalize a compra com Pix." },
      { property: "og:title", content: "Carrinho — Core Peptides" },
      { property: "og:description", content: "Revise seu pedido e finalize a compra com Pix." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, itemCount, subtotal, clear } = useCart();
  return (
    <>
      <PageHeader crumb="Carrinho" title="Seu carrinho" />
      <section className="bg-surface py-10 sm:py-14">
        <div className="container-store">
          {items.length === 0 ? (
            <div className="mx-auto max-w-md rounded-2xl border bg-card p-10 text-center shadow-card">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
                <ShoppingBag className="size-6" />
              </span>
              <p className="mt-4 font-bold text-primary">Seu carrinho está vazio</p>
              <p className="mt-1 text-sm text-muted-foreground">Explore o catálogo e adicione produtos.</p>
              <Button asChild className="mt-6">
                <Link to="/" search={{ q: "", categoria: "", pagina: 1 }}>Ver catálogo</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="rounded-2xl border bg-card px-5 shadow-card">
                <CartLines />
                <div className="flex justify-between border-t py-4">
                  <Link to="/" search={{ q: "", categoria: "", pagina: 1 }} className="text-sm font-semibold text-brand hover:underline">
                    Continuar comprando
                  </Link>
                  <button type="button" onClick={clear} className="text-sm text-muted-foreground hover:text-destructive">
                    Esvaziar carrinho
                  </button>
                </div>
              </div>
              <aside className="h-fit space-y-4 rounded-2xl border bg-card p-5 shadow-card lg:sticky lg:top-24">
                <h2 className="font-bold text-primary">Resumo do pedido</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Itens</dt>
                    <dd className="font-semibold">{itemCount}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Produtos</dt>
                    <dd className="font-semibold tabular-nums">{formatBRL(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Frete</dt>
                    <dd className="font-semibold tabular-nums">{formatBRL(STORE.freightFixed)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t pt-3">
                    <dt className="font-semibold text-primary">Total</dt>
                    <dd className="text-2xl font-extrabold text-primary">{formatBRL(subtotal + STORE.freightFixed)}</dd>
                  </div>
                </dl>
                <Button asChild variant="brand" size="xl" className="w-full">
                  <Link to="/checkout">Finalizar compra</Link>
                </Button>
                <ResearchNotice compact />
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
