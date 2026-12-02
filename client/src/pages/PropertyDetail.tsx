import { useState } from "react";
import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Ruler,
  Send,
  Sofa,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { PublicLayout } from "@/components/public-layout";
import { Stars } from "@/components/stars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, formatMoney, labelOf, PROPERTY_TYPES } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function PropertyDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const detail = trpc.properties.getPublic.useQuery({ id }, { enabled: Boolean(id) });

  const [active, setActive] = useState(0);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", message: "", desiredMoveIn: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [review, setReview] = useState({ authorName: "", rating: 5, comment: "" });
  const [reviewSent, setReviewSent] = useState(false);

  const submitApp = trpc.applications.submit.useMutation({
    onSuccess: () => {
      setSent(true);
      setError(null);
    },
    onError: (e) => setError(e.message),
  });

  const submitReview = trpc.reviews.create.useMutation({
    onSuccess: () => {
      setReviewSent(true);
      utils.properties.getPublic.invalidate({ id });
    },
    onError: (e) => setError(e.message),
  });

  if (detail.isLoading) {
    return (
      <PublicLayout>
        <LoadingBlock />
      </PublicLayout>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <ErrorBlock message="Ce bien est introuvable ou n'est plus publié." />
          <Button asChild variant="outline" className="mt-6">
            <Link to="/biens">
              <ArrowLeft className="h-4 w-4" />
              Retour au catalogue
            </Link>
          </Button>
        </div>
      </PublicLayout>
    );
  }

  const p = detail.data;
  const photos = p.photos;
  const cover = photos[active]?.url ?? photos[0]?.url;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link to="/biens" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Retour au catalogue
        </Link>

        <div className="mt-5 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          {/* Colonne principale */}
          <div>
            <div className="overflow-hidden rounded-2xl border border-border bg-muted shadow-soft">
              <div className="aspect-[16/10] w-full">
                {cover ? (
                  <img src={cover} alt={p.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-brand-gradient text-primary-foreground/70">
                    <span className="font-display text-3xl">Lokalis</span>
                  </div>
                )}
              </div>
            </div>
            {photos.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {photos.map((ph, i) => (
                  <button
                    key={ph.id}
                    onClick={() => setActive(i)}
                    className={cn(
                      "h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition-all",
                      i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    <img src={ph.url} alt={ph.caption ?? ""} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">{labelOf(PROPERTY_TYPES, p.type)}</Badge>
                {p.furnished && <Badge tone="primary">Meublé</Badge>}
                {p.availableFrom && (
                  <Badge tone="info">
                    <CalendarDays className="h-3 w-3" />
                    Disponible le {formatDate(p.availableFrom)}
                  </Badge>
                )}
              </div>
              <h1 className="mt-3">{p.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {[p.quartier, p.city, p.address].filter(Boolean).join(", ") || "Localisation non précisée"}
              </p>

              {p.reviews.length > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <Stars value={p.averageRating} />
                  <span className="text-sm text-muted-foreground">
                    {p.averageRating} / 5 · {p.reviews.length} avis
                  </span>
                </div>
              )}

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { i: <BedDouble className="h-4.5 w-4.5" />, l: "Chambres", v: String(p.bedrooms) },
                  { i: <Bath className="h-4.5 w-4.5" />, l: "Salles de bain", v: String(p.bathrooms) },
                  { i: <Ruler className="h-4.5 w-4.5" />, l: "Surface", v: p.areaM2 ? `${p.areaM2} m²` : "—" },
                  { i: <Sofa className="h-4.5 w-4.5" />, l: "Meublé", v: p.furnished ? "Oui" : "Non" },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl border border-border bg-card p-3.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {s.i}
                    </span>
                    <p className="mt-2 text-xs text-muted-foreground">{s.l}</p>
                    <p className="text-sm font-semibold">{s.v}</p>
                  </div>
                ))}
              </div>

              <Separator className="my-8" />

              <h2 className="text-xl">Description</h2>
              <p className="mt-3 whitespace-pre-line text-muted-foreground text-pretty">
                {p.description || "Le bailleur n'a pas encore ajouté de description pour ce bien."}
              </p>

              <Separator className="my-8" />

              {/* Avis */}
              <h2 className="text-xl">Avis des locataires</h2>
              {p.reviews.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Aucun avis pour l'instant. Soyez le premier à donner votre avis sur ce bien.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {p.reviews.map((r) => (
                    <li key={r.id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                            {r.authorName[0]?.toUpperCase()}
                          </span>
                          <div>
                            <p className="text-sm font-medium">{r.authorName}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
                          </div>
                        </div>
                        <Stars value={r.rating} size={14} />
                      </div>
                      {r.comment && <p className="mt-3 text-sm text-muted-foreground text-pretty">{r.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}

              {/* Formulaire d'avis */}
              <div className="mt-6 rounded-2xl border border-border bg-card p-5">
                <h3 className="text-base">Laisser un avis</h3>
                {reviewSent ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-[hsl(152_55%_30%)]">
                    <CheckCircle2 className="h-4 w-4" />
                    Merci, votre avis a été publié.
                  </p>
                ) : (
                  <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitReview.mutate({
                        propertyId: p.id,
                        authorName: review.authorName,
                        rating: review.rating,
                        comment: review.comment || undefined,
                      });
                    }}
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="rv-name">Votre nom</Label>
                        <Input
                          id="rv-name"
                          value={review.authorName}
                          onChange={(e) => setReview({ ...review, authorName: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Note</Label>
                        <div className="flex items-center gap-1 pt-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setReview({ ...review, rating: n })}
                              aria-label={`${n} étoiles`}
                            >
                              <Stars value={n <= review.rating ? 5 : 0} size={22} className="hidden" />
                              <span
                                className={cn(
                                  "text-2xl leading-none transition-colors",
                                  n <= review.rating ? "text-[hsl(34_92%_52%)]" : "text-muted-foreground/40",
                                )}
                              >
                                ★
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="rv-comment">Votre commentaire</Label>
                      <Textarea
                        id="rv-comment"
                        value={review.comment}
                        onChange={(e) => setReview({ ...review, comment: e.target.value })}
                        placeholder="Qu'avez-vous pensé du logement ?"
                      />
                    </div>
                    <Button type="submit" variant="outline" disabled={submitReview.isPending}>
                      {submitReview.isPending ? "Envoi…" : "Publier mon avis"}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Colonne latérale : prix + demande */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <p className="text-sm text-muted-foreground">Loyer mensuel</p>
              <p className="font-display text-3xl font-semibold">{formatMoney(p.rentAmount, p.currency)}</p>
              <div className="mt-3 space-y-1.5 text-sm">
                {p.charges > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Charges</span>
                    <span className="font-medium">{formatMoney(p.charges, p.currency)}</span>
                  </div>
                )}
                {p.deposit > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Caution</span>
                    <span className="font-medium">{formatMoney(p.deposit, p.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-1.5">
                  <span className="text-muted-foreground">Total mensuel</span>
                  <span className="font-semibold">{formatMoney(p.rentAmount + p.charges, p.currency)}</span>
                </div>
              </div>

              <Separator className="my-5" />

              {sent ? (
                <div className="rounded-xl bg-[hsl(152_55%_34%/0.10)] p-4 text-sm">
                  <p className="flex items-center gap-2 font-medium text-[hsl(152_55%_28%)]">
                    <CheckCircle2 className="h-4 w-4" />
                    Demande envoyée
                  </p>
                  <p className="mt-1.5 text-muted-foreground">
                    Le bailleur a reçu votre demande et vous répondra directement.
                  </p>
                </div>
              ) : (
                <form
                  className="space-y-3.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitApp.mutate({
                      propertyId: p.id,
                      fullName: form.fullName,
                      email: form.email || undefined,
                      phone: form.phone || undefined,
                      message: form.message || undefined,
                      desiredMoveIn: form.desiredMoveIn || undefined,
                    });
                  }}
                >
                  <h3 className="text-base">Demander ce logement</h3>
                  <div className="space-y-1.5">
                    <Label htmlFor="ap-name">Nom complet</Label>
                    <Input
                      id="ap-name"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ap-email">Email</Label>
                      <Input
                        id="ap-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder={user?.email ?? "vous@exemple.com"}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ap-phone">Téléphone</Label>
                      <Input
                        id="ap-phone"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+237 …"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ap-date">Date d'emménagement souhaitée</Label>
                    <Input
                      id="ap-date"
                      type="date"
                      value={form.desiredMoveIn}
                      onChange={(e) => setForm({ ...form, desiredMoveIn: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ap-msg">Message</Label>
                    <Textarea
                      id="ap-msg"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Présentez-vous en quelques lignes…"
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full" disabled={submitApp.isPending}>
                    <Send className="h-4 w-4" />
                    {submitApp.isPending ? "Envoi…" : "Envoyer ma demande"}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    Aucun paiement n'est demandé à cette étape.
                  </p>
                </form>
              )}
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
              <Building2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" />
              <p className="text-pretty">
                Les loyers sont suivis dans l'application ; aucun débit en ligne n'est effectué.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
