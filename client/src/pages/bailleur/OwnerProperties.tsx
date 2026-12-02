import { Link } from "wouter";
import { Building2, Eye, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatMoney, labelOf, PROPERTY_STATUS, PROPERTY_TYPES } from "@/lib/format";

const STATUS_TONE: Record<string, BadgeTone> = {
  brouillon: "neutral",
  publie: "success",
  loue: "info",
};

export default function OwnerProperties() {
  const utils = trpc.useUtils();
  const list = trpc.properties.listMine.useQuery();
  const remove = trpc.properties.remove.useMutation({
    onSuccess: () => utils.properties.listMine.invalidate(),
  });

  return (
    <AppShell
      role="bailleur"
      title="Mes biens"
      subtitle="Chambres, studios, appartements et maisons"
      actions={
        <Button asChild size="sm">
          <Link to="/bailleur/biens/nouveau">
            <Plus className="h-4 w-4" />
            Ajouter un bien
          </Link>
        </Button>
      }
    >
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger vos biens." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="Aucun bien pour l'instant"
          description="Ajoutez votre premier bien : type, photos (chambre, douche, salon…), description, loyer, charges et caution. Vous pourrez le publier quand il sera prêt."
          action={
            <Button asChild>
              <Link to="/bailleur/biens/nouveau">
                <Plus className="h-4 w-4" />
                Ajouter un bien
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {(list.data ?? []).map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              <div className="relative aspect-[16/10] bg-muted">
                {p.photos[0] ? (
                  <img src={p.photos[0].url} alt={p.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-brand-gradient text-primary-foreground/60">
                    <Building2 className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge tone={STATUS_TONE[p.status] ?? "neutral"}>{labelOf(PROPERTY_STATUS, p.status)}</Badge>
                  <Badge tone="accent">{labelOf(PROPERTY_TYPES, p.type)}</Badge>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="line-clamp-1 font-semibold">{p.title}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {[p.quartier, p.city].filter(Boolean).join(", ") || "Localisation non précisée"}
                </p>
                <p className="mt-3 font-display text-lg font-semibold">
                  {formatMoney(p.rentAmount, p.currency)}
                  <span className="text-xs font-normal text-muted-foreground"> / mois</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{p.photos.length} photo(s)</p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/bailleur/biens/${p.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Link>
                  </Button>
                  {p.status === "publie" && (
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/biens/${p.id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        Voir
                      </Link>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (confirm(`Supprimer « ${p.title} » ? Cette action est définitive.`)) {
                        remove.mutate({ id: p.id });
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
