import { useState, useEffect } from "react";
import { SessionProvider } from "./features/auth/SessionProvider.jsx";
import { AppShell } from "./components/layout/AppShell.jsx";
import { SubcontractAgreementsPage } from "./pages/SubcontractAgreementsPage.jsx";
import { AgreementDashboardPage } from "./pages/AgreementDashboardPage.jsx";
import { CreateAgreementPage } from "./pages/CreateAgreementPage.jsx";
import { DocumentStorePage } from "./pages/DocumentStorePage.jsx";
import { VersionHistoryPage } from "./pages/VersionHistoryPage.jsx";
import { AgreementReportsPage } from "./pages/AgreementReportsPage.jsx";
import { parseAgreementHash, statusForNavRoute } from "./lib/hashRoute.js";

function resolveRouteMeta(route) {
  const registerRoutes = new Set(["agreements", "pending-approval", "renewals"]);

  if (route === "dashboard") {
    return {
      activeNavKey: "dashboard",
      title: "Portfolio Dashboard",
      breadcrumb: "Agreements / Dashboard",
      kind: "dashboard",
    };
  }
  if (route === "create-agreement") {
    return {
      activeNavKey: "create-agreement",
      title: "Create Agreement",
      breadcrumb: "Agreements / Create Agreement",
      kind: "create",
    };
  }
  if (route === "pending-approval") {
    return {
      activeNavKey: "pending-approval",
      title: "Pending Approval Agreements",
      breadcrumb: "Agreements / Pending Approval",
      kind: "register",
      lockStatusFilter: true,
    };
  }
  if (route === "renewals") {
    return {
      activeNavKey: "renewals",
      title: "Agreement Renewal Management",
      breadcrumb: "Agreements / Renewals",
      kind: "register",
      lockStatusFilter: true,
    };
  }
  if (route === "documents") {
    return {
      activeNavKey: "documents",
      title: "Document Store",
      breadcrumb: "Documents / Document Store",
      kind: "documents",
    };
  }
  if (route === "version-history") {
    return {
      activeNavKey: "version-history",
      title: "Version History",
      breadcrumb: "Documents / Version History",
      kind: "version-history",
    };
  }
  if (route === "reports") {
    return {
      activeNavKey: "reports",
      title: "Agreement Reports",
      breadcrumb: "Reports / Agreement Reports",
      kind: "reports",
    };
  }

  if (registerRoutes.has(route)) {
    return {
      activeNavKey: "agreements",
      title: "Subcontract Agreements",
      breadcrumb: "Agreements / All Agreements",
      kind: "register",
    };
  }

  return {
    activeNavKey: "agreements",
    title: "Subcontract Agreements",
    breadcrumb: "Agreements / All Agreements",
    kind: "register",
  };
}

function AppContent() {
  const [hashState, setHashState] = useState(parseAgreementHash);
  const [headerSearch, setHeaderSearch] = useState(hashState.search || "");

  useEffect(() => {
    function handleHashChange() {
      const next = parseAgreementHash();
      setHashState(next);
      setHeaderSearch(next.search || "");
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function navigateTo(hash) {
    window.location.hash = hash;
    const next = parseAgreementHash();
    setHashState(next);
    setHeaderSearch(next.search || "");
  }

  const route = hashState.route;
  const meta = resolveRouteMeta(route);
  const navStatus = statusForNavRoute(route);
  const effectiveStatus = meta.lockStatusFilter
    ? navStatus || ""
    : hashState.status || navStatus || "";

  let content;
  if (meta.kind === "dashboard") {
    content = <AgreementDashboardPage onNavigateToAgreements={() => navigateTo("agreements")} />;
  } else if (meta.kind === "create") {
    content = (
      <CreateAgreementPage
        renewFromId={hashState.renewFrom}
        onNavigateToList={() => navigateTo("agreements")}
      />
    );
  } else if (meta.kind === "documents") {
    content = <DocumentStorePage />;
  } else if (meta.kind === "version-history") {
    content = <VersionHistoryPage />;
  } else if (meta.kind === "reports") {
    content = <AgreementReportsPage />;
  } else {
    content = (
      <SubcontractAgreementsPage
        key={`${route}-${effectiveStatus}-${hashState.search}`}
        initialStatus={effectiveStatus}
        initialSearch={hashState.search || ""}
        lockStatusFilter={Boolean(meta.lockStatusFilter)}
        headerSearch={headerSearch}
        onHeaderSearchChange={setHeaderSearch}
        hashRoute={route}
        syncHashToFilters
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <AppShell
      activeNavKey={meta.activeNavKey}
      title={meta.title}
      breadcrumb={meta.breadcrumb}
      headerSearch={headerSearch}
      onHeaderSearchChange={setHeaderSearch}
    >
      {content}
    </AppShell>
  );
}

export function App() {
  return (
    <SessionProvider>
      <AppContent />
    </SessionProvider>
  );
}

export default App;