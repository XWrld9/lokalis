import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { LoadingBlock } from "@/components/ui/spinner";

/**
 * Gardes de route applicatives (hors _core). Redirigent vers /connexion si
 * l'utilisateur n'est pas connecté, ou vers /espace si son rôle ne correspond
 * pas à l'espace demandé.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingBlock />;
  if (!user) return <Redirect to="/connexion" />;
  return <>{children}</>;
}

export function RequireRole({
  role,
  children,
}: {
  role: "bailleur" | "locataire";
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const profile = trpc.profile.get.useQuery(undefined, { enabled: Boolean(user) });

  if (isLoading) return <LoadingBlock />;
  if (!user) return <Redirect to="/connexion" />;
  if (profile.isLoading) return <LoadingBlock />;
  if (profile.data?.role !== role) return <Redirect to="/espace" />;
  return <>{children}</>;
}
