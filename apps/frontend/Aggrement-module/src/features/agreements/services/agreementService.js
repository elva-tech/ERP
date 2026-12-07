/**
 * Agreement Service: primary interface for agreement operations
 * Dispatches to Real Backend API Client or Mock Adapter based on centralized configuration.
 */

import { apiRequest } from "../../../lib/apiClient.js";
import { isMockMode } from "../../../lib/env.js";
import {
  mockListAgreements,
  mockGetAgreement,
  mockCreateAgreement,
  mockApproveAgreement,
  mockSubmitAgreement,
  mockChangeAgreementStatus,
  mockListPaymentSchedules,
  mockGetAgreementReports,
  mockListVersionHistory,
  mockSyncSystemNotifications,
  mockRejectAgreement,
} from "../../../mock-api/mockAdapter.js";

/**
 * List agreements with optional status filter, search text, and pagination
 */
export async function listAgreements(params = {}, signal) {
  if (isMockMode()) {
    return mockListAgreements(params);
  }
  return apiRequest("/procurement/agreements", {
    method: "GET",
    query: params,
    signal,
  });
}

/**
 * Fetch detailed agreement record by ID
 */
export async function getAgreement(id, signal) {
  if (isMockMode()) {
    return mockGetAgreement(id);
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}`, {
    method: "GET",
    signal,
  });
}

/**
 * Create a new subcontract agreement
 */
export async function createAgreement(payload, { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockCreateAgreement(payload, { idempotencyKey });
  }
  return apiRequest("/procurement/agreements", {
    method: "POST",
    body: payload,
    idempotencyKey,
  });
}

/**
 * Update existing agreement
 */
export async function updateAgreement(id, payload, { idempotencyKey } = {}) {
  if (isMockMode()) {
    throw new Error("Update operation in mock mode is not yet persisted.");
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
    idempotencyKey,
  });
}

/**
 * Submit agreement for review/approval
 */
export async function submitAgreement(id, { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockSubmitAgreement(id);
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/submit`, {
    method: "POST",
    idempotencyKey,
  });
}

/**
 * Approve agreement
 */
export async function approveAgreement(id, notes = "", { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockApproveAgreement(id);
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/approve`, {
    method: "POST",
    body: { notes },
    idempotencyKey,
  });
}

export async function rejectAgreement(id, reason = "", { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockRejectAgreement(id, reason);
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/reject`, {
    method: "POST",
    body: { reason },
    idempotencyKey,
  });
}

/**
 * Terminate agreement
 */
export async function completeAgreement(id, { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockChangeAgreementStatus(id, "completed");
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/complete`, {
    method: "POST",
    idempotencyKey,
  });
}

export async function cancelAgreement(id, { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockChangeAgreementStatus(id, "cancelled");
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    idempotencyKey,
  });
}

export async function terminateAgreement(id, reason, { idempotencyKey } = {}) {
  if (isMockMode()) {
    return mockChangeAgreementStatus(id, "terminated");
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(id)}/terminate`, {
    method: "POST",
    body: { reason },
    idempotencyKey,
  });
}

/**
 * Export agreements register to CSV/Excel
 */
export async function exportAgreements(params = {}, signal) {
  if (isMockMode()) {
    // Return mock CSV blob
    const csvContent = "Agreement No,Date,Subcontractor,Value,Status\nAG-1102,15-Jan-2024,MSEDCL,24000000,Active\n";
    return {
      blob: new Blob([csvContent], { type: "text/csv" }),
      fileName: `agreements_export_${Date.now()}.csv`,
    };
  }
  return apiRequest("/procurement/agreements/export", {
    method: "GET",
    query: params,
    responseType: "blob",
    signal,
  });
}

/**
 * Lookup payment schedules
 */
export async function getAgreementReports(signal) {
  if (isMockMode()) {
    return mockGetAgreementReports();
  }
  return apiRequest("/procurement/agreements/reports/summary", { signal });
}

export async function getAgreementVersionHistory(signal) {
  if (isMockMode()) {
    return mockListVersionHistory();
  }
  return apiRequest("/procurement/agreements/version-history", { signal });
}

export async function syncAgreementNotifications() {
  if (isMockMode()) {
    return mockSyncSystemNotifications();
  }
  return null;
}

export async function listPaymentSchedules(signal) {
  if (isMockMode()) {
    return mockListPaymentSchedules();
  }
  return apiRequest("/procurement/payment-schedules", { signal });
}

