import { Link } from "@tanstack/react-router";
import { categories } from "@/data/categories";
import { STORE } from "@/config/store";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-gold bg-primary text-topbar-foreground">
      <div className="container-store grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo inverted secretAdminAccess />
          {STORE.tagline ? (
            <p className="mt-4 text-sm leading-relaxed text-topbar-foreground/70">{STORE.tagline}.</p>
          ) : null}
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Categorias</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to="/" search={{ q: "", categoria: c.id, pagina: 1 }} className="text-topbar-foreground/70 hover:text-gold">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Institucional</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link to="/sobre" className="text-topbar-foreground/70 hover:text-gold">Sobre nós</Link></li>
            <li><Link to="/feedback" className="text-topbar-foreground/70 hover:text-gold">Feedback dos clientes</Link></li>
            <li><Link to="/suporte" className="text-topbar-foreground/70 hover:text-gold">Suporte</Link></li>
            <li><Link to="/carrinho" className="text-topbar-foreground/70 hover:text-gold">Carrinho</Link></li>
            <li><Link to="/termos" className="text-topbar-foreground/70 hover:text-gold">Termos de Uso</Link></li>
            <li><Link to="/privacidade" className="text-topbar-foreground/70 hover:text-gold">Política de Privacidade</Link></li>
            <li><Link to="/troca" className="text-topbar-foreground/70 hover:text-gold">Política de Troca e Devolução</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Grupo VIP</h3>
          <ul className="mt-4 space-y-3 text-sm text-topbar-foreground/70">
            <li>
              <a
                href="https://chat.whatsapp.com/BKDx6AczJ56CBYn2Huwj7S"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#25D366] px-5 text-sm font-bold text-white transition hover:bg-[#1da851]"
              >
                Entre no nosso grupo
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 bg-black">
        <div className="container-store py-6">
          <p className="text-[11px] leading-relaxed text-topbar-foreground/60">
            <strong className="text-primary-foreground">Aviso:</strong> {STORE.researchNotice}
          </p>
          <p className="mt-3 text-[11px] text-topbar-foreground/60">
            © {new Date().getFullYear()} {STORE.name}. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
