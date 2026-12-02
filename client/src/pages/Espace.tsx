import { Redirect } from "wouter";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { LoadingBlock } from "@/components/ui/spinner";

/**
 * Aiguillage : redirige l'utilisateur connecté vers son espace selon son rôle
 * (bailleur ou locataire). Sert de cible après connexion / inscription.
 */
export default function Espace() {
  const { user, isLoading } = useAuth();
  const profile = trpc.profile.get.useQuery(undefined, { enabled: Boolean(user) });

  if (isLoading) return <LoadingBlock />;
  if (!user) return <Redirect to="/connexion" />;
  if (profile.isLoading) return <LoadingBlock />;

  return <Redirect to={profile.data?.role === "bailleur" ? "/bailleur" : "/locataire"} />;
}
