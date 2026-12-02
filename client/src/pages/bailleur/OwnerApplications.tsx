import { Check, Inbox, Mail, Phone, X } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, labelOf, APPLICATION_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { nouvelle: "warning", acceptee: "success", refusee: "danger" };

export default function OwnerApplications() {
  const utils = trpc.useUtils();
  const list = trpc.applications.listMine.useQuery();
  const setStatus = trpc.applications.setStatus.useMutation({
    onSuccess: () => utils.applications.listMine.invalidate(),
  });

  return (
    <AppShell role="bailleur" title="Demandes de location" subtitle="Les candidatures reçues sur vos biens">
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger les demandes." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="Aucune demande reçue"
          description="Publiez vos biens pour que les locataires puissent envoyer une demande depuis la fiche du logement."
        />
      ) : (
        <div className="space-y-4">
          {(list.data ?? []).map((a) => (
            <div key={a.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base">{a.fullName}</h3>
                    <Badge tone={TONE[a.status] ?? "neutral"}>{labelOf(APPLICATION_STATUS, a.status)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {a.propertyTitle} · {a.propertyCity ?? ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {a.email && (
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {a.email}
                      </span>
                    )}
                    {a.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {a.phone}
                      </span>
                    )}
                    {a.desiredMoveIn && <span>Emménagement : {formatDate(a.desiredMoveIn)}</span>}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">Reçue le {formatDate(a.createdAt)}</span>
              </div>
              {a.message && (
                <p className="mt-3 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground text-pretty">{a.message}</p>
              )}
              {a.status === "nouvelle" && (
                <div className="mt-4 flex gap-2 border-t border-border pt-3">
                  <Button size="sm" onClick={() => setStatus.mutate({ id: a.id, status: "acceptee" })}>
                    <Check className="h-4 w-4" />
                    Accepter
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "refusee" })}>
                    <X className="h-4 w-4" />
                    Refuser
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
