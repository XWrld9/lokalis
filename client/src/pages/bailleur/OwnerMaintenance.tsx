import { Wrench } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, labelOf, MAINTENANCE_STATUS, PRIORITIES } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { ouvert: "warning", en_cours: "info", resolu: "success" };
const PRIO_TONE: Record<string, BadgeTone> = { basse: "neutral", normale: "info", haute: "danger" };

export default function OwnerMaintenance() {
  const utils = trpc.useUtils();
  const list = trpc.maintenance.list.useQuery();
  const setStatus = trpc.maintenance.setStatus.useMutation({
    onSuccess: () => utils.maintenance.list.invalidate(),
  });

  return (
    <AppShell role="bailleur" title="Maintenance" subtitle="Signalements de problème des locataires">
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger les signalements." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="Aucun signalement"
          description="Les problèmes signalés par vos locataires depuis leur espace apparaîtront ici."
        />
      ) : (
        <div className="space-y-4">
          {(list.data ?? []).map((m) => (
            <div key={m.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base">{m.title}</h3>
                    <Badge tone={TONE[m.status] ?? "neutral"}>{labelOf(MAINTENANCE_STATUS, m.status)}</Badge>
                    <Badge tone={PRIO_TONE[m.priority] ?? "neutral"}>Priorité {labelOf(PRIORITIES, m.priority).toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {m.propertyTitle ?? "—"} · {m.tenantName ?? "—"}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
              </div>
              {m.description && (
                <p className="mt-3 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground text-pretty">{m.description}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                {m.status !== "en_cours" && m.status !== "resolu" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: m.id, status: "en_cours" })}>
                    Prendre en charge
                  </Button>
                )}
                {m.status !== "resolu" && (
                  <Button size="sm" onClick={() => setStatus.mutate({ id: m.id, status: "resolu" })}>
                    Marquer résolu
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
