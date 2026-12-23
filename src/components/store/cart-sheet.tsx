import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/hooks/use-cart";
import { formatBRL } from "@/lib/cart";
import { CartLines } from "./cart-lines";

export function CartSheet() {
  const { isOpen, setOpen, items, itemCount, subtotal } = useCart();
  const close = () => setOpen(false);
  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4 text-left">
          <SheetTitle className="text-primary">Seu carrinho</SheetTitle>
          <SheetDescription>
            {itemCount === 0 ? "Nenhum item adicionado." : `${itemCount} ${itemCount === 1 ? "item" : "itens"}`}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
              <ShoppingBag className="size-6" />
            </span>
            <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>
            <Button asChild onClick={close}>
              <Link to="/" search={{ q: "", categoria: "", pagina: 1 }}>Ver catálogo</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              <CartLines onNavigate={close} />
            </div>
            <div className="space-y-3 border-t bg-surface px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-xl font-extrabold text-primary">{formatBRL(subtotal)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">Frete e prazo combinados no atendimento.</p>
              <Button asChild variant="brand" size="xl" className="w-full" onClick={close}>
                <Link to="/checkout">Finalizar compra</Link>
              </Button>
              <Button asChild variant="outline" className="w-full" onClick={close}>
                <Link to="/carrinho">Ver carrinho completo</Link>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
