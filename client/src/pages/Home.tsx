import { Link } from "wouter";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  FileSignature,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { PublicLayout } from "@/components/public-layout";
import { PropertyCard } from "@/components/property-card";
import { Stars } from "@/components/stars";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock } from "@/components/ui/spinner";
import { formatNumber } from "@/lib/format";

export default function Home() {
  const featured = trpc.properties.listPublic.useQuery({});
  const cities = trpc.properties.cities.useQuery();

  const list = featured.data ?? [];
  const shown = list.slice(0, 6);

  return (
    <PublicLayout>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-brand-gradient grain">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
          <div className="animate-in-up text-primary-foreground">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3.5 py-1.5 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Gestion locative 100 % en ligne
            </span>
            <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl">
              Louez, gérez et signez — <span className="text-accent">sans paperasse</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-primary-foreground/80 text-pretty">
              Publiez vos chambres, studios et appartements avec photos, gérez vos locataires,
              vos baux, vos documents signés en ligne et vos loyers — depuis un seul tableau de bord.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to="/biens">
                  <Search className="h-4.5 w-4.5" />
                  Trouver un logement
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/inscription">
                  Je suis bailleur
                  <ArrowRight className="h-4.5 w-4.5" />
                </Link>
              </Button>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-primary-foreground/15 pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wide text-primary-foreground/60">Biens publiés</dt>
                <dd className="font-display text-2xl font-semibold">{formatNumber(list.length)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-primary-foreground/60">Villes</dt>
                <dd className="font-display text-2xl font-semibold">{formatNumber(cities.data?.length ?? 0)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-primary-foreground/60">Signature</dt>
                <dd className="font-display text-2xl font-semibold">En ligne</dd>
              </div>
            </dl>
          </div>

          {/* Aperçu flottant */}
          <div className="relative hidden lg:block">
            <div className="animate-in-up rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-4 backdrop-blur-sm">
              <div className="rounded-2xl bg-card p-5 shadow-lift">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">Revenus du mois</p>
                  <span className="rounded-full bg-[hsl(152_55%_34%/0.14)] px-2.5 py-0.5 text-xs font-medium text-[hsl(152_55%_26%)]">
                    +12 %
                  </span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold text-foreground">1 250 000 FCFA</p>
                <div className="mt-4 space-y-2.5">
                  {[
                    { l: "Studio — Ebolowa", v: "85 000", ok: true },
                    { l: "Chambre — Yaoundé", v: "45 000", ok: true },
                    { l: "Appartement — Douala", v: "180 000", ok: false },
                  ].map((r) => (
                    <div key={r.l} className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5">
                      <span className="text-sm text-foreground">{r.l}</span>
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{r.v} F</span>
                        <span
                          className={
                            r.ok
                              ? "h-2 w-2 rounded-full bg-[hsl(152_55%_40%)]"
                              : "h-2 w-2 rounded-full bg-accent"
                          }
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Biens en vedette ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">Disponibles maintenant</p>
            <h2 className="mt-1.5">Biens en vedette</h2>
          </div>
          <Button asChild variant="outline">
            <Link to="/biens">
              Voir tout le catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {featured.isLoading ? (
          <LoadingBlock />
        ) : shown.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Building2 className="h-6 w-6" />}
            title="Aucun bien publié pour le moment"
            description="Les logements publiés par les bailleurs apparaîtront ici. Vous êtes bailleur ? Créez votre compte et publiez votre premier bien en quelques minutes."
            action={
              <Button asChild>
                <Link to="/inscription">Publier un bien</Link>
              </Button>
            }
          />
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>

      {/* ── Comment ça marche ────────────────────────────────────────────── */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">Simple et complet</p>
            <h2 className="mt-1.5">Comment ça marche</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground text-pretty">
              Un espace pour le bailleur, un espace pour le locataire — et un catalogue public pour
              trouver le bon logement.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background p-6 shadow-soft">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Building2 className="h-3.5 w-3.5" />
                Bailleur
              </span>
              <ol className="mt-5 space-y-5">
                {[
                  { i: <Building2 className="h-4.5 w-4.5" />, t: "Publiez vos biens", d: "Photos de la chambre, de la douche, du salon, description, prix, charges et caution." },
                  { i: <FileSignature className="h-4.5 w-4.5" />, t: "Gérez baux et documents", d: "Créez le bail, envoyez les documents à signer en ligne, suivez les signatures." },
                  { i: <Wallet className="h-4.5 w-4.5" />, t: "Suivez les loyers", d: "Générez les échéances du mois, marquez les paiements reçus, repérez les retards." },
                ].map((s, i) => (
                  <li key={s.t} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      {s.i}
                    </span>
                    <div>
                      <p className="font-medium">
                        {i + 1}. {s.t}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-border bg-background p-6 shadow-soft">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3 py-1 text-xs font-semibold text-[hsl(30_70%_28%)]">
                <Search className="h-3.5 w-3.5" />
                Locataire
              </span>
              <ol className="mt-5 space-y-5">
                {[
                  { i: <Search className="h-4.5 w-4.5" />, t: "Cherchez un logement", d: "Filtrez par type, ville et budget, consultez les photos et les avis." },
                  { i: <CalendarCheck className="h-4.5 w-4.5" />, t: "Envoyez une demande", d: "Présentez-vous en quelques lignes ; le bailleur accepte ou refuse." },
                  { i: <ShieldCheck className="h-4.5 w-4.5" />, t: "Signez et suivez", d: "Signez votre bail et vos documents en ligne, suivez vos loyers et signalez un problème." },
                ].map((s, i) => (
                  <li key={s.t} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      {s.i}
                    </span>
                    <div>
                      <p className="font-medium">
                        {i + 1}. {s.t}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground text-pretty">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ── Avis ─────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Ils nous font confiance</p>
          <h2 className="mt-1.5">Ce que disent les locataires</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { n: "Aïcha M.", c: "Ebolowa", r: 5, t: "J'ai trouvé mon studio en deux jours et signé le bail directement en ligne. Plus besoin d'imprimer quoi que ce soit." },
            { n: "Jean-Paul T.", c: "Yaoundé", r: 5, t: "Les photos et les avis m'ont évité trois visites inutiles. Le suivi des loyers est très clair." },
            { n: "Sandrine K.", c: "Douala", r: 4, t: "Signaler un problème depuis l'app et voir le bailleur le traiter, c'est vraiment pratique." },
          ].map((a) => (
            <figure key={a.n} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <Stars value={a.r} />
              <blockquote className="mt-4 text-sm text-foreground text-pretty">« {a.t} »</blockquote>
              <figcaption className="mt-4 flex items-center gap-3 border-t border-border pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {a.n[0]}
                </span>
                <span>
                  <span className="block text-sm font-medium">{a.n}</span>
                  <span className="block text-xs text-muted-foreground">{a.c}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-gradient grain px-8 py-14 text-center text-primary-foreground">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative">
            <Star className="mx-auto h-8 w-8 text-accent" />
            <h2 className="mt-4 text-balance">Prêt à gérer votre location en ligne ?</h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-foreground/80 text-pretty">
              Créez votre compte gratuitement, en tant que bailleur ou locataire.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to="/inscription">Créer un compte</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/biens">Parcourir les biens</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
