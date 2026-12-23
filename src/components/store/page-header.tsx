import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({ title, description, crumb }: { title: string; description?: string; crumb: string }) {
  return (
    <section className="border-b bg-band">
      <div className="container-store py-10 sm:py-14">
        <nav aria-label="Trilha" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-brand">Início</Link>
          <ChevronRight className="size-3" />
          <span className="text-foreground">{crumb}</span>
        </nav>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>}
      </div>
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">{children}</div>;
}
