import { useState, useEffect, useCallback } from "react";
import { Plus, Download, SlidersHorizontal } from "lucide-react";
import { PrimaryButton } from "../components/ui/PrimaryButton.jsx";
import { SecondaryButton } from "../components/ui/SecondaryButton.jsx";
import { SearchInput } from "../components/ui/SearchInput.jsx";
import { FilterDropdown } from "../components/ui/FilterDropdown.jsx";
import { Pagination } from "../components/ui/Pagination.jsx";
import { Toast } from "../components/ui/Toast.jsx";
import { AgreementSummaryCards } from "../features/agreements/components/AgreementSummaryCards.jsx";
import { AgreementRegisterTable } from "../features/agreements/components/AgreementRegisterTable.jsx";
import {
  approveAgreement,
  cancelAgreement,
  completeAgreement,
  rejectAgreement,
  terminateAgreement,
} from "../features/agreements/services/agreementService.js";
import { AgreementDetailDrawer } from "../features/agreements/components/AgreementDetailDrawer.jsx";
import { useAgreementsList } from "../features/agreements/hooks/useAgreementsList.js";
import { useAgreementSummary } from "../features/agreements/hooks/useAgreementSummary.js";
import { STATUS_FILTER_OPTIONS } from "../features/agreements/schemas/agreementSchema.js";
import { exportAgreements } from "../features/agreements/services/agreementService.js";
import { useSession } from "../features/auth/sessionContext.js";
import { useAgreementPermission } from "../features/auth/permissions.js";
import { writeRegisterFilterToHash } from "../lib/hashRoute.js";

/**
 * @param {{
 *   initialStatus?: string,
 *   lockStatusFilter?: boolean,
 *   initialSearch?: string,
 *   headerSearch?: string,
 *   onHeaderSearchChange?: (value: string) => void,
 *   hashRoute?: string,
 *   syncHashToFilters?: boolean,
 *   onNavigate?: (hash: string) => void,
 * }} props
 */
export function SubcontractAgreementsPage({
  initialStatus = "",
  lockStatusFilter = false,
  initialSearch = "",
  headerSearch,
  onHeaderSearchChange,
  hashRoute = "agreements",
  syncHashToFilters = true,
  onNavigate,
} = {}) {
  const [selectedAgreement, setSelectedAgreement] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const {
    items,
    pagination,
    statusFilter,
    searchQuery,
    isLoading,
    error,
    setPage,
    setStatus,
    setSearch,
    reload: reloadList,
  } = useAgreementsList({ status: initialStatus, search: initialSearch });

  const canCreate = useAgreementPermission("procurement.agreement.create");
  const canApprove = useAgreementPermission("procurement.agreement.approve");
  const isApprovalQueue = hashRoute === "pending-approval";

  const handleRegisterSearchChange = useCallback(
    (value) => {
      setSearch(value);
      onHeaderSearchChange?.(value);
      if (syncHashToFilters) {
        writeRegisterFilterToHash(hashRoute, { status: statusFilter, search: value });
      }
    },
    [hashRoute, onHeaderSearchChange, setSearch, statusFilter, syncHashToFilters],
  );

  const handleStatusChange = useCallback(
    (value) => {
      setStatus(value);
      if (syncHashToFilters) {
        writeRegisterFilterToHash(hashRoute, { status: value, search: searchQuery });
      }
    },
    [hashRoute, searchQuery, setStatus, syncHashToFilters],
  );

  useEffect(() => {
    if (headerSearch === undefined) return;
    if (headerSearch !== searchQuery) {
      setSearch(headerSearch);
    }
  }, [headerSearch, searchQuery, setSearch]);

  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    reload: reloadSummary,
  } = useAgreementSummary();

  async function runStatusAction(fn, agr, successText) {
    try {
      await fn(agr.id);
      reloadList();
      reloadSummary();
      setToastMessage({ type: "success", text: successText });
    } catch (err) {
      setToastMessage({ type: "error", text: err?.message || "Action failed." });
    }
  }

  async function handleExport() {
    setIsExporting(true);
    try {
      const result = await exportAgreements({
        status: statusFilter,
        search: searchQuery,
      });
      if (result?.blob) {
        const url = window.URL.createObjectURL(result.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.fileName || `agreements_${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        setToastMessage({ type: "success", text: "Agreements exported successfully." });
      }
    } catch {
      setToastMessage({ type: "error", text: "Failed to export agreements." });
    } finally {
      setIsExporting(false);
    }
  }

  function handleClearAllFilters() {
    if (lockStatusFilter) {
      setSearch("");
      if (syncHashToFilters) {
        writeRegisterFilterToHash(hashRoute, { status: statusFilter, search: "" });
      }
      return;
    }
    setStatus("");
    setSearch("");
  }

  const hasActiveFilters = lockStatusFilter
    ? Boolean(searchQuery)
    : Boolean(statusFilter || searchQuery);

  const { session } = useSession();
  const companyName = session?.tenant?.name || "SB Patil Group";

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header: Title, Subtitle, & Primary Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-[20px] font-bold text-ink sm:text-[22px]">
            Subcontract Agreements
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">
            Manage all agreements across {companyName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canCreate && (
            <PrimaryButton
              onClick={() => onNavigate?.("create-agreement")}
              icon={Plus}
            >
              New Agreement
            </PrimaryButton>
          )}

          <SecondaryButton
            onClick={handleExport}
            disabled={isExporting}
            icon={Download}
          >
            {isExporting ? "Exporting..." : "Export"}
          </SecondaryButton>

          {!lockStatusFilter && (
            <SecondaryButton
              onClick={handleClearAllFilters}
              icon={SlidersHorizontal}
            >
              {hasActiveFilters ? "Reset Filters" : "Advanced Filters"}
            </SecondaryButton>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <AgreementSummaryCards
        summary={summaryData}
        isLoading={isSummaryLoading}
      />

      {/* Register Table Container */}
      <div className="rounded-xl border border-line bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* Table Filters Toolbar */}
        <div className="border-b border-line/70 p-4 sm:p-5">
          {/* Main Search Bar */}
          <div className="mb-3.5 max-w-xl">
            <SearchInput
              value={searchQuery}
              onChange={handleRegisterSearchChange}
              placeholder="Search agreement number, title, party or owner..."
              size="md"
            />
          </div>

          {/* Filter Pills Row */}
          <div className="flex flex-wrap items-center gap-2">
            {!lockStatusFilter && (
              <FilterDropdown
                label="Status: All Agreements"
                prefix="Status"
                value={statusFilter}
                options={STATUS_FILTER_OPTIONS}
                onChange={handleStatusChange}
              />
            )}

            {!lockStatusFilter && hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="text-[12px] font-semibold text-rose-600 hover:underline px-2 py-1"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Register Table */}
        <AgreementRegisterTable
          agreements={items}
          isLoading={isLoading}
          error={error}
          onRetry={reloadList}
          onViewAgreement={(agr) => setSelectedAgreement(agr)}
          onRenew={(agr) => onNavigate?.(`create-agreement?renewFrom=${encodeURIComponent(agr.id)}`)}
          onMarkCompleted={(agr) =>
            runStatusAction(completeAgreement, agr, `${agr.agreementNumber} marked completed.`)
          }
          onTerminate={(agr) =>
            runStatusAction(
              (id) => terminateAgreement(id, "Terminated from register"),
              agr,
              `${agr.agreementNumber} terminated.`,
            )
          }
          onCancel={(agr) =>
            runStatusAction(cancelAgreement, agr, `${agr.agreementNumber} cancelled.`)
          }
          showApprovalActions={isApprovalQueue && canApprove}
          onApprove={(agr) =>
            runStatusAction(
              approveAgreement,
              agr,
              `${agr.agreementNumber} approved and activated.`,
            )
          }
          onReject={async (agr) => {
            const reason = window.prompt(
              `Reason for rejecting ${agr.agreementNumber}?`,
              "Changes required before approval",
            );
            if (reason === null) return;
            try {
              await rejectAgreement(agr.id, reason);
              reloadList();
              reloadSummary();
              setToastMessage({
                type: "success",
                text: `${agr.agreementNumber} rejected and returned to draft.`,
              });
            } catch (err) {
              setToastMessage({ type: "error", text: err?.message || "Reject failed." });
            }
          }}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearAllFilters}
        />

        {/* Pagination & Results Count Footer */}
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          noun="agreements"
        />
      </div>

      {/* Agreement Detail Drawer */}
      {selectedAgreement && (
        <AgreementDetailDrawer
          agreement={selectedAgreement}
          onClose={() => setSelectedAgreement(null)}
          onAgreementUpdated={() => {
            reloadList();
            reloadSummary();
          }}
          onSubmittedForApproval={() => {
            setSelectedAgreement(null);
            setToastMessage({
              type: "success",
              text: "Submitted for approval — use the Pending Approval queue to approve or reject.",
            });
            onNavigate?.("pending-approval");
          }}
        />
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <Toast
          message={toastMessage.text}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  );
}

