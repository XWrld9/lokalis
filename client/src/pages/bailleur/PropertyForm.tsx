import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ArrowLeft, ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { uploadFile } from "@/lib/upload";
import { PROPERTY_STATUS, PROPERTY_TYPES } from "@/lib/format";

type FormState = {
  title: string;
  type: string;
  description: string;
  address: string;
  city: string;
  quartier: string;
  rentAmount: string;
  charges: string;
  deposit: string;
  bedrooms: string;
  bathrooms: string;
  areaM2: string;
  furnished: boolean;
  availableFrom: string;
  status: string;
};

const EMPTY: FormState = {
  title: "",
  type: "chambre",
  description: "",
  address: "",
  city: "",
  quartier: "",
  rentAmount: "",
  charges: "0",
  deposit: "0",
  bedrooms: "1",
  bathrooms: "1",
  areaM2: "",
  furnished: false,
  availableFrom: "",
  status: "brouillon",
};

export default function PropertyForm() {
  const params = useParams<{ id?: string }>();
  const id = params.id;
  const isEdit = Boolean(id);
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const existing = trpc.properties.getMine.useQuery({ id: id! }, { enabled: isEdit });
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (existing.data) {
      const p = existing.data;
      setForm({
        title: p.title,
        type: p.type,
        description: p.description ?? "",
        address: p.address ?? "",
        city: p.city ?? "",
        quartier: p.quartier ?? "",
        rentAmount: String(p.rentAmount),
        charges: String(p.charges),
        deposit: String(p.deposit),
        bedrooms: String(p.bedrooms),
        bathrooms: String(p.bathrooms),
        areaM2: p.areaM2 ? String(p.areaM2) : "",
        furnished: p.furnished,
        availableFrom: p.availableFrom ?? "",
        status: p.status,
      });
    }
  }, [existing.data]);

  const create = trpc.properties.create.useMutation({
    onSuccess: (row) => {
      utils.properties.listMine.invalidate();
      navigate(`/bailleur/biens/${row.id}`);
    },
    onError: (e) => setError(e.message),
  });

  const update = trpc.properties.update.useMutation({
    onSuccess: () => {
      utils.properties.listMine.invalidate();
      utils.properties.getMine.invalidate({ id: id! });
      setError(null);
    },
    onError: (e) => setError(e.message),
  });

  const addPhoto = trpc.properties.addPhoto.useMutation({
    onSuccess: () => utils.properties.getMine.invalidate({ id: id! }),
  });
  const removePhoto = trpc.properties.removePhoto.useMutation({
    onSuccess: () => utils.properties.getMine.invalidate({ id: id! }),
  });

  function payload() {
    return {
      title: form.title,
      type: form.type as "chambre" | "studio" | "appartement" | "maison" | "autre",
      description: form.description || undefined,
      address: form.address || undefined,
      city: form.city || undefined,
      quartier: form.quartier || undefined,
      rentAmount: Number(form.rentAmount) || 0,
      charges: Number(form.charges) || 0,
      deposit: Number(form.deposit) || 0,
      bedrooms: Number(form.bedrooms) || 0,
      bathrooms: Number(form.bathrooms) || 0,
      areaM2: form.areaM2 ? Number(form.areaM2) : undefined,
      furnished: form.furnished,
      availableFrom: form.availableFrom || undefined,
      status: form.status as "brouillon" | "publie" | "loue",
    };
  }

  async function onFiles(files: FileList | null) {
    if (!files || !id) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const { publicPath } = await uploadFile(file, utils);
        await addPhoto.mutateAsync({ propertyId: id, url: publicPath, caption: file.name });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec du téléversement");
    } finally {
      setUploading(false);
    }
  }

  if (isEdit && existing.isLoading) {
    return (
      <AppShell role="bailleur" title="Modifier le bien">
        <LoadingBlock />
      </AppShell>
    );
  }

  return (
    <AppShell
      role="bailleur"
      title={isEdit ? "Modifier le bien" : "Ajouter un bien"}
      subtitle={isEdit ? "Mettez à jour les informations et les photos" : "Renseignez les informations du logement"}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to="/bailleur/biens">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            if (isEdit) update.mutate({ id: id!, ...payload() });
            else create.mutate(payload());
          }}
        >
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Informations principales</h2>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title">Titre du bien *</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="ex. Studio meublé proche du centre"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="type">Type de bien *</Label>
                  <Select id="type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="status">Statut</Label>
                  <Select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {PROPERTY_STATUS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Décrivez le logement : pièces, équipements, environnement…"
                  className="min-h-[120px]"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Localisation</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="city">Ville</Label>
                <Input id="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="ex. Ebolowa" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quartier">Quartier</Label>
                <Input id="quartier" value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} placeholder="ex. Centre-ville" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address">Adresse</Label>
                <Input id="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Rue, numéro, repère…" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Loyer et caractéristiques</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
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
                <Label htmlFor="bedrooms">Chambres</Label>
                <Input id="bedrooms" type="number" min={0} value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bathrooms">Salles de bain</Label>
                <Input id="bathrooms" type="number" min={0} value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="area">Surface (m²)</Label>
                <Input id="area" type="number" min={0} value={form.areaM2} onChange={(e) => setForm({ ...form, areaM2: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="available">Disponible à partir du</Label>
                <Input id="available" type="date" value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} />
              </div>
              <label className="flex items-center gap-2.5 pt-6 text-sm">
                <input
                  type="checkbox"
                  checked={form.furnished}
                  onChange={(e) => setForm({ ...form, furnished: e.target.checked })}
                  className="h-4 w-4 rounded border-input accent-[hsl(172_55%_20%)]"
                />
                Logement meublé
              </label>
            </div>
          </section>

          {error && <ErrorBlock message={error} />}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={create.isPending || update.isPending}>
              <Save className="h-4 w-4" />
              {create.isPending || update.isPending ? "Enregistrement…" : isEdit ? "Enregistrer les modifications" : "Créer le bien"}
            </Button>
            <Button asChild variant="outline">
              <Link to="/bailleur/biens">Annuler</Link>
            </Button>
          </div>
        </form>

        {/* Photos */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Photos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ajoutez des photos de la chambre, de la douche, du salon, de la cuisine…
            </p>

            {!isEdit ? (
              <p className="mt-4 rounded-xl bg-muted/60 px-3.5 py-3 text-sm text-muted-foreground">
                Enregistrez d'abord le bien pour pouvoir ajouter des photos.
              </p>
            ) : (
              <>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => onFiles(e.target.files)}
                    disabled={uploading}
                  />
                  {uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-primary" />
                  )}
                  <span className="text-sm font-medium">{uploading ? "Téléversement…" : "Ajouter des photos"}</span>
                  <span className="text-xs text-muted-foreground">PNG, JPEG, WebP</span>
                </label>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {(existing.data?.photos ?? []).map((ph) => (
                    <div key={ph.id} className="group relative overflow-hidden rounded-xl border border-border">
                      <img src={ph.url} alt={ph.caption ?? ""} className="aspect-square w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePhoto.mutate({ photoId: ph.id })}
                        className="absolute right-1.5 top-1.5 rounded-lg bg-background/90 p-1.5 text-destructive opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Supprimer la photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                {(existing.data?.photos ?? []).length === 0 && !uploading && (
                  <p className="mt-3 text-center text-xs text-muted-foreground">Aucune photo pour l'instant.</p>
                )}
              </>
            )}
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
