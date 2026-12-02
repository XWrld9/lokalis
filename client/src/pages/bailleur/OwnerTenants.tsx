import { useState } from "react";
import { Mail, Pencil, Phone, Plus, Trash2, UserRound, Users } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { initials } from "@/lib/format";

type TenantForm = {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  idNumber: string;
  profession: string;
  emergencyContact: string;
  notes: string;
};

const EMPTY: TenantForm = {
  fullName: "",
  email: "",
  phone: "",
  idNumber: "",
  profession: "",
  emergencyContact: "",
  notes: "",
};

export default function OwnerTenants() {
  const utils = trpc.useUtils();
  const list = trpc.tenants.list.useQuery();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TenantForm>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const create = trpc.tenants.create.useMutation({
    onSuccess: () => {
      utils.tenants.list.invalidate();
      setOpen(false);
      setForm(EMPTY);
    },
    onError: (e) => setError(e.message),
  });
  const update = trpc.tenants.update.useMutation({
    onSuccess: () => {
      utils.tenants.list.invalidate();
      setOpen(false);
      setForm(EMPTY);
    },
    onError: (e) => setError(e.message),
  });
  const remove = trpc.tenants.remove.useMutation({
    onSuccess: () => utils.tenants.list.invalidate(),
  });

  function submit() {
    setError(null);
    const payload = {
      fullName: form.fullName,
      email: form.email || undefined,
      phone: form.phone || undefined,
      idNumber: form.idNumber || undefined,
      profession: form.profession || undefined,
      emergencyContact: form.emergencyContact || undefined,
      notes: form.notes || undefined,
    };
    if (form.id) update.mutate({ id: form.id, ...payload });
    else create.mutate(payload);
  }

  return (
    <AppShell
      role="bailleur"
      title="Locataires"
      subtitle="Vos fiches locataires"
      actions={
        <Button
          size="sm"
          onClick={() => {
            setForm(EMPTY);
            setError(null);
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Ajouter un locataire
        </Button>
      }
    >
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger les locataires." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Aucun locataire enregistré"
          description="Créez une fiche locataire (nom, contact, pièce d'identité) pour pouvoir lui rattacher un bail."
          action={
            <Button
              onClick={() => {
                setForm(EMPTY);
                setOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Ajouter un locataire
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(list.data ?? []).map((t) => (
            <div key={t.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                  {initials(t.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{t.fullName}</p>
                  {t.profession && <p className="truncate text-xs text-muted-foreground">{t.profession}</p>}
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm">
                {t.email && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" />
                    <span className="truncate">{t.email}</span>
                  </p>
                )}
                {t.phone && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {t.phone}
                  </p>
                )}
                {t.idNumber && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <UserRound className="h-3.5 w-3.5" />
                    Pièce : {t.idNumber}
                  </p>
                )}
              </div>
              <div className="mt-4 flex gap-2 border-t border-border pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setForm({
                      id: t.id,
                      fullName: t.fullName,
                      email: t.email ?? "",
                      phone: t.phone ?? "",
                      idNumber: t.idNumber ?? "",
                      profession: t.profession ?? "",
                      emergencyContact: t.emergencyContact ?? "",
                      notes: t.notes ?? "",
                    });
                    setError(null);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Modifier
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    if (confirm(`Supprimer la fiche de ${t.fullName} ?`)) remove.mutate({ id: t.id });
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

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? "Modifier le locataire" : "Nouveau locataire"}
        description="Les informations de contact et d'identité du locataire."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending || !form.fullName}>
              {create.isPending || update.isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="t-name">Nom complet *</Label>
            <Input id="t-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="t-email">Email</Label>
              <Input id="t-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-phone">Téléphone</Label>
              <Input id="t-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-id">N° pièce d'identité</Label>
              <Input id="t-id" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-prof">Profession</Label>
              <Input id="t-prof" value={form.profession} onChange={(e) => setForm({ ...form, profession: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-emerg">Contact d'urgence</Label>
            <Input id="t-emerg" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-notes">Notes</Label>
            <Textarea id="t-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Dialog>
    </AppShell>
  );
}
