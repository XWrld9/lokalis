// Formatage et libellés (français) partagés par toute l'interface.

export function formatMoney(amount: number | null | undefined, currency = "XAF"): string {
  const n = amount ?? 0;
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${n.toLocaleString("fr-FR")} ${currency}`;
  }
}

export function formatNumber(n: number | null | undefined): string {
  return (n ?? 0).toLocaleString("fr-FR");
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

export function formatDateShort(value: string | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPeriod(period: string): string {
  const [y, m] = period.split("-").map(Number);
  if (!y || !m) return period;
  return new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

export function currentPeriod(): string {
  return new Date().toISOString().slice(0, 7);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

type Opt = { value: string; label: string };

export const PROPERTY_TYPES: Opt[] = [
  { value: "chambre", label: "Chambre" },
  { value: "studio", label: "Studio" },
  { value: "appartement", label: "Appartement" },
  { value: "maison", label: "Maison" },
  { value: "autre", label: "Autre" },
];

export const PROPERTY_STATUS: Opt[] = [
  { value: "brouillon", label: "Brouillon" },
  { value: "publie", label: "Publié" },
  { value: "loue", label: "Loué" },
];

export const LEASE_STATUS: Opt[] = [
  { value: "brouillon", label: "Brouillon" },
  { value: "actif", label: "Actif" },
  { value: "termine", label: "Terminé" },
];

export const PAYMENT_STATUS: Opt[] = [
  { value: "attendu", label: "Attendu" },
  { value: "paye", label: "Payé" },
  { value: "retard", label: "En retard" },
  { value: "partiel", label: "Partiel" },
];

export const PAYMENT_METHODS: Opt[] = [
  { value: "espece", label: "Espèces" },
  { value: "mobile_money", label: "Mobile Money" },
  { value: "virement", label: "Virement" },
  { value: "cheque", label: "Chèque" },
];

export const DOC_CATEGORIES: Opt[] = [
  { value: "bail", label: "Bail" },
  { value: "etat_des_lieux", label: "État des lieux" },
  { value: "reglement", label: "Règlement" },
  { value: "piece_identite", label: "Pièce d'identité" },
  { value: "autre", label: "Autre" },
];

export const APPLICATION_STATUS: Opt[] = [
  { value: "nouvelle", label: "Nouvelle" },
  { value: "acceptee", label: "Acceptée" },
  { value: "refusee", label: "Refusée" },
];

export const MAINTENANCE_STATUS: Opt[] = [
  { value: "ouvert", label: "Ouvert" },
  { value: "en_cours", label: "En cours" },
  { value: "resolu", label: "Résolu" },
];

export const PRIORITIES: Opt[] = [
  { value: "basse", label: "Basse" },
  { value: "normale", label: "Normale" },
  { value: "haute", label: "Haute" },
];

export function labelOf(list: Opt[], value: string | null | undefined): string {
  if (!value) return "—";
  return list.find((o) => o.value === value)?.label ?? value;
}
