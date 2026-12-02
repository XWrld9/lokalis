import { Receipt } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { AppShell } from "@/components/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock, ErrorBlock } from "@/components/ui/spinner";
import { formatDate, formatMoney, formatPeriod, labelOf, PAYMENT_METHODS, PAYMENT_STATUS } from "@/lib/format";

const TONE: Record<string, BadgeTone> = { attendu: "warning", paye: "success", retard: "danger", partiel: "info" };

export default function TenantPayments() {
  const list = trpc.payments.myPayments.useQuery();
  const rows = list.data ?? [];
  const paid = rows.filter((r) => r.status === "paye").reduce((s, r) => s + r.amount, 0);
  const due = rows.filter((r) => r.status !== "paye").reduce((s, r) => s + r.amount, 0);

  return (
    <AppShell role="locataire" title="Mes loyers" subtitle="Historique de vos échéances">
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message="Impossible de charger vos loyers." />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="Aucune échéance"
          description="Vos échéances de loyer apparaîtront ici dès que le bailleur les aura créées."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="text-sm text-muted-foreground">Total payé</p>
              <p className="mt-1 font-display text-2xl font-semibold text-[hsl(152_55%_30%)]">{formatMoney(paid)}</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="text-sm text-muted-foreground">Reste à payer</p>
              <p className="mt-1 font-display text-2xl font-semibold text-[hsl(30_80%_34%)]">{formatMoney(due)}</p>
            </div>
          </div>

          <Table>
            <THead>
              <TR>
                <TH>Période</TH>
                <TH>Montant</TH>
                <TH>Échéance</TH>
                <TH>Statut</TH>
                <TH>Méthode</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium capitalize">{formatPeriod(p.period)}</TD>
                  <TD className="font-medium">{formatMoney(p.amount)}</TD>
                  <TD className="text-sm text-muted-foreground">{formatDate(p.dueDate)}</TD>
                  <TD>
                    <Badge tone={TONE[p.status] ?? "neutral"}>{labelOf(PAYMENT_STATUS, p.status)}</Badge>
                  </TD>
                  <TD className="text-sm text-muted-foreground">
                    {p.method ? labelOf(PAYMENT_METHODS, p.method) : "—"}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>

          <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            Les loyers sont suivis dans l'application ; aucun paiement en ligne n'est effectué. Réglez votre
            bailleur par le moyen convenu, puis il marquera l'échéance comme payée.
          </p>
        </div>
      )}
    </AppShell>
  );
}
