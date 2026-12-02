import { Link } from "wouter";
import { FileSignature, Plus, ScrollText, Trash2 } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, formatMoney, labelOf, LEASE_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { brouillon: "neutral", actif: "success", termine: "info" };

export default function OwnerLeases() {
  const utils = trpc.useUtils();
  const list = trpc.leases.list.useQuery();
  const remove = trpc.leases.remove.useMutation({ onSuccess: () => utils.leases.list.invalidate() });

  return (
    <AppShell
      role="bailleur"
      title="Baux"
      subtitle="Contrats de location et signatures"
      actions={
        <Button asChild size="sm">
          <Link to="/bailleur/baux/nouveau">
            <Plus className="h-4 w-4" />
            Créer un bail
          </Link>
        </Button>
      }
    >
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger les baux." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title="Aucun bail pour l'instant"
          description="Créez un bail en rattachant un bien à un locataire. Vous pourrez ensuite y ajouter les documents à signer en ligne."
          action={
            <Button asChild>
              <Link to="/bailleur/baux/nouveau">
                <Plus className="h-4 w-4" />
                Créer un bail
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {(list.data ?? []).map((l) => (
            <div key={l.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base">{l.reference}</h3>
                    <Badge tone={TONE[l.status] ?? "neutral"}>{labelOf(LEASE_STATUS, l.status)}</Badge>
                    {l.signedByOwnerAt && l.signedByTenantAt && (
                      <Badge tone="success">
                        <FileSignature className="h-3 w-3" />
                        Signé par les deux parties
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {l.propertyTitle} · {l.tenantName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Du {formatDate(l.startDate)} {l.endDate ? `au ${formatDate(l.endDate)}` : "(sans terme)"} · paiement le {l.paymentDay}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl font-semibold">{formatMoney(l.rentAmount + l.charges)}</p>
                  <p className="text-xs text-muted-foreground">par mois</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/bailleur/baux/${l.id}`}>Ouvrir le bail</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    if (confirm(`Supprimer le bail ${l.reference} ?`)) remove.mutate({ id: l.id });
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Supprimer
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
