import { useState } from "react";
import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  CheckCircle2,
  FileSignature,
  FileText,
  Plus,
  Receipt,
  Trash2,
  Upload,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { uploadFile } from "@/lib/upload";
import {
  currentPeriod,
  DOC_CATEGORIES,
  formatDate,
  formatDateTime,
  formatMoney,
  formatPeriod,
  labelOf,
  LEASE_STATUS,
  PAYMENT_STATUS,
} from "@/lib/format";
import { SignaturePad } from "@/components/signature-pad";

const LEASE_TONE: Record<string, BadgeTone> = { brouillon: "neutral", actif: "success", termine: "info" };
const PAY_TONE: Record<string, BadgeTone> = { attendu: "warning", paye: "success", retard: "danger", partiel: "info" };

export default function LeaseDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const utils = trpc.useUtils();
  const lease = trpc.leases.get.useQuery({ id }, { enabled: Boolean(id) });

  const [docOpen, setDocOpen] = useState(false);
  const [docForm, setDocForm] = useState({ title: "", category: "bail", requiresSignature: true, fileUrl: "" });
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ period: currentPeriod(), amount: "", dueDate: "", method: "espece" });
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [signName, setSignName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);

  const invalidate = () => utils.leases.get.invalidate({ id });

  const addDoc = trpc.documents.create.useMutation({
    onSuccess: () => {
      invalidate();
      setDocOpen(false);
      setDocForm({ title: "", category: "bail", requiresSignature: true, fileUrl: "" });
    },
    onError: (e) => setError(e.message),
  });
  const delDoc = trpc.documents.remove.useMutation({ onSuccess: invalidate });
  const addPay = trpc.payments.create.useMutation({
    onSuccess: () => {
      invalidate();
      setPayOpen(false);
    },
    onError: (e) => setError(e.message),
  });
  const markPaid = trpc.payments.markPaid.useMutation({ onSuccess: invalidate });
  const signOwner = trpc.leases.signAsOwner.useMutation({ onSuccess: invalidate });

  async function onDocFile(files: FileList | null) {
    if (!files?.[0]) return;
    setUploading(true);
    try {
      const { publicPath } = await uploadFile(files[0], utils);
      setDocForm((f) => ({ ...f, fileUrl: publicPath }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec du téléversement");
    } finally {
      setUploading(false);
    }
  }

  if (lease.isLoading) {
    return (
      <AppShell role="bailleur" title="Bail">
        <LoadingBlock />
      </AppShell>
    );
  }
  if (lease.isError || !lease.data) {
    return (
      <AppShell role="bailleur" title="Bail">
        <ErrorBlock message="Bail introuvable." />
      </AppShell>
    );
  }

  const l = lease.data;

  return (
    <AppShell
      role="bailleur"
      title={l.reference}
      subtitle={`${l.propertyTitle} · ${l.tenantName}`}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to="/bailleur/baux">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* Infos du bail */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={LEASE_TONE[l.status] ?? "neutral"}>{labelOf(LEASE_STATUS, l.status)}</Badge>
              {l.signedByOwnerAt && <Badge tone="success">Signé par le bailleur</Badge>}
              {l.signedByTenantAt && <Badge tone="success">Signé par le locataire</Badge>}
            </div>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                { l: "Bien", v: `${l.propertyTitle} (${l.propertyType})` },
                { l: "Adresse", v: [l.propertyAddress, l.propertyCity].filter(Boolean).join(", ") || "—" },
                { l: "Locataire", v: l.tenantName },
                { l: "Contact", v: [l.tenantPhone, l.tenantEmail].filter(Boolean).join(" · ") || "—" },
                { l: "Début", v: formatDate(l.startDate) },
                { l: "Fin", v: l.endDate ? formatDate(l.endDate) : "Sans terme" },
                { l: "Loyer", v: formatMoney(l.rentAmount) },
                { l: "Charges", v: formatMoney(l.charges) },
                { l: "Caution", v: formatMoney(l.deposit) },
                { l: "Jour de paiement", v: `Le ${l.paymentDay} du mois` },
              ].map((r) => (
                <div key={r.l}>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{r.l}</dt>
                  <dd className="mt-0.5 text-sm font-medium">{r.v}</dd>
                </div>
              ))}
            </dl>
            <Separator className="my-5" />
            <div className="flex flex-wrap items-center gap-3">
              {l.signedByOwnerAt ? (
                <p className="flex items-center gap-2 text-sm text-[hsl(152_55%_30%)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Vous avez signé le {formatDateTime(l.signedByOwnerAt)}
                </p>
              ) : (
                <Button onClick={() => setSignOpen(true)} disabled={signOwner.isPending}>
                  <FileSignature className="h-4 w-4" />
                  Signer le bail (bailleur)
                </Button>
              )}
            </div>
          </section>

          {/* Documents */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg">
                <FileText className="h-4.5 w-4.5 text-primary" />
                Documents
              </h2>
              <Button size="sm" variant="outline" onClick={() => setDocOpen(true)}>
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </div>
            {l.documents.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Aucun document. Ajoutez le bail, l'état des lieux, le règlement ou une pièce d'identité à signer en ligne.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {l.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {labelOf(DOC_CATEGORIES, d.category)}
                        {d.requiresSignature ? " · à signer" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {d.status === "signe" ? (
                        <Badge tone="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Signé le {formatDate(d.signedAt)}
                        </Badge>
                      ) : d.requiresSignature ? (
                        <Badge tone="warning">En attente de signature</Badge>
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
                          if (confirm(`Supprimer « ${d.title} » ?`)) delDoc.mutate({ id: d.id });
                        }}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Paiements */}
        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg">
                <Receipt className="h-4.5 w-4.5 text-primary" />
                Paiements
              </h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPayForm({
                    period: currentPeriod(),
                    amount: String(l.rentAmount + l.charges),
                    dueDate: `${currentPeriod()}-${String(l.paymentDay).padStart(2, "0")}`,
                    method: "espece",
                  });
                  setPayOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Échéance
              </Button>
            </div>
            {l.payments.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Aucune échéance. Ajoutez-en une, ou générez les loyers du mois depuis la page Paiements.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {l.payments.map((p) => (
                  <li key={p.id} className="rounded-xl bg-muted/50 px-3.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium capitalize">{formatPeriod(p.period)}</span>
                      <Badge tone={PAY_TONE[p.status] ?? "neutral"}>{labelOf(PAYMENT_STATUS, p.status)}</Badge>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{formatMoney(p.amount)} · échéance {formatDate(p.dueDate)}</span>
                      {p.status !== "paye" && (
                        <button
                          onClick={() => markPaid.mutate({ id: p.id, method: "espece" })}
                          className="font-medium text-primary underline"
                        >
                          Marquer payé
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {/* Dialog document */}
      <Dialog
        open={docOpen}
        onClose={() => setDocOpen(false)}
        title="Ajouter un document"
        description="Bail, état des lieux, règlement, pièce d'identité…"
        footer={
          <>
            <Button variant="outline" onClick={() => setDocOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={addDoc.isPending || !docForm.title}
              onClick={() =>
                addDoc.mutate({
                  leaseId: id,
                  title: docForm.title,
                  category: docForm.category as "bail" | "etat_des_lieux" | "reglement" | "piece_identite" | "autre",
                  requiresSignature: docForm.requiresSignature,
                  fileUrl: docForm.fileUrl || undefined,
                })
              }
            >
              {addDoc.isPending ? "Ajout…" : "Ajouter"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="d-title">Titre *</Label>
            <Input id="d-title" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} placeholder="ex. Contrat de bail" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-cat">Catégorie</Label>
            <Select id="d-cat" value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}>
              {DOC_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={docForm.requiresSignature}
              onChange={(e) => setDocForm({ ...docForm, requiresSignature: e.target.checked })}
              className="h-4 w-4 rounded border-input accent-[hsl(172_55%_20%)]"
            />
            Le locataire doit signer ce document en ligne
          </label>
          <div className="space-y-1.5">
            <Label>Fichier (optionnel)</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3.5 py-3 text-sm text-muted-foreground hover:border-primary/50">
              <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => onDocFile(e.target.files)} disabled={uploading} />
              <Upload className="h-4 w-4" />
              {uploading ? "Téléversement…" : docForm.fileUrl ? "Fichier ajouté ✓" : "Choisir un fichier (PDF, image)"}
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>

      {/* Dialog signature bailleur */}
      <Dialog
        open={signOpen}
        onClose={() => setSignOpen(false)}
        title="Signer le bail"
        description="Saisissez votre nom puis signez dans le cadre."
        footer={
          <>
            <Button variant="outline" onClick={() => setSignOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={signOwner.isPending || !signName || !signature}
              onClick={() =>
                signOwner.mutate(
                  { id, signerName: signName, signatureDataUrl: signature! },
                  { onSuccess: () => setSignOpen(false) },
                )
              }
            >
              {signOwner.isPending ? "Signature…" : "Signer"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="owner-sign-name">Nom complet</Label>
            <Input id="owner-sign-name" value={signName} onChange={(e) => setSignName(e.target.value)} />
          </div>
          <SignaturePad onChange={setSignature} />
          <p className="text-xs text-muted-foreground">
            Signature électronique simple (nom + tracé), horodatée — non certifiée.
          </p>
        </div>
      </Dialog>

      {/* Dialog paiement */}
      <Dialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Nouvelle échéance"
        footer={
          <>
            <Button variant="outline" onClick={() => setPayOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={addPay.isPending}
              onClick={() =>
                addPay.mutate({
                  leaseId: id,
                  period: payForm.period,
                  amount: Number(payForm.amount) || 0,
                  dueDate: payForm.dueDate,
                  status: "attendu",
                })
              }
            >
              {addPay.isPending ? "Ajout…" : "Ajouter"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="p-period">Période (AAAA-MM)</Label>
            <Input id="p-period" value={payForm.period} onChange={(e) => setPayForm({ ...payForm, period: e.target.value })} placeholder="2026-12" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-amount">Montant (FCFA)</Label>
              <Input id="p-amount" type="number" min={0} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-due">Date d'échéance</Label>
              <Input id="p-due" type="date" value={payForm.dueDate} onChange={(e) => setPayForm({ ...payForm, dueDate: e.target.value })} />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>
    </AppShell>
  );
}
