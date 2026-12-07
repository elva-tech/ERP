import { useState, useEffect } from "react";
import { X, Calendar, Clock, Loader2, Send } from "lucide-react";
import { StatusBadge } from "../../../components/ui/Badge.jsx";
import { formatDate, formatInr } from "../../../lib/formatters.js";
import { useSession } from "../../auth/sessionContext.js";
import { useAgreementPermission } from "../../auth/permissions.js";
import { AgreementDocumentsPanel } from "./AgreementDocumentsPanel.jsx";
import { submitAgreement } from "../services/agreementService.js";

export function AgreementDetailDrawer({
  agreement,
  onClose,
  onAgreementUpdated,
  onSubmittedForApproval,
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [localAgreement, setLocalAgreement] = useState(agreement);
  const { session } = useSession();
  const canSubmit = useAgreementPermission("procurement.agreement.submit");

  useEffect(() => {
    setLocalAgreement(agreement);
    setActionError(null);
    setActiveTab("overview");
  }, [agreement]);

  if (!localAgreement) return null;

  async function handleSubmit() {
    setActionError(null);
    setIsSubmitting(true);
    try {
      const updated = await submitAgreement(localAgreement.id);
      setLocalAgreement(updated);
      onAgreementUpdated?.(updated);
      onSubmittedForApproval?.(updated);
    } catch (err) {
      setActionError(err?.message || "Submit failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const activityEvents = [
    {
      title: "Agreement record created (draft)",
      detail: `By ${session?.user?.displayName || "Authorized Officer"} on ${formatDate(localAgreement.agreementDate)}`,
      tone: "border-navy",
    },
  ];
  if (
    localAgreement.status !== "draft" &&
    ["pending_approval", "active", "completed"].includes(localAgreement.status)
  ) {
    activityEvents.push({
      title: "Submitted for approval",
      detail: "Commercial package sent to approval queue.",
      tone: "border-amber-500",
    });
  }
  if (["active", "completed"].includes(localAgreement.status)) {
    activityEvents.push({
      title: "Approved and activated",
      detail: "Executed contract filed under Documents when available.",
      tone: "border-emerald-500",
    });
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0b1226]/50 backdrop-blur-xs transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-line bg-surface shadow-2xl">
        <div className="flex shrink-0 items-start justify-between border-b border-line bg-surface-muted/30 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[14px] font-bold tracking-wide text-navy">
                {localAgreement.agreementNumber}
              </span>
              <StatusBadge status={localAgreement.status} />
            </div>
            <h2 className="mt-1 text-[17px] font-bold text-ink sm:text-[19px]">
              {localAgreement.title || "Subcontract Agreement"}
            </h2>
            <p className="text-[12px] text-muted">
              {localAgreement.subcontractor?.name} • {localAgreement.projectName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex border-b border-line px-6 text-[13px] font-medium text-muted">
          {[
            { id: "overview", label: "Overview" },
            { id: "documents", label: "Documents" },
            { id: "clauses", label: "Clauses & Terms" },
            { id: "dates", label: "Important Dates" },
            { id: "activity", label: "Activity / Audit" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3 py-3 transition-colors ${
                activeTab === tab.id
                  ? "border-navy font-bold text-navy"
                  : "border-transparent hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 text-[13px]">
          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface-muted/40 p-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase text-muted">Agreement Value</span>
                  <p className="mt-1 text-[18px] font-bold text-ink">
                    {formatInr(localAgreement.agreementValue, { fractionDigits: 0 })}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase text-muted">Payment Terms</span>
                  <p className="mt-1 font-semibold text-ink-soft">
                    {localAgreement.paymentSchedule || "Standard Progress Billing"}
                  </p>
                </div>
              </div>
              <div>
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-muted">Scope of Work</h4>
                <div className="mt-2 rounded-lg border border-line/80 bg-surface p-3.5 leading-relaxed text-ink">
                  {localAgreement.scopeOfWork ||
                    localAgreement.scopeSummary ||
                    "No scope summary documented."}
                </div>
              </div>
            </div>
          )}

          {activeTab === "documents" && (
            <AgreementDocumentsPanel
              agreementId={localAgreement.id}
              emptyMessage={
                localAgreement.status === "draft" || localAgreement.status === "pending_approval"
                  ? "No documents until the agreement is approved and the executed contract is filed (AGR-UI-09)."
                  : undefined
              }
            />
          )}

          {activeTab === "clauses" && (
            <div className="rounded-lg border border-line p-4">
              <h5 className="font-bold text-ink">Terms & Conditions</h5>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">
                {localAgreement.termsAndConditions ||
                  "Standard Subcontract Terms & Conditions apply to this agreement."}
              </p>
            </div>
          )}

          {activeTab === "dates" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-lg border border-line p-3">
                <Calendar size={18} className="text-muted" aria-hidden="true" />
                <p className="font-semibold text-ink">
                  Effective Date: {formatDate(localAgreement.startDate)}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-line p-3">
                <Clock size={18} className="text-amber-600" aria-hidden="true" />
                <p className="font-semibold text-ink">
                  Expiry Date: {formatDate(localAgreement.endDate)}
                </p>
              </div>
            </div>
          )}

          {activeTab === "activity" && (
            <div className="space-y-3">
              {activityEvents.map((event) => (
                <div
                  key={event.title}
                  className={`flex items-start gap-3 border-l-2 py-1 pl-3 ${event.tone}`}
                >
                  <div>
                    <p className="font-semibold text-ink">{event.title}</p>
                    <p className="text-[11px] text-muted">{event.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-line bg-surface-muted/20 px-6 py-3.5">
          <div className="text-[11px] text-muted">Tenant: {session?.tenant?.name || "Enterprise Tenant"}</div>
          <div className="flex items-center gap-2">
            {actionError && (
              <span className="text-[11px] text-rose-600" role="alert">
                {actionError}
              </span>
            )}
            {canSubmit && localAgreement.status === "draft" && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-dark px-4 py-2 text-[12px] font-semibold text-white hover:bg-navy disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Submit for Approval
              </button>
            )}
            {localAgreement.status === "pending_approval" && (
              <p className="max-w-xs text-[11px] text-muted">
                Approval actions are available on the Pending Approval queue.
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line bg-white px-4 py-2 text-[12px] font-semibold text-ink hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}