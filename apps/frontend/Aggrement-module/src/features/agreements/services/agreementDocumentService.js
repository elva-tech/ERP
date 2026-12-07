import { apiRequest } from "../../../lib/apiClient.js";
import { isMockMode } from "../../../lib/env.js";
import {
  mockDownloadAgreementDocument,
  mockListAgreementDocuments,
  mockListAllAgreementDocuments,
} from "../../../mock-api/mockAdapter.js";

export async function listAgreementDocuments(agreementId, signal) {
  if (isMockMode()) {
    return mockListAgreementDocuments(agreementId);
  }
  return apiRequest(`/procurement/agreements/${encodeURIComponent(agreementId)}/documents`, {
    signal,
  });
}

export async function listAllAgreementDocuments(signal) {
  if (isMockMode()) {
    return mockListAllAgreementDocuments();
  }
  return apiRequest("/procurement/agreements/documents", { signal });
}

export async function downloadAgreementDocument(agreementId, documentId, signal) {
  if (isMockMode()) {
    return mockDownloadAgreementDocument(agreementId, documentId);
  }
  return apiRequest(
    `/procurement/agreements/${encodeURIComponent(agreementId)}/documents/${encodeURIComponent(documentId)}/download`,
    { responseType: "blob", signal },
  );
}