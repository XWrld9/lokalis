import { useState } from "react";
import { CheckCircle2, FileText, Plus, Trash2, Upload } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { uploadFile } from "@/lib/upload";
import { DOC_CATEGORIES, formatDate, labelOf } from "@/lib/format";

export default function OwnerDocuments() {
  const utils = trpc.useUtils();
  const list = trpc.documents.list.useQuery();
  const leases = trpc.leases.list.useQuery();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ leaseId: "", title: "", category: "bail", requiresSignature: true, fileUrl: "" });
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const create = trpc.documents.create.useMutation({
    onSuccess: () => {
      utils.documents.list.invalidate();
      setOpen(false);
      setForm({ leaseId: "", title: "", category: "bail", requiresSignature: true, fileUrl: "" });
    },
    onError: (e) => setError(e.message),
  });
  const remove = trpc.documents.remove.useMutation({ onSuccess: () => utils.documents.list.invalidate() });

  async function onFile(files: FileList | null) {
    if (!files?.[0]) return;
    setUploading(true);
    try {
      const { publicPath } = await uploadFile(files[0], utils);
      setForm((f) => ({ ...f, fileUrl: publicPath }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec du téléversement");
    } finally {
      setUploading(false);
    }
  }

  return (
    <AppShell
      role="bailleur"
      title="Documents"
      subtitle="Baux, états des lieux, règlements et pièces d'identité"
      actions={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Ajouter un document
        </Button>
      }
    >
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger les documents." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Aucun document"
          description="Ajoutez les documents liés à vos baux : contrat, état des lieux, règlement intérieur, pièce d'identité. Ceux marqués « à signer » apparaîtront dans l'espace du locataire."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Ajouter un document
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {(list.data ?? []).map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{d.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {labelOf(DOC_CATEGORIES, d.category)}
                    {d.leaseReference ? ` · ${d.leaseReference}` : ""}
                    {d.propertyTitle ? ` · ${d.propertyTitle}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {d.status === "signe" ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Signé le {formatDate(d.signedAt)}
                  </Badge>
                ) : d.requiresSignature ? (
                  <Badge tone="warning">À signer</Badge>
                ) : (
                  <Badge tone="neutral">Non signé</Badge>
                )}
                {d.fileUrl && (
                  <a href={d.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary underline">
                    Ouvrir
                  </a>
                )}
                <button
                  onClick={() => {
                    if (confirm(`Supprimer « ${d.title} » ?`)) remove.mutate({ id: d.id });
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ajouter un document"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button disabled={create.isPending || !form.title} onClick={() => create.mutate({ leaseId: form.leaseId || undefined, title: form.title, category: form.category as "bail" | "etat_des_lieux" | "reglement" | "piece_identite" | "autre", requiresSignature: form.requiresSignature, fileUrl: form.fileUrl || undefined })}>
              {create.isPending ? "Ajout…" : "Ajouter"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="d-lease">Bail associé</Label>
            <Select id="d-lease" value={form.leaseId} onChange={(e) => setForm({ ...form, leaseId: e.target.value })}>
              <option value="">Aucun (document général)</option>
              {(leases.data ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.reference} — {l.tenantName}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-title">Titre *</Label>
            <Input id="d-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="ex. Règlement intérieur" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-cat">Catégorie</Label>
            <Select id="d-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {DOC_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={form.requiresSignature} onChange={(e) => setForm({ ...form, requiresSignature: e.target.checked })} className="h-4 w-4 rounded border-input accent-[hsl(172_55%_20%)]" />
            Le locataire doit signer ce document en ligne
          </label>
          <div className="space-y-1.5">
            <Label>Fichier (optionnel)</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3.5 py-3 text-sm text-muted-foreground hover:border-primary/50">
              <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => onFile(e.target.files)} disabled={uploading} />
              <Upload className="h-4 w-4" />
              {uploading ? "Téléversement…" : form.fileUrl ? "Fichier ajouté ✓" : "Choisir un fichier (PDF, image)"}
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>
    </AppShell>
  );
}
