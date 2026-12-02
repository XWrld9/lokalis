import { Redirect } from "wouter";

// Ancienne page du squelette, remplacée par /espace (aiguillage par rôle).
export default function Dashboard() {
  return <Redirect to="/espace" />;
}
