import { Link } from "wouter";
import { Inbox, Search } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, labelOf, APPLICATION_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { nouvelle: "warning", acceptee: "success", refusee: "danger" };

export default function TenantApplications() {
  const list = trpc.applications.listSent.useQuery();

  return (
    <AppShell role="locataire" title="Mes demandes" subtitle="Vos demandes de location envoyées">
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger vos demandes." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="Aucune demande envoyée"
          description="Parcourez le catalogue et envoyez une demande depuis la fiche d'un logement qui vous intéresse."
          action={
            <Button asChild>
              <Link to="/biens">
                <Search className="h-4 w-4" />
                Parcourir les biens
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {(list.data ?? []).map((a) => (
            <div key={a.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base">{a.propertyTitle}</h3>
                    <Badge tone={TONE[a.status] ?? "neutral"}>{labelOf(APPLICATION_STATUS, a.status)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[a.propertyQuartier, a.propertyCity].filter(Boolean).join(", ") || "—"}
                  </p>
                  {a.desiredMoveIn && (
                    <p className="mt-1 text-xs text-muted-foreground">Emménagement souhaité : {formatDate(a.desiredMoveIn)}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">Envoyée le {formatDate(a.createdAt)}</span>
              </div>
              {a.status === "acceptee" && (
                <p className="mt-3 rounded-xl bg-[hsl(152_55%_34%/0.10)] px-3.5 py-3 text-sm text-[hsl(152_55%_28%)]">
                  Votre demande a été acceptée. Le bailleur va préparer votre bail.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
