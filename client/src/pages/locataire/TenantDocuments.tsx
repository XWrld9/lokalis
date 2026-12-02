import { useState } from "react";
import { CheckCircle2, FileSignature, FileText } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";
import { SignaturePad } from "@/components/signature-pad";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { DOC_CATEGORIES, formatDate, labelOf } from "@/lib/format";

export default function TenantDocuments() {
  const utils = trpc.useUtils();
  const list = trpc.documents.myDocuments.useQuery();
  const [active, setActive] = useState<{ id: string; title: string } | null>(null);
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sign = trpc.documents.sign.useMutation({
    onSuccess: () => {
      utils.documents.myDocuments.invalidate();
      setActive(null);
      setName("");
      setSignature(null);
    },
    onError: (e) => setError(e.message),
  });

  return (
    <AppShell role="locataire" title="Mes documents" subtitle="Documents liés à votre bail">
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger vos documents." />
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Aucun document"
          description="Les documents liés à votre bail (contrat, état des lieux, règlement…) apparaîtront ici. Ceux à signer vous seront proposés directement."
        />
      ) : (
        <div className="space-y-3">
          {(list.data ?? []).map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{d.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{labelOf(DOC_CATEGORIES, d.category)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {d.status === "signe" ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Signé le {formatDate(d.signedAt)}
                  </Badge>
                ) : d.requiresSignature ? (
                  <Button size="sm" onClick={() => setActive({ id: d.id, title: d.title })}>
                    <FileSignature className="h-4 w-4" />
                    Signer
                  </Button>
                ) : (
                  <Badge tone="neutral">À consulter</Badge>
                )}
                {d.fileUrl && (
                  <a href={d.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary underline">
                    Ouvrir
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={`Signer : ${active?.title ?? ""}`}
        description="Saisissez votre nom puis signez dans le cadre."
        footer={
          <>
            <Button variant="outline" onClick={() => setActive(null)}>
              Annuler
            </Button>
            <Button
              disabled={sign.isPending || !name || !signature}
              onClick={() => active && sign.mutate({ id: active.id, signerName: name, signatureDataUrl: signature! })}
            >
              {sign.isPending ? "Signature…" : "Signer le document"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="doc-name">Nom complet</Label>
            <Input id="doc-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <SignaturePad onChange={setSignature} />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            Signature électronique simple (nom + tracé), horodatée — non certifiée.
          </p>
        </div>
      </Dialog>
    </AppShell>
  );
}
