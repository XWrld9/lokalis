import { Link } from "wouter";
import {
  Building2,
  FileSignature,
  Inbox,
  Receipt,
  Search,
  ShieldCheck,
  UserPlus,
  Wrench,
} from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";

export default function HowItWorks() {
  return (
    <PublicLayout>
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Guide</p>
          <h1 className="mt-1.5">Comment ça marche</h1>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground text-pretty">
            Lokalis réunit bailleurs et locataires sur une même plateforme : publication des biens,
            demandes, baux, documents signés en ligne et suivi des loyers.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl">Pour les bailleurs</h2>
        <div className="mt-6 space-y-4">
          {[
            { i: <UserPlus className="h-5 w-5" />, t: "1. Créez votre compte bailleur", d: "Inscrivez-vous avec votre email et choisissez le rôle « Bailleur »." },
            { i: <Building2 className="h-5 w-5" />, t: "2. Publiez vos biens", d: "Ajoutez chambres, studios, appartements ou maisons : photos (chambre, douche, salon…), description, loyer, charges, caution et disponibilité. Publiez quand tout est prêt." },
            { i: <Inbox className="h-5 w-5" />, t: "3. Recevez les demandes", d: "Les locataires intéressés envoient une demande depuis la fiche du bien. Vous l'acceptez ou la refusez." },
            { i: <FileSignature className="h-5 w-5" />, t: "4. Créez le bail et les documents", d: "Rattachez un locataire, créez le bail, puis envoyez les documents à signer (bail, état des lieux, règlement, pièce d'identité)." },
            { i: <Receipt className="h-5 w-5" />, t: "5. Suivez les loyers", d: "Générez les échéances du mois en un clic, marquez les paiements reçus et repérez les retards." },
          ].map((s) => (
            <div key={s.t} className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                {s.i}
              </span>
              <div>
                <p className="font-medium">{s.t}</p>
                <p className="mt-1 text-sm text-muted-foreground text-pretty">{s.d}</p>
              </div>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-2xl">Pour les locataires</h2>
        <div className="mt-6 space-y-4">
          {[
            { i: <Search className="h-5 w-5" />, t: "1. Cherchez un logement", d: "Parcourez le catalogue, filtrez par type, ville et budget, consultez les photos et les avis." },
            { i: <Inbox className="h-5 w-5" />, t: "2. Envoyez une demande", d: "Depuis la fiche du bien, présentez-vous et indiquez votre date d'emménagement souhaitée." },
            { i: <FileSignature className="h-5 w-5" />, t: "3. Signez en ligne", d: "Une fois accepté, signez votre bail et vos documents directement dans votre espace, avec votre nom et un tracé manuscrit." },
            { i: <Receipt className="h-5 w-5" />, t: "4. Suivez vos loyers", d: "Consultez vos échéances, leur statut et l'historique de vos paiements." },
            { i: <Wrench className="h-5 w-5" />, t: "5. Signalez un problème", d: "Un souci dans le logement ? Ouvrez un signalement et suivez son traitement." },
          ].map((s) => (
            <div key={s.t} className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                {s.i}
              </span>
              <div>
                <p className="font-medium">{s.t}</p>
                <p className="mt-1 text-sm text-muted-foreground text-pretty">{s.d}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Bon à savoir
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>• Les loyers sont <strong className="text-foreground">suivis</strong> dans l'application, pas débités : aucun prestataire de paiement n'est branché.</li>
            <li>• La signature est <strong className="text-foreground">électronique simple</strong> (nom saisi + tracé manuscrit, horodaté) — elle n'est pas certifiée.</li>
            <li>• Aucun email ni SMS automatique n'est envoyé : les échéances et rappels sont visibles dans l'application.</li>
            <li>• Les pièces d'identité sont téléversées et consultées par le bailleur ; aucune vérification d'identité automatisée n'est réalisée.</li>
          </ul>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/inscription">Créer un compte</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/biens">Parcourir les biens</Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
