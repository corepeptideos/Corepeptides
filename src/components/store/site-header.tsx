import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { PRIMARY_SELLER } from "@/config/store";
import { useCart } from "@/hooks/use-cart";
import { searchSite, type SiteSearchResult } from "@/lib/site-search";
import { cn } from "@/lib/utils";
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

// ==========================================
// CAMPO DE PESQUISA (BUSCA GERAL DO SITE)
// ==========================================

// A busca do cabeçalho procura páginas e seções do site (pedido, frete,
// Pix, dose, grupo...), não produtos — o catálogo já tem a pesquisa
// dele (CatalogBrowser). Ao digitar aparece um dropdown com os
// resultados; Enter vai para o primeiro, clicar navega direto.
function SearchForm({ onDone, className }: { onDone?: () => void; className?: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchSite(q), [q]);
  const showDropdown = open && q.trim() !== "";

  // Fecha o dropdown ao clicar fora dele.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open ]);

  const go = (item: SiteSearchResult) => {
    setQ("");
    setOpen(false);
    onDone?.();
    // O catálogo ("/") exige os parâmetros de busca; as outras rotas não.
    // O hash só vai quando existe (o projeto usa exactOptionalPropertyTypes).
    const hash = item.hash ? { hash: item.hash } : {};
    const done =
      item.to === "/"
        ? navigate({ to: "/", search: { q: "", categoria: "", pagina: 1 }, ...hash })
        : navigate({ to: item.to, ...hash });
    void done.then(() => {
      // O roteador já rola até a âncora; o fallback cobre o caso de já
      // estar na mesma página.
      if (item.hash) {
        document.getElementById(item.hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0 });
      }
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const target = results[active] ?? results[0];
    if (target) go(target);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <form onSubmit={submit} role="search">
        <label className="relative block">
          <span className="sr-only">Pesquisar no site</span>

          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Buscar no site…"
            autoComplete="off"
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls="site-search-results"
            aria-activedescendant={
              showDropdown && results[active] ? `site-search-${active}` : undefined
            }
            className="h-10 w-full rounded-lg border bg-surface pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:bg-card"
          />
        </label>
      </form>

      {showDropdown && (
        <div
          id="site-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-card shadow-lg"
        >
          {results.length === 0 ? (
            <div className="px-4 py-3">
              <p className="text-sm font-semibold text-primary">Nada encontrado no site</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Tente outro termo ou{" "}
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    go({ title: "Catálogo", description: "", to: "/", keywords: "" });
                  }}
                  className="font-semibold text-brand hover:underline"
                >
                  veja o catálogo
                </button>
                .
              </p>
            </div>
          ) : (
            <ul>
              {results.map((item, i) => (
                <li key={`${item.to}-${item.hash ?? ""}-${item.title}`}>
                  <button
                    type="button"
                    id={`site-search-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      go(item);
                    }}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 px-4 py-2.5 text-left",
                      i === active && "bg-secondary",
                    )}
                  >
                    <span className="text-sm font-semibold text-primary">{item.title}</span>
                    <span className="text-xs leading-snug text-muted-foreground">
                      {item.description}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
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
