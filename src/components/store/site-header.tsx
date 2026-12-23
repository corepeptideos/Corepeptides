import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { PRIMARY_SELLER } from "@/config/store";
import { useCart } from "@/hooks/use-cart";
import { Logo } from "./logo";
import { WhatsAppIcon } from "./whatsapp-icon";

// ==========================================
// MENU DE NAVEGAÇÃO
// ALTERE OS NOMES DAS ABAS AQUI
// ==========================================

// Menu de navegação: somente as 4 opções, nesta ordem.
// Catálogo aponta para a página inicial ("/"), que agora é o catálogo.
const nav = [
  { to: "/", label: "Catálogo", type: "route" },
  { to: "/sobre", label: "Sobre nós", type: "route" },
  { to: "/feedback", label: "Feedback dos clientes", type: "route" },
  { to: "/suporte", label: "Suporte", type: "route" },
] as const;

// ==========================================
// LINKS DO MENU
// ==========================================

function NavLinks({ onClick, vertical = false }: { onClick?: () => void; vertical?: boolean }) {
  return (
    <>
      {nav.map((item) =>
        item.to === "/" ? (
          <Link
            key={item.to}
            to="/"
            search={{ q: "", categoria: "", pagina: 1 }}
            onClick={onClick}
            className={
              vertical
                ? "rounded-md px-3 py-2.5 text-sm font-semibold text-primary hover:bg-secondary"
                : "text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            }
            activeProps={{ className: "!text-brand" }}
            activeOptions={{ exact: true }}
          >
            {item.label}
          </Link>
        ) : (
          <Link
            key={item.to}
            to={item.to}
            onClick={onClick}
            className={
              vertical
                ? "rounded-md px-3 py-2.5 text-sm font-semibold text-primary hover:bg-secondary"
                : "text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            }
            activeProps={{ className: "!text-brand" }}
            activeOptions={{ exact: true }}
          >
            {item.label}
          </Link>
        ),
      )}
    </>
  );
}

// ==========================================
// CAMPO DE PESQUISA
// ==========================================

function SearchForm({ onDone, className }: { onDone?: () => void; className?: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();

    navigate({
      to: "/",
      search: {
        q: q.trim(),
        categoria: "",
        pagina: 1,
      },
    });

    onDone?.();
  };

  return (
    <form onSubmit={submit} role="search" className={className}>
      <label className="relative block">
        <span className="sr-only">Pesquisar produtos</span>

        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar peptídeo, CAS…"
          className="h-10 w-full rounded-lg border bg-surface pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:bg-card"
        />
      </label>
    </form>
  );
}

// ==========================================
// CABEÇALHO PRINCIPAL
// ==========================================

export function SiteHeader() {
  const { itemCount, setOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      {/* =====================================
          BARRA SUPERIOR PRETA
      ====================================== */}

      <div className="border-b border-gold/30 bg-topbar text-topbar-foreground">
        <div className="container-store flex h-9 items-center justify-center gap-6 text-[11px] font-medium sm:justify-between">
          {/* AVISO DA LOJA */}

          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-gold" />
            Produtos exclusivos - Máxima pureza (99%)
          </span>

          {/* ENVIO E WHATSAPP */}

          <span className="hidden items-center gap-5 sm:flex">
            <span className="flex items-center gap-1.5">
              <Truck className="size-3.5" />
              Envio para todo o Brasil
            </span>

            <a
              href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-gold"
            >
              <WhatsAppIcon className="size-3.5" />
              WhatsApp
            </a>
          </span>
        </div>
      </div>

      {/* =====================================
          MENU PRINCIPAL
      ====================================== */}

      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="container-store grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 lg:flex lg:justify-between">
          {/* LOGO E MENU MOBILE */}

          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 lg:hidden"
                  aria-label="Abrir menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>

              <SheetContent side="left" className="w-80">
                <SheetHeader className="text-left">
                  <SheetTitle>
                    <Logo />
                  </SheetTitle>
                </SheetHeader>

                <SearchForm onDone={() => setMenuOpen(false)} className="mt-6" />

                <nav className="mt-4 flex flex-col">
                  <NavLinks vertical onClick={() => setMenuOpen(false)} />
                </nav>

                {/* WHATSAPP NO MENU MOBILE */}

                <Button asChild variant="whatsapp" className="mt-6 w-full">
                  <a
                    href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <WhatsAppIcon className="size-4" />
                    Falar pelo WhatsApp
                  </a>
                </Button>
              </SheetContent>
            </Sheet>

            <Logo />
          </div>

          {/* NAVEGAÇÃO DESKTOP */}

          <nav className="hidden items-center gap-6 lg:flex">
            <NavLinks />
          </nav>

          {/* PESQUISA, WHATSAPP E CARRINHO */}

          <div className="flex shrink-0 items-center gap-2">
            <SearchForm className="hidden w-56 md:block xl:w-64" />

            {/* BOTÃO WHATSAPP - SEM EXIBIR O NÚMERO */}

            <a
              href={`https://wa.me/${PRIMARY_SELLER.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Fale conosco pelo WhatsApp"
              className="hidden items-center gap-2 rounded-lg border px-3 py-1.5 transition-colors hover:border-gold xl:flex"
            >
              <WhatsAppIcon className="size-5 text-brand" />

              <span className="flex flex-col leading-tight">
                <span className="text-[10px] font-medium text-muted-foreground">Fale conosco</span>

                <span className="text-xs font-semibold text-primary">WhatsApp</span>
              </span>
            </a>

            {/* CARRINHO */}

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="relative grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-brand"
              aria-label={`Abrir carrinho (${itemCount} itens)`}
            >
              <ShoppingCart className="size-[18px]" />

              {itemCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-5 text-gold-foreground">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
