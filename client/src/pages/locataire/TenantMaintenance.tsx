import { useState } from "react";
import { Plus, Wrench } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, labelOf, MAINTENANCE_STATUS, PRIORITIES } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { ouvert: "warning", en_cours: "info", resolu: "success" };

export default function TenantMaintenance() {
  const utils = trpc.useUtils();
  const list = trpc.maintenance.myRequests.useQuery();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", priority: "normale" });
  const [error, setError] = useState<string | null>(null);

  const create = trpc.maintenance.create.useMutation({
    onSuccess: () => {
      utils.maintenance.myRequests.invalidate();
      setOpen(false);
      setForm({ title: "", description: "", priority: "normale" });
    },
    onError: (e) => setError(e.message),
  });

  return (
    <AppShell
      role="locataire"
      title="Signaler un problème"
      subtitle="Maintenance de votre logement"
      actions={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Nouveau signalement
        </Button>
      }
    >
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger vos signalements." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="Aucun signalement"
          description="Un problème dans votre logement (fuite, panne, électricité…) ? Ouvrez un signalement et suivez son traitement."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Nouveau signalement
            </Button>
          }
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
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Priorité {labelOf(PRIORITIES, m.priority).toLowerCase()}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
              </div>
              {m.description && (
                <p className="mt-3 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground text-pretty">{m.description}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Nouveau signalement"
        description="Décrivez le problème rencontré dans votre logement."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={create.isPending || !form.title}
              onClick={() => create.mutate({ title: form.title, description: form.description || undefined, priority: form.priority as "basse" | "normale" | "haute" })}
            >
              {create.isPending ? "Envoi…" : "Envoyer"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="m-title">Titre *</Label>
            <Input id="m-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="ex. Fuite sous l'évier" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-prio">Priorité</Label>
            <Select id="m-prio" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-desc">Description</Label>
            <Textarea id="m-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Décrivez le problème, sa localisation et depuis quand…" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>
    </AppShell>
  );
}
