/**
 * Tenant-scoped agreement documents (mock document service — AGR-UI-09).
 */

const DOCUMENT_STATUSES_WITH_FILE = new Set([
  "active",
  "completed",
  "expiring_soon",
  "expired",
  "pending_renewal",
]);

export function buildExecutedContractDocument(agreement) {
  const fileName = `${agreement.agreementNumber}_Executed_Contract.pdf`;
  const body = [
    "%PDF-1.4",
    `% Mock executed contract for ${agreement.agreementNumber}`,
    `Title: ${agreement.title || ""}`,
    `Status: ${agreement.status}`,
    `Value: ${agreement.agreementValue}`,
    "%%EOF",
  ].join("\n");

  return {
    id: `doc-${agreement.id}-executed`,
    tenantId: agreement.tenantId,
    agreementId: agreement.id,
    agreementNumber: agreement.agreementNumber,
    agreementTitle: agreement.title,
    fileName,
    category: "executed_contract",
    version: "1.0",
    uploadedAt: agreement.agreementDate || new Date().toISOString().slice(0, 10),
    uploadedBy: "Contract Operations",
    mimeType: "application/pdf",
    sizeBytes: body.length,
    encoding: "utf8",
    body,
  };
}

export function buildAttachmentDocument(agreementId, agreementNumber, agreementTitle, attachment, tenantId) {
  const body =
    attachment.content ||
    `Attachment: ${attachment.name}\nUploaded with agreement ${agreementNumber}`;
  return {
    id: `doc-${agreementId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tenantId,
    agreementId,
    agreementNumber,
    agreementTitle,
    fileName: attachment.name,
    category: attachment.category || "attachment",
    version: attachment.version || "1.0",
    uploadedAt: new Date().toISOString().slice(0, 10),
    uploadedBy: attachment.uploadedBy || "Agreement Author",
    mimeType: attachment.mimeType || "application/octet-stream",
    sizeBytes: body.length,
    encoding: attachment.encoding || "utf8",
    body,
  };
}

export function seedDocumentsForAgreements(agreements, tenantId) {
  return agreements
    .filter((a) => DOCUMENT_STATUSES_WITH_FILE.has(a.status))
    .map((a) => ({
      ...buildExecutedContractDocument({ ...a, tenantId: a.tenantId || tenantId }),
    }));
}
