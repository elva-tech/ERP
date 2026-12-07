/**
 * Mock API Adapter for ELVA ERP Agreement Store
 * Implements identical contracts to the real backend with multi-tenant data isolation.
 */

import { mockStore } from "./mockStorage.js";
import { buildAttachmentDocument, buildExecutedContractDocument } from "./mockDocuments.js";
import { pushAgreementNotification } from "../features/notifications/notificationService.js";
import { replaceInboxNotifications } from "../features/notifications/notificationStore.js";
import { matchesExpiringSoon } from "../lib/agreementExpiry.js";
import { blobFromStoredDocument } from "../lib/documentBlob.js";
import { validateNewAgreementForm } from "../features/agreements/schemas/agreementSchema.js";
import { ApiError } from "../lib/apiClient.js";

function delay(ms = 80) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * List, search, filter and paginate agreements for the active tenant
 */
export async function mockListAgreements(params = {}) {
  await delay(80);
  const { page = 1, pageSize = 10, status = "", search = "" } = params;

  let filtered = [...mockStore.getAgreements()];

  // 1. Status Filter
  if (status && status !== "all") {
    filtered = filtered.filter((a) => {
      if (status === "expired_or_renewal") {
        return a.status === "expired" || a.status === "pending_renewal" || a.renewalAttention;
      }
      if (status === "expiring_soon") {
        return matchesExpiringSoon(a);
      }
      if (status === "pending_renewal") {
        return a.status === "pending_renewal";
      }
      if (status === "pending_approval") {
        return a.status === "pending_approval";
      }
      return a.status.toLowerCase() === status.toLowerCase();
    });
  }

  // 2. Search Query (Agreement No, Title, Subcontractor, Project, Scope)
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter((a) => {
      const matchNo = a.agreementNumber?.toLowerCase().includes(q);
      const matchTitle = a.title?.toLowerCase().includes(q);
      const matchSub = a.subcontractor?.name?.toLowerCase().includes(q);
      const matchProj = a.projectName?.toLowerCase().includes(q);
      const matchScope =
        a.scopeOfWork?.toLowerCase().includes(q) || a.scopeSummary?.toLowerCase().includes(q);
      return matchNo || matchTitle || matchSub || matchProj || matchScope;
    });
  }

  const totalItems = filtered.length;
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const size = Math.max(1, Number.parseInt(pageSize, 10) || 10);
  const totalPages = Math.ceil(totalItems / size) || 1;

  const startIndex = (pageNum - 1) * size;
  const items = filtered.slice(startIndex, startIndex + size);

  return {
    items,
    pagination: {
      page: pageNum,
      pageSize: size,
      totalItems,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrevious: pageNum > 1,
    },
  };
}

/**
 * Calculate KPI summary based on active tenant's mock agreement records
 */
export async function mockGetAgreementSummary() {
  await delay(60);
  const activeTenant = mockStore.getActiveTenant();
  const agreements = mockStore.getAgreements();

  let activeCount = 0;
  let cumulativeValue = 0;
  let completedCount = 0;
  let expiredOrPendingRenewalCount = 0;

  for (const a of agreements) {
    if (a.status === "active") {
      activeCount += 1;
      cumulativeValue += Number(a.agreementValue || 0);
    } else if (a.status === "completed") {
      completedCount += 1;
    } else if (a.status === "expired" || a.status === "pending_renewal") {
      expiredOrPendingRenewalCount += 1;
    }
  }

  return {
    activeCount,
    cumulativeValue,
    completedCount,
    completedPeriodLabel: activeTenant.financialYear || "FY 25",
    expiredOrPendingRenewalCount,
    totalCount: agreements.length,
    currencyCode: "INR",
    tenantId: activeTenant.id,
    asOf: new Date().toISOString(),
  };
}

/**
 * Get single agreement by ID or Agreement Number for active tenant
 */
export async function mockGetAgreement(idOrNumber) {
  await delay(50);
  const agreements = mockStore.getAgreements();
  const agr = agreements.find(
    (a) => a.id === idOrNumber || a.agreementNumber === idOrNumber
  );
  if (!agr) {
    throw new ApiError("not_found", `Agreement ${idOrNumber} was not found.`, { status: 404 });
  }
  return JSON.parse(JSON.stringify(agr));
}

/**
 * Create a new subcontract agreement with strict tenant isolation
 */
export async function mockCreateAgreement(payload, options = {}) {
  await delay(120);

  // Check duplicate submission via Idempotency-Key
  if (options.idempotencyKey && mockStore.checkIdempotency(options.idempotencyKey)) {
    throw new ApiError(
      "conflict",
      "Duplicate submission detected. This agreement is already being processed.",
      { status: 409 }
    );
  }

  // Form Validation
  const errors = validateNewAgreementForm(payload);
  if (Object.keys(errors).length > 0) {
    throw new ApiError("validation", "Validation failed. Please correct the highlighted errors.", {
      status: 422,
      fieldErrors: errors,
    });
  }

  // Strict Tenant Master-Data Verification (Cross-Tenant Rejection)
  const activeTenant = mockStore.getActiveTenant();
  const sub = activeTenant.subcontractors.find((s) => s.id === payload.subcontractorId);
  const proj = activeTenant.projects.find((p) => p.id === payload.projectId);

  if (!sub) {
    throw new ApiError("validation", "Selected subcontractor is not authorized for this tenant.", {
      status: 422,
      fieldErrors: { subcontractorId: "Subcontractor does not belong to authorized tenant organization." },
    });
  }

  if (!proj) {
    throw new ApiError("validation", "Selected project is not authorized for this tenant.", {
      status: 422,
      fieldErrors: { projectId: "Project site does not belong to authorized tenant organization." },
    });
  }

  // Generate Tenant-Scoped Unique Agreement Number
  const existingAgreements = mockStore.getAgreements();
  const basePrefix = activeTenant.id === "tenant-elva-demo" ? 2000 : 1000;
  const maxNumber = existingAgreements.reduce((max, a) => {
    const num = Number.parseInt((a.agreementNumber || "").replace(/\D/g, ""), 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, basePrefix);
  const nextNumber = maxNumber + 1;
  const agreementNumber = `AG-${nextNumber}`;

  const now = new Date();
  const agreementDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const cleanValue = Number.parseFloat(String(payload.agreementValue).replace(/,/g, ""));

  const newRecord = {
    id: `agr-${activeTenant.id}-${Date.now()}`,
    tenantId: activeTenant.id,
    agreementNumber,
    agreementDate,
    title: payload.title.trim(),
    subcontractor: {
      id: sub.id,
      name: sub.name,
    },
    projectId: proj.id,
    projectName: proj.name,
    scopeOfWork: payload.scopeOfWork.trim(),
    scopeSummary:
      payload.scopeOfWork.trim().slice(0, 75) +
      (payload.scopeOfWork.length > 75 ? "..." : ""),
    agreementValue: cleanValue,
    currencyCode: "INR",
    startDate: payload.startDate,
    endDate: payload.endDate,
    status: "draft",
    type: "Subcontract",
    owner: activeTenant.user?.roleLabel || "Project Dept",
    paymentSchedule: payload.paymentSchedule || "Monthly Progress Billing (30-day credit)",
    termsAndConditions: payload.termsAndConditions || "Standard Subcontract Terms & Conditions apply.",
    renewalAttention: false,
    renewedFromId: payload.renewFromId || null,
    createdAt: new Date().toISOString(),
  };

  mockStore.addAgreement(newRecord);

  const attachments = Array.isArray(payload.attachments) ? payload.attachments : [];
  for (const att of attachments) {
    mockStore.addDocument(
      buildAttachmentDocument(
        newRecord.id,
        newRecord.agreementNumber,
        newRecord.title,
        att,
        activeTenant.id,
      ),
    );
  }

  if (payload.renewFromId) {
    const parent = mockStore.getAgreements().find((a) => a.id === payload.renewFromId);
    if (parent) {
      mockStore.updateAgreement(parent.id, { status: "pending_renewal" });
      mockStore.addVersionHistory({
        id: `ver-${Date.now()}`,
        tenantId: activeTenant.id,
        agreementId: newRecord.id,
        agreementNumber: newRecord.agreementNumber,
        previousAgreementId: parent.id,
        previousAgreementNumber: parent.agreementNumber,
        previousStartDate: parent.startDate,
        previousEndDate: parent.endDate,
        newStartDate: newRecord.startDate,
        newEndDate: newRecord.endDate,
        reason: newRecord.scopeOfWork,
        renewedAt: new Date().toISOString(),
      });
      pushAgreementNotification({
        tenantId: activeTenant.id,
        type: "renewal",
        title: `Renewal draft ${newRecord.agreementNumber}`,
        message: `Renewal package created for ${parent.agreementNumber}. Submit for approval when ready.`,
        href: "pending-approval",
      });
    }
  } else {
    pushAgreementNotification({
      tenantId: activeTenant.id,
      type: "action",
      title: "Submit for approval",
      message: `New agreement ${newRecord.agreementNumber} (${newRecord.title}) created — submit for approval!`,
      href: `agreements?search=${encodeURIComponent(newRecord.agreementNumber)}`,
    });
  }

  return newRecord;
}

/**
 * Subcontractor lookup options for active tenant
 */
export async function mockListSubcontractors() {
  await delay(40);
  return mockStore.getSubcontractors().map((s) => ({
    value: s.id,
    label: s.name,
    subtext: s.category || s.code,
  }));
}

/**
 * Project / Site lookup options for active tenant
 */
export async function mockListProjects() {
  await delay(40);
  return mockStore.getProjects().map((p) => ({
    value: p.id,
    label: p.name,
    subtext: p.location || p.code,
  }));
}

/**
 * Payment Schedule lookup options
 */
export async function mockSubmitAgreement(id) {
  await delay(80);
  const current = mockStore.getAgreements().find((a) => a.id === id);
  if (!current) {
    throw new ApiError("not_found", `Agreement ${id} was not found.`, { status: 404 });
  }
  if (current.status !== "draft") {
    throw new ApiError("validation", "Only draft agreements can be submitted.", { status: 422 });
  }
  const updated = mockStore.updateAgreement(id, { status: "pending_approval" });
  const tenantId = mockStore.getActiveTenantId();
  pushAgreementNotification({
    tenantId,
    type: "action",
    title: `${updated.agreementNumber} submitted`,
    message: `${updated.title} — awaiting approval in the pending queue.`,
    href: "pending-approval",
  });
  return JSON.parse(JSON.stringify(updated));
}

export async function mockApproveAgreement(id) {
  await delay(80);
  const current = mockStore.getAgreements().find((a) => a.id === id);
  if (!current) {
    throw new ApiError("not_found", `Agreement ${id} was not found.`, { status: 404 });
  }
  if (current.status !== "pending_approval") {
    throw new ApiError("validation", "Only pending approval agreements can be approved.", {
      status: 422,
    });
  }
  const updated = mockStore.updateAgreement(id, { status: "active" });
  const doc = buildExecutedContractDocument(updated);
  mockStore.addDocument(doc);
  pushAgreementNotification({
    tenantId: mockStore.getActiveTenantId(),
    type: "active",
    title: `Agreement ${updated.agreementNumber} activated`,
    message: updated.title,
    href: "agreements",
  });
  return JSON.parse(JSON.stringify(updated));
}

export async function mockChangeAgreementStatus(id, status) {
  await delay(70);
  const current = mockStore.getAgreements().find((a) => a.id === id);
  if (!current) {
    throw new ApiError("not_found", `Agreement ${id} was not found.`, { status: 404 });
  }
  const rules = {
    completed: ["active"],
    terminated: ["active", "expiring_soon"],
    cancelled: ["draft", "pending_approval"],
  };
  const allowed = rules[status];
  if (!allowed || !allowed.includes(current.status)) {
    throw new ApiError("validation", `Cannot mark agreement as ${status} from ${current.status}.`, {
      status: 422,
    });
  }
  const updated = mockStore.updateAgreement(id, { status });
  if (status === "terminated") {
    pushAgreementNotification({
      tenantId: mockStore.getActiveTenantId(),
      type: "status",
      title: `Agreement ${updated.agreementNumber} terminated`,
      message: updated.title,
      href: "agreements?status=terminated",
    });
  }
  return JSON.parse(JSON.stringify(updated));
}

export async function mockRejectAgreement(id, reason = "") {
  await delay(70);
  const current = mockStore.getAgreements().find((a) => a.id === id);
  if (!current || current.status !== "pending_approval") {
    throw new ApiError("validation", "Only pending approval agreements can be rejected.", {
      status: 422,
    });
  }
  const updated = mockStore.updateAgreement(id, {
    status: "draft",
    rejectionReason: reason || "Rejected by approver",
  });
  pushAgreementNotification({
    tenantId: mockStore.getActiveTenantId(),
    type: "action",
    title: `${updated.agreementNumber} returned to draft`,
    message: reason || "Revise and submit for approval again.",
    href: `agreements?search=${encodeURIComponent(updated.agreementNumber)}`,
  });
  return JSON.parse(JSON.stringify(updated));
}

export async function mockListVersionHistory() {
  await delay(50);
  return { items: mockStore.getVersionHistory() };
}

export async function mockGetAgreementReports() {
  await delay(60);
  const agreements = mockStore.getAgreements();
  const byStatus = agreements.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});
  const expiringCount = agreements.filter((a) => matchesExpiringSoon(a)).length;
  const activeValue = agreements
    .filter((a) => a.status === "active")
    .reduce((sum, a) => sum + Number(a.agreementValue || 0), 0);
  const terminatedCount = byStatus.terminated || 0;
  const completedCount = byStatus.completed || 0;
  const draftCount = byStatus.draft || 0;

  return {
    items: [
      { id: "rpt-active", label: "Active agreements", value: String(byStatus.active || 0) },
      { id: "rpt-pending", label: "Pending approval", value: String(byStatus.pending_approval || 0) },
      { id: "rpt-expiring", label: "Expiring soon", value: String(expiringCount) },
      { id: "rpt-renewal", label: "Pending renewal", value: String(byStatus.pending_renewal || 0) },
      { id: "rpt-draft", label: "Draft agreements", value: String(draftCount) },
      { id: "rpt-terminated", label: "Terminated", value: String(terminatedCount) },
      { id: "rpt-completed", label: "Completed", value: String(completedCount) },
      { id: "rpt-value", label: "Active contract value (INR)", value: String(activeValue) },
    ],
    statusChart: [
      { key: "active", label: "Active", value: String(byStatus.active || 0) },
      { key: "draft", label: "Draft", value: String(draftCount) },
      { key: "pending", label: "Pending", value: String(byStatus.pending_approval || 0) },
      { key: "renewal", label: "Renewal", value: String(byStatus.pending_renewal || 0) },
      { key: "expiring", label: "Expiring", value: String(expiringCount) },
      { key: "terminated", label: "Terminated", value: String(terminatedCount) },
    ],
    valueChart: [
      { key: "active", label: "Active", value: String(activeValue) },
      {
        key: "completed",
        label: "Completed",
        value: String(
          agreements
            .filter((a) => a.status === "completed")
            .reduce((s, a) => s + Number(a.agreementValue || 0), 0),
        ),
      },
      {
        key: "pending",
        label: "Pending appr.",
        value: String(
          agreements
            .filter((a) => a.status === "pending_approval")
            .reduce((s, a) => s + Number(a.agreementValue || 0), 0),
        ),
      },
    ],
  };
}

export async function mockSyncSystemNotifications() {
  const tenantId = mockStore.getActiveTenantId();
  const agreements = mockStore.getAgreements();
  const inbox = [];

  agreements
    .filter((a) => a.status === "draft")
    .forEach((a) => {
      inbox.push({
        title: "Submit for approval",
        message: `New agreement ${a.agreementNumber} (${a.title}) created — submit for approval!`,
        href: `agreements?search=${encodeURIComponent(a.agreementNumber)}`,
      });
    });

  agreements.filter((a) => matchesExpiringSoon(a)).forEach((a) => {
    inbox.push({
      title: "Expiring soon",
      message: `${a.agreementNumber} (${a.title}) — review renewal before ${a.endDate}.`,
      href: `agreements?status=expiring_soon&search=${encodeURIComponent(a.agreementNumber)}`,
    });
  });

  agreements
    .filter((a) => a.status === "terminated")
    .slice(0, 5)
    .forEach((a) => {
      inbox.push({
        title: "Terminated agreement",
        message: `${a.agreementNumber} has been terminated.`,
        href: `agreements?status=terminated&search=${encodeURIComponent(a.agreementNumber)}`,
      });
    });

  const pending = agreements.filter((a) => a.status === "pending_approval").length;
  if (pending > 0) {
    inbox.push({
      title: `${pending} awaiting approval`,
      message: "Open pending approval queue to approve or reject.",
      href: "pending-approval",
    });
  }

  replaceInboxNotifications(tenantId, inbox);
}

export async function mockListAgreementDocuments(agreementId) {
  await delay(50);
  return {
    items: mockStore.getDocuments().filter((d) => d.agreementId === agreementId),
  };
}

export async function mockListAllAgreementDocuments() {
  await delay(60);
  return { items: mockStore.getDocuments() };
}

export async function mockDownloadAgreementDocument(agreementId, documentId) {
  await delay(40);
  const doc = mockStore.getDocuments().find((d) => d.id === documentId && d.agreementId === agreementId);
  if (!doc) {
    throw new ApiError("not_found", "Document not found.", { status: 404 });
  }
  return {
    blob: blobFromStoredDocument(doc),
    fileName: doc.fileName,
  };
}

export async function mockListPaymentSchedules() {
  await delay(40);
  return mockStore.getPaymentSchedules().map((ps) => ({
    value: ps.label,
    label: ps.label,
    subtext: ps.terms,
  }));
}
