import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Save } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBlock } from "@/components/ui/spinner";
import { LEASE_STATUS, todayISO } from "@/lib/format";

export default function LeaseForm() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const props = trpc.properties.listMine.useQuery();
  const tenants = trpc.tenants.list.useQuery();

  const [form, setForm] = useState({
    propertyId: "",
    tenantId: "",
    reference: `BAIL-${new Date().getFullYear()}-${Math.floor(Math.random() * 900 + 100)}`,
    startDate: todayISO(),
    endDate: "",
    rentAmount: "",
    charges: "0",
    deposit: "0",
    paymentDay: "1",
    status: "brouillon",
  });
  const [error, setError] = useState<string | null>(null);

  const create = trpc.leases.create.useMutation({
    onSuccess: (row) => {
      utils.leases.list.invalidate();
      navigate(`/bailleur/baux/${row.id}`);
    },
    onError: (e) => setError(e.message),
  });

  const noProps = (props.data ?? []).length === 0;
  const noTenants = (tenants.data ?? []).length === 0;

  function onPropertyChange(pid: string) {
    const p = (props.data ?? []).find((x) => x.id === pid);
    setForm((f) => ({
      ...f,
      propertyId: pid,
      rentAmount: p ? String(p.rentAmount) : f.rentAmount,
      charges: p ? String(p.charges) : f.charges,
      deposit: p ? String(p.deposit) : f.deposit,
    }));
  }

  return (
    <AppShell
      role="bailleur"
      title="Créer un bail"
      subtitle="Rattachez un bien à un locataire"
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to="/bailleur/baux">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
        </Button>
      }
    >
      {noProps || noTenants ? (
        <EmptyState
          icon={<Save className="h-6 w-6" />}
          title="Il manque un bien ou un locataire"
          description={
            noProps && noTenants
              ? "Créez d'abord un bien et une fiche locataire pour pouvoir établir un bail."
              : noProps
                ? "Créez d'abord un bien à louer."
                : "Créez d'abord une fiche locataire."
          }
          action={
            <div className="flex gap-2">
              {noProps && (
                <Button asChild>
                  <Link to="/bailleur/biens/nouveau">Ajouter un bien</Link>
                </Button>
              )}
              {noTenants && (
                <Button asChild variant="outline">
                  <Link to="/bailleur/locataires">Ajouter un locataire</Link>
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <form
          className="max-w-2xl space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            create.mutate({
              propertyId: form.propertyId,
              tenantId: form.tenantId,
              reference: form.reference,
              startDate: form.startDate,
              endDate: form.endDate || undefined,
              rentAmount: Number(form.rentAmount) || 0,
              charges: Number(form.charges) || 0,
              deposit: Number(form.deposit) || 0,
              paymentDay: Number(form.paymentDay) || 1,
              status: form.status as "brouillon" | "actif" | "termine",
            });
          }}
        >
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Parties et bien</h2>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="prop">Bien *</Label>
                <Select id="prop" value={form.propertyId} onChange={(e) => onPropertyChange(e.target.value)} required>
                  <option value="">Sélectionner un bien…</option>
                  {(props.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — {p.city ?? ""}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tenant">Locataire *</Label>
                <Select id="tenant" value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required>
                  <option value="">Sélectionner un locataire…</option>
                  {(tenants.data ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ref">Référence du bail *</Label>
                <Input id="ref" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} required />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Durée et loyer</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="start">Date de début *</Label>
                <Input id="start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end">Date de fin</Label>
                <Input id="end" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rent">Loyer mensuel (FCFA) *</Label>
                <Input id="rent" type="number" min={0} value={form.rentAmount} onChange={(e) => setForm({ ...form, rentAmount: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="charges">Charges (FCFA)</Label>
                <Input id="charges" type="number" min={0} value={form.charges} onChange={(e) => setForm({ ...form, charges: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deposit">Caution (FCFA)</Label>
                <Input id="deposit" type="number" min={0} value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="day">Jour de paiement (1-28)</Label>
                <Input id="day" type="number" min={1} max={28} value={form.paymentDay} onChange={(e) => setForm({ ...form, paymentDay: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="status">Statut</Label>
                <Select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {LEASE_STATUS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </section>

          {error && <ErrorBlock message={error} />}

          <div className="flex gap-3">
            <Button type="submit" disabled={create.isPending}>
              <Save className="h-4 w-4" />
              {create.isPending ? "Création…" : "Créer le bail"}
            </Button>
            <Button asChild variant="outline">
              <Link to="/bailleur/baux">Annuler</Link>
            </Button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
