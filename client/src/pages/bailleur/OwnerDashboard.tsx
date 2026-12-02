import { Link } from "wouter";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Inbox,
  Percent,
  Plus,
  Receipt,
  ScrollText,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatMoney, formatPeriod, labelOf, APPLICATION_STATUS } from "@/lib/format";

export default function OwnerDashboard() {
  const dash = trpc.dashboard.owner.useQuery();

  return (
    <AppShell
      role="bailleur"
      title="Tableau de bord"
      subtitle="Vue d'ensemble de votre activité locative"
      actions={
        <Button asChild size="sm">
          <Link to="/bailleur/biens/nouveau">
            <Plus className="h-4 w-4" />
            Ajouter un bien
          </Link>
        </Button>
      }
    >
      {dash.isLoading ? (
        <LoadingBlock />
      ) : dash.isError ? (
        <ErrorBlock message="Impossible de charger le tableau de bord." />
      ) : dash.data ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={`Revenus encaissés — ${formatPeriod(dash.data.period)}`}
              value={formatMoney(dash.data.revenueMonth)}
              hint={`sur ${formatMoney(dash.data.expectedMonth)} attendus`}
              icon={<TrendingUp className="h-4.5 w-4.5" />}
              tone="success"
            />
            <StatCard
              label="Taux d'occupation"
              value={`${dash.data.occupancyRate} %`}
              hint={`${dash.data.occupiedProperties} / ${dash.data.publishedProperties} biens occupés`}
              icon={<Percent className="h-4.5 w-4.5" />}
              tone="primary"
            />
            <StatCard
              label="Loyers en retard"
              value={dash.data.overdueCount}
              hint={formatMoney(dash.data.overdueAmount)}
              icon={<AlertTriangle className="h-4.5 w-4.5" />}
              tone="danger"
            />
            <StatCard
              label="Baux actifs"
              value={dash.data.activeLeases}
              hint={`${dash.data.totalProperties} biens au total`}
              icon={<ScrollText className="h-4.5 w-4.5" />}
              tone="info"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Demandes récentes */}
            <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg">
                  <Inbox className="h-4.5 w-4.5 text-primary" />
                  Demandes récentes
                </h2>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/bailleur/demandes">
                    Tout voir
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
              {dash.data.recentApplications.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Aucune demande pour l'instant. Publiez vos biens pour en recevoir.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {dash.data.recentApplications.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3.5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{a.fullName}</p>
                        <p className="truncate text-xs text-muted-foreground">{a.propertyTitle}</p>
                      </div>
                      <Badge
                        tone={
                          a.status === "acceptee" ? "success" : a.status === "refusee" ? "danger" : "warning"
                        }
                      >
                        {labelOf(APPLICATION_STATUS, a.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Raccourcis */}
            <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <h2 className="text-lg">Actions rapides</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { to: "/bailleur/biens/nouveau", l: "Ajouter un bien", i: <Building2 className="h-4.5 w-4.5" /> },
                  { to: "/bailleur/baux/nouveau", l: "Créer un bail", i: <ScrollText className="h-4.5 w-4.5" /> },
                  { to: "/bailleur/paiements", l: "Gérer les loyers", i: <Receipt className="h-4.5 w-4.5" /> },
                  { to: "/bailleur/maintenance", l: "Maintenance", i: <Wrench className="h-4.5 w-4.5" /> },
                ].map((a) => (
                  <Link
                    key={a.to}
                    to={a.to}
                    className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {a.i}
                    </span>
                    {a.l}
                  </Link>
                ))}
              </div>
              {dash.data.openMaintenance > 0 && (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-[hsl(34_92%_52%/0.12)] px-3.5 py-2.5 text-sm text-[hsl(30_80%_30%)]">
                  <Wrench className="h-4 w-4" />
                  {dash.data.openMaintenance} signalement(s) de maintenance ouvert(s).
                </p>
              )}
            </section>
          </div>

          {dash.data.totalProperties === 0 && (
            <EmptyState
              icon={<Building2 className="h-6 w-6" />}
              title="Commencez par ajouter un bien"
              description="Ajoutez votre première chambre, studio ou appartement avec ses photos, puis publiez-le pour recevoir des demandes de location."
              action={
                <Button asChild>
                  <Link to="/bailleur/biens/nouveau">
                    <Plus className="h-4 w-4" />
                    Ajouter un bien
                  </Link>
                </Button>
              }
            />
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
