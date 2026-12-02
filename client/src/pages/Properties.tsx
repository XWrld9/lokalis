import { useState } from "react";
import { Building2, Search, SlidersHorizontal, X } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { PublicLayout } from "@/components/public-layout";
import { PropertyCard } from "@/components/property-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock } from "@/components/ui/spinner";
import { PROPERTY_TYPES } from "@/lib/format";

export default function Properties() {
  const [type, setType] = useState("");
  const [city, setCity] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const cities = trpc.properties.cities.useQuery();
  const list = trpc.properties.listPublic.useQuery({
    type: type || undefined,
    city: city || undefined,
    maxRent: maxRent ? Number(maxRent) : undefined,
    q: q || undefined,
  });

  const hasFilters = Boolean(type || city || maxRent || q);
  const results = list.data ?? [];

  function reset() {
    setType("");
    setCity("");
    setMaxRent("");
    setQ("");
  }

  return (
    <PublicLayout>
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Catalogue</p>
          <h1 className="mt-1.5">Biens disponibles</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground text-pretty">
            Chambres, studios, appartements et maisons publiés par les bailleurs. Filtrez selon vos
            besoins et envoyez votre demande en ligne.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher un titre, une ville, un quartier…"
                className="pl-9"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters((s) => !s)}
              className="sm:w-auto"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtres
              {hasFilters && <span className="ml-1 h-2 w-2 rounded-full bg-accent" />}
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 grid gap-4 rounded-2xl border border-border bg-background p-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-type">Type de bien</Label>
                <Select id="f-type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Tous les types</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-city">Ville</Label>
                <Select id="f-city" value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Toutes les villes</option>
                  {(cities.data ?? []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-rent">Loyer maximum (FCFA)</Label>
                <Input
                  id="f-rent"
                  type="number"
                  min={0}
                  value={maxRent}
                  onChange={(e) => setMaxRent(e.target.value)}
                  placeholder="ex. 100000"
                />
              </div>
              {hasFilters && (
                <div className="sm:col-span-3">
                  <Button variant="ghost" size="sm" onClick={reset}>
                    <X className="h-4 w-4" />
                    Réinitialiser les filtres
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {list.isLoading ? (
          <LoadingBlock />
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title={hasFilters ? "Aucun bien ne correspond à vos filtres" : "Aucun bien disponible"}
            description={
              hasFilters
                ? "Essayez d'élargir votre recherche : changez de ville, augmentez le budget ou retirez un filtre."
                : "Les logements publiés apparaîtront ici dès qu'un bailleur en met un en ligne."
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={reset}>
                  Réinitialiser les filtres
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <p className="mb-5 text-sm text-muted-foreground">
              {results.length} bien{results.length > 1 ? "s" : ""} trouvé{results.length > 1 ? "s" : ""}
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </>
        )}
      </section>
    </PublicLayout>
  );
}
