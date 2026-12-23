import { Link, useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import logoMarkAsset from "@/assets/logo-mark.png";
import { STORE } from "@/config/store";

const logoMark = logoMarkAsset;

export function Logo({
  inverted = false,
  secretAdminAccess = false,
}: {
  inverted?: boolean;
  secretAdminAccess?: boolean;
}) {
  const navigate = useNavigate();
  const clickCount = useRef(0);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!secretAdminAccess) return;

    event.preventDefault();
    clickCount.current += 1;

    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      clickCount.current = 0;
    }, 1800);

    if (clickCount.current >= 5) {
      clickCount.current = 0;
      if (resetTimer.current) clearTimeout(resetTimer.current);
      navigate({ to: "/admin" });
    }
  };

  return (
    <Link
      to="/"
      onClick={handleLogoClick}
      className="flex min-w-0 items-center gap-2.5"
      aria-label={secretAdminAccess ? `${STORE.name} — acesso administrativo` : `${STORE.name} — início`}
    >
      <img
        src={logoMark}
        alt=""
        width={40}
        height={40}
        className="size-10 shrink-0 rounded-lg bg-primary object-cover shadow-card"
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span className={`truncate text-[17px] font-extrabold tracking-tight ${inverted ? "text-primary-foreground" : "text-primary"}`}>
          Core<span className={inverted ? "text-gold" : "text-brand"}>Peptides</span>
        </span>
        <span className={`mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.18em] ${inverted ? "text-topbar-foreground" : "text-muted-foreground"}`}>
          Research grade
        </span>
      </span>
    </Link>
  );
}
