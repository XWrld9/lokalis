import { Link } from "wouter";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  FileSignature,
  Home,
  Receipt,
  Search,
  Wrench,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/ui/stat-card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, formatMoney, formatPeriod, labelOf, PAYMENT_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { attendu: "warning", paye: "success", retard: "danger", partiel: "info" };

export default function TenantDashboard() {
  const dash = trpc.dashboard.tenant.useQuery();

  return (
    <AppShell role="locataire" title="Mon espace" subtitle="Votre logement, vos loyers et vos documents">
      {dash.isLoading ? (
        <LoadingBlock />
      ) : dash.isError ? (
        <ErrorBlock message="Impossible de charger votre espace." />
      ) : dash.data ? (
        <div className="space-y-8">
          {!dash.data.lease ? (
            <EmptyState
              icon={<Home className="h-6 w-6" />}
              title="Vous n'avez pas encore de bail"
              description="Parcourez le catalogue, envoyez une demande de location, et une fois acceptée votre bail apparaîtra ici."
              action={
                <Button asChild>
                  <Link to="/biens">
                    <Search className="h-4 w-4" />
                    Chercher un logement
                  </Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Mon logement"
                  value={<span className="text-xl">{dash.data.lease.propertyTitle}</span>}
                  hint={[dash.data.lease.propertyCity, dash.data.lease.propertyQuartier].filter(Boolean).join(", ")}
                  icon={<Building2 className="h-4.5 w-4.5" />}
                  tone="primary"
                />
                <StatCard
                  label="Loyer mensuel"
                  value={formatMoney(dash.data.lease.rentAmount + dash.data.lease.charges)}
                  hint={`dont ${formatMoney(dash.data.lease.charges)} de charges`}
                  icon={<Receipt className="h-4.5 w-4.5" />}
                  tone="accent"
                />
                <StatCard
                  label="Prochain loyer"
                  value={dash.data.nextPayment ? formatMoney(dash.data.nextPayment.amount) : "—"}
                  hint={
                    dash.data.nextPayment
                      ? `${formatPeriod(dash.data.nextPayment.period)} · échéance ${formatDate(dash.data.nextPayment.dueDate)}`
                      : "Aucune échéance à venir"
                  }
                  icon={<CalendarClock className="h-4.5 w-4.5" />}
                  tone="info"
                />
                <StatCard
                  label="Documents à signer"
                  value={dash.data.pendingDocuments}
                  hint={dash.data.pendingDocuments > 0 ? "Action requise" : "Tout est signé"}
                  icon={<FileSignature className="h-4.5 w-4.5" />}
                  tone={dash.data.pendingDocuments > 0 ? "danger" : "success"}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-lg">
                      <Receipt className="h-4.5 w-4.5 text-primary" />
                      Mes derniers loyers
                    </h2>
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/locataire/paiements">
                        Tout voir
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                  {dash.data.recentPayments.length === 0 ? (
                    <p className="mt-4 text-sm text-muted-foreground">Aucune échéance enregistrée pour l'instant.</p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {dash.data.recentPayments.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3.5 py-3">
                          <span className="text-sm font-medium capitalize">{formatPeriod(p.period)}</span>
                          <span className="flex items-center gap-3">
                            <span className="text-sm">{formatMoney(p.amount)}</span>
                            <Badge tone={TONE[p.status] ?? "neutral"}>{labelOf(PAYMENT_STATUS, p.status)}</Badge>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <h2 className="text-lg">Actions rapides</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[
                      { to: "/locataire/bail", l: "Mon bail", i: <FileSignature className="h-4.5 w-4.5" /> },
                      { to: "/locataire/documents", l: "Mes documents", i: <FileSignature className="h-4.5 w-4.5" /> },
                      { to: "/locataire/paiements", l: "Mes loyers", i: <Receipt className="h-4.5 w-4.5" /> },
                      { to: "/locataire/maintenance", l: "Signaler un problème", i: <Wrench className="h-4.5 w-4.5" /> },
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
                      {dash.data.openMaintenance} signalement(s) en cours de traitement.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      ) : null}
    </AppShell>
  );
}
