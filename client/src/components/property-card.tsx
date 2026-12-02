import { Link } from "wouter";
import { MapPin, BedDouble, Bath, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatMoney, labelOf, PROPERTY_TYPES } from "@/lib/format";

export type PropertyCardData = {
  id: string;
  title: string;
  type: string;
  city: string | null;
  quartier: string | null;
  rentAmount: number;
  charges: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  areaM2: number | null;
  furnished: boolean;
  photos: { id: string; url: string; caption: string | null }[];
};

export function PropertyCard({ property }: { property: PropertyCardData }) {
  const cover = property.photos[0]?.url;
  return (
    <Link
      to={`/biens/${property.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {cover ? (
          <img
            src={cover}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-brand-gradient text-primary-foreground/70">
            <span className="font-display text-2xl">Lokalis</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge tone="accent" className="shadow-sm">
            {labelOf(PROPERTY_TYPES, property.type)}
          </Badge>
          {property.furnished && (
            <Badge tone="primary" className="shadow-sm">
              Meublé
            </Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-semibold">{property.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {[property.quartier, property.city].filter(Boolean).join(", ") || "Localisation non précisée"}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5" />
            {property.bedrooms} ch.
          </span>
          <span className="flex items-center gap-1">
            <Bath className="h-3.5 w-3.5" />
            {property.bathrooms} sdb
          </span>
          {property.areaM2 ? (
            <span className="flex items-center gap-1">
              <Ruler className="h-3.5 w-3.5" />
              {property.areaM2} m²
            </span>
          ) : null}
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
          <div>
            <p className="font-display text-xl font-semibold">
              {formatMoney(property.rentAmount, property.currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              par mois{property.charges > 0 ? ` + ${formatMoney(property.charges, property.currency)} de charges` : ""}
            </p>
          </div>
          <span className="text-sm font-medium text-primary group-hover:underline">Voir →</span>
        </div>
      </div>
    </Link>
  );
}
