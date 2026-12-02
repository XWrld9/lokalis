import { Link, useLocation } from "wouter";
import { Building2, Menu, Moon, Sun, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/useAuth";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/biens", label: "Biens disponibles" },
  { href: "/comment-ca-marche", label: "Comment ça marche" },
];

export function SiteHeader() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            Lokali<span className="text-accent">s</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              to={n.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                location === n.href
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label="Basculer le thème"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {theme === "dark" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
          {user ? (
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/espace">Mon espace</Link>
            </Button>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link to="/connexion">Connexion</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/inscription">Créer un compte</Link>
              </Button>
            </div>
          )}
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                to={n.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
              {user ? (
                <Button asChild size="sm">
                  <Link to="/espace" onClick={() => setOpen(false)}>
                    Mon espace
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/connexion" onClick={() => setOpen(false)}>
                      Connexion
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to="/inscription" onClick={() => setOpen(false)}>
                      Créer un compte
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold">
              Lokali<span className="text-accent">s</span>
            </span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground text-pretty">
            La plateforme de gestion locative : publiez vos biens, gérez vos locataires, vos baux
            et vos loyers en ligne.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Navigation</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/biens" className="hover:text-foreground">
                Biens disponibles
              </Link>
            </li>
            <li>
              <Link to="/comment-ca-marche" className="hover:text-foreground">
                Comment ça marche
              </Link>
            </li>
            <li>
              <Link to="/inscription" className="hover:text-foreground">
                Créer un compte
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Bon à savoir</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>Les loyers sont suivis, pas débités en ligne.</li>
            <li>Signature électronique simple (nom + tracé).</li>
            <li>Aucun email ni SMS automatique.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Lokalis — Gestion locative en ligne.
      </div>
    </footer>
  );
}
