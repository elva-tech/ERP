import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getAuditLogs } from '../../services/auditApi';
const PAGE_SIZE = 4;
function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
function formatLabel(value) {
  if (!value) return 'Unknown';
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function getResult(outcome) {
  switch (outcome) {
    case 'SUCCESS':
      return 'Success';
    case 'FAILURE':
    case 'FAILED':
      return 'Failed';
    case 'BLOCKED':
      return 'Blocked';
    default:
      return formatLabel(outcome);
  }
}
function getResultStyle(outcome) {
  switch (outcome) {
    case 'SUCCESS':
      return {
        badge: 'bg-green-50 text-green-700 border-green-200',
        dot: 'bg-green-500',
      };
    case 'FAILURE':
    case 'FAILED':
      return {
        badge: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-500',
      };
    case 'BLOCKED':
      return {
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
      };
    default:
      return {
        badge: 'bg-gray-50 text-gray-700 border-gray-200',
        dot: 'bg-gray-500',
      };
  }
}
export default function Audit() {
  const [dateRange, setDateRange] = useState('30');
  const [page, setPage] = useState(0);
  const [logs, setLogs] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function loadAuditLogs() {
      setLoading(true);
      setError('');
      const to = new Date();
      const from = new Date(to.getTime() - Number(dateRange) * 86400000);
      try {
        const data = await getAuditLogs({
          page,
          size: PAGE_SIZE,
          from: from.toISOString(),
          to: to.toISOString(),
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (data.totalPages > 0 && page >= data.totalPages) {
          setPage(data.totalPages - 1);
          return;
        }
        setLogs(data.content);
        setTotalElements(data.totalElements);
        setTotalPages(data.totalPages);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err.message || 'Unable to load audit logs.');
        setLogs([]);
        setTotalElements(0);
        setTotalPages(0);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    loadAuditLogs();
    return () => controller.abort();
  }, [dateRange, page, retry]);
  function handleDateRangeChange(event) {
    setDateRange(event.target.value);
    setPage(0);
  }
  const start = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE + logs.length, totalElements);
  return (
    <div className="max-w-[1100px] bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Security Audit Logs
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Track identity and security events
          </p>
        </div>
        <div className="relative">
          <select
            aria-label="Audit date range"
            value={dateRange}
            onChange={handleDateRangeChange}
            className="appearance-none bg-white border border-gray-300 text-gray-700 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer text-sm font-medium shadow-sm hover:bg-gray-50 transition-colors"
          >
            <option value="30">Last 30 Days</option>
            <option value="90">Last 3 Months</option>
            <option value="180">Last 6 Months</option>
            <option value="365">Last 1 Year</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
            <ChevronDown size={16} />
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-sm font-semibold text-gray-600" aria-sort="descending">
                <div className="flex items-center gap-1">
                  Date &amp; Time <ChevronDown size={14} />
                </div>
              </th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                Event
              </th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                User
              </th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                Result
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-gray-500">
                  Loading audit logs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center">
                  <p role="alert" className="text-sm text-red-600">
                    {error}
                  </p>
                  <button
                    onClick={() => setRetry((previous) => previous + 1)}
                    className="mt-3 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm"
                  >
                    Retry
                  </button>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-gray-500">
                  No audit logs found for the selected date range.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const style = getResultStyle(log.outcome);
                const userId = log.actorUserId || log.targetUserId;
                return (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(log.occurredAt)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">
                      {formatLabel(log.eventType || log.action)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <span title={userId || 'User not recorded'}>
                        {userId || 'Not recorded'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {getResult(log.outcome)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="p-4 border-t border-gray-100 flex justify-end items-center gap-2">
        <span className="text-sm text-gray-500 mr-4">
          {loading ? 'Loading...' : `${start}-${end} of ${totalElements}`}
        </span>
        <button
          aria-label="Previous page"
          disabled={page === 0 || loading || Boolean(error)}
          onClick={() => setPage((previous) => Math.max(0, previous - 1))}
          className="px-3 py-1 border border-gray-200 rounded text-sm text-gray-600 bg-white disabled:text-gray-300 disabled:cursor-not-allowed"
        >
          &lt;
        </button>
        <span className="px-3 py-1 bg-[#0F172A] text-white rounded text-sm font-medium">
          {page + 1}
        </span>
        <button
          aria-label="Next page"
          disabled={loading || Boolean(error) || page + 1 >= totalPages}
          onClick={() => setPage((previous) => previous + 1)}
          className="px-3 py-1 border border-gray-200 rounded text-sm text-gray-600 bg-white disabled:text-gray-300 disabled:cursor-not-allowed"
        >
          &gt;
        </button>
      </div>
    </div>
  );
}