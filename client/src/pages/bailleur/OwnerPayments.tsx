import { useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Receipt, RefreshCw, Trash2 } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import {
  currentPeriod,
  formatDate,
  formatMoney,
  formatPeriod,
  labelOf,
  PAYMENT_STATUS,
} from "@/lib/format";

const TONE: Record<string, BadgeTone> = { attendu: "warning", paye: "success", retard: "danger", partiel: "info" };

export default function OwnerPayments() {
  const utils = trpc.useUtils();
  const list = trpc.payments.list.useQuery();
  const leases = trpc.leases.list.useQuery();
  const [period, setPeriod] = useState(currentPeriod());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ leaseId: "", period: currentPeriod(), amount: "", dueDate: "", method: "espece" });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const invalidate = () => utils.payments.list.invalidate();
  const generate = trpc.payments.generateMonth.useMutation({
    onSuccess: (r) => {
      invalidate();
      setNotice(`${r.created} échéance(s) créée(s) pour ${formatPeriod(period)}.`);
    },
  });
  const refresh = trpc.payments.refreshOverdue.useMutation({
    onSuccess: (r) => {
      invalidate();
      setNotice(`${r.updated} échéance(s) passée(s) en retard.`);
    },
  });
  const markPaid = trpc.payments.markPaid.useMutation({ onSuccess: invalidate });
  const remove = trpc.payments.remove.useMutation({ onSuccess: invalidate });
  const create = trpc.payments.create.useMutation({
    onSuccess: () => {
      invalidate();
      setOpen(false);
    },
    onError: (e) => setError(e.message),
  });

  const rows = list.data ?? [];
  const totalPaid = rows.filter((r) => r.status === "paye").reduce((s, r) => s + r.amount, 0);
  const totalDue = rows.filter((r) => r.status !== "paye").reduce((s, r) => s + r.amount, 0);

  return (
    <AppShell
      role="bailleur"
      title="Paiements"
      subtitle="Suivi des loyers et des échéances"
      actions={
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Échéance
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
          <div className="space-y-1.5">
            <Label htmlFor="gen-period">Générer les loyers du mois</Label>
            <Input id="gen-period" value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="2026-12" className="w-40" />
          </div>
          <Button onClick={() => generate.mutate({ period })} disabled={generate.isPending}>
            <RefreshCw className="h-4 w-4" />
            {generate.isPending ? "Génération…" : "Générer"}
          </Button>
          <Button variant="outline" onClick={() => refresh.mutate()} disabled={refresh.isPending}>
            <AlertTriangle className="h-4 w-4" />
            Mettre à jour les retards
          </Button>
        </div>

        {notice && (
          <p className="flex items-center gap-2 rounded-xl bg-[hsl(152_55%_34%/0.10)] px-4 py-3 text-sm text-[hsl(152_55%_28%)]">
            <CheckCircle2 className="h-4 w-4" />
            {notice}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">Total encaissé</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[hsl(152_55%_30%)]">{formatMoney(totalPaid)}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">Reste à percevoir</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[hsl(30_80%_34%)]">{formatMoney(totalDue)}</p>
          </div>
        </div>

        {list.isLoading ? (
          <LoadingBlock />
        ) : list.isError ? (
          <ErrorBlock message="Impossible de charger les paiements." />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="Aucune échéance"
            description="Générez les loyers du mois pour créer automatiquement une échéance par bail actif, ou ajoutez-en une manuellement."
            action={
              <Button onClick={() => generate.mutate({ period })}>
                <RefreshCw className="h-4 w-4" />
                Générer les loyers du mois
              </Button>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Période</TH>
                <TH>Bien / Locataire</TH>
                <TH>Montant</TH>
                <TH>Échéance</TH>
                <TH>Statut</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium capitalize">{formatPeriod(p.period)}</TD>
                  <TD>
                    <span className="block text-sm">{p.propertyTitle}</span>
                    <span className="block text-xs text-muted-foreground">{p.tenantName}</span>
                  </TD>
                  <TD className="font-medium">{formatMoney(p.amount)}</TD>
                  <TD className="text-sm text-muted-foreground">{formatDate(p.dueDate)}</TD>
                  <TD>
                    <Badge tone={TONE[p.status] ?? "neutral"}>{labelOf(PAYMENT_STATUS, p.status)}</Badge>
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-1.5">
                      {p.status !== "paye" && (
                        <Button size="sm" variant="outline" onClick={() => markPaid.mutate({ id: p.id, method: "espece" })}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Payé
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => {
                          if (confirm("Supprimer cette échéance ?")) remove.mutate({ id: p.id });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Nouvelle échéance"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={create.isPending || !form.leaseId}
              onClick={() =>
                create.mutate({
                  leaseId: form.leaseId,
                  period: form.period,
                  amount: Number(form.amount) || 0,
                  dueDate: form.dueDate,
                  status: "attendu",
                })
              }
            >
              {create.isPending ? "Ajout…" : "Ajouter"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="l-lease">Bail *</Label>
            <Select
              id="l-lease"
              value={form.leaseId}
              onChange={(e) => {
                const l = (leases.data ?? []).find((x) => x.id === e.target.value);
                setForm((f) => ({
                  ...f,
                  leaseId: e.target.value,
                  amount: l ? String(l.rentAmount + l.charges) : f.amount,
                  dueDate: l ? `${f.period}-${String(l.paymentDay).padStart(2, "0")}` : f.dueDate,
                }));
              }}
            >
              <option value="">Sélectionner un bail…</option>
              {(leases.data ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.reference} — {l.tenantName}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="l-period">Période (AAAA-MM)</Label>
              <Input id="l-period" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="l-amount">Montant (FCFA)</Label>
              <Input id="l-amount" type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="l-due">Date d'échéance</Label>
              <Input id="l-due" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>
    </AppShell>
  );
}
