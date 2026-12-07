import { SessionProvider } from "../features/auth/SessionProvider.jsx";
import { SubcontractAgreementsPage } from "../pages/SubcontractAgreementsPage.jsx";

/**
 * Mount from Procurement: apps/frontend/procurement-module/src/App.jsx
 * on ROUTES.subcontractAgreements — replaces local SubcontractAgreementsPage when ready.
 *
 * @param {{
 *   initialStatus?: string,
 *   lockStatusFilter?: boolean,
 *   headerSearch?: string,
 *   onHeaderSearchChange?: (value: string) => void,
 *   embedMode?: boolean,
 * }} props
 */
export function AgreementStoreRegister({
  initialStatus = "",
  lockStatusFilter = false,
  headerSearch = "",
  onHeaderSearchChange,
  embedMode = true,
}) {
  return (
    <SessionProvider>
      <SubcontractAgreementsPage
        initialStatus={initialStatus}
        lockStatusFilter={lockStatusFilter}
        headerSearch={headerSearch}
        onHeaderSearchChange={onHeaderSearchChange}
        embedMode={embedMode}
        syncHashToFilters={false}
      />
    </SessionProvider>
  );
}

export { SubcontractAgreementsPage };
export {
  buildAgreementStoreRegisterUrl,
  buildProcurementSubcontractOrdersUrl,
  PROCUREMENT_ROUTES,
} from "../config/procurementIntegration.js";