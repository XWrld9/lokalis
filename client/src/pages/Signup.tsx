import { useState, type FormEvent } from "react";
import { Link, Redirect } from "wouter";
import { Building2, Home, UserPlus } from "lucide-react";
import { useAuth } from "@/_core/useAuth";
import { trpc } from "@/_core/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Role = "bailleur" | "locataire";

export default function Signup() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const signupM = trpc.auth.signup.useMutation();
  const [role, setRole] = useState<Role>("locataire");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signupM.mutateAsync({
        email,
        password,
        name: name || undefined,
        role,
        phone: phone || undefined,
        city: city || undefined,
      });
      await utils.auth.me.invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inscription impossible");
    } finally {
      setBusy(false);
    }
  }

  if (user) return <Redirect to="/espace" />;

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-gradient grain lg:block">
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12 text-primary-foreground">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/15">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold">
              Lokali<span className="text-accent">s</span>
            </span>
          </Link>
          <div>
            <h2 className="text-3xl text-balance">Rejoignez Lokalis en quelques secondes.</h2>
            <p className="mt-4 max-w-md text-primary-foreground/80 text-pretty">
              Bailleur : publiez et gérez vos biens. Locataire : trouvez un logement, signez votre
              bail en ligne et suivez vos loyers.
            </p>
          </div>
          <p className="text-sm text-primary-foreground/60">© {new Date().getFullYear()} Lokalis</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md border-border shadow-soft">
          <CardHeader>
            <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5" />
            </span>
            <CardTitle className="text-2xl">Créer un compte</CardTitle>
            <CardDescription>Choisissez votre rôle, puis renseignez vos informations.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Je suis…</Label>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    { v: "locataire" as Role, t: "Locataire", d: "Je cherche un logement", i: <Home className="h-5 w-5" /> },
                    { v: "bailleur" as Role, t: "Bailleur", d: "Je loue mes biens", i: <Building2 className="h-5 w-5" /> },
                  ]).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setRole(o.v)}
                      className={cn(
                        "flex flex-col items-start gap-1.5 rounded-xl border-2 p-3.5 text-left transition-all",
                        role === o.v
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-lg",
                          role === o.v ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {o.i}
                      </span>
                      <span className="text-sm font-semibold">{o.t}</span>
                      <span className="text-xs text-muted-foreground">{o.d}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nom complet</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Aïcha Mbarga" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Adresse email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+237 …" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">Ville</Label>
                  <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="ex. Ebolowa" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  placeholder="8 caractères minimum"
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Création…" : "Créer mon compte"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Déjà un compte ?{" "}
              <Link to="/connexion" className="font-medium text-primary underline">
                Se connecter
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
