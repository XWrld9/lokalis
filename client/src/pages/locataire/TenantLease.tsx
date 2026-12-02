import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, FileSignature, Home, Search } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SignaturePad } from "@/components/signature-pad";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, formatDateTime, formatMoney, labelOf, LEASE_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { brouillon: "neutral", actif: "success", termine: "info" };

export default function TenantLease() {
  const utils = trpc.useUtils();
  const lease = trpc.leases.myLease.useQuery();
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sign = trpc.leases.signAsTenant.useMutation({
    onSuccess: () => {
      utils.leases.myLease.invalidate();
      setError(null);
    },
    onError: (e) => setError(e.message),
  });

  if (lease.isLoading) {
    return (
      <AppShell role="locataire" title="Mon bail">
        <LoadingBlock />
      </AppShell>
    );
  }
  if (lease.isError) {
    return (
      <AppShell role="locataire" title="Mon bail">
        <ErrorBlock message="Impossible de charger votre bail." />
      </AppShell>
    );
  }
  if (!lease.data) {
    return (
      <AppShell role="locataire" title="Mon bail">
        <EmptyState
          icon={<Home className="h-6 w-6" />}
          title="Aucun bail pour l'instant"
          description="Votre bail apparaîtra ici dès que le bailleur l'aura créé et rattaché à votre compte."
          action={
            <Button asChild>
              <Link to="/biens">
                <Search className="h-4 w-4" />
                Chercher un logement
              </Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const l = lease.data;

  return (
    <AppShell role="locataire" title="Mon bail" subtitle={l.reference}>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={TONE[l.status] ?? "neutral"}>{labelOf(LEASE_STATUS, l.status)}</Badge>
            {l.signedByTenantAt && <Badge tone="success">Signé par vous</Badge>}
            {l.signedByOwnerAt && <Badge tone="success">Signé par le bailleur</Badge>}
          </div>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              { l: "Bien", v: l.propertyTitle },
              { l: "Adresse", v: [l.propertyAddress, l.propertyCity].filter(Boolean).join(", ") || "—" },
              { l: "Bailleur", v: l.ownerName ?? "—" },
              { l: "Début", v: formatDate(l.startDate) },
              { l: "Fin", v: l.endDate ? formatDate(l.endDate) : "Sans terme" },
              { l: "Loyer", v: formatMoney(l.rentAmount) },
              { l: "Charges", v: formatMoney(l.charges) },
              { l: "Caution", v: formatMoney(l.deposit) },
              { l: "Jour de paiement", v: `Le ${l.paymentDay} du mois` },
            ].map((r) => (
              <div key={r.l}>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{r.l}</dt>
                <dd className="mt-0.5 text-sm font-medium">{r.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <h2 className="flex items-center gap-2 text-lg">
            <FileSignature className="h-4.5 w-4.5 text-primary" />
            Signature du bail
          </h2>
          {l.signedByTenantAt ? (
            <div className="mt-4 rounded-xl bg-[hsl(152_55%_34%/0.10)] p-4 text-sm">
              <p className="flex items-center gap-2 font-medium text-[hsl(152_55%_28%)]">
                <CheckCircle2 className="h-4 w-4" />
                Bail signé
              </p>
              <p className="mt-1.5 text-muted-foreground">Signé le {formatDateTime(l.signedByTenantAt)}.</p>
              {l.tenantSignatureUrl && (
                <img src={l.tenantSignatureUrl} alt="Signature" className="mt-3 h-20 rounded-lg border border-border bg-white object-contain p-1" />
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-muted-foreground text-pretty">
                Saisissez votre nom complet puis signez dans le cadre ci-dessous pour accepter le bail.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="sign-name">Nom complet</Label>
                <Input id="sign-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom tel qu'il figure sur le bail" />
              </div>
              <SignaturePad onChange={setSignature} />
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button
                className="w-full"
                disabled={sign.isPending || !name || !signature}
                onClick={() => sign.mutate({ id: l.id, signerName: name, signatureDataUrl: signature! })}
              >
                <FileSignature className="h-4 w-4" />
                {sign.isPending ? "Signature…" : "Signer le bail"}
              </Button>
              <Separator />
              <p className="text-xs text-muted-foreground">
                Signature électronique simple (nom + tracé), horodatée. Elle n'est pas certifiée.
              </p>
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
