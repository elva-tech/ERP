import { useEffect, useState } from "react";
import { getAgreementReports } from "../features/agreements/services/agreementService.js";
import { formatInrCompact } from "../lib/formatters.js";
import { StatCard } from "../components/ui/StatCard.jsx";
import { ColumnChart } from "../components/charts/ColumnChart.jsx";

export function AgreementReportsPage() {
  const [report, setReport] = useState({ items: [], statusChart: [], valueChart: [] });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const res = await getAgreementReports();
      if (mounted) {
        setReport({
          items: res?.items || [],
          statusChart: res?.statusChart || [],
          valueChart: res?.valueChart || [],
        });
      }
      setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function formatValue(item) {
    if (item.id === "rpt-value") {
      return formatInrCompact(Number(item.value), { fractionDigits: 2 });
    }
    return item.value;
  }

  const valueChartPoints = (report.valueChart || []).map((p) => ({
    ...p,
    valueLabel: formatInrCompact(Number(p.value) || 0, { fractionDigits: 1 }),
  }));

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h2 className="text-[20px] font-bold text-ink">Agreement Reports</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Portfolio metrics, status mix, and contract value exposure from the live register.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {report.items.map((item) => (
          <StatCard
            key={item.id}
            label={item.label}
            value={formatValue(item)}
            isLoading={isLoading}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-5 shadow-sm">
          <h3 className="text-[14px] font-bold text-ink">Agreements by status</h3>
          <p className="mt-0.5 text-[11px] text-muted">Count of records in each lifecycle state</p>
          <div className="mt-4 min-h-[160px]">
            {!isLoading && report.statusChart.length > 0 ? (
              <ColumnChart
                points={report.statusChart}
                ariaLabel="Agreement counts by status"
                height={100}
                barWidth={28}
              />
            ) : (
              <p className="py-8 text-center text-[12px] text-muted">No chart data</p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5 shadow-sm">
          <h3 className="text-[14px] font-bold text-ink">Contract value by status</h3>
          <p className="mt-0.5 text-[11px] text-muted">INR exposure for active, completed, and pending approval</p>
          <div className="mt-4 min-h-[160px]">
            {!isLoading && valueChartPoints.length > 0 ? (
              <ColumnChart
                points={valueChartPoints}
                ariaLabel="Contract value by status group"
                height={100}
                barWidth={36}
              />
            ) : (
              <p className="py-8 text-center text-[12px] text-muted">No chart data</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}