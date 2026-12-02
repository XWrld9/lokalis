import { Route, Switch } from "wouter";
import { RequireRole } from "./components/guards";

// Pages publiques
import Home from "./pages/Home";
import Properties from "./pages/Properties";
import PropertyDetail from "./pages/PropertyDetail";
import HowItWorks from "./pages/HowItWorks";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Espace from "./pages/Espace";

// Espace bailleur
import OwnerDashboard from "./pages/bailleur/OwnerDashboard";
import OwnerProperties from "./pages/bailleur/OwnerProperties";
import PropertyForm from "./pages/bailleur/PropertyForm";
import OwnerTenants from "./pages/bailleur/OwnerTenants";
import OwnerLeases from "./pages/bailleur/OwnerLeases";
import LeaseForm from "./pages/bailleur/LeaseForm";
import LeaseDetail from "./pages/bailleur/LeaseDetail";
import OwnerPayments from "./pages/bailleur/OwnerPayments";
import OwnerDocuments from "./pages/bailleur/OwnerDocuments";
import OwnerApplications from "./pages/bailleur/OwnerApplications";
import OwnerMaintenance from "./pages/bailleur/OwnerMaintenance";

// Espace locataire
import TenantDashboard from "./pages/locataire/TenantDashboard";
import TenantLease from "./pages/locataire/TenantLease";
import TenantPayments from "./pages/locataire/TenantPayments";
import TenantDocuments from "./pages/locataire/TenantDocuments";
import TenantApplications from "./pages/locataire/TenantApplications";
import TenantMaintenance from "./pages/locataire/TenantMaintenance";

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="font-display text-5xl font-semibold text-primary">404</p>
      <h1 className="text-2xl">Page introuvable</h1>
      <p className="text-muted-foreground">La page que vous cherchez n'existe pas ou a été déplacée.</p>
      <a href="/" className="mt-2 font-medium text-primary underline">
        Retour à l'accueil
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={Home} />
      <Route path="/biens" component={Properties} />
      <Route path="/biens/:id" component={PropertyDetail} />
      <Route path="/comment-ca-marche" component={HowItWorks} />
      <Route path="/connexion" component={Login} />
      <Route path="/inscription" component={Signup} />
      <Route path="/espace" component={Espace} />

      {/* Espace bailleur */}
      <Route path="/bailleur">
        <RequireRole role="bailleur">
          <OwnerDashboard />
        </RequireRole>
      </Route>
      <Route path="/bailleur/biens">
        <RequireRole role="bailleur">
          <OwnerProperties />
        </RequireRole>
      </Route>
      <Route path="/bailleur/biens/nouveau">
        <RequireRole role="bailleur">
          <PropertyForm />
        </RequireRole>
      </Route>
      <Route path="/bailleur/biens/:id">
        <RequireRole role="bailleur">
          <PropertyForm />
        </RequireRole>
      </Route>
      <Route path="/bailleur/locataires">
        <RequireRole role="bailleur">
          <OwnerTenants />
        </RequireRole>
      </Route>
      <Route path="/bailleur/baux">
        <RequireRole role="bailleur">
          <OwnerLeases />
        </RequireRole>
      </Route>
      <Route path="/bailleur/baux/nouveau">
        <RequireRole role="bailleur">
          <LeaseForm />
        </RequireRole>
      </Route>
      <Route path="/bailleur/baux/:id">
        <RequireRole role="bailleur">
          <LeaseDetail />
        </RequireRole>
      </Route>
      <Route path="/bailleur/paiements">
        <RequireRole role="bailleur">
          <OwnerPayments />
        </RequireRole>
      </Route>
      <Route path="/bailleur/documents">
        <RequireRole role="bailleur">
          <OwnerDocuments />
        </RequireRole>
      </Route>
      <Route path="/bailleur/demandes">
        <RequireRole role="bailleur">
          <OwnerApplications />
        </RequireRole>
      </Route>
      <Route path="/bailleur/maintenance">
        <RequireRole role="bailleur">
          <OwnerMaintenance />
        </RequireRole>
      </Route>

      {/* Espace locataire */}
      <Route path="/locataire">
        <RequireRole role="locataire">
          <TenantDashboard />
        </RequireRole>
      </Route>
      <Route path="/locataire/bail">
        <RequireRole role="locataire">
          <TenantLease />
        </RequireRole>
      </Route>
      <Route path="/locataire/paiements">
        <RequireRole role="locataire">
          <TenantPayments />
        </RequireRole>
      </Route>
      <Route path="/locataire/documents">
        <RequireRole role="locataire">
          <TenantDocuments />
        </RequireRole>
      </Route>
      <Route path="/locataire/demandes">
        <RequireRole role="locataire">
          <TenantApplications />
        </RequireRole>
      </Route>
      <Route path="/locataire/maintenance">
        <RequireRole role="locataire">
          <TenantMaintenance />
        </RequireRole>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}
