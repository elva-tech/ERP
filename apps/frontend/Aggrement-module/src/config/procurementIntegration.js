/**
 * Procurement ↔ Agreement Store integration (manual wiring on Procurement side).
 *
 * CONNECT IN PROCUREMENT-MODULE:
 * ─────────────────────────────
 * 1) apps/frontend/procurement-module/src/App.jsx
 *    Route key: ROUTES.subcontractAgreements (`/subcontract-agreements`)
 *    Today: SubcontractAgreementsPage (local register).
 *    Option A: import { AgreementStoreRegister } from "elva-erp-agreement-store/integration"
 *              and render <AgreementStoreRegister onNotify={...} /> instead.
 *    Option B: set VITE_AGREEMENT_STORE_URL and use an iframe / window link from nav.
 *
 * 2) apps/frontend/procurement-module/src/config/navigation.js
 *    Nav item: key "subcontractAgreements" under Subcontracting (already present).
 *
 * 3) apps/frontend/procurement-module/src/pages/RecordDetailPage.jsx
 *    entity subcontractAgreement — optional cross-link to Agreement Store detail hash.
 *
 * HOOKS INSIDE THIS MODULE:
 * ─────────────────────────
 * - AgreementStoreRegister → src/integration/AgreementStoreEmbed.jsx
 * - RelatedProcurementLinks → drawer tab on agreement detail
 * - VITE_PROCUREMENT_APP_URL → absolute links when Procurement runs on another origin/port
 */

/** Hash paths on the standalone Agreement Store app (Vite default port 5174). */
export const AGREEMENT_STORE_HASH = {
  register: "agreements",
  create: "create-agreement",
};

/** Procurement module route paths (hash or history — match procurement App.jsx). */
export const PROCUREMENT_ROUTES = {
  subcontractAgreements: "/subcontract-agreements",
  subcontractOrders: "/subcontract-orders",
  subcontractBills: "/subcontract-bills",
  subcontractors: "/subcontractors",
  recordDetail: "/record",
};

export function getProcurementAppBaseUrl() {
  const fromEnv = import.meta.env?.VITE_PROCUREMENT_APP_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

export function getAgreementStoreBaseUrl() {
  const fromEnv = import.meta.env?.VITE_AGREEMENT_STORE_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

function joinPath(base, path, query = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const qs = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).length > 0) {
      qs.set(key, String(value));
    }
  });
  const queryString = qs.toString();
  return `${base}${normalizedPath}${queryString ? `?${queryString}` : ""}`;
}

/** Deep link into Procurement subcontract orders (pass filters when backend supports them). */
export function buildProcurementSubcontractOrdersUrl(agreement = {}) {
  return joinPath(getProcurementAppBaseUrl(), PROCUREMENT_ROUTES.subcontractOrders, {
    agreementId: agreement.id,
    agreementNumber: agreement.agreementNumber,
  });
}

/** Deep link into Procurement subcontract bills. */
export function buildProcurementSubcontractBillsUrl(agreement = {}) {
  return joinPath(getProcurementAppBaseUrl(), PROCUREMENT_ROUTES.subcontractBills, {
    agreementId: agreement.id,
    agreementNumber: agreement.agreementNumber,
  });
}

/** Open Procurement subcontractor master for the agreement counterparty. */
export function buildProcurementSubcontractorUrl(agreement = {}) {
  const subcontractorId = agreement.subcontractor?.id || agreement.subcontractorId;
  return joinPath(getProcurementAppBaseUrl(), PROCUREMENT_ROUTES.subcontractors, {
    highlight: subcontractorId,
  });
}

/** Standalone Agreement Store register URL for Procurement "open full store" links. */
export function buildAgreementStoreRegisterUrl({ status = "", search = "" } = {}) {
  const base = getAgreementStoreBaseUrl();
  let hash = AGREEMENT_STORE_HASH.register;
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (search) params.set("search", search);
  const q = params.toString();
  if (q) hash = `${hash}?${q}`;
  return `${base}/#${hash}`;
}