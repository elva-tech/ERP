import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { formatDate } from "../lib/formatters.js";
import { getAgreementVersionHistory } from "../features/agreements/services/agreementService.js";

export function VersionHistoryPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const res = await getAgreementVersionHistory();
      if (mounted) setItems(res?.items || []);
      setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <motion className="flex flex-col gap-5">
      <motion>
        <h2 className="text-[20px] font-bold text-ink">Version History</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Renewal lineage — previous agreement dates and renewed term dates.
        </p>
      </motion>
      <motion className="space-y-2">
        {isLoading && <p className="text-[13px] text-muted">Loading…</p>}
        {!isLoading && items.length === 0 && (
          <p className="rounded-lg border border-dashed border-line p-6 text-center text-[13px] text-muted">
            No renewal history yet. Use Renew from an active agreement to start a renewal package.
          </p>
        )}
        {!isLoading &&
          items.map((row) => (
            <motion
              key={row.id}
              className="flex items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3"
            >
              <History size={16} className="mt-0.5 text-navy" aria-hidden="true" />
              <motion>
                <p className="text-[13px] font-semibold text-ink">
                  {row.previousAgreementNumber} → {row.agreementNumber}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  Previous term: {formatDate(row.previousStartDate)} – {formatDate(row.previousEndDate)}
                </p>
                <p className="text-[12px] text-muted">
                  New term: {formatDate(row.newStartDate)} – {formatDate(row.newEndDate)}
                </p>
                <p className="mt-1 text-[11px] text-ink-soft">Reason: {row.reason}</p>
                <p className="mt-1 text-[10px] text-muted">Renewed on {formatDate(row.renewedAt)}</p>
              </motion>
            </motion>
          ))}
      </motion>
    </motion>
  );
}

function motion({ className = "", children }) {
  return <div className={className}>{children}</div>;
}