import { Link, useLocation } from "wouter";
import type { ReactNode } from "react";
import {
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  Sun,
  Users,
  Wrench,
  Inbox,
  Home as HomeIcon,
  ScrollText,
} from "lucide-react";
import { useAuth } from "@/_core/useAuth";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

type NavItem = { href: string; label: string; icon: ReactNode };

const BAILLEUR_NAV: NavItem[] = [
  { href: "/bailleur", label: "Tableau de bord", icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
  { href: "/bailleur/biens", label: "Mes biens", icon: <Building2 className="h-4.5 w-4.5" /> },
  { href: "/bailleur/locataires", label: "Locataires", icon: <Users className="h-4.5 w-4.5" /> },
  { href: "/bailleur/baux", label: "Baux", icon: <ScrollText className="h-4.5 w-4.5" /> },
  { href: "/bailleur/paiements", label: "Paiements", icon: <Receipt className="h-4.5 w-4.5" /> },
  { href: "/bailleur/documents", label: "Documents", icon: <FileText className="h-4.5 w-4.5" /> },
  { href: "/bailleur/demandes", label: "Demandes", icon: <Inbox className="h-4.5 w-4.5" /> },
  { href: "/bailleur/maintenance", label: "Maintenance", icon: <Wrench className="h-4.5 w-4.5" /> },
];

const LOCATAIRE_NAV: NavItem[] = [
  { href: "/locataire", label: "Tableau de bord", icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
  { href: "/locataire/bail", label: "Mon bail", icon: <ScrollText className="h-4.5 w-4.5" /> },
  { href: "/locataire/paiements", label: "Mes loyers", icon: <Receipt className="h-4.5 w-4.5" /> },
  { href: "/locataire/documents", label: "Documents", icon: <FileText className="h-4.5 w-4.5" /> },
  { href: "/locataire/demandes", label: "Mes demandes", icon: <Inbox className="h-4.5 w-4.5" /> },
  { href: "/locataire/maintenance", label: "Signaler un problème", icon: <Wrench className="h-4.5 w-4.5" /> },
];

export function AppShell({
  children,
  role,
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  role: "bailleur" | "locataire";
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [location, navigate] = useLocation();
  const nav = role === "bailleur" ? BAILLEUR_NAV : LOCATAIRE_NAV;

  async function onLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Barre latérale */}
      <aside className="border-b border-border bg-card lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-4 lg:px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold">
              Lokali<span className="text-accent">s</span>
            </span>
          </Link>
          <button
            onClick={toggle}
            aria-label="Basculer le thème"
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
          >
            {theme === "dark" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
        </div>

        <div className="px-3 pb-3">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {initials(user?.name ?? user?.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user?.name ?? "Mon compte"}</p>
              <p className="truncate text-xs text-muted-foreground">
                {role === "bailleur" ? "Bailleur" : "Locataire"}
              </p>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {nav.map((n) => {
              const active = location === n.href;
              return (
                <Link
                  key={n.href}
                  to={n.href}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {n.icon}
                  <span className="whitespace-nowrap">{n.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 hidden border-t border-border pt-3 lg:block">
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <HomeIcon className="h-4.5 w-4.5" />
              Site public
            </Link>
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4.5 w-4.5" />
              Déconnexion
            </button>
          </div>
        </div>
      </aside>

      {/* Contenu */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div>
              <h1 className="text-2xl sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2">
              {actions}
              <button
                onClick={onLogout}
                className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
                aria-label="Déconnexion"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </header>
        <div className="px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
